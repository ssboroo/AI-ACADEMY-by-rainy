import { readFileSync } from "node:fs";
import { toolbook, courseTools } from "./tools.js";
import { missionNotes } from "./missions.js";
import { workshopNotes } from "./series.js";

const studios = new Map();
function add(id, tool, focus, guide) {
  if (
    !toolbook[tool] ||
    studios.has(id) ||
    !/^\d+-\d+$/.test(id) ||
    !guide.prompt ||
    !guide.expect
  )
    throw Error("Invalid studio " + id);
  studios.set(id, { tool, focus, guide });
}
const read = (name) =>
  readFileSync(new URL(name, import.meta.url), "utf8").trim();
for (const block of read("studio.txt").split(/\r?\n\s*\r?\n/)) {
  const [header, prompt, expect, fix, project, ...extra] = block.split(/\r?\n/);
  const [id, tool, focus] = header.split("|");
  if (!focus || !fix || !project || extra.length) throw Error(header);
  add(id, tool, focus, { prompt, expect, fix, project });
}
for (const line of read("creative.txt").split(/\r?\n/)) {
  const [id, tool, prompt, expect, ...extra] = line.split("|");
  if (extra.length) throw Error(id);
  add(id, tool, null, { prompt, expect });
}
for (const line of read("prompt-mn.txt").split(/\r?\n/)) {
  const [id, mn, ...extra] = line.split("|");
  const entry = studios.get(id);
  if (
    !entry ||
    extra.length ||
    entry.guide.english ||
    !mn ||
    !/[А-Яа-яӨҮөү]/.test(mn)
  )
    throw Error("Invalid translation " + id);
  entry.guide.english = entry.guide.prompt;
  entry.guide.prompt = mn;
}
for (const line of read("feedback.txt").split(/\r?\n/)) {
  const [id, keywords, question, right, wrong, why, task, ...extra] =
    line.split("|");
  const entry = studios.get(id);
  const keys = keywords.split(",");
  if (
    !entry?.focus ||
    entry.guide.scenario ||
    extra.length ||
    ![question, right, wrong, why, task].every((x) => x?.trim()) ||
    new Set(keys).size !== 3 ||
    keys.length !== 3 ||
    right === wrong
  )
    throw Error("Invalid feedback " + id);
  entry.guide.scenario = { keys, question, right, wrong, why, task };
}
export function withStudio(l) {
  // Also applies to earlier admin revisions that predate these fields.
  return {
    ...l,
    ...(missionNotes(l) ??
      workshopNotes(l) ??
      studios.get(l.id) ?? { tool: courseTools[l.course] }),
  };
}
export function studioCatalog(lessons) {
  const ids = new Set(lessons.map((l) => l.id));
  for (const id of studios.keys())
    if (!ids.has(id)) throw Error("Unknown studio " + id);
  return lessons.map(withStudio);
}
