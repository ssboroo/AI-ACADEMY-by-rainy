import { readFileSync } from "node:fs";
import { toolbook } from "./tools.js";
import { markers } from "./rehearsal.js";

// Each project owns an explicit, permanent range of five IDs. Example A is
// coached. Example B is the independent quiz, never used as the A answer.
const files = [
  "start",
  "text",
  "image",
  "motion",
  "marketing",
  "technology",
  "agents",
  "delivery",
];
const models = new Map(
  readFileSync(new URL("./missions/models.txt", import.meta.url), "utf8")
    .trim()
    .split(/\r?\n/)
    .map((row) => fields(row, 2)),
);
if (models.size !== 40) throw Error("Incomplete model answers");
const notes = new Map();
const open = new Set(["0-22", "1-29"]);
const planners = new Set([
  "voice",
  "flux",
  "banana",
  "veo",
  "seed",
  "kling",
  "mid",
  "n8n",
]);
function fields(row, count) {
  const cols = row.split("|").map((s) => s.trim());
  if (cols.length !== count || cols.some((x) => !x))
    throw Error("Malformed project row: " + row);
  return cols;
}
function parse(block) {
  const [header, ...lines] = block.split(/\r?\n/);
  const [mission, tool, section, demo, context, output] = fields(header, 6);
  if (
    !/^\d+-\d+$/.test(mission) ||
    !toolbook[tool] ||
    !models.has(mission) ||
    lines.length !== 5 ||
    demo === context
  )
    throw Error("Invalid project " + mission);
  const [course, first] = mission.split("-").map(Number);
  const rows = lines.map((x) => fields(x, 7));
  const order = [
    "Төслийн зорилго, өгөгдлийг унших",
    ...rows.map((row) => row[0]),
    "Таван шийдлээ нэгтгэж хүлээлгэн өгөх",
  ];
  return rows.map(
    ([title, question, rule, right, decoy, correct, wrong], i) => {
      const id = course + "-" + (first + i);
      if (
        notes.has(id) ||
        right === decoy ||
        correct === wrong ||
        !question.endsWith("?")
      )
        throw Error("Invalid exercise " + id);
      notes.set(id, { tool, mission, output, demo, right, decoy });
      return {
        id,
        course,
        title,
        section,
        term: section,
        context,
        question,
        correct,
        wrong,
        free: open.has(mission),
        body: rule,
        hint: rule,
        steps: order.slice(i, i + 3),
        example: demo + "\n" + question + "\n" + right,
        task: context + "\n" + question + " Шийдвэрээ өөрийн үгээр үндэслэ.",
        solution: correct + "\n" + rule,
      };
    },
  );
}
export const missions = files.flatMap((file) => {
  const groups = readFileSync(
    new URL("./missions/" + file + ".txt", import.meta.url),
    "utf8",
  )
    .trim()
    .split(/\r?\n\s*\r?\n/);
  if (groups.length !== 5) throw Error("Missing project in " + file);
  return groups.flatMap(parse);
});
export function missionNotes(l) {
  const n = notes.get(l.id);
  if (!n) return;
  const { mission, tool, demo, right, decoy, output } = n;
  const planning = planners.has(tool);
  const prompt = [
    planning
      ? toolbook[tool].name + " ашиглахын өмнө хийх ажлаа төлөвлөж байна."
      : "«" + l.section + "» сэдвээр өгсөн мэдээллийг ашигла.",
    demo,
    l.question,
    "Хариугаа нэг мөрөнд бичээд эхийн ямар нөхцөлд тулгуурласнаа тайлбарла. Дутуу мэдээллийг бүү зохио.",
  ].join("\n");
  return {
    mission,
    tool,
    guide: {
      tool: planning ? "chat" : tool,
      target: planning ? tool : undefined,
      output,
      model: l.id === mission ? models.get(mission) : undefined,
      demo,
      prompt,
      expect: right + "\n" + l.body,
      fix: "«" + decoy + "» гэсэн хувилбарыг эхтэй тулга. " + l.hint,
      project: l.task,
      scenario: {
        keys: markers(demo + " " + l.question),
        question: l.question,
        right,
        wrong: decoy,
        why: l.hint,
        task: l.title + ". " + l.question,
      },
    },
  };
}
