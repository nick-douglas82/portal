# Portal workspace

Portal is a monorepo containing `portal-api/` and `portal-frontend/`. Follow the nearest AGENTS.md and activate applicable skills before editing either application.

For development requests, use the `portal-factory` skill. GitHub Issues are the source of truth. Do not begin implementation before the user approves the exact specification revision. Never approve on the user's behalf, merge, deploy, force-push, or modify the primary checkout for issue implementation.

Prefer established framework conventions and the simplest correct, secure, maintainable solution. Do not add dependencies or abstractions without justification. Developers write focused tests; independent reviewers verify the implementation. Do not suppress failures or weaken checks.

The factory is development tooling, not part of either application's runtime. See `factory/README.md` for setup, workflow and operational constraints.
