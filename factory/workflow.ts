import type { Scope } from "./scope.ts";

export const stages = [
  "clarification", "awaiting-spec-approval", "implementation", "validation",
  "review", "remediation", "awaiting-merge-approval", "completed",
] as const;

export type Stage = typeof stages[number];
export type Mode = "QUICK" | "STANDARD" | "DEEP";
export type Role = "code-quality" | "security" | "testing" | "ponytail" | "architecture" | "ui-ux";
export type Verdict = "pass" | "fail";
export type Evidence = { commit: string; verdict: Verdict; summary: string; recordedAt: string };
export type Approval = { revision: string; commentId: number; author: string };
export type Worktree = { path: string; branch: string; base: string; handedOff?: boolean };
export type Job = {
  version: 1;
  issue: number;
  mode: Mode;
  stage: Stage;
  revision: string | null;
  approvalRequestedAt: string | null;
  approval: Approval | null;
  worktree: Worktree | null;
  scope?: Scope;
  validation: Evidence | null;
  reviews: Partial<Record<Role, Evidence>>;
  remediationAttempts: number;
  blocked: string | null;
  paused: boolean;
  pullRequest: number | null;
  ready: boolean;
  updatedAt: string;
};

export const maximumRemediationAttempts = 3;

export function requireCondition(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export function requiredRoles(mode: Mode, scope: Scope = "factory"): Role[] {
  const roles: Role[] = ["code-quality", "security", "testing", "ponytail"];
  if (mode !== "QUICK" || scope === "full-stack") roles.push("architecture");
  if (scope === "frontend" || scope === "full-stack") roles.push("ui-ux");
  return roles;
}

export function createJob(issue: number, mode: Mode, now: string): Job {
  requireCondition(Number.isSafeInteger(issue) && issue > 0, "Invalid issue number.");
  requireCondition(["QUICK", "STANDARD", "DEEP"].includes(mode), "Invalid review mode.");
  return {
    version: 1, issue, mode, stage: "clarification", revision: null, approvalRequestedAt: null,
    approval: null, worktree: null, validation: null, reviews: {},
    remediationAttempts: 0, blocked: null, paused: false,
    pullRequest: null, ready: false, updatedAt: now,
  };
}

export function requireActive(job: Job): void {
  requireCondition(job.stage !== "completed", "Job is completed.");
  requireCondition(!job.paused, "Job is paused. Resume it first.");
  requireCondition(!job.blocked, job.blocked ?? "Job is blocked.");
}

export function requireApproval(job: Job): void {
  requireCondition(job.revision && job.approval?.revision === job.revision, "Current specification is not approved.");
}

export function specify(job: Job, revision: string, requestedAt = new Date().toISOString()): Job {
  requireCondition(job.stage !== "completed", "Job is completed.");
  requireCondition(!job.paused, "Resume the job first.");
  requireCondition(/^[a-f0-9]{64}$/.test(revision), "Invalid specification revision.");
  if (job.revision === revision) return job;
  return {
    ...job, stage: "awaiting-spec-approval", revision, approvalRequestedAt: requestedAt, approval: null,
    scope: undefined, validation: null, reviews: {}, ready: false, blocked: null,
    remediationAttempts: 0,
  };
}

export function approve(job: Job, approval: Approval): Job {
  requireActive(job);
  requireCondition(job.stage === "awaiting-spec-approval", "Not awaiting specification approval.");
  requireCondition(job.revision === approval.revision && approval.commentId > 0 && approval.author.length > 0, "Approval does not match the specification.");
  return { ...job, approval, stage: "implementation" };
}

export function resetApproval(job: Job, requestedAt: string): Job {
  requireCondition(job.stage !== "completed", "Job is completed.");
  return {
    ...job, stage: "awaiting-spec-approval", approval: null, approvalRequestedAt: requestedAt,
    scope: undefined, validation: null, reviews: {}, remediationAttempts: 0, blocked: null, ready: false,
  };
}

export function attachWorktree(job: Job, worktree: Worktree): Job {
  requireActive(job);
  requireApproval(job);
  requireCondition(job.stage === "implementation" && !job.worktree, "Cannot attach a worktree.");
  return { ...job, worktree };
}

export function invalidateEvidence(job: Job): Job {
  return { ...job, stage: "implementation", scope: undefined, validation: null, reviews: {}, ready: false };
}

export function beginValidation(job: Job, scope: Scope = "factory"): Job {
  requireActive(job);
  requireApproval(job);
  requireCondition(job.worktree && !job.worktree.handedOff, "Restore the isolated issue worktree before validation.");
  requireCondition(["implementation", "validation", "remediation", "review", "awaiting-merge-approval"].includes(job.stage), "Cannot validate in this stage.");
  return { ...job, stage: "validation", scope, validation: null, reviews: {}, ready: false };
}

function fail(job: Job, reason: string): Job {
  const exhausted = job.remediationAttempts >= maximumRemediationAttempts;
  return {
    ...job, stage: "remediation", ready: false,
    remediationAttempts: exhausted ? job.remediationAttempts : job.remediationAttempts + 1,
    blocked: exhausted ? "Remediation limit reached: " + reason : null,
  };
}

export function recordValidation(job: Job, evidence: Evidence): Job {
  requireActive(job);
  requireApproval(job);
  requireCondition(job.stage === "validation", "Validation was not started.");
  const next = { ...job, validation: evidence, reviews: {} };
  return evidence.verdict === "pass" ? { ...next, stage: "review" } : fail(next, evidence.summary);
}

export function recordReview(job: Job, role: Role, evidence: Evidence): Job {
  requireActive(job);
  requireApproval(job);
  requireCondition(job.stage === "review", "Not in review.");
  requireCondition(requiredRoles(job.mode, job.scope).includes(role), "Reviewer is not required for this job.");
  requireCondition(job.validation?.verdict === "pass" && job.validation.commit === evidence.commit, "Review must match the validated commit.");
  const next = { ...job, reviews: { ...job.reviews, [role]: evidence } };
  return evidence.verdict === "pass" ? next : fail(next, evidence.summary);
}

export function requirePassingEvidence(job: Job, commit: string): void {
  requireActive(job);
  requireApproval(job);
  requireCondition(job.stage === "review" || job.stage === "awaiting-merge-approval", "Job is not ready for PR preparation.");
  requireCondition(job.validation?.verdict === "pass" && job.validation.commit === commit, "Validation is missing or stale.");
  for (const role of requiredRoles(job.mode, job.scope)) {
    const evidence = job.reviews[role];
    requireCondition(evidence?.verdict === "pass" && evidence.commit === commit, "Missing or stale review: " + role);
  }
}

export function attachPullRequest(job: Job, number: number, commit: string): Job {
  requirePassingEvidence(job, commit);
  requireCondition(Number.isSafeInteger(number) && number > 0, "Invalid pull request number.");
  requireCondition(job.pullRequest === null || job.pullRequest === number, "Unexpected pull request.");
  return { ...job, pullRequest: number, stage: "awaiting-merge-approval", ready: false };
}

export function markReady(job: Job, commit: string, checksPassed: boolean): Job {
  requirePassingEvidence(job, commit);
  requireCondition(job.stage === "awaiting-merge-approval" && job.pullRequest && checksPassed, "PR or GitHub Actions checks are not ready.");
  return { ...job, ready: true };
}

export function preparedCommit(job: Job): string {
  requireCondition(job.stage === "awaiting-merge-approval" && job.pullRequest && job.worktree && job.validation,
    "A reviewed, pushed PR is required before worktree release.");
  requirePassingEvidence(job, job.validation.commit);
  return job.validation.commit;
}

export function handoffCommit(job: Job): string {
  requireCondition(job.ready, "Passing GitHub Actions is required before UI handoff.");
  return preparedCommit(job);
}

export function complete(job: Job, commit: string, mergedByOwner: boolean): Job {
  requirePassingEvidence(job, commit);
  requireCondition(job.stage === "awaiting-merge-approval" && job.ready && job.pullRequest && mergedByOwner, "Verified human merge is required.");
  return { ...job, stage: "completed" };
}
