import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { configureProject, initializeProject, syncProject } from "./project.ts";
import { changedScope, checkCommit } from "./checks.ts";
import { JobStore } from "./store.ts";
import { classifyPaths } from "./scope.ts";
import {
  approve, attachPullRequest, attachWorktree, beginValidation, complete, createJob, handoffCommit, preparedCommit,
  invalidateEvidence, markReady, recordReview, recordValidation, requireActive,
  requireApproval, requireCondition, requirePassingEvidence, requiredRoles, resetApproval, specify,
  type Evidence, type Job, type Mode, type Role, type Verdict,
} from "./workflow.ts";
import {
  approvalText, baseBranch, findApproval, owner, repository,
  reconcileMergedPullRequest, specificationRevision, verifyGithubAccess, verifyPullRequest, type Issue, type IssueComment, type PullRequest,
} from "./github.ts";

const root = realpathSync(resolve(import.meta.dir, ".."));
const store = new JobStore(join(root, ".portal-factory"));

function run(command: string, argumentsList: string[], directory = root): string {
  const result = spawnSync(command, argumentsList, { cwd: directory, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
  if (result.error || result.status !== 0) {
    throw new Error(command + " " + argumentsList.slice(0, 2).join(" ") + " failed: " + (result.error?.message ?? result.stderr.trim() ?? "Unknown failure"));
  }
  return result.stdout;
}

function git(argumentsList: string[], directory = root): string { return run("git", argumentsList, directory).trim(); }
function github(argumentsList: string[]): string { return run("gh", argumentsList); }
function githubJson<Result>(argumentsList: string[]): Result { return JSON.parse(github(argumentsList)) as Result; }

function verifyPrimary(): void {
  requireCondition(git(["rev-parse", "--show-toplevel"]) === root
    && realpathSync(resolve(root, git(["rev-parse", "--git-common-dir"]))) === realpathSync(join(root, ".git")),
    "Run the factory from the primary Portal checkout.");
  requireCondition(git(["rev-parse", "--git-dir"]) === ".git", "Factory commands must not run from an issue worktree.");
  verifyOrigin(root);
}

function verifyOrigin(directory: string): void {
  const allowed = ["https://github.com/" + repository, "https://github.com/" + repository + ".git", "git@github.com:" + repository + ".git", "ssh://git@github.com/" + repository + ".git"];
  requireCondition(allowed.includes(git(["remote", "get-url", "origin"], directory))
    && allowed.includes(git(["remote", "get-url", "--push", "origin"], directory)), "Unexpected origin fetch or push URL.");
}

function readIssue(number: number): Issue {
  const issue = githubJson<Issue>(["issue", "view", String(number), "--repo", repository, "--json", "number,title,body,state"]);
  requireCondition(issue.number === number && ["OPEN", "CLOSED"].includes(issue.state), "Unexpected issue response.");
  return issue;
}

function readComments(number: number): IssueComment[] {
  const pages = githubJson<IssueComment[][]>(["api", "--hostname", "github.com", "--paginate", "--slurp", "repos/" + repository + "/issues/" + number + "/comments?per_page=100"]);
  requireCondition(Array.isArray(pages) && pages.every(Array.isArray), "Unexpected issue comments response.");
  return pages.flat();
}

function issueComment(number: number, body: string): void {
  github(["issue", "comment", String(number), "--repo", repository, "--body", body]);
}

function readPullRequest(number: number): PullRequest {
  return githubJson<PullRequest>(["pr", "view", String(number), "--repo", repository, "--json", "number,state,headRefName,headRefOid,baseRefName,isCrossRepository,isDraft,mergedBy,url"]);
}

function discoverPonytailSkills(directory: string, depth = 0): string[] {
  if (depth > 7 || !existsSync(directory)) return [];
  try {
    return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) return discoverPonytailSkills(path, depth + 1);
      return entry.name === "SKILL.md" && /(?:^|[/\\])ponytail(?:-review)?[/\\]SKILL\.md$/.test(path) ? [path] : [];
    });
  } catch {
    return [];
  }
}

