# Portal frontend

Follow the root AGENTS.md. Use the existing React, TypeScript, Vite, Tailwind, shadcn, TanStack and Axios conventions.

## UI — non-negotiable
- Install official shadcn/ui components using the registry and the project's `components.json`. Do not handwrite substitutes or copy an arbitrary older implementation.
- Keep `src/components/ui/` primitives identical to the official installed registry version, except import paths and repository formatting. Never change their markup, default props, classes or behavior without Nick's explicit approval. Review any added or edited primitive against its registry source before pushing.
- Compose official components outside `components/ui/`. Use supported props and minimal Tailwind layout utilities at the usage site. Nick owns visual design; no unsolicited restyling.
- No handwritten CSS, custom selectors, global overrides, inline style workarounds or extra stylesheets. `src/index.css` is reserved for the standard shadcn/Tailwind setup and generated theme; do not edit it without explicit approval for theme/setup changes.
- Use official shadcn Table, Select, DropdownMenu and other appropriate primitives, not styled native substitutes. Preserve accessibility, keyboard interaction and responsive behavior.

## Application code
- Route-level screens belong in `src/domains/<domain>/views/`; domain-specific reusable components belong in that domain's `components/`. Reserve `src/components/` for shared components. Keep route files focused on routing and view composition.
- `src/layouts/ApplicationLayout.tsx` and `AuthLayout.tsx` own the shell, page padding, content width and main landmarks. Views render feature content only; do not duplicate page wrappers or nest `<main>` elements. Public auth routes use the pathless `_auth` layout; protected routes use the authenticated application layout.
- TypeScript: no `any`, double casts, non-null assertions or suppression directives to bypass type safety. Use generated OpenAPI types for API contracts; do not duplicate them. Keep handwritten Axios requests and TanStack Query.
- Keep components focused and composable. Separate UI from feature logic; avoid speculative abstractions, derived state and unnecessary effects or memoisation.
- TanStack Query owns server state and invalidation; TanStack Router owns validated URL state. Do not duplicate server state in local storage.
- Data tables: server-side search, filters, sorting and pagination; backend-defined metadata and actions. Feature wrappers own queries and explicitly compose independent controls. Keep the shared table domain-independent. Use stable row identities and preserve URL state.
- Default to UK locale (`en-GB`); use GBP for UK monetary values.

## Verification
- Run focused tests, format, lint and type/build checks appropriate to the change. Preserve Docker dependency isolation and verify real hot reload when affected. Do not claim browser verification without observing it.
- Treat violations of these rules as review findings, not suggestions.
