# React + TypeScript + Vite

## API contract workflow

`src/api/openapi.json` is the checked-in OpenAPI contract snapshot exported by
the Laravel API. Generate types with:

```bash
bun run generate:api
```

The generated `src/api/generated` directory is types-only and must not be
edited manually. It contains no Axios client, SDK, request functions, or
TanStack Query hooks. HTTP requests use the Axios instance in
`src/api/http.ts`, and server state belongs in TanStack Query.

When the API changes, export the contract from the API repository, replace
`src/api/openapi.json` with that export, then run `bun run generate:api` and
`bun run build` in this repository. The generator reads only the checked-in
snapshot and never contacts the API server.

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
