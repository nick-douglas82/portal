# Portal frontend

- Use the official shadcn/ui registry components and their default styles. Compose them; do not recreate or restyle them. In particular, rendering a table means importing the shadcn Table primitives, not styling raw table elements.
- No handwritten CSS, custom selectors, global overrides or style sheets. Keep src/index.css limited to the standard shadcn/Tailwind setup and generated theme. Use Tailwind utilities for layout only where needed; leave visual design to Nick.
- Preserve the existing Docker development workflow and hot reload. Do not mount another checkout, replace the local database, or require alternate startup commands.
- Review these constraints before pushing, alongside focused tests. Do not claim a visual or live-HMR check passed without observing it.
