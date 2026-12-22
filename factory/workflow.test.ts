import { afterEach, describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  approve, attachPullRequest, attachWorktree, beginValidation, complete, createJob, handoffCommit, preparedCommit,
  invalidateEvidence, markReady, recordReview, recordValidation, requiredRoles,
  requirePassingEvidence, resetApproval, specify, type Evidence, type Job,
} from "./workflow.ts";
import { JobStore } from "./store.ts";
import { approvalText, findApproval, owner, reconcileMergedPullRequest, specificationRevision, verifyGithubAccess, verifyPullRequest, type IssueComment, type PullRequest } from "./github.ts";

const now = "2026-01-01T12:00:00.000Z";
const revision = "a".repeat(64);
const commit = "b".repeat(40);
const otherCommit = "c".repeat(40);
const worktree = { path: "/tmp/portal-worktrees/issue-2", branch: "factory/issue-2", base: "d".repeat(40) };
const approval = { revision, commentId: 123, author: owner };
const passing: Evidence = { commit, verdict: "pass", summary: "Verified", recordedAt: now };
const failing: Evidence = { ...passing, verdict: "fail", summary: "Regression" };

function pending(): Job { return specify(createJob(2, "STANDARD", now), revision, now); }
function implementation(): Job { return attachWorktree(approve(pending(), approval), worktree); }
function reviewed(): Job {
  let job = recordValidation(beginValidation(implementation()), passing);
  for (const role of requiredRoles(job.mode)) job = recordReview(job, role, passing);
  return job;
}

describe("GitHub access verification", () => {
  test("uses the live API, not auth status, for owner identity", () => {
    const calls: string[][] = [];
    verifyGithubAccess(argumentsList => {
      calls.push(argumentsList);
      return owner + "\n";
    });
    expect(calls).toEqual([["api", "--hostname", "github.com", "user", "--jq", ".login"]]);
  });

  test("preserves DNS failure without declaring credentials invalid", () => {
    expect(() => verifyGithubAccess(() => {
      throw new Error("lookup api.github.com: no such host");
    })).toThrow("GitHub API identity could not be verified in this execution context.");
    expect(() => verifyGithubAccess(() => {
      throw new Error("lookup api.github.com: no such host");
    })).toThrow("lookup api.github.com: no such host");
  });

  test("preserves authentication API errors for diagnosis", () => {
    expect(() => verifyGithubAccess(() => {
      throw new Error("HTTP 401: Bad credentials");
    })).toThrow("HTTP 401: Bad credentials");
  });

  test("rejects a confirmed wrong account", () => {
    expect(() => verifyGithubAccess(() => "another-account")).toThrow("GitHub API identity does not match the Portal owner");
  });
});

