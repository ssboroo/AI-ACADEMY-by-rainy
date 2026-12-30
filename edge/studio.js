import { lessons } from "../.edge-build/content.js";
import { courseTools } from "../server/tools.js";
const byId = new Map(lessons.map((l) => [l.id, l]));
export function withStudio(l) {
  const original = byId.get(l.id);
  if (!original) return { ...l, tool: courseTools[l.course] };
  const merged = { ...original, ...l };
  if (merged.mission || merged.series) {
    const guide = { ...original.guide };
    guide.project = l.task;
    guide.scenario = {
      ...guide.scenario,
      task: merged.mission ? l.title + ". " + l.question : l.task,
    };
    if (merged.mission) {
      guide.scenario.question = l.question;
      guide.scenario.why = l.hint;
      guide.prompt = guide.prompt.replace(original.question, l.question);
      guide.expect = guide.scenario.right + "\n" + l.body;
      guide.fix =
        "«" +
        guide.scenario.wrong +
        "» гэсэн хувилбарыг эхтэй тулга. " +
        l.hint;
    }
    merged.guide = guide;
  }
  return merged;
}
