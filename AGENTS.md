# Portal workspace

Portal is a monorepo containing `portal-api/` and `portal-frontend/`. Read the nearest AGENTS.md, activate relevant skills and inspect existing code/config before changing it.

Use the `portal-factory` skill for development: GitHub issue and exact human specification approval, ordinary feature branch in Nick's normal checkout, direct QUICK implementation or dedicated builder for STANDARD/DEEP, focused tests, draft PR and CI gate, risk-routed independent reviewers including Ponytail, remediation, human merge. GitHub is the source of truth. No new worktrees or local job state. Do not stop at an unpushed commit; ordinary push and PR creation are authorized within the approved issue, subject to execution permissions. Never approve on Nick's behalf, merge, deploy, force-push or overwrite local work.

Prefer standard framework conventions, minimal scope and focused regression tests; no unnecessary dependencies or abstractions. Preserve the existing Makefile, Sail, frontend Docker Compose, environment files, ports, database and volumes. Verify actual startup when dependencies or dev configuration change; normal UI testing uses the primary checkout only. Never reset development data or invent passing evidence.

See `factory/README.md` for usage, existing CI and one-time legacy migration.
