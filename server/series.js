import { readFileSync } from "node:fs";
import { toolbook } from "./tools.js";
import sources from "./series/sources.json" with { type: "json" };

// Keep the full workshops on the server. Legacy admin edits store only the
// editable lesson fields, so reattach these teaching notes by stable ID.
const notes = new Map();
export const electives = [
  "daily",
  "prompts",
  "image",
  "video",
  "agents",
].flatMap((name) => {
  const { series, entries } = JSON.parse(
    readFileSync(
      new URL("./series/" + name + ".json", import.meta.url),
      "utf8",
    ),
  );
  if (!series || entries.length !== 6) throw Error("Incomplete series " + name);
  return entries.map(({ tool, source, guide, ...lesson }) => {
    const { id } = lesson;
    const { keys, question, right, wrong, why } = guide.scenario;
    if (
      !/^\d+-\d+$/.test(id) ||
      notes.has(id) ||
      !toolbook[tool] ||
      !sources[source] ||
      keys.length !== 3 ||
      new Set(keys).size !== 3 ||
      right === wrong ||
      ![
        question,
        right,
        wrong,
        why,
        guide.prompt,
        guide.expect,
        guide.project,
        guide.fix,
      ].every((s) => s?.trim())
    )
      throw Error("Invalid workshop " + id);
    notes.set(id, { tool, source: sources[source], guide, series });
    return {
      ...lesson,
      course: Number(id.split("-")[0]),
      free: name === "daily",
      section: "Сонгон суралцах · " + series,
    };
  });
});
export function workshopNotes(l) {
  const note = notes.get(l.id);
  if (!note) return;
  const { guide, ...fields } = note;
  return {
    ...fields,
    guide: { ...guide, scenario: { ...guide.scenario, task: l.task } },
  };
}
