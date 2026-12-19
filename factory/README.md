# Portal Factory — phase 1

Local development tooling for the Portal monorepo. GitHub Issues hold requirements and specifications; local state tracks execution. This is a deliberately small foundation, not a standalone agent runtime.

## Prerequisites

From the primary Portal checkout, verify Git, Bun (CI uses 1.3.5), Codex, and GitHub CLI authenticated as the repository owner. Install the existing Ponytail review skill; the CLI checks standard local skill locations or the explicit `PORTAL_PONYTAIL_SKILL` environment variable pointing to its SKILL.md. The skill must be invoked by an independent reviewer, not merely present on disk.

Install development-only tooling:

```sh
cd factory
bun install --no-save
bun run validate
cd ..
```

The factory has no runtime package dependencies. TypeScript and Bun types are pinned development dependencies; a lockfile is not yet committed. Use the same validation command locally and in CI. Do not commit generated local state or secrets.

## Workflow

Run the following commands from the primary Portal checkout, not the issue worktree.

| Command | Purpose |
| --- | --- |
| `bun factory/cli.ts status` | Inspect persisted job and required review roles. |
| `bun factory/cli.ts start ISSUE STANDARD` | Reserve an open issue; QUICK and DEEP are also accepted. |
| `bun factory/cli.ts spec` | Hash the current issue title/body and publish the exact approval comment. |
| `bun factory/cli.ts worktree` | Verify human approval and create the isolated issue branch/worktree. |
| `bun factory/cli.ts validate` | Run tests and type checking in the committed issue worktree. |
| `bun factory/cli.ts review ROLE pass "Evidence summary"` | Record a real independent reviewer verdict; use fail for a blocking finding. |
| `bun factory/cli.ts prepare` | Push without force and create or update a draft PR after gates pass. |
| `bun factory/cli.ts ready` | Verify GitHub Actions and mark the draft ready for human review. |
| `bun factory/cli.ts pause` | Pause local progress. |
| `bun factory/cli.ts resume` | Reconcile local state against GitHub and resume. |
| `bun factory/cli.ts complete` | Verify the owner merged the exact reviewed PR. |
| `bun factory/cli.ts cleanup` | Remove the verified merged worktree without force. |

The user posts the exact `approve REVISION` comment on GitHub themselves. The revision binds the issue number, title and full body. Edits invalidate approval. Edited approval comments are rejected. If an approval disappears, request a fresh one. GitHub author identity is not proof of human presence when agents share the owner's credentials; the skill prohibits agents posting approval or merging, and branch protection and separate credentials are follow-up work.

One issue at a time; worktrees live beside the primary checkout in `portal-worktrees/issue-NUMBER`. The factory never copies environment files, runs application migrations, or removes unmerged worktrees. It persists state under the primary checkout's ignored `.portal-factory/` directory, using an exclusive directory lock and atomic replacement. If interrupted while holding the lock, verify no factory process is running before manually removing only the stale lock directory. If interrupted during GitHub or Git side effects, inspect the existing branch, worktree and PR before retrying. Do not fabricate or edit approval/evidence to recover. An orphaned worktree or conflicting PR blocks execution; manual inspection is required.

Three remediation attempts are allowed after the initial failure; a fourth failed validation/review blocks the job. The user must investigate and approve a materially revised specification before the workflow can continue. A new specification resets evidence and remediation count. No automatic retries or background agents are launched by the CLI.

## Disposable smoke test

Use a separate disposable clone as the primary checkout for this smoke test, so an intentionally unmerged job cannot occupy your real workspace's single active-job slot. After the foundation is available in that clone:

1. Create a disposable GitHub issue for a small factory-only change. Run start and spec. Confirm worktree creation fails without approval. Post the exact approval comment yourself.
2. Run worktree. Verify the primary checkout is untouched. In the returned worktree, make the approved factory-only change, install dev tooling with `cd factory && bun install --no-save`, and commit the change.
3. From the primary checkout, run validate. Pause and resume; confirm the state survives. Use a fresh independent Codex reviewer for each required role and record actual findings. Deliberately test a failed review on a disposable run and confirm that validation and all reviews must be repeated.
4. Run prepare and confirm the PR is draft and references the issue. Wait for the Portal Factory Actions workflow, then run ready. Confirm the CLI does not merge or deploy. Leave the PR unmerged for human review. Close the disposable PR/issue manually when finished; preserve its worktree until safely reconciled.

## Deliberate limitations

- Only factory-only changes are supported by the validation gate. Application changes fail closed until app validation, isolated databases and CI are implemented. The existing API uses PHPUnit, Pint and Scramble; the frontend uses Oxlint, Prettier, TypeScript/build and OpenAPI generation. Larastan and a frontend test runner are not yet installed on the inspected base.
- The skill guides native Codex agent invocation. This increment does not include custom specialist agent configurations, automatic agent spawning, GitHub Projects synchronization, or a dashboard.
- Review evidence is an explicit attestation from the orchestrator; the CLI cannot prove an independent agent actually performed a review. GitHub branch protection is not configured by this branch.
- GitHub remains the authoritative specification; the CLI does not automatically publish every local state transition. It publishes approval requests and PR evidence. Local state is not a tamper-resistant audit log.
- There is no unattended execution. Closing Codex pauses orchestration; the CLI commands are synchronous. Resume checks the current issue revision, approval and worktree commit. Changes on GitHub while the factory is not running are not detected until the next command.
- A blocked or abandoned job requires human recovery. No force removal, automatic merge or deployment is provided.
