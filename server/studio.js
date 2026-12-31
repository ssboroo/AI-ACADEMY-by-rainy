import { readFileSync } from "node:fs";
import { toolbook, courseTools } from "./tools.js";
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
    ...(workshopNotes(l) ??
      studios.get(l.id) ?? { tool: courseTools[l.course] }),
  };
}
export function studioCatalog(lessons) {
  const ids = new Set(lessons.map((l) => l.id));
  for (const id of studios.keys())
    if (!ids.has(id)) throw Error("Unknown studio " + id);
  const examples = readExamples();
  const clinics = readClinics(ids);
  for (const id of examples.keys())
    if (!ids.has(id)) throw Error("Unknown example " + id);
  return lessons.map((lesson) => {
    const l = withStudio(lesson);
    if (clinics.has(l.id)) l.clinic = clinics.get(l.id);
    if (l.id === "0-0") {
      l.task =
        "Доорх «Жишиг хариутай тулгах» товчийг нэг удаа дараарай. Ямар хэсэг нээгдэж, товчны нэр яаж өөрчлөгдөв?";
      l.solution =
        "Жишиг хариу нээгдэж, товчны нэр «Хариуг нуух» боллоо. Дахин нэг удаа дарахад хариу хаагдана.";
    }
    if (!examples.has(l.id)) {
      if (l.course >= 12 && l.unitPart) return l;
      throw Error("Missing example " + l.id);
    }
    return { ...l, illustration: examples.get(l.id) };
  });
}

// Each row starts at a permanent lesson ID. Following cells advance by one.
function readExamples() {
  const examples = new Map();
  for (const line of read("mongolian.txt").split(/\r?\n/)) {
    const [start, ...cells] = line.split("|");
    if (!/^\d+-\d+$/.test(start) || !cells.length) throw Error(start);
    const [course, offset] = start.split("-").map(Number);
    cells.forEach((text, i) => {
      const id = course + "-" + (offset + i);
      if (examples.has(id) || text.length < 45 || !/[ӨҮА-Яа-яөү]/.test(text))
        throw Error("Invalid Mongolian example " + id);
      examples.set(id, text);
    });
  }
  return examples;
}

function readClinics(ids) {
  const cases = new Map();
  for (const line of read("clinics.txt").split(/\r?\n/)) {
    const [
      course,
      goal,
      situation,
      hint,
      first,
      second,
      correct,
      reason,
      ...extra
    ] = line.split("|");
    const id = course + "-0";
    if (
      !ids.has(id) ||
      cases.has(id) ||
      extra.length ||
      !["1", "2"].includes(correct) ||
      first === second ||
      ![goal, situation, hint, first, second, reason].every((x) => x?.trim())
    )
      throw Error("Invalid practice " + id);
    cases.set(id, {
      goal,
      situation,
      hint,
      options: [first, second],
      correct: Number(correct) - 1,
      reason,
    });
  }
  return cases;
}
