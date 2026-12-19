import { createHash } from "node:crypto";
import { requireCondition, type Approval, type Job } from "./workflow.ts";

export const repository = "nick-douglas82/portal";
export const owner = "nick-douglas82";
export const baseBranch = "main";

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
  const comment = comments.find(comment => comment.user?.login === owner
    && comment.author_association === "OWNER"
    && comment.body === approvalText(job.revision!)
    && Date.parse(comment.created_at) > Math.floor(requestedAt / 1000) * 1000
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

export function isFactoryOnly(paths: string[]): boolean {
  return paths.length > 0 && paths.every(path =>
    path.startsWith("factory/") || path.startsWith(".agents/skills/portal-factory/")
    || [".gitignore", "AGENTS.md", "README.md", ".github/workflows/portal-factory.yml"].includes(path));
}
