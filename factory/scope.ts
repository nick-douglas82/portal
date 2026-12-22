import { requireCondition } from "./workflow.ts";

export type Scope = "factory" | "backend" | "frontend" | "full-stack";

export function isDevelopmentOnlyBackendChange(paths: string[]): boolean {
  return paths.length > 0 && paths.every(path => /^portal-api\/(database\/(seeders|factories)|tests)\/.+\.php$/.test(path));
}

export function classifyPaths(paths: string[]): Scope {
  requireCondition(paths.length > 0, "No committed changes to validate.");
  let backend = false;
  let frontend = false;
  for (const path of paths) {
    if (path.startsWith("portal-api/")) backend = true;
    else if (path.startsWith("portal-frontend/")) frontend = true;
    else requireCondition(
      path.startsWith("factory/") || path.startsWith(".agents/skills/portal-factory/") ||
      path.startsWith(".codex/agents/") ||
      [".codex/config.toml", ".vscode/settings.json", ".gitignore", "AGENTS.md", "README.md", ".github/workflows/portal-factory.yml"].includes(path),
      "Unclassified change: " + path,
    );
  }
  return backend && frontend ? "full-stack" : backend ? "backend" : frontend ? "frontend" : "factory";
}
