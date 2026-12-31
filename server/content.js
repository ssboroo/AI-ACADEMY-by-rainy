import { program, tracks, modules } from "./rainy.js";
export const plans = [["1 сар", 30, 39900]];
export const courses = program.map(({ name, level }) => ({
  id: level,
  title: name,
}));
export const lessons = program.flatMap(({ level, topics }) =>
  topics.flatMap(({ title, free }, i) =>
    modules[level].map(([term, correct, wrong], j) => {
      const task = tracks[level].topics[i][1];
      return {
        id: [level, i, j].join("/"),
        course: level,
        title: title + " · " + term,
        term,
        free,
        body: task,
        question: "Аль арга тохирох вэ?",
        correct,
        wrong,
        hint: correct,
        steps: ["Даалгавар", "Засвар", "Хяналт"],
        example: task,
        task,
        solution: correct,
      };
    }),
  ),
);
