import { expect, test } from "bun:test";
import { classifyPaths, isDevelopmentOnlyBackendChange } from "./scope.ts";

test("classifies all supported change scopes", () => {
  expect(classifyPaths([".codex/agents/backend.toml"])).toBe("factory");
  expect(classifyPaths([".codex/config.toml"])).toBe("factory");
  expect(classifyPaths([".vscode/settings.json"])).toBe("factory");
  expect(classifyPaths([".vscode/settings.json", "portal-api/routes/api.php"])).toBe("backend");
  expect(classifyPaths(["portal-api/routes/api.php"])).toBe("backend");
  expect(classifyPaths(["portal-frontend/src/main.tsx"])).toBe("frontend");
  expect(classifyPaths(["portal-api/routes/api.php", "portal-frontend/src/main.tsx"])).toBe("full-stack");
});

test("rejects empty and unclassified changes", () => {
  expect(() => classifyPaths([])).toThrow();
  expect(() => classifyPaths(["unknown.sh"])).toThrow();
  expect(() => classifyPaths([".vscode/unknown.sh"])).toThrow();
});

test("development-only backend changes exclude runtime, contracts, tooling and mixed scopes", () => {
  const seeder = "portal-api/database/seeders/ClientSeeder.php";
  expect(isDevelopmentOnlyBackendChange([seeder, "portal-api/tests/Feature/ClientSeederTest.php", "portal-api/database/factories/ClientFactory.php"])).toBe(true);
  for (const path of ["portal-api/app/Models/Client.php", "portal-api/routes/api.php", "portal-api/database/migrations/2026_create_clients.php", "portal-api/contract/openapi.json", "portal-api/composer.lock", "portal-api/tests/fixture.json", "portal-frontend/src/main.tsx", "factory/checks.ts"]) {
    expect(isDevelopmentOnlyBackendChange([seeder, path])).toBe(false);
  }
  expect(isDevelopmentOnlyBackendChange([])).toBe(false);
});
