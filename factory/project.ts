import { requireCondition, type Job } from "./workflow.ts";
import { owner, repository } from "./github.ts";

type Github = <Result>(argumentsList: string[]) => Result;
type Project = { id: string; number: number };
type ProjectField = { id: string; name: string; options?: { id: string; name: string }[] };

export function projectStatus(job: Pick<Job, "stage">): string {
  if (job.stage === "completed") return "Done";
  if (job.stage === "clarification" || job.stage === "awaiting-spec-approval") return "Todo";
  return "In Progress";
}

export function configureProject(github: Github, number: number): Project {
  requireCondition(Number.isSafeInteger(number) && number > 0, "Invalid GitHub Project number.");
  const project = github<Project>(["project", "view", String(number), "--owner", owner, "--format", "json"]);
  requireCondition(project.number === number && project.id, "Project not found.");
  readStatusField(github, number);
  return project;
}

function readStatusField(github: Github, number: number): ProjectField {
  const fields = github<{ fields: ProjectField[] }>(["project", "field-list", String(number), "--owner", owner, "--format", "json"]);
  const status = fields.fields.find(field => field.name === "Status");
  requireCondition(status?.options && ["Todo", "In Progress", "Done"].every(name => status.options!.some(option => option.name === name)),
    "Project requires the standard Status options: Todo, In Progress, Done.");
  return status;
}

export function syncProject(github: Github, number: number, job: Job): void {
  const project = configureProject(github, number);
  const status = readStatusField(github, number);
  const option = status.options!.find(option => option.name === projectStatus(job))!;
  const item = github<{ id: string }>(["project", "item-add", String(number), "--owner", owner, "--url", "https://github.com/" + repository + "/issues/" + job.issue, "--format", "json"]);
  requireCondition(item.id, "GitHub Project item not found.");
  github<unknown>(["project", "item-edit", "--id", item.id, "--project-id", project.id, "--field-id", status.id, "--single-select-option-id", option.id, "--format", "json"]);
}