describe("workflow gates", () => {
  test("blocks worktree and validation before approval", () => {
    expect(() => attachWorktree(pending(), worktree)).toThrow();
    expect(() => beginValidation(pending())).toThrow();
    expect(() => approve(pending(), { ...approval, revision: "e".repeat(64) })).toThrow();
  });
  test("requires a worktree before validation", () => {
    expect(() => beginValidation(approve(pending(), approval))).toThrow();
  });
  test("a changed specification invalidates approval and evidence but preserves worktree", () => {
    const job = specify(reviewed(), "e".repeat(64), now);
    expect(job.stage).toBe("awaiting-spec-approval");
    expect(job.approval).toBeNull();
    expect(job.validation).toBeNull();
    expect(job.reviews).toEqual({});
    expect(job.worktree).toEqual(worktree);
  });
  test("resetting approval clears remediation blockers", () => {
    const reset = resetApproval({ ...reviewed(), blocked: "Remediation limit reached", remediationAttempts: 3 }, now);
    expect(reset.stage).toBe("awaiting-spec-approval");
    expect(reset.approval).toBeNull();
    expect(reset.validation).toBeNull();
    expect(reset.reviews).toEqual({});
    expect(reset.remediationAttempts).toBe(0);
    expect(reset.blocked).toBeNull();
  });
  test("completed jobs cannot be reset when historical approval changes", () => {
    const completed = complete(markReady(attachPullRequest(reviewed(), 4, commit), commit, true), commit, true);
    expect(() => resetApproval(completed, now)).toThrow("Job is completed.");
    expect(completed.stage).toBe("completed");
  });
  test("failed validation requires remediation and does not allow review", () => {
    const job = recordValidation(beginValidation(implementation()), failing);
    expect(job.stage).toBe("remediation");
    expect(job.remediationAttempts).toBe(1);
    expect(() => recordReview(job, "security", passing)).toThrow();
  });
  test("allows three remediation attempts then blocks on the next failure", () => {
    let job = implementation();
    for (let attempt = 0; attempt < 3; attempt++) {
      job = recordValidation(beginValidation(job), failing);
      expect(job.blocked).toBeNull();
    }
    job = recordValidation(beginValidation(job), failing);
    expect(job.remediationAttempts).toBe(3);
    expect(job.blocked).toContain("Remediation limit");
    expect(() => beginValidation(job)).toThrow();
  });
  test("failed review requires full revalidation and independent re-review", () => {
    const validated = recordValidation(beginValidation(implementation()), passing);
    const partial = recordReview(validated, "testing", passing);
    const failed = recordReview(partial, "security", failing);
    expect(failed.stage).toBe("remediation");
    const restarted = beginValidation(failed);
    expect(restarted.reviews).toEqual({});
    expect(restarted.validation).toBeNull();
  });
  test("missing reviews block PR preparation", () => {
    const job = recordValidation(beginValidation(implementation()), passing);
    expect(() => attachPullRequest(job, 4, commit)).toThrow("Missing or stale review");
  });
  test("stale commit evidence blocks review and PR preparation", () => {
    const job = recordValidation(beginValidation(implementation()), passing);
    expect(() => recordReview(job, "security", { ...passing, commit: otherCommit })).toThrow();
    expect(() => requirePassingEvidence(reviewed(), otherCommit)).toThrow();
    expect(invalidateEvidence(reviewed()).validation).toBeNull();
  });
  test("QUICK cannot skip security, testing or Ponytail", () => {
    expect(requiredRoles("QUICK")).toEqual(["code-quality", "security", "testing", "ponytail"]);
    expect(requiredRoles("STANDARD")).toEqual(["code-quality", "security", "testing", "ponytail", "architecture"]);
    expect(requiredRoles("DEEP")).toContain("architecture");
    expect(requiredRoles("DEEP", "frontend")).toEqual(["code-quality", "security", "testing", "ponytail", "architecture", "ui-ux"]);
    expect(requiredRoles("QUICK", "full-stack")).toEqual(["code-quality", "security", "testing", "ponytail", "architecture", "ui-ux"]);
  });
  test("PR cannot be marked ready without CI or completed without verified human merge", () => {
    const job = attachPullRequest(reviewed(), 4, commit);
    expect(() => markReady(job, commit, false)).toThrow();
    expect(() => complete(job, commit, true)).toThrow();
    const ready = markReady(job, commit, true);
    expect(() => complete(ready, commit, false)).toThrow();
    expect(complete(ready, commit, true).stage).toBe("completed");
  });
  test("UI handoff requires passing evidence and a ready PR for the exact commit", () => {
    const draft = attachPullRequest(reviewed(), 4, commit);
    expect(() => handoffCommit(reviewed())).toThrow();
    expect(() => handoffCommit(draft)).toThrow();
    expect(preparedCommit(draft)).toBe(commit);
    expect(() => preparedCommit(reviewed())).toThrow();
    expect(() => preparedCommit({ ...draft, reviews: {} })).toThrow();
    const releasedDraft = { ...draft, worktree: { ...worktree, handedOff: true } };
    expect(preparedCommit(releasedDraft)).toBe(commit);
    expect(() => beginValidation(releasedDraft)).toThrow("Restore");
    expect(() => complete(releasedDraft, commit, true)).toThrow();
    expect(markReady(releasedDraft, commit, true).ready).toBe(true);
    const ready = markReady(draft, commit, true);
    expect(handoffCommit(ready)).toBe(commit);
    expect(() => handoffCommit({ ...ready, reviews: {} })).toThrow();
    expect(() => handoffCommit({ ...ready, paused: true })).toThrow();
    const handedOff = { ...ready, worktree: { ...worktree, handedOff: true } };
    expect(handoffCommit(handedOff)).toBe(commit);
    expect(() => beginValidation(handedOff)).toThrow("Restore");
    expect(() => complete(handedOff, otherCommit, true)).toThrow();
    expect(complete(handedOff, commit, true).stage).toBe("completed");
  });
  test("paused jobs cannot validate", () => {
    expect(() => beginValidation({ ...implementation(), paused: true })).toThrow();
  });
});

