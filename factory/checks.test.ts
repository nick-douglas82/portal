import { afterEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { jsonFingerprint, validateEditorSettings } from "./checks.ts";

describe("OpenAPI contract comparison", () => {
  const directories: string[] = [];

  afterEach(() => {
    for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true });
  });

  function writeContract(value: string): string {
    const directory = mkdtempSync(join(tmpdir(), "portal-contract-test-"));
    directories.push(directory);
    const path = join(directory, "openapi.json");
    writeFileSync(path, value);
    return path;
  }

  test("ignores formatting and object key order", () => {
    const first = writeContract('{"openapi":"3.1.2","paths":{"/user":{"get":{"tags":["User","Auth"]}}}}');
    const second = writeContract(`{
      "paths": {"/user": {"get": {"tags": ["User", "Auth"]}}},
      "openapi": "3.1.2"
    }`);
    expect(jsonFingerprint(first)).toBe(jsonFingerprint(second));
  });

  test("preserves array order and detects contract changes", () => {
    const first = writeContract('{"tags":["User","Auth"]}');
    const reordered = writeContract('{"tags":["Auth","User"]}');
    const changed = writeContract('{"tags":["User","Admin"]}');
    expect(jsonFingerprint(first)).not.toBe(jsonFingerprint(reordered));
    expect(jsonFingerprint(first)).not.toBe(jsonFingerprint(changed));
  });
});

test("tracked VS Code settings must be a valid JSON object", () => {
  const directory = mkdtempSync(join(tmpdir(), "portal-editor-test-"));
  const path = join(directory, "settings.json");
  try {
    writeFileSync(path, '{"[php]":{"editor.tabSize":4}}');
    expect(() => validateEditorSettings(path)).not.toThrow();
    for (const invalid of ["{", "[]", "null", "4"]) {
      writeFileSync(path, invalid);
      expect(() => validateEditorSettings(path)).toThrow();
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
