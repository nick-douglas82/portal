import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { requireCondition, stages, type Job } from "./workflow.ts";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isEvidence(value: unknown): boolean {
  return isRecord(value) && typeof value.commit === "string" && /^[a-f0-9]{40}$/.test(value.commit)
    && (value.verdict === "pass" || value.verdict === "fail")
    && typeof value.summary === "string" && typeof value.recordedAt === "string";
}

export function parseJob(source: string): Job {
  const value: unknown = JSON.parse(source);
  requireCondition(isRecord(value), "Invalid job state.");
  requireCondition(value.version === 1 && typeof value.issue === "number" && Number.isSafeInteger(value.issue) && value.issue > 0
    && ["QUICK", "STANDARD", "DEEP"].some(mode => mode === value.mode)
    && stages.some(stage => stage === value.stage)
    && (value.revision === null || typeof value.revision === "string" && /^[a-f0-9]{64}$/.test(value.revision))
    && (value.approvalRequestedAt === null || typeof value.approvalRequestedAt === "string" && Number.isFinite(Date.parse(value.approvalRequestedAt)))
    && (value.approval === null || isRecord(value.approval) && typeof value.approval.revision === "string" && typeof value.approval.commentId === "number" && typeof value.approval.author === "string")
    && (value.worktree === null || isRecord(value.worktree) && typeof value.worktree.path === "string" && typeof value.worktree.branch === "string" && typeof value.worktree.base === "string" && /^[a-f0-9]{40}$/.test(value.worktree.base) && (value.worktree.handedOff === undefined || typeof value.worktree.handedOff === "boolean"))
    && (value.scope === undefined || ["factory", "backend", "frontend", "full-stack"].some(scope => scope === value.scope))
    && (value.validation === null || isEvidence(value.validation))
    && isRecord(value.reviews) && Object.entries(value.reviews).every(([role, evidence]) => ["code-quality", "security", "testing", "ponytail", "architecture", "ui-ux"].includes(role) && isEvidence(evidence))
    && typeof value.remediationAttempts === "number" && Number.isInteger(value.remediationAttempts) && value.remediationAttempts >= 0 && value.remediationAttempts <= 3
    && (value.blocked === null || typeof value.blocked === "string")
    && typeof value.paused === "boolean" && typeof value.ready === "boolean"
    && (value.pullRequest === null || typeof value.pullRequest === "number" && Number.isSafeInteger(value.pullRequest) && value.pullRequest > 0)
    && typeof value.updatedAt === "string", "Invalid job state. Do not continue.");
  return value as unknown as Job;
}

export class JobStore {
  constructor(private readonly directory: string) {}

  private get activePath(): string { return join(this.directory, "active.json"); }

  withLock<Result>(operation: () => Result): Result {
    mkdirSync(this.directory, { recursive: true, mode: 0o700 });
    const lock = join(this.directory, "lock");
    try { mkdirSync(lock, { mode: 0o700 }); }
    catch { throw new Error("Factory state is locked. Verify no process is running before manually removing a stale lock."); }
    try { return operation(); }
    finally { rmSync(lock, { recursive: true }); }
  }

  read(): Job | null {
    if (!existsSync(this.activePath)) return null;
    return parseJob(readFileSync(this.activePath, "utf8"));
  }

  save(job: Job): Job {
    const updated = { ...job, updatedAt: new Date().toISOString() };
    const temporary = join(this.directory, randomUUID() + ".tmp");
    try {
      writeFileSync(temporary, JSON.stringify(updated, null, 2) + "\n", { flag: "wx", mode: 0o600 });
      renameSync(temporary, this.activePath);
    } finally { rmSync(temporary, { force: true }); }
    return updated;
  }

  archiveCompleted(): void {
    const previous = this.read();
    requireCondition(previous && previous.stage === "completed" && previous.worktree === null, "Only completed, cleaned jobs can be archived.");
    const history = join(this.directory, "history");
    mkdirSync(history, { recursive: true, mode: 0o700 });
    const archive = join(history, previous.issue + ".json");
    requireCondition(!existsSync(archive), "History already exists for this issue.");
    renameSync(this.activePath, archive);
  }

  start(job: Job): Job {
    const previous = this.read();
    requireCondition(!previous || previous.stage === "completed" && previous.worktree === null, "An active job or uncleaned worktree already exists.");
    if (previous) this.archiveCompleted();
    return this.save(job);
  }
}