describe("GitHub boundary data", () => {
  const comment: IssueComment = {
    id: 123, body: approvalText(revision), user: { login: owner }, author_association: "OWNER",
    created_at: "2026-01-01T12:01:00Z", updated_at: "2026-01-01T12:01:00Z",
  };
  test("approval must be exact, current, unedited and from the owner", () => {
    expect(findApproval(pending(), [comment])).toEqual(approval);
    expect(findApproval(pending(), [{ ...comment, body: "yes" }])).toBeNull();
    expect(findApproval(pending(), [{ ...comment, user: { login: "other" } }])).toBeNull();
    expect(findApproval(pending(), [{ ...comment, author_association: "NONE" }])).toBeNull();
    expect(findApproval(pending(), [{ ...comment, created_at: now }])).toBeNull();
    expect(findApproval(specify(createJob(2, "STANDARD", "2026-01-01T12:00:00.500Z"), revision, "2026-01-01T12:00:00.500Z"), [{ ...comment, created_at: "2026-01-01T12:00:00Z", updated_at: "2026-01-01T12:00:00Z" }])).toBeNull();
    expect(findApproval(pending(), [{ ...comment, updated_at: "2026-01-01T12:02:00Z" }])).toBeNull();
    expect(findApproval(approve(pending(), approval), [{ ...comment, id: 456 }])).toBeNull();
  });
  test("title or body edits change the revision", () => {
    const issue = { number: 2, title: "Factory", body: "Specification", state: "OPEN" };
    expect(specificationRevision(issue)).not.toBe(specificationRevision({ ...issue, body: "Changed" }));
    expect(specificationRevision(issue)).not.toBe(specificationRevision({ ...issue, title: "Changed" }));
  });
  test("live reconciliation accepts only a verified merge of the exact ready commit", () => {
    const draft = attachPullRequest(reviewed(), 4, commit);
    const ready = markReady(draft, commit, true);
    const merged: PullRequest = {
      number: 4, state: "MERGED", headRefName: worktree.branch, headRefOid: commit,
      baseRefName: "main", isCrossRepository: false, isDraft: false, mergedBy: { login: owner }, url: "https://github.com/example",
    };
    expect(reconcileMergedPullRequest(ready, merged).stage).toBe("completed");
    expect(reconcileMergedPullRequest({ ...ready, paused: true }, merged).paused).toBe(false);
    expect(() => reconcileMergedPullRequest(draft, merged)).toThrow();
    expect(() => reconcileMergedPullRequest(ready, { ...merged, state: "OPEN" })).toThrow();
    expect(() => reconcileMergedPullRequest(ready, { ...merged, state: "CLOSED" })).toThrow();
    expect(() => reconcileMergedPullRequest(ready, { ...merged, mergedBy: { login: "other" } })).toThrow();
    expect(() => reconcileMergedPullRequest(ready, { ...merged, headRefOid: otherCommit })).toThrow();
    expect(() => reconcileMergedPullRequest(ready, { ...merged, baseRefName: "develop" })).toThrow();
    expect(() => reconcileMergedPullRequest(ready, { ...merged, number: 5 })).toThrow();
    expect(() => reconcileMergedPullRequest({ ...ready, reviews: {} }, merged)).toThrow();
  });
  test("PR must match the exact branch, base, commit and repository", () => {
    const pullRequest: PullRequest = {
      number: 4, state: "OPEN", headRefName: worktree.branch, headRefOid: commit,
      baseRefName: "main", isCrossRepository: false, isDraft: true, mergedBy: null, url: "https://github.com/example",
    };
    const job = attachPullRequest(reviewed(), 4, commit);
    expect(() => verifyPullRequest(job, pullRequest, commit)).not.toThrow();
    expect(() => verifyPullRequest(job, { ...pullRequest, headRefOid: otherCommit }, commit)).toThrow();
    expect(() => verifyPullRequest(job, { ...pullRequest, isCrossRepository: true }, commit)).toThrow();
    expect(() => verifyPullRequest(job, { ...pullRequest, number: 5 }, commit)).toThrow();
  });

});

