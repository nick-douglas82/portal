# Portal workspace

Portal is a Laravel API and React frontend monorepo. Read the applicable nested AGENTS.md before changing code. Use relevant skills and inspect existing conventions and installed package versions first.

## Engineering
- Keep changes small, standard and limited to the approved requirement. Reuse existing code before introducing abstractions. No new dependencies, architectural changes or unrelated refactoring without Nick's approval.
- Use descriptive names, explicit types and professional comments only where the code cannot explain itself. Prefer simple, maintainable solutions over clever shortcuts.
- Laravel owns API contracts, validation and authorization. Keep the OpenAPI snapshot and generated frontend types synchronized; never manually edit generated output.
- Preserve the existing Makefile, Sail, frontend Docker Compose, hot reload, environment files, ports, database and volumes. Use the normal checkout; never reset development data or introduce an alternative setup.

## Workflow
- Follow the `portal-factory` skill and `factory/README.md`: GitHub is the source of truth; obtain human specification approval, use a normal feature branch, push a draft PR, verify CI and obtain the required review.
- Select the lowest appropriate QUICK/STANDARD/DEEP mode. QUICK is direct and focused; use a dedicated builder for STANDARD/DEEP. Apply Ponytail through the factory review. Avoid duplicate checks, speculative agents and unrelated audits.
- Reconcile current GitHub state before resuming; never create worktrees or local job state. Do not stop at an unpushed commit unless genuinely blocked.
- Test affected behavior and verify actual startup after development configuration/dependency changes. Record real results for the current commit; never fabricate verification.
- Never approve on Nick's behalf, merge, deploy, force-push or overwrite local work.
