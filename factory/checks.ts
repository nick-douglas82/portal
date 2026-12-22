import { spawnSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { classifyPaths, isDevelopmentOnlyBackendChange, type Scope } from "./scope.ts";
import { requireCondition } from "./workflow.ts";

function command(program: string, argumentsList: string[], directory: string, environment = process.env, logOutput = false): string {
  const result = spawnSync(program, argumentsList, { cwd: directory, env: environment, encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
  requireCondition(!result.error && result.status === 0,
    program + " " + argumentsList.join(" ") + " failed:\n" + (result.error?.message ?? (result.stdout + "\n" + result.stderr)).slice(-12000));
  if (logOutput && result.stderr) console.error(result.stderr);
  return result.stdout;
}

function changedPaths(directory: string, base: string, commit: string): string[] {
  requireCondition(/^[a-f0-9]{40}$/.test(base) && /^[a-f0-9]{40}$/.test(commit), "Expected exact Git commit IDs.");
  const paths = command("git", ["diff", "--no-renames", "--name-only", "-z", base, commit], directory).split("\0").filter(Boolean);
  return paths;
}

export function changedScope(directory: string, base: string, commit: string): Scope {
  return classifyPaths(changedPaths(directory, base, commit));
}

function fingerprint(directory: string): string {
  const hash = createHash("sha256");
  function visit(path: string, relative: string): void {
    const metadata = lstatSync(path);
    requireCondition(!metadata.isSymbolicLink(), "Unexpected symbolic link in generated contract.");
    if (metadata.isDirectory()) {
      for (const child of readdirSync(path).sort()) visit(join(path, child), relative + "/" + child);
    } else {
      hash.update(JSON.stringify([relative, createHash("sha256").update(readFileSync(path)).digest("hex")]));
    }
  }
  visit(directory, "");
  return hash.digest("hex");
}

function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(canonicalJson).join(",") + "]";
  if (typeof value === "object" && value !== null) {
    const record = value as Record<string, unknown>;
    return "{" + Object.keys(record).sort().map(key => JSON.stringify(key) + ":" + canonicalJson(record[key])).join(",") + "}";
  }
  return JSON.stringify(value) as string;
}

export function jsonFingerprint(path: string): string {
  const parsed: unknown = JSON.parse(readFileSync(path, "utf8"));
  return createHash("sha256").update(canonicalJson(parsed)).digest("hex");
}

export function validateEditorSettings(path: string): void {
  const settings: unknown = JSON.parse(readFileSync(path, "utf8"));
  requireCondition(typeof settings === "object" && settings !== null && !Array.isArray(settings), "VS Code settings must be a JSON object.");
}

export function checkCommit(directory: string, base: string, commit: string): string {
  const paths = changedPaths(directory, base, commit);
  const changeScope = classifyPaths(paths);
  const scope = paths.some(path => ["factory/checks.ts", "factory/scope.ts", ".github/workflows/portal-factory.yml"].includes(path)) ? "full-stack" : changeScope;
  const developmentOnly = isDevelopmentOnlyBackendChange(paths);
  const temporary = mkdtempSync(join(tmpdir(), "portal-validation-"));
  const source = join(temporary, "source");
  const home = join(temporary, "home");
  const archive = join(temporary, "source.tar");
  const checks: string[] = [];
  try {
    mkdirSync(source);
    mkdirSync(home, { mode: 0o700 });
    command("git", ["archive", "--format=tar", "--output=" + archive, commit], directory);
    command("tar", ["-xf", archive, "-C", source], directory);
    const environment = {
      PATH: process.env.PATH,
      HOME: home,
      TMPDIR: temporary,
      CI: "true",
      APP_ENV: "testing",
      APP_KEY: "base64:" + randomBytes(32).toString("base64"),
      APP_URL: "http://localhost",
      DB_CONNECTION: "sqlite",
      DB_DATABASE: ":memory:",
      DB_URL: "",
      CACHE_STORE: "array",
      SESSION_DRIVER: "array",
      QUEUE_CONNECTION: "sync",
      MAIL_MAILER: "array",
      BROADCAST_CONNECTION: "null",
      COMPOSER_ALLOW_SUPERUSER: "1",
    };
    function check(label: string, program: string, argumentsList: string[], workingDirectory: string): void {
      console.log("Running " + label);
      const started = Date.now();
      console.log(command(program, argumentsList, workingDirectory, environment, true));
      console.log(label + " completed in " + ((Date.now() - started) / 1000).toFixed(1) + "s");
      checks.push(label);
    }
    const editorSettings = join(source, ".vscode/settings.json");
    if (paths.includes(".vscode/settings.json") && existsSync(editorSettings)) {
      validateEditorSettings(editorSettings);
      checks.push("VS Code settings JSON");
    }
    const factory = join(source, "factory");
    check("Factory dependencies", "bun", ["install", "--frozen-lockfile"], factory);
    check("Factory tests and type checking", "bun", ["run", "validate"], factory);
    if (scope === "backend" || scope === "full-stack") {
      const backend = join(source, "portal-api");
      requireCondition(!existsSync(join(backend, ".env")) && !existsSync(join(backend, "bootstrap/cache/config.php")), "Committed environment or configuration cache is unsafe.");
      const contract = join(backend, "contract/openapi.json");
      const expectedContract = jsonFingerprint(contract);
      check("API dependencies", "composer", ["install", "--no-interaction", "--prefer-dist", "--no-progress"], backend);
      const changedPhp = paths.filter(path => path.startsWith("portal-api/") && path.endsWith(".php") && existsSync(join(source, path))).map(path => path.slice("portal-api/".length));
      if (changedPhp.length) check("API changed-file formatting", "php", ["vendor/bin/pint", "--test", ...changedPhp], backend);
      else console.log("API formatting not applicable: no PHP files changed.");
      check("API PHPUnit", "php", ["vendor/bin/phpunit"], backend);
      if (developmentOnly) {
        requireCondition(jsonFingerprint(join(source, "portal-frontend/src/api/openapi.json")) === expectedContract, "Frontend OpenAPI snapshot differs from API contract.");
        checks.push("Contract regeneration and frontend checks: not applicable (only backend seeders, factories or PHP tests changed)");
      } else {
        check("API OpenAPI export", "composer", ["run-script", "--no-interaction", "contract:export"], backend);
        requireCondition(jsonFingerprint(contract) === expectedContract, "API OpenAPI snapshot is stale. Regenerate and commit it.");
      }
    }
    if (scope !== "factory" && !developmentOnly) {
      const frontend = join(source, "portal-frontend");
      rmSync(join(frontend, ".env"), { force: true });
      const contract = join(frontend, "src/api/openapi.json");
      requireCondition(jsonFingerprint(contract) === jsonFingerprint(join(source, "portal-api/contract/openapi.json")), "Frontend OpenAPI snapshot differs from API contract.");
      const generated = join(frontend, "src/api/generated");
      const expectedGenerated = fingerprint(generated);
      check("Frontend dependencies", "bun", ["install", "--frozen-lockfile"], frontend);
      check("Frontend OpenAPI generation", "bun", ["run", "generate:api"], frontend);
      requireCondition(fingerprint(generated) === expectedGenerated, "Generated frontend types are stale.");
      check("Frontend lint", "bun", ["run", "lint"], frontend);
      const changedFrontend = paths.filter(path => path.startsWith("portal-frontend/") && existsSync(join(source, path))).map(path => "./" + path.slice("portal-frontend/".length));
      if (changedFrontend.length) check("Frontend changed-file formatting", "bun", ["run", "prettier", "--check", "--ignore-unknown", ...changedFrontend], frontend);
      else console.log("Frontend formatting not applicable: no frontend files changed.");
      const manifest = JSON.parse(readFileSync(join(frontend, "package.json"), "utf8")) as { scripts?: Record<string, string> };
      if (manifest.scripts?.test) check("Frontend tests", "bun", ["run", "test"], frontend);
      else {
        console.log("No frontend test script is configured; independent testing review must address coverage.");
        checks.push("Frontend tests: not configured (not run)");
      }
      check("Frontend type checking and build", "bun", ["run", "build"], frontend);
    }
    return checks.join("; ");
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  const [base, commit] = process.argv.slice(2);
  requireCondition(base && commit, "Usage: bun factory/checks.ts BASE_SHA HEAD_SHA");
  console.log(checkCommit(resolve(import.meta.dir, ".."), base, commit));
}
