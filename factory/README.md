# Portal Factory

A lightweight Codex-driven software factory inspired by [ZazenCodes V2](https://github.com/zazencodes/zazencodes-season-3/tree/main/src/software-factory-claude-code-v2). GitHub Issues, Project #4, normal Git branches and PRs hold the state. Native Codex specialists do the work; the orchestrator coordinates the stages and the final readiness decision.

From the normal Portal checkout, ask Codex: **Use Portal Factory to implement [requirement].** Approve the exact specification when asked, then test and merge the ready PR. No separate CLI completion or cleanup step. Subsequent requests reconcile GitHub automatically.

| Stage | Responsibility |
| --- | --- |
| Intake/specification | Orchestrator for QUICK; specifier for STANDARD/DEEP; exact human issue approval |
| Build | Direct for QUICK; dedicated builder for STANDARD/DEEP, normal Git branch, focused tests |
| Gate | Draft PR, existing scope-aware GitHub Actions validation |
| Review | Independent general reviewer (includes Ponytail); interface and security specialists as routed |
| Remediation | Builder fixes findings, new commit, fresh gate and independent review; maximum two fix rounds |
| Ready | Orchestrator verifies exact approval, head, checks and reviews; human merges |

QUICK covers small low-risk changes with only the general reviewer unless meaningful accessibility/interaction risk or security surfaces require additional review. STANDARD covers ordinary features and architecture; DEEP covers sensitive/cross-cutting changes with a security specialist. Run static review while CI runs; both must pass. At most two reviewers at once; close finished agents and preserve evidence on the PR. No independent review by the builder. If a thread cannot be opened, preserve the draft and resume only missing work in a fresh conversation.

Unlike V2, this adaptation runs one feature at a time in the normal checkout rather than concurrent feature worktrees, uses GitHub as its status display, retains explicit specification and merge approval, and never auto-merges. It is intentionally not an unattended background service. Custom roles inherit session permissions; role restrictions and the readiness decision are instructions, not a separate security boundary. Existing CI is deterministic.

## Development and CI

- Root `make up` uses Sail for the Laravel API and Docker Compose for the React frontend. Preserve the existing local environment and data. For dependencies or dev configuration changes verify actual normal Docker startup before readiness.
- The existing required **Portal Factory / validate** check is unchanged in name. It runs the standalone stateless `factory/checks.ts` against the exact committed snapshot, isolated from the normal database and env files. Factory tests/typecheck, relevant Pint/PHPUnit, OpenAPI and generated type checks, frontend lint/formatting/tests/build remain in place. Development-only seeders/factories/PHP tests use backend-only checks; unknown paths fall back to full application validation. Changes to CI validation itself exercise both apps.
- For CI reproduction from the repository root: `bun factory/checks.ts BASE_SHA HEAD_SHA` using exact commits (normally the merge base with origin/main and branch HEAD). For validator development: `cd factory && bun install --frozen-lockfile && bun run validate`. Not required on every task before CI.
- GitHub authentication and Project access can be reused. No new setup, background worker, local state files, dashboard or Project initialization command. Keep the existing main protection rules if configured. Shared owner credentials and Codex instructions cannot enforce independent reviewer or human identity cryptographically.

## One-time migration from the old factory

Merge the simplification PR first. Use the current instructions from main. Do not delete existing `.portal-factory/` history, alter the active PR or create a replacement issue; old state remains ignored and can be consulted read-only if needed.

If a previous issue is still in progress (for example issue #27 / PR #28), resume that exact GitHub issue and its existing branch, preserving its approval and commits. Inspect live PR state, `git worktree list --porcelain`, current branch, dirty/untracked files and exact local/remote commit IDs. If a legacy issue branch is checked out in an old worktree, only remove the worktree once its branch ref preserves all commits and it is safe and clean; use ordinary non-forced `git worktree remove PATH` followed by `git worktree prune`. Leave any dirty/ignored files that prevent safe removal intact and resolve them explicitly. Never delete or reset a branch or checkout. Then switch the clean primary checkout to that branch, verifying the same commit, and merge updated main into it if needed using normal Git (no force/rebase). If the branch is already in the primary checkout, just resume it. If an old PR is merged, do not resurrect it; clean only a verified clean legacy worktree if one remains.

Use the live issue/PR and actual evidence to continue only missing steps. Do not reimplement or repeat passing evidence for an unchanged commit. If main is incorporated or code changes, review and validate the resulting commit appropriately. Leave the old local state files alone; they no longer control intake. No automatic deletion of legacy worktrees, credentials, data or history occurs when this PR is merged.

