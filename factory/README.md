# Portal Factory

A local Codex-driven development factory for the Portal monorepo: GitHub Issues → approved specification → isolated implementation → deterministic validation → independent review → draft PR → human merge. No runtime changes to Portal and no external agent service.

## One-time setup

From the primary Portal checkout on your Mac:

- Use a current Codex release with native subagents, trust the repository's project configuration (grant write access only to the issue worktree if the Codex sandbox requires it), and install Bun 1.5.0, Git, GitHub CLI, PHP 8.5 with SQLite support and Composer 2. PHP and Composer are needed for backend validation; a normal Sail database is not used.
- Authenticate GitHub CLI as the repository owner, with GitHub Projects access (`gh auth refresh -h github.com -s project`).
- Run `bun factory/cli.ts project-init` once to create or reuse the Portal Factory GitHub Project and link it to the repository. An existing project can be selected with `project-init NUMBER`. It needs the default Status options Todo, In Progress and Done. The project number is saved locally; `PORTAL_PROJECT_NUMBER` can override it. Check with `bun factory/cli.ts project-check`.
- Install the existing Ponytail skill. `bun factory/cli.ts ponytail-path` locates it; set `PORTAL_PONYTAIL_SKILL` to the absolute SKILL.md path if needed.
- In repository settings, protect main with a ruleset requiring pull requests, the **Portal Factory / validate** status check, up-to-date branches, and no force pushes or deletions. Avoid an agent bypass account; use a separate human identity for merge and approval if you need an enforceable security boundary. This branch does not modify GitHub settings.
- The factory uses Bun and locked development dependencies only, with no runtime dependencies. Run `cd factory && bun install --frozen-lockfile && bun run validate` for its unit tests. Return to the repository root afterwards.

## Usage

Ask Codex from the root: **Use Portal Factory to implement [requirement].** Codex orchestrates the issue, plan, specialist developers, validation, reviewers, remediation and draft PR. The two routine human gates are exact specification approval (post the generated `approve REVISION` comment on the issue) and merging the reviewed PR. Do not use the CLI review command to invent results.

| Command (prefix with `bun factory/cli.ts`) | Purpose |
| --- | --- |
| `status` | Inspect active job; refresh GitHub when awaiting merge or finalization (`--local` for offline inspection) |
| `refresh` | Reconcile existing issue/PR with GitHub, finalize and archive a verified merge |
| `project-init [NUMBER]` | Create or select and link a GitHub Project |
| `project-check` | Verify configured GitHub Project |
| `ponytail-path` | Locate the actual installed review skill |
| `start ISSUE STANDARD` | Reconcile previous job against GitHub, then reserve an open issue (QUICK/DEEP also supported) |
| `spec` | Publish exact specification approval request |
| `worktree` | Verify approval and create issue worktree |
| `scope PATH ...` | Preflight expected changed paths locally, before implementation |
| `validate` | Run checks on an isolated committed snapshot |
| `review ROLE pass "Evidence"` | Record a real independent review |
| `review-batch ROLE pass "Evidence" ...` | Record multiple actual verdicts and sync once; any failure goes last |
| `prepare` | Push reviewed commit, verify draft PR and automatically remove the clean worktree before CI |
| `ready` | Verify Actions and mark ready for human merge |
| `handoff` | Track the reviewed PR branch in the primary checkout for UI testing after CI |
| `restore-worktree` | Return the branch to its isolated worktree if UI testing identifies fixes |
| `pause` / `resume` | Pause or reconcile and resume |
| `sync` | Reconcile GitHub Project item with local state |
| `complete` / `cleanup` | Verify human merge, then explicitly remove worktree |

The project receives Todo before approval, In Progress while working and Done after verified merge. Detailed stage and blockers remain in local state. Issue remains the authoritative specification and PR contains exact validation and review evidence.

## Manual UI testing

`prepare` automatically verifies the pushed commit and draft PR, removes only the clean issue worktree and prunes its registration before CI completes, leaving the primary checkout untouched. Local state retains the reviewed commit and worktree metadata for verified completion. When UI testing is needed, after CI passes Codex runs `bun factory/cli.ts handoff` from the primary checkout. This verifies the exact commit, refuses dirty checkouts and switches the normal checkout to the PR branch with its upstream.

Test in the existing development environment: Docker/Sail, existing PostgreSQL database and credentials, existing frontend dev server and local URLs. Keep existing environment files and data. Only apply required non-destructive migrations through Sail and install changed lockfile dependencies where needed. Do not use the isolated validator's SQLite configuration or a separate Artisan server for manual UI testing.

