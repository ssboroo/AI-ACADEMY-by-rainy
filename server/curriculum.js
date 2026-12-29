import { readFileSync } from "node:fs";

export const counts = [21, 26, 41, 41, 61, 81, 51, 41, 51, 46, 51];
const bases = [11, 11, 11, 11, 11, 11, 6, 6, 11, 11, 11];

const applications = new Map();
for (const line of readFileSync(
  new URL("./applications.txt", import.meta.url),
  "utf8",
)
  .trim()
  .split(/\r?\n/)) {
  const [name, task, solution, ...extra] = line.split("|");
  if (!name || !task || !solution || extra.length || applications.has(name))
    throw Error("Invalid exercise: " + name);
  applications.set(name, { task, solution });
}

// Each five-part unit shares a scenario and a workflow. Finish with a new case.
function practice(part, section, title, term, wrong, correct, hint) {
  if (part === 5) return applications.get(section);
  const tasks = [
    "“" +
      term +
      "” гэсэн ойлголтыг анх сонсож буй хүнд “" +
      title +
      "” сэдвийн гол санааг хоёр өгүүлбэрээр тайлбарлаарай.",
    "“" +
      title +
      "” сэдвээр ажиллахдаа гаргаж болох нэг алдааг нэрлээд, түүнийг хэрхэн засахаа бичээрэй.",
    "“" +
      title +
      "” сэдвийг ашиглах өөр нэг жишээ бодож олоорой. Юуг ажиглаж, ямар шийдвэр гаргахаа тайлбарлаарай.",
    "“" +
      title +
      "” сэдвээр сурсан зүйлээ ашиглан ажлаа зөв хийснээ хэрхэн шалгах вэ? Нэг шалгуур бичиж, учрыг тайлбарлаарай.",
  ];
  const sample = [
    hint + " Жишээнд тохирох шийдэл нь «" + correct + "».",
    "«" + wrong + "» гэсэн хариултыг «" + correct + "» гэж залруулна. " + hint,
    "Жишээний шийдэл нь «" +
      correct +
      "». " +
      hint +
      " Өөрийн жишээн дээр энэ үндэслэл хэрхэн өөрчлөгдөхийг харьцуулаарай.",
    "Шалгахдаа «" +
      correct +
      "» болон «" +
      wrong +
      "» гэсэн хувилбарын ялгааг анхаарна. " +
      hint,
  ];
  return { task: tasks[part - 1], solution: sample[part - 1] };
}

// Stable course offsets keep previous attempts, bookmarks and links valid.
export function expand(course) {
  const file = new URL("./units/" + course + ".txt", import.meta.url);
  const lines = readFileSync(file, "utf8").trim().split(/\r?\n/);
  const result = [];
  let section, principle, context, steps;
  for (const [index, line] of lines.entries()) {
    const fields = line.split("|").map((s) => s.trim());
    const part = index % 6;
    if (
      fields.length !== 6 ||
      fields.some((s) => !s) ||
      line.startsWith("#") !== (part === 0)
    )
      throw Error(file.pathname + " line " + (index + 1));
    if (part === 0) {
      [section, principle, context, ...steps] = fields;
      section = section.slice(1);
      if (!applications.has(section))
        throw Error("Missing exercise: " + section);
      continue;
    }
    const [term, title, question, correct, wrong, hint] = fields;
    const id = course + "-" + (bases[course] + result.length);
    result.push({
      id,
      course,
      section,
      term,
      title,
      free: false,
      context,
      unitPart: part,
      body: principle + " " + hint,
      example:
        context +
        " " +
        title +
        " — " +
        hint +
        " " +
        steps.map((step, i) => i + 1 + ". " + step).join(" → "),
      ...practice(part, section, title, term, wrong, correct, hint),
      transfer: part === 5,
      steps,
      question,
      correct,
      wrong,
      hint,
    });
  }
  if (result.length + bases[course] !== counts[course])
    throw Error("Wrong size " + course);
  return result;
}