describe("persistent job state", () => {
  const directories: string[] = [];
  function temporaryStore(): { store: JobStore; directory: string } {
    const directory = mkdtempSync(join(tmpdir(), "portal-factory-test-"));
    directories.push(directory);
    return { store: new JobStore(directory), directory };
  }
  afterEach(() => {
    for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true });
  });
  test("persists and reloads job state across instances", () => {
    const { store, directory } = temporaryStore();
    const saved = store.withLock(() => store.start(implementation()));
    expect(new JobStore(directory).read()).toEqual(saved);
  });
  test("persists UI handoff without losing approval or PR evidence", () => {
    const { store, directory } = temporaryStore();
    const ready = markReady(attachPullRequest(reviewed(), 4, commit), commit, true);
    const handedOff = store.save({ ...ready, worktree: { ...worktree, handedOff: true } });
    expect(new JobStore(directory).read()).toEqual(handedOff);
    expect(handoffCommit(new JobStore(directory).read()!)).toBe(commit);
  });
  test("rejects a second active job and concurrent lock acquisition", () => {
    const { store, directory } = temporaryStore();
    store.withLock(() => {
      store.start(pending());
      expect(() => store.start(createJob(3, "QUICK", now))).toThrow();
      expect(() => new JobStore(directory).withLock(() => null)).toThrow("locked");
    });
  });
  test("rejects corrupted state rather than starting over", () => {
    const { store, directory } = temporaryStore();
    writeFileSync(join(directory, "active.json"), '{"version":1}');
    expect(() => store.read()).toThrow();
  });
  test("live reconciliation can archive a cleaned job before intake without losing evidence", () => {
    const { store, directory } = temporaryStore();
    const ready = markReady(attachPullRequest(reviewed(), 4, commit), commit, true);
    const merged: PullRequest = { number: 4, state: "MERGED", headRefName: worktree.branch, headRefOid: commit, baseRefName: "main", isCrossRepository: false, isDraft: false, mergedBy: { login: owner }, url: "https://github.com/example" };
    store.withLock(() => {
      store.start(ready);
      expect(() => store.archiveCompleted()).toThrow();
      const completed = store.save(reconcileMergedPullRequest(ready, merged));
      expect(() => store.archiveCompleted()).toThrow();
      const cleaned = store.save({ ...completed, worktree: null });
      store.archiveCompleted();
      expect(store.read()).toBeNull();
      expect(JSON.parse(readFileSync(join(directory, "history", "2.json"), "utf8"))).toEqual(cleaned);
      expect(store.start(createJob(3, "QUICK", now)).issue).toBe(3);
    });
  });
  test("archives completed jobs only after explicit cleanup", () => {
    const { store } = temporaryStore();
    const finished = complete(markReady(attachPullRequest(reviewed(), 4, commit), commit, true), commit, true);
    store.withLock(() => {
      store.start(finished);
      expect(() => store.start(createJob(3, "QUICK", now))).toThrow();
      store.save({ ...finished, worktree: null });
      expect(store.start(createJob(3, "QUICK", now)).issue).toBe(3);
    });
  });
});

describe("application scope and review gates", () => {
  test("frontend changes require an independent interface review", () => {
    const job = recordValidation(beginValidation(implementation(), "frontend"), passing);
    expect(requiredRoles(job.mode, job.scope)).toContain("ui-ux");
    expect(() => requirePassingEvidence(job, commit)).toThrow();
  });
  test("full-stack QUICK still requires architecture and interface reviews", () => {
    expect(requiredRoles("QUICK", "full-stack")).toContain("architecture");
    expect(requiredRoles("QUICK", "full-stack")).toContain("ui-ux");
  });
});
