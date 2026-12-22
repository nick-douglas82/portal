---
name: portal-factory
description: Deliver approved Portal changes using GitHub Issues, ordinary Git branches, focused validation, one independent review and human merge.
---

# Portal development workflow

Work in Nick's normal Portal checkout. GitHub Issues and pull requests are the source of truth; there is no local job engine, dashboard or worktree workflow. Follow the nearest AGENTS.md and applicable skills, inspect existing implementation and keep changes small.

## 1. Intake and approval

- Read the current branch and working tree, and use live GitHub issue/PR state to identify existing work. Resume the requested issue or PR rather than duplicating it. A merged PR is finished; stale local history is not a blocker. An unrelated open PR does not prevent a new clean feature branch.
- Use QUICK for small low-risk fixes and tooling, STANDARD for normal features, DEEP for security-sensitive, data-destructive or cross-cutting changes. Select the least expensive appropriate mode.
- Create or reuse an issue in `nick-douglas82/portal` with concise scope, exclusions, acceptance criteria and relevant checks. Avoid unnecessary planning agents or detailed implementation essays.
- Preserve the exact human approval gate. Calculate the specification revision from the issue number, title and body (same digest as the old factory), for example with `gh issue view ISSUE --repo nick-douglas82/portal --json number,title,body | bun -e 'import { createHash } from "node:crypto"; const issue = JSON.parse(await Bun.stdin.text()); console.log(createHash("sha256").update(JSON.stringify([issue.number, issue.title, issue.body])).digest("hex"))'` (replace ISSUE with the number). Post the request for the exact `approve REVISION` comment and stop for Nick.
- Before implementation, re-read the issue and its paginated GitHub comments. Require an exact, unedited owner comment from `nick-douglas82` after the approval request for the current revision. Never post approval yourself. For work already approved by the legacy workflow, verify the existing approval against its existing revision; no redundant approval. If scope materially changes, obtain a new approval.
- Keep the existing Portal Factory GitHub Project #4 in sync using its native automation or the GitHub CLI where needed (Todo before approval, In Progress during work, Done after verified merge). Project metadata is not a second job gate; do not make duplicate items, and report a genuine Project API failure without repeating completed development.

## 2. Implement in the normal checkout

- Require a clean checkout before switching branches. Never stash, discard, reset, overwrite ignored files or otherwise hide Nick's changes. Fetch origin/main, fast-forward a clean local main, and create an ordinary `issue/NUMBER-short-description` branch from current main. Reuse an existing issue branch (including legacy `factory/issue-NUMBER`) when resuming; never force-push or rewrite its history.
- No new Git worktrees. Make focused changes in the normal checkout, including tests. Establish the backend contract first when both apps change. Use existing conventions and dependencies; do not introduce unnecessary abstractions or widen scope.
- For legacy work only, see the one-time migration in `factory/README.md`. Do not delete old state or unpushed work to unblock intake.

## 3. Validate and review

- Run relevant focused local checks using the existing project commands and test environment. QUICK needs the affected checks only; use broader regression checks for STANDARD and targeted negative cases for DEEP. The existing required GitHub Actions validation runs comprehensive scope-appropriate checks after push. Do not separately rerun the entire CI suite locally by default. Use `bun factory/checks.ts BASE HEAD` from the root only when reproducing CI or when useful; it validates a committed snapshot in a disposable directory. Unknown changed paths trigger full validation, not a workflow block.
- Inspect the root Makefile, both Compose files and existing environment conventions before dependency, configuration or infrastructure changes. Normal development is Laravel Sail for the API, Docker Compose for the frontend, and `make up` from the Portal root. Preserve existing .env, data, ports, services and volumes. No alternate server, worktree mount, host/container dependency mix-up, fresh migration, reseed or destructive database operation. When dependencies, build configuration, Docker or startup behavior change, verify the actual normal Docker startup and relevant HTTP/UI behavior before marking ready; do not claim readiness based only on isolated builds. If actual local startup cannot be verified, keep the PR draft and explain the precise blocker. Run only authorized non-destructive migrations where required.
- Commit the intended changes. Use one fresh independent native `portal-reviewer` for the exact commit, not a planning agent or a separate agent for each review lens. Give it the issue, diff, relevant test evidence, review mode and installed Ponytail skill. QUICK is a brief correctness, security, regression and simplicity check; STANDARD also examines affected design and UX; DEEP examines relevant trust boundaries, failure cases and cross-cutting risks. Review only applicable concerns and never ask it to repeat passing builds. The implementer cannot independently approve their own work.
- Locate and read the actual installed Ponytail skill (available skill registry, `PORTAL_PONYTAIL_SKILL`, project/user skill directories, or `~/.codex/plugins/cache`); pass its verified path to the reviewer. Do not substitute generic advice or fabricate a review. Reclaim completed threads once if capacity is exhausted; retry once, then pause immediately with the exact remaining review. Close the reviewer after capturing its verdict. Fix real blocking findings, commit and review the changed commit; avoid speculative refinements and repeated passing work.

## 4. Push, PR and hand back

- Recheck the approved specification. Push the issue branch to origin and create/update its GitHub PR targeting main, with `Closes #NUMBER`, current exact commit, actual checks, review verdict and any remaining blockers. The approved task authorizes this ordinary push/PR action; no separate conversational permission round is needed. Respect actual tool/sandbox approval requests. Do not ask for approval to push merely because it is an external action.
- Set draft status if validation, independent review or required Docker compatibility is outstanding. Wait for the required exact-head GitHub Actions check, then mark the PR ready only when all required checks and actual review pass. Keep a ready branch checked out in Nick's normal directory for testing, with its normal upstream. Never remount Docker to an alternate checkout. Don't call a local commit finished before push and PR.
- Stop for Nick's human merge; never merge, deploy, force-push or delete branches on his behalf. For feedback, update the same branch and PR, not another issue or worktree. On the next task, consult live GitHub state and recognize a verified merged PR automatically. Do not require a separate completion/cleanup command.

## Recovery

If GitHub access fails in a restricted context, retry the exact read-only API probe through the session's supported narrowly scoped permission mechanism. Do not equate DNS or sandbox failures with invalid credentials; only request reauthentication for verified authentication errors in an authorized context. Respect denied permissions and never disable sandboxing or print credentials. Before retrying a mutation, check current GitHub and Git state to avoid duplicate issues, pushes or PRs. Resume only missing work.

Report actual evidence and blockers, not guarantees. GitHub project/PR state, normal Git commits and the PR evidence replace local workflow bookkeeping. Shared owner credentials and instruction-only reviewers are not enforceable authorization boundaries; human approval and merge remain mandatory.
