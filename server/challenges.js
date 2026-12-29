import { readFileSync } from "node:fs";

// Keep explicit IDs independent of the source file order. Text-only lines can
// include arbitrary code, e.g. the JavaScript || operator.
function split(row, n) {
  const fields = row.split("|").map((x) => x.trim());
  if (fields.length !== n || fields.some((x) => !x))
    throw Error("Incomplete activity: " + row);
  return fields;
}
const text = readFileSync(
  new URL("./challenges.txt", import.meta.url),
  "utf8",
).trim();
export const challenges = text.split(/\r?\n\s*\r?\n/).map((block) => {
  const lines = block.split(/\r?\n/);
  if (lines.length !== 10 || !lines[0].startsWith("#"))
    throw Error("Incomplete lesson " + lines[0]);
  const [
    head,
    body,
    example,
    workflow,
    math,
    task,
    solution,
    review,
    quiz,
    notes,
  ] = lines;
  const [id, title, term] = split(head.slice(1), 3);
  if (!/^\d+-\d+$/.test(id)) throw Error("Bad ID " + id);
  const course = Number(id.split("-")[0]);
  const [prompt, value, clue, explanation] = split(math, 4);
  if (!/^\d+$/.test(value)) throw Error("Invalid checkpoint " + id);
  const [question, correct, wrong, alternative] = split(quiz, 4);
  const [hint, first, second] = split(notes, 3);
  return {
    id,
    course,
    title,
    term,
    free: course < 2,
    section: "Нэмэлт дадлага",
    body,
    example,
    task,
    solution,
    steps: split(workflow, 3),
    question,
    correct,
    wrong,
    hint,
    challenge: {
      prompt,
      answer: Number(value),
      clue,
      explanation,
      criteria: split(review, 3),
      alternative,
      feedback: [first, second],
    },
  };
});