function requirePonytail(): string {
  const candidates = [
    process.env.PORTAL_PONYTAIL_SKILL,
    ...["ponytail-review", "ponytail"].flatMap(name => [
      join(homedir(), ".agents/skills", name, "SKILL.md"),
      join(homedir(), ".codex/skills", name, "SKILL.md"),
      join(root, ".agents/skills", name, "SKILL.md"),
    ]),
    ...discoverPonytailSkills(join(homedir(), ".codex/plugins/cache")).sort((left, right) => Number(left.includes("/.openclaw/")) - Number(right.includes("/.openclaw/"))),
  ];
  const path = candidates.find(path => path && existsSync(path) && /^name:\s*["']?(?:ponytail-review|ponytail)["']?\s*$/m.test(readFileSync(path, "utf8")));
  requireCondition(path, "Ponytail skill not found. Set PORTAL_PONYTAIL_SKILL to its installed SKILL.md.");
  return realpathSync(path);
}

function worktreePath(issue: number): string { return join(dirname(root), "portal-worktrees", "issue-" + issue); }
function branchName(issue: number): string { return "factory/issue-" + issue; }

function verifyWorktree(job: Job): string {
  requireCondition(job.worktree && !job.worktree.handedOff, "Restore the isolated issue worktree first.");
  const { path, branch, base } = job.worktree;
  requireCondition(path === worktreePath(job.issue) && branch === branchName(job.issue) && existsSync(path), "Unexpected or missing worktree.");
  requireCondition(realpathSync(path) === path && git(["rev-parse", "--show-toplevel"], path) === path
    && realpathSync(resolve(path, git(["rev-parse", "--git-common-dir"], path))) === realpathSync(join(root, ".git"))
    && git(["branch", "--show-current"], path) === branch, "Worktree identity changed.");
  verifyOrigin(path);
  git(["merge-base", "--is-ancestor", base, "HEAD"], path);
  return path;
}

function cleanCommit(job: Job): string {
  const path = verifyWorktree(job);
  requireCondition(!git(["status", "--porcelain", "--untracked-files=all"], path), "Commit all intended changes before validation or review.");
  return git(["rev-parse", "HEAD"], path);
}

function draftIfOpen(job: Job): void {
  if (!job.pullRequest) return;
  const pullRequest = readPullRequest(job.pullRequest);
  requireCondition(pullRequest.state === "OPEN", "Existing PR is no longer open. Inspect it before continuing.");
  requireCondition(pullRequest.headRefName === branchName(job.issue) && pullRequest.baseRefName === baseBranch && !pullRequest.isCrossRepository, "Unexpected existing PR.");
  if (!pullRequest.isDraft) github(["pr", "ready", String(job.pullRequest), "--undo", "--repo", repository]);
}

function reconcile(job: Job, allowClosed = false, recoveringHandoff = false): Job {
  if (job.stage === "completed") return job;
  const issue = readIssue(job.issue);
  requireCondition(issue.state === "OPEN" || allowClosed, "Issue is closed. Inspect its status before continuing.");
  if (job.revision && specificationRevision(issue) !== job.revision) {
    draftIfOpen(job);
    const revised = store.save({ ...specify({ ...job, paused: false }, specificationRevision(issue)), paused: job.paused });
    throw new Error("Specification changed. New approval required: " + approvalText(revised.revision!));
  }
  if (job.approval && !findApproval(job, readComments(job.issue))) {
    draftIfOpen(job);
    store.save(resetApproval(job, new Date().toISOString()));
    throw new Error("Approval is missing or edited. Obtain a fresh human approval.");
  }
  if (job.worktree) {
    if (!job.worktree.handedOff && !(recoveringHandoff && !existsSync(job.worktree.path))) {
      const path = verifyWorktree(job);
      if (job.validation && job.validation.commit !== git(["rev-parse", "HEAD"], path) && !job.blocked) {
        draftIfOpen(job);
        return store.save(invalidateEvidence(job));
      }
    }
    if (job.stage === "awaiting-merge-approval" && job.pullRequest && job.validation) {
      const pullRequest = readPullRequest(job.pullRequest);
      verifyPullRequest(job, pullRequest, job.validation.commit);
      requireCondition(pullRequest.state === "OPEN" || pullRequest.state === "MERGED", "Existing PR was closed without merging.");
      if (pullRequest.state === "OPEN") requireCondition(pullRequest.isDraft !== job.ready, "PR draft status differs from local state. Inspect before continuing.");
    }
  }
  return job;
}

function requireCleanPrimary(): void {
  requireCondition(!git(["status", "--porcelain", "--untracked-files=all"]), "Primary checkout has changes. Preserve them before switching branches.");
}

function releaseWorktree(job: Job): Job {
  const commit = preparedCommit(job);
  const worktree = job.worktree!;
  requireCondition(worktree.path === worktreePath(job.issue) && worktree.branch === branchName(job.issue), "Unexpected worktree metadata.");
  const pullRequest = readPullRequest(job.pullRequest!);
  verifyPullRequest(job, pullRequest, commit);
  requireCondition(pullRequest.state === "OPEN", "Expected an open PR.");
  if (worktree.handedOff) {
    requireCondition(!existsSync(worktree.path), "Unexpected worktree after release.");
    return job;
  }
  const localRef = "refs/heads/" + worktree.branch;
  const remoteRef = "refs/remotes/origin/" + worktree.branch;
  git(["fetch", "origin", localRef + ":" + remoteRef]);
  requireCondition(git(["rev-parse", localRef]) === commit && git(["rev-parse", remoteRef]) === commit, "Local and pushed branches must match the validated PR commit.");
  if (existsSync(worktree.path)) {
    requireCondition(cleanCommit(job) === commit, "Worktree is not clean at the validated commit.");
    git(["worktree", "remove", worktree.path]);
  }
  git(["worktree", "prune"]);
  git(["branch", "--set-upstream-to=origin/" + worktree.branch, worktree.branch]);
  const released = store.save({ ...job, worktree: { ...worktree, handedOff: true } });
  console.log("Released issue worktree: " + worktree.path);
  return released;
}

function handoff(job: Job): void {
  const commit = handoffCommit(job);
  requireCleanPrimary();
  const released = releaseWorktree(job);
  const worktree = released.worktree!;
  const localRef = "refs/heads/" + worktree.branch;
  const remoteRef = "refs/remotes/origin/" + worktree.branch;
  git(["fetch", "origin", localRef + ":" + remoteRef]);
  requireCondition(git(["rev-parse", localRef]) === commit && git(["rev-parse", remoteRef]) === commit, "Local and pushed branches must match the validated PR commit.");
  git(["switch", "--no-overwrite-ignore", worktree.branch]);
  git(["branch", "--set-upstream-to=origin/" + worktree.branch, worktree.branch]);
  requireCondition(git(["rev-parse", "HEAD"]) === commit, "Primary checkout is not at the validated commit.");
  console.log("UI handoff: " + root + " on " + worktree.branch + " (" + commit + "). Use the existing Portal Docker/Sail and frontend setup.");
}

function restoreWorktree(job: Job): void {
  requireActive(job);
  const worktree = job.worktree;
  requireCondition(worktree?.handedOff && job.pullRequest, "No handed-off issue worktree to restore.");
  requireCondition(worktree.path === worktreePath(job.issue) && worktree.branch === branchName(job.issue), "Unexpected worktree metadata.");
  const pullRequest = readPullRequest(job.pullRequest);
  const commit = git(["rev-parse", "refs/heads/" + worktree.branch]);
  verifyPullRequest(job, pullRequest, commit);
  requireCondition(pullRequest.state === "OPEN", "Only an open PR can return to implementation.");
  if (git(["branch", "--show-current"]) === worktree.branch) {
    requireCleanPrimary();
    git(["switch", "--no-overwrite-ignore", baseBranch]);
  }
  const restored = { ...job, worktree: { ...worktree, handedOff: false } };
  if (!existsSync(worktree.path)) {
    mkdirSync(dirname(worktree.path), { recursive: true });
    requireCondition(realpathSync(dirname(worktree.path)) === dirname(worktree.path), "Worktree parent must not be a symlink.");
    git(["worktree", "add", worktree.path, worktree.branch]);
  }
  requireCondition(cleanCommit(restored) === commit, "Restored worktree is not clean at the PR commit.");
  draftIfOpen(job);
  const next = store.save(job.stage === "awaiting-merge-approval" ? invalidateEvidence(restored) : restored);
  console.log(reconcile(next));
}

function evidence(commit: string, verdict: Verdict, summary: string): Evidence {
  requireCondition(summary.trim(), "Evidence summary is required.");
  return { commit, verdict, summary, recordedAt: new Date().toISOString() };
}

function prepare(job: Job): Job {
  if (job.stage === "awaiting-merge-approval") return releaseWorktree(job);
  const commit = cleanCommit(job);
  requireCondition(job.scope === changedScope(verifyWorktree(job), job.worktree!.base, commit), "Validation scope is missing or stale.");
  requirePassingEvidence(job, commit);
  requirePonytail();
  const path = verifyWorktree(job);
  draftIfOpen(job);
  const existing = githubJson<{ number: number }[]>(["pr", "list", "--repo", repository, "--head", job.worktree!.branch, "--state", "all", "--json", "number"]);
  requireCondition(existing.length <= 1, "Multiple PRs for this branch. Inspect manually.");
  if (existing.length) {
    const existingPullRequest = readPullRequest(existing[0]!.number);
    requireCondition(existingPullRequest.state === "OPEN" && existingPullRequest.isDraft && existingPullRequest.headRefName === job.worktree!.branch && existingPullRequest.baseRefName === baseBranch && !existingPullRequest.isCrossRepository && (job.pullRequest === null || job.pullRequest === existingPullRequest.number), "Existing PR is not the expected draft. Inspect manually.");
  }
  git(["push", "origin", "HEAD:refs/heads/" + job.worktree!.branch], path);
  const body = [
    "Closes #" + job.issue,
    "Approved specification: " + job.revision,
    "Validated commit: " + commit,
    "Validation: " + job.validation!.summary,
    ...requiredRoles(job.mode, job.scope).map(role => role + ": " + job.reviews[role]!.summary),
    "Human merge required. No deployment authorised.",
  ].join("\n\n");
  if (!existing.length) {
    github(["pr", "create", "--repo", repository, "--base", baseBranch, "--head", job.worktree!.branch, "--draft", "--title", readIssue(job.issue).title, "--body", body]);
  }
  const matches = githubJson<{ number: number }[]>(["pr", "list", "--repo", repository, "--head", job.worktree!.branch, "--state", "all", "--json", "number"]);
  requireCondition(matches.length === 1, "Unable to identify the issue PR.");
  const pullRequest = readPullRequest(matches[0]!.number);
  verifyPullRequest(job, pullRequest, commit);
  requireCondition(pullRequest.state === "OPEN" && pullRequest.isDraft, "Expected an open draft PR.");
  github(["pr", "edit", String(pullRequest.number), "--repo", repository, "--body", body]);
  const next = store.save(attachPullRequest(job, pullRequest.number, commit));
  return releaseWorktree(next);
}

function refreshJob(current: Job | null): Job | null {
  if (!current) return null;
  let job = current;
  if (job.stage !== "completed" || job.worktree) {
    const pullRequest = job.pullRequest ? readPullRequest(job.pullRequest) : null;
    if (pullRequest?.state !== "MERGED") {
      requireCondition(!pullRequest || pullRequest.state === "OPEN", "Issue #" + job.issue + " has a closed, unmerged PR. Inspect before continuing.");
      requireCondition(job.stage !== "completed", "Recorded completed job has no verified merge.");
      requireCondition(readIssue(job.issue).state === "OPEN", "Issue #" + job.issue + " is closed without a verified Factory merge. Inspect before continuing.");
      if (pullRequest && job.stage === "awaiting-merge-approval" && job.validation) {
        verifyPullRequest(job, pullRequest, job.validation.commit);
        requireCondition(pullRequest.isDraft !== job.ready, "PR draft status differs from local state. Inspect before continuing.");
      }
      return job;
    }
    job = reconcileMergedPullRequest(job, pullRequest);
    if (job.worktree) {
      const worktree = job.worktree;
      requireCondition(worktree.path === worktreePath(job.issue) && worktree.branch === branchName(job.issue), "Unexpected worktree metadata.");
      if (existsSync(worktree.path)) {
        requireCondition(!worktree.handedOff && cleanCommit(job) === job.validation!.commit, "Remaining worktree differs from the merged reviewed commit. Preserve it and inspect.");
        git(["worktree", "remove", worktree.path]);
      }
      git(["worktree", "prune"]);
    }
    job = store.save({ ...job, worktree: null });
  }
  syncProject(githubJson, projectNumber(), job);
  store.archiveCompleted();
  console.error("Archived issue #" + job.issue + " after verified GitHub merge of PR #" + job.pullRequest + ".");
  return null;
}

function printStatus(job: Job | null): void {
  console.log(JSON.stringify(job ? { ...job, requiredReviews: requiredRoles(job.mode, job.scope) } : null, null, 2));
}

function execute(command: string, argumentsList: string[]): void {
  const current = store.read();
  if (command === "status" && (argumentsList.includes("--local") || !current || !["awaiting-merge-approval", "completed"].includes(current.stage))) {
    printStatus(current);
    return;
  }
  if (command === "scope") { console.log(classifyPaths(argumentsList)); return; }
  if (command === "ponytail-path") { console.log(requirePonytail()); return; }
  verifyGithubAccess(github);
  if (command === "refresh" || command === "status") {
    printStatus(refreshJob(current));
    return;
  }
  if (command === "project-init") {
    requireCondition(!current || current.stage === "completed", "Do not change Project configuration during an active job.");
    const project = initializeProject(githubJson, argumentsList[0] === undefined ? undefined : Number(argumentsList[0]));
    github(["project", "link", String(project.number), "--owner", owner, "--repo", repository]);
    writeFileSync(join(root, ".portal-factory/project.json"), JSON.stringify({ number: project.number }) + "\n", { mode: 0o600 });
    console.log(project);
    return;
  }
  if (command === "project-check") {
    console.log(configureProject(githubJson, projectNumber()));
    return;
  }
  if (command === "sync") {
    requireCondition(current, "No active job.");
    syncProject(githubJson, projectNumber(), current);
    return;
  }
  if (command === "start") {
    const active = refreshJob(current);
    requireCondition(!active, "Issue #" + active?.issue + " remains active on GitHub. Resume it before starting another.");
    configureProject(githubJson, projectNumber());
    const issueNumber = Number(argumentsList[0]);
    const mode = (argumentsList[1] ?? "STANDARD") as Mode;
    const job = createJob(issueNumber, mode, new Date().toISOString());
    requireCondition(readIssue(issueNumber).state === "OPEN", "Issue must be open.");
    console.log(store.start(job));
    return;
  }
  requireCondition(current, "No active job. Start an issue first.");
  if (command === "pause") {
    requireCondition(current.stage !== "completed", "Job is completed.");
    store.save({ ...current, paused: true });
    return;
  }
  if (command === "cleanup") {
    requireCondition(current.stage === "completed", "Only completed jobs can be cleaned up.");
    if (current.worktree) {
      const commit = current.worktree.handedOff ? current.validation!.commit : cleanCommit(current);
      const pullRequest = readPullRequest(current.pullRequest!);
      verifyPullRequest(current, pullRequest, commit);
      requireCondition(pullRequest.state === "MERGED" && pullRequest.mergedBy?.login === owner, "Human merge not verified.");
      if (current.worktree.handedOff) {
        requireCondition(!existsSync(current.worktree.path), "Unexpected worktree after handoff. Inspect before cleanup.");
      } else {
        git(["worktree", "remove", verifyWorktree(current)]);
      }
      store.save({ ...current, worktree: null });
    }
    return;
  }
  if (command === "restore-worktree") { restoreWorktree(current); return; }
  let job = reconcile(current, command === "complete", ["prepare", "ready", "handoff", "resume"].includes(command) && current.stage === "awaiting-merge-approval");
  if (command === "resume") {
    requireCondition(job.stage !== "completed", "Job is completed.");
    console.log(store.save({ ...job, paused: false }));
    return;
  }
  requireCondition(!job.paused, "Resume the job first.");
  if (command === "spec") {
    const issue = readIssue(job.issue);
    job = store.save(specify(job, specificationRevision(issue)));
    requireCondition(job.stage === "awaiting-spec-approval", "This specification is already approved.");
    const message = "Human approval required. Post this exact comment yourself on GitHub:\n\n" + approvalText(job.revision!);
    issueComment(job.issue, message);
    console.log(message);
    return;
  }
  requireActive(job);
  if (command === "worktree") {
    requirePonytail();
    run("codex", ["--version"]);
    if (job.stage === "awaiting-spec-approval") {
      const approval = findApproval(job, readComments(job.issue));
      requireCondition(approval, "No matching human approval comment.");
      job = store.save(approve(job, approval));
    }
    requireApproval(job);
    requireCondition(job.stage === "implementation", "Worktree creation is only allowed during implementation.");
    if (!job.worktree) {
      const path = worktreePath(job.issue);
      const branch = branchName(job.issue);
      requireCondition(!existsSync(path), "Worktree path already exists. Inspect before recovery.");
      mkdirSync(dirname(path), { recursive: true });
      requireCondition(realpathSync(dirname(path)) === dirname(path), "Worktree parent must not be a symlink.");
      requireCondition(!git(["ls-remote", "--heads", "origin", "refs/heads/" + branch]), "Remote issue branch already exists. Inspect before recovery.");
      git(["fetch", "origin", "refs/heads/" + baseBranch + ":refs/remotes/origin/" + baseBranch]);
      const base = git(["rev-parse", "refs/remotes/origin/" + baseBranch]);
      git(["worktree", "add", "-b", branch, path, base]);
      job = store.save(attachWorktree(job, { path, branch, base }));
    }
    console.log(verifyWorktree(job));
    return;
  }
  requireApproval(job);
  if (command === "validate") {
    const commit = cleanCommit(job);
    const path = verifyWorktree(job);
    const base = git(["merge-base", "refs/remotes/origin/" + baseBranch, commit], path);
    git(["merge-base", "--is-ancestor", job.worktree!.base, base], path);
    if (base !== job.worktree!.base) {
      // Exclude already-merged main changes when an issue branch has incorporated current main.
      job = store.save({ ...invalidateEvidence(job), worktree: { ...job.worktree!, base } });
    }
    const scope = changedScope(path, base, commit);
    if (job.validation?.verdict === "pass" && job.validation.commit === commit && job.scope === scope && job.stage !== "remediation") {
      console.log("Reusing passing validation for " + commit + ": " + job.validation.summary);
      return;
    }
    draftIfOpen(job);
    job = store.save(beginValidation(job, scope));
    try {
      const path = verifyWorktree(job);
      const output = checkCommit(path, job.worktree!.base, commit);
      requireCondition(cleanCommit(job) === commit, "Validation changed the worktree.");
      console.log(output);
      store.save(recordValidation(job, evidence(commit, "pass", output)));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      store.save(recordValidation(job, evidence(commit, "fail", message.slice(0, 4000))));
      throw error;
    }
    return;
  }
  if (command === "review") {
    const [role, verdict, ...summary] = argumentsList;
    requireCondition(verdict === "pass" || verdict === "fail", "Use pass or fail.");
    if (role === "ponytail") requirePonytail();
    const commit = cleanCommit(job);
    const next = store.save(recordReview(job, role as Role, evidence(commit, verdict, summary.join(" "))));
    console.log(next);
    return;
  }
  if (command === "review-batch") {
    requireCondition(argumentsList.length > 0 && argumentsList.length % 3 === 0, "Provide ROLE VERDICT SUMMARY triples.");
    const commit = cleanCommit(job);
    const seen = new Set<string>();
    let next = job;
    for (let index = 0; index < argumentsList.length; index += 3) {
      const [role, verdict, summary] = argumentsList.slice(index, index + 3);
      requireCondition(role && !seen.has(role) && (verdict === "pass" || verdict === "fail") && summary, "Invalid or duplicate review entry.");
      if (role === "ponytail") requirePonytail();
      seen.add(role);
      next = recordReview(next, role as Role, evidence(commit, verdict, summary));
    }
    console.log(store.save(next));
    return;
  }
  if (command === "prepare") { console.log(prepare(job)); return; }
  if (command === "ready") {
    job = releaseWorktree(job);
    const commit = preparedCommit(job);
    requireCondition(job.pullRequest, "No PR.");
    const pullRequest = readPullRequest(job.pullRequest);
    verifyPullRequest(job, pullRequest, commit);
    requireCondition(pullRequest.state === "OPEN", "PR is not open.");
    const checks = githubJson<{ name: string; state: string; workflow: string }[]>(["pr", "checks", String(job.pullRequest), "--repo", repository, "--json", "name,state,workflow"]);
    const factoryChecks = checks.filter(check => check.workflow === "Portal Factory" && check.name === "validate");
    const next = markReady(job, commit, factoryChecks.length === 1 && factoryChecks[0]!.state === "SUCCESS" && checks.every(check => check.state === "SUCCESS" || check.state === "SKIPPED" || check.state === "NEUTRAL"));
    verifyPullRequest(job, readPullRequest(job.pullRequest), commit);
    if (pullRequest.isDraft) github(["pr", "ready", String(job.pullRequest), "--repo", repository]);
    store.save(next);
    console.log(pullRequest.url);
    return;
  }
  if (command === "handoff") { handoff(job); return; }
  if (command === "complete") {
    const commit = job.worktree?.handedOff ? handoffCommit(job) : cleanCommit(job);
    requireCondition(job.pullRequest, "No PR.");
    const pullRequest = readPullRequest(job.pullRequest);
    verifyPullRequest(job, pullRequest, commit);
    console.log(store.save(complete(job, commit, pullRequest.state === "MERGED" && pullRequest.mergedBy?.login === owner)));
    return;
  }
  throw new Error("Unknown command. See factory/README.md.");
}

function projectNumber(): number {
  const path = join(root, ".portal-factory/project.json");
  const configured: unknown = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : null;
  const saved = typeof configured === "object" && configured !== null && "number" in configured ? configured.number : undefined;
  const number = Number(process.env.PORTAL_PROJECT_NUMBER ?? saved);
  requireCondition(Number.isSafeInteger(number) && number > 0, "Run project-init or set PORTAL_PROJECT_NUMBER.");
  return number;
}

try {
  verifyPrimary();
  const [command = "status", ...argumentsList] = process.argv.slice(2);
  store.withLock(() => {
    const updatesProject = ["start", "spec", "worktree", "validate", "review", "review-batch", "prepare", "ready", "handoff", "restore-worktree", "pause", "resume", "complete", "cleanup"].includes(command);
    if (updatesProject) projectNumber();
    const previous = store.read();
    try {
      execute(command, argumentsList);
    } catch (error) {
      const current = store.read();
      if (updatesProject && current && JSON.stringify(current) !== JSON.stringify(previous)) {
        try { syncProject(githubJson, projectNumber(), current); }
        catch (syncError) { console.error("Project sync failed; run sync after resolving: " + String(syncError)); }
      }
      throw error;
    }
    const current = store.read();
    if (updatesProject && current) syncProject(githubJson, projectNumber(), current);
  });
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
