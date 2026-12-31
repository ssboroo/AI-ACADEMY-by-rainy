import { readFileSync } from "node:fs";
import MarkdownIt from "markdown-it";
const read = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
const md = new MarkdownIt({ html: false, linkify: false });
export const plans = [["1 сар", 30, 39000, 69000]];
export const courses = [],
  lessons = [];
for (const section of read("academy.mn").trim().split(/^# /m).filter(Boolean)) {
  const [name, ...items] = section.split(/^@ /m);
  const course = courses.length;
  if (!items.length) throw Error(name);
  courses.push({ id: course, title: name.trim() });
  for (const [i, item] of items.entries()) {
    const [meta, ...lines] = item.split("\n");
    const [title, source] = meta.split("|");
    const [text, check] = lines.join("\n").split(/^\? /m);
    const body = md.render(
      text.trim().replace("{{models}}", read("open-models.md")),
    );
    if (
      !source ||
      body.length < 200 ||
      /<(?:a |img|script)|https?:|\{\{/i.test(body)
    )
      throw Error(title);
    let quiz = null;
    if (check) {
      const [question, ...choices] = check.trim().split("|");
      const reason = choices.pop(),
        answer = Number(choices.pop()) - 1;
      if (!choices[answer] || !reason) throw Error(title);
      quiz = { question, choices, answer, reason };
    }
    lessons.push({
      id: "mn1-" + (course + 1) + "-" + (i + 1),
      title,
      course,
      source,
      body,
      quiz,
      free: course < 3,
    });
  }
}
if (
  courses.length !== 15 ||
  new Set(lessons.map((l) => l.title)).size !== lessons.length
)
  throw Error("Invalid curriculum");
