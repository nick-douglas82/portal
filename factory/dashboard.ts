import { join, resolve } from "node:path";
import { JobStore } from "./store.ts";
import { repository } from "./github.ts";
import { requiredRoles, stages, type Job } from "./workflow.ts";

function escape(value: string | number): string {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

export function renderDashboard(job: Job | null): string {
  const content = job ? `
    <p class="eyebrow">Active issue · ${escape(job.mode)}</p>
    <h1><a href="https://github.com/${repository}/issues/${job.issue}">Issue #${job.issue}</a></h1>
    <p class="status">${escape(job.paused ? "Paused" : job.blocked ? "Blocked" : job.stage.replaceAll("-", " "))}</p>
    ${job.blocked ? "<p>" + escape(job.blocked) + "</p>" : ""}
    <h2>Workflow</h2>
    <ol>${stages.filter(stage => stage !== "remediation").map(stage => "<li" + (stage === job.stage ? ' aria-current="step"' : "") + ">" + escape(stage.replaceAll("-", " ")) + "</li>").join("")}</ol>
    <h2>Evidence</h2>
    <dl><dt>Specification approval</dt><dd>${job.approval ? "Recorded" : "Pending"}</dd>
    <dt>Validation</dt><dd>${escape(job.validation?.verdict ?? "Pending")}</dd>
    ${requiredRoles(job.mode, job.scope).map(role => "<dt>" + escape(role) + "</dt><dd>" + escape(job.reviews[role]?.verdict ?? "Pending") + "</dd>").join("")}
    <dt>Remediation attempts</dt><dd>${job.remediationAttempts}/3</dd>
    <dt>Pull request</dt><dd>${job.pullRequest ? '<a href="https://github.com/' + repository + '/pull/' + job.pullRequest + '">#' + job.pullRequest + '</a>' : "Not created"}</dd></dl>
    <p class="muted">Updated ${escape(job.updatedAt)} · local state, not live GitHub status</p>` : "<h1>No active issue</h1><p>Start an issue using the Portal Factory skill.</p>";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="refresh" content="10"><title>Portal Factory</title><style>
    :root{color-scheme:light dark;font-family:system-ui,sans-serif}body{max-width:760px;margin:48px auto;padding:0 20px}header{font-weight:650;border-bottom:1px solid #8885;padding-bottom:16px;margin-bottom:32px}h1{font-size:2rem;margin:8px 0}h2{font-size:1.1rem;margin-top:28px}a{color:inherit}.eyebrow,.muted{color:GrayText;font-size:.85rem}.status{text-transform:capitalize;font-weight:650}ol{padding-left:24px}li{padding:5px 0;color:GrayText}li[aria-current]{color:CanvasText;font-weight:700}dl{display:grid;grid-template-columns:1fr 1fr;gap:12px}dd{margin:0;font-weight:600}dt{text-transform:capitalize}
    </style></head><body><header>Portal Factory</header><main>${content}</main></body></html>`;
}

if (import.meta.main) {
  const store = new JobStore(join(resolve(import.meta.dir, ".."), ".portal-factory"));
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 4317,
    fetch(request) {
      if (request.method !== "GET" || new URL(request.url).pathname !== "/") return new Response("Not found", { status: 404 });
      try {
        return new Response(renderDashboard(store.read()), { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'", "X-Content-Type-Options": "nosniff" } });
      } catch {
        return new Response("Local state could not be read.", { status: 500 });
      }
    },
  });
  console.log("Read-only dashboard: " + server.url);
}
