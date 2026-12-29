import { courses } from "./content.js";
const valid = (s, min = 1, max = 200) =>
  typeof s === "string" && s.trim().length >= min && s.length <= max;
export function validLesson(l) {
  if (!l || typeof l !== "object") return false;
  const {
    course,
    title,
    term,
    body,
    question,
    correct,
    wrong,
    hint,
    steps,
    free,
  } = l;
  return (
    Number.isInteger(course) &&
    !!courses[course] &&
    typeof free === "boolean" &&
    [title, term, question, correct, wrong, hint].every((x) => valid(x)) &&
    correct !== wrong &&
    (!l.challenge ||
      (valid(l.challenge.prompt) &&
        Number.isSafeInteger(l.challenge.answer) &&
        [
          l.challenge.clue,
          l.challenge.explanation,
          l.challenge.alternative,
        ].every((s) => valid(s)) &&
        ![correct, wrong].includes(l.challenge.alternative) &&
        [l.challenge.feedback, l.challenge.criteria].every(
          (a, i) =>
            Array.isArray(a) && a.length === i + 2 && a.every((s) => valid(s)),
        ))) &&
    valid(body, 5, 2000) &&
    [l.example, l.task, l.solution].every((x) => valid(x, 5, 2000)) &&
    Array.isArray(steps) &&
    steps.length === 3 &&
    steps.every((x) => valid(x)) &&
    new Set(steps).size === 3
  );
}
