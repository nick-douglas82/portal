import { createHash } from "node:crypto";
import { complete, handoffCommit, requireCondition, type Approval, type Job } from "./workflow.ts";

export const repository = "nick-douglas82/portal";
export const owner = "nick-douglas82";
export const baseBranch = "main";

export function verifyGithubAccess(github: (argumentsList: string[]) => string): void {
  let login: string;
  try {
    login = github(["api", "--hostname", "github.com", "user", "--jq", ".login"]).trim();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error("GitHub API identity could not be verified in this execution context. "
      + "Check network and credential access using the supported approval mechanism before changing authentication. "
      + "Original error: " + message);
  }
  requireCondition(login === owner, "GitHub API identity does not match the Portal owner (" + owner + ").");
}

export type Issue = { number: number; title: string; body: string; state: string };
export type IssueComment = { id: number; body: string; user: { login: string }; author_association: string; created_at: string; updated_at: string };
export type PullRequest = {
  number: number; state: string; headRefName: string; headRefOid: string;
  baseRefName: string; isCrossRepository: boolean; isDraft: boolean;
  mergedBy: { login: string } | null; url: string;
};

export function specificationRevision(issue: Issue): string {
  requireCondition(typeof issue.title === "string" && typeof issue.body === "string" && issue.body.trim(), "Issue specification is empty.");
  return createHash("sha256").update(JSON.stringify([issue.number, issue.title, issue.body])).digest("hex");
}

export function approvalText(revision: string): string { return "approve " + revision; }

export function findApproval(job: Job, comments: IssueComment[]): Approval | null {
  if (!job.revision || !job.approvalRequestedAt) return null;
  const requestedAt = Date.parse(job.approvalRequestedAt);
  if (!Number.isFinite(requestedAt)) return null;
  const comment = comments.find(comment => comment.user?.login === owner
    && comment.author_association === "OWNER"
    && comment.body === approvalText(job.revision!)
    && Date.parse(comment.created_at) > requestedAt
    && comment.created_at === comment.updated_at
    && (!job.approval || comment.id === job.approval.commentId));
  return comment ? { revision: job.revision, commentId: comment.id, author: owner } : null;
}

export function verifyPullRequest(job: Job, pullRequest: PullRequest, commit: string): void {
  requireCondition(job.worktree && pullRequest.headRefName === job.worktree.branch
    && pullRequest.headRefOid === commit && pullRequest.baseRefName === baseBranch
    && pullRequest.isCrossRepository === false
    && (job.pullRequest === null || pullRequest.number === job.pullRequest), "Pull request does not match the issue worktree and commit.");
}


export function reconcileMergedPullRequest(job: Job, pullRequest: PullRequest): Job {
  requireCondition(job.pullRequest === pullRequest.number && job.validation?.verdict === "pass" && job.ready, "The merged PR lacks recorded ready evidence.");
  requireCondition(pullRequest.state === "MERGED" && pullRequest.mergedBy?.login === owner, "Human merge not verified.");
  verifyPullRequest(job, pullRequest, job.validation.commit);
  if (job.stage === "completed") return job;
  // A verified human merge of the exact reviewed commit is terminal, even if the local job was paused.
  const unpaused = { ...job, paused: false };
  return complete(unpaused, handoffCommit(unpaused), true);
}