If CI fails or feedback requires changes, Codex uses `restore-worktree` to return the issue branch to isolated implementation and revalidate the changed commit. After human merge, `refresh` automatically finalizes the exact reviewed PR, synchronizes Done, and archives the job; new intake always runs this check. Use the current factory version. A closed issue or closed-unmerged PR alone never authorizes cleanup. No force-removal, reset or deletion of the primary checkout.

## Specialists and validation

The orchestrator plans and implements routine work directly in the issue worktree, delegating development only where useful. One independent, read-only reviewer covers all outstanding required review roles in a single session, returning separate evidence for each lens after reading the relevant specialist definitions and installed Ponytail skill. This avoids unnecessary thread exhaustion and duplicated context loading without changing required evidence or review depth. Custom agent files inherit the parent Codex sandbox and cannot enforce a separate permission boundary, so the orchestrator must set the parent permissions appropriately. The orchestrator uses native Codex delegation rather than a second agent runtime. QUICK still requires quality, security, testing and Ponytail; STANDARD/DEEP add architecture. Frontend scope requires UI/UX and full-stack scope always requires architecture. DEEP instructs reviewers to examine edge cases and cross-cutting risks.

Local and GitHub Actions validation use `factory/checks.ts`. A Git archive of the exact commit is extracted to a disposable directory. Dependencies, temporary HOME, SQLite and generated files live there rather than in the normal Portal environment. No existing application .env, credentials, cached config, Postgres, Redis or Sail volumes are imported. Application code is assumed trusted after specification approval; this is resource isolation, not a hostile-code sandbox. A fresh temp directory is removed on exit.

- Factory: Bun tests and TypeScript checking.
- Backend: Composer locked dependencies, Pint for changed PHP files, PHPUnit using SQLite, regenerate and compare Scramble contract. If every changed file is a PHP seeder, factory or test, validate factory and backend only, compare the checked-in contracts, and explicitly report contract regeneration and frontend checks as not applicable. Runtime, tooling, contract and mixed changes retain their existing checks. Each check logs elapsed time; reuse passing local evidence on the same commit.
- Frontend (and backend contract consumer): Bun locked dependencies, compare API and frontend OpenAPI snapshots, regenerate and compare types, Oxlint, Prettier for changed files, existing test script if configured, TypeScript/build. The current frontend has no test script; independent testing reviewer must block behavior changes with inadequate coverage, rather than pretending tests passed. Add approved test tooling as part of the first feature needing it.
- The tracked `.vscode/settings.json` is tooling scope, validated as a JSON object without application builds. Check expected paths with `scope` during planning. Unknown paths block until explicitly classified. Changes to the validation implementation or workflow additionally exercise both applications. Formatting is scoped to changed files (the existing main branch has unrelated Pint issues); untouched files are not rewritten. The exact same required status check runs for factory and application PRs.

## Dashboard and interrupted work

From the root run `bun factory/dashboard.ts`, then open http://127.0.0.1:4317. The dashboard reads local state only, refreshes every ten seconds and does not expose write or approval actions. GitHub links open the issue and PR.

Only one active issue; worktrees live alongside the primary checkout in `portal-worktrees/issue-NUMBER`. Execution state persists atomically under ignored `.portal-factory/`. Closing Codex pauses orchestration. Resume reconciles the issue revision, owner approval, worktree commit and PR. An edited specification invalidates prior approval; a new commit invalidates prior evidence. Three remediation attempts are allowed after the first failure. If state is locked after interruption, verify no factory process is alive before removing only the stale lock directory. Never force-remove unmerged work or fabricate evidence.

## Acceptance smoke test

After the factory is merged, on a disposable clone: configure Projects, create a tiny issue, verify worktree creation fails before approval, approve the exact revision, implement and commit, validate, pause/resume, obtain actual independent reviewer verdicts, prepare a draft, verify the issue worktree is removed immediately, then wait for CI. Mark it ready and verify handoff switches the primary checkout to the exact pushed branch without changing existing ignored environment files; test restoring the worktree if changes are needed. Verify the project and dashboard follow the workflow. Stop without merging; the owner can close the disposable PR manually. Run a real small full-stack feature after the factory is merged to verify application checks and local environment compatibility. No live workflow smoke test, Mac Ponytail invocation, branch protection or Project setup is claimed by the repository itself.

Local state and shared GitHub credentials are not a tamper-resistant audit/security boundary. Agents must never approve, merge, force-push or deploy. No unattended background execution.
