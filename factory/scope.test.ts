import { expect, test } from "bun:test";
import { classifyPaths } from "./scope.ts";

test("classifies all supported change scopes", () => {
  expect(classifyPaths([".codex/agents/backend.toml"])).toBe("factory");
  expect(classifyPaths([".codex/config.toml"])).toBe("factory");
  expect(classifyPaths(["portal-api/routes/api.php"])).toBe("backend");
  expect(classifyPaths(["portal-frontend/src/main.tsx"])).toBe("frontend");
  expect(classifyPaths(["portal-api/routes/api.php", "portal-frontend/src/main.tsx"])).toBe("full-stack");
});

test("rejects empty and unclassified changes", () => {
  expect(() => classifyPaths([])).toThrow();
  expect(() => classifyPaths(["unknown.sh"])).toThrow();
});
