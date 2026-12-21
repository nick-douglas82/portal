import { expect, test } from "bun:test";
import { initializeProject, projectStatus, syncProject } from "./project.ts";
import { renderDashboard } from "./dashboard.ts";
import { createJob } from "./workflow.ts";

test("maps workflow stages to standard GitHub Project statuses", () => {
  expect(projectStatus({ stage: "awaiting-spec-approval" })).toBe("Todo");
  expect(projectStatus({ stage: "awaiting-merge-approval" })).toBe("In Progress");
  expect(projectStatus({ stage: "completed" })).toBe("Done");
});

test("dashboard is read-only and escapes untrusted state", () => {
  const job = { ...createJob(42, "STANDARD", "2026-01-01"), blocked: '<script>alert("bad")</script>' };
  const html = renderDashboard(job);
  expect(html).toContain("issues/42");
  expect(html).toContain("&lt;script&gt;");
  expect(html).not.toContain("<script>");
  expect(html).not.toContain("<form");
  expect(renderDashboard(null)).toContain("No active issue");
});

test("project sync selects the actual status field and option", () => {
  const calls: string[][] = [];
  const github = <Result>(argumentsList: string[]): Result => {
    calls.push(argumentsList);
    const action = argumentsList[1];
    const result = action === "view" ? { id: "project", number: 4 }
      : action === "field-list" ? { fields: [{ id: "status", name: "Status", options: [
        { id: "todo", name: "Todo" }, { id: "progress", name: "In Progress" }, { id: "done", name: "Done" },
      ] }] }
      : action === "item-add" ? { id: "item" } : {};
    return result as Result;
  };
  syncProject(github, 4, { ...createJob(42, "STANDARD", "2026-01-01"), stage: "review" });
  expect(calls.at(-1)).toContain("progress");
  expect(calls.at(-1)).toContain("item");
});

test("project discovery includes closed projects without reusing them", () => {
  const calls: string[][] = [];
  const github = <Result>(argumentsList: string[]): Result => {
    calls.push(argumentsList);
    const action = argumentsList[1];
    const result = action === "list" ? { projects: [
      { id: "closed", number: 2, title: "Portal Factory", closed: true },
      { id: "other", number: 3, title: "Other", closed: false },
    ], totalCount: 2 } : action === "create" ? { id: "new", number: 4, title: "Portal Factory" }
      : action === "view" ? { id: "new", number: 4 }
      : action === "field-list" ? { fields: [{ id: "status", name: "Status", options: [
        { id: "todo", name: "Todo" }, { id: "progress", name: "In Progress" }, { id: "done", name: "Done" },
      ] }] } : {};
    return result as Result;
  };
  expect(initializeProject(github).number).toBe(4);
  expect(calls[0]).toContain("--closed");
});
