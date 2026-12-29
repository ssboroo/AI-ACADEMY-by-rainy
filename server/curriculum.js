import { illustration } from "./demonstrations.js";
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

// A worked case has five concrete decisions. Practice reconstructs one
// decision at a time. The fifth exercise uses a separate transfer problem.
function practice(part, section, title, term, scene, decision, principle) {
  if (part === 5) return applications.get(section);
  const prompts = [
    "«" +
      term +
      "» гэдгийг энэ жишээгээр тайлбарла. Эхний үйлдлийг шинэ ажилтанд зориулж бич.",
    "«" +
      title +
      "» алхмыг өөрөө гүйцэтгэ. Ямар утга эсвэл үйлдлийг сонгосноо тайлбарла.",
    "«" +
      title +
      "» хэсгийг хамтрагчдаа зааж байна гэж төсөөл. Юу хийх, яагаад хэрэгтэйг хоёр өгүүлбэрээр бич.",
    "«" + title + "» хэсгийн үр дүнг бич. Ямар зарчмаар шалгаснаа тайлбарла.",
  ];
  return {
    task: scene + " " + prompts[part - 1],
    solution: decision + " " + principle,
  };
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
    const [scene, ...decisions] = illustration(
      course + "-" + (bases[course] + result.length - part + 1),
    );
    const decision = decisions[part - 1];
    const lessonNote = concepts[id] || hint;
    result.push({
      id,
      course,
      section,
      term,
      title,
      free: false,
      context,
      unitPart: part,
      body: principle + " " + lessonNote,
      example: scene + " " + decision,
      ...practice(part, section, title, term, scene, decision, principle),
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

// Separate the general teaching point from the quiz's numerical correction.
const concepts = {
  "2-22": "Дунджийг олохдоо тоон утгуудыг нэмж, хэдэн тоо нэмснээрээ хуваана.",
  "2-24":
    "MAX функц сонгосон тоонуудаас хамгийн ихийг олно. Тэр утга аль өдөр бүртгэгдсэнийг огноотой нь тулгана.",
  "2-34":
    "Хамтын зардлыг тэнцүү хуваахдаа нийт дүнг зардал хуваалцах хүний тоонд хуваана.",
  "2-37":
    "Сонгосон бүлгийн тоог нийт оролцогчийн тоонд хувааж 100-аар үржүүлбэл эзлэх хувь гарна.",
  "2-40":
    "Найруулгыг өөрчилсөн ч тоон харьцаа, хэн хариулсан, ямар хугацаанд гэдгийг хэвээр үлдээнэ.",
  "5-66": "Шинэ уртыг олохдоо эх клипийн хугацааг хурдны үржүүлэгчид хуваана.",
  "5-72":
    "Мегабит/секундээр өгсөн хурдыг секундээр үржүүлж, наймд хуваавал ойролцоох мегабайт гарна.",
  "6-26":
    "Эхлэлд зарцуулсан секундийг нийт хугацаанд хуваагаад 100-аар үржүүлнэ.",
  "6-28":
    "Зарцуулсан хугацааг нийт уртаас хасаж, үлдсэн хугацаанд холбоо барих мэдээллийг уншиж амжих эсэхийг шалгана.",
  "7-17":
    "Хүлээн авсан барааг тоолж баталгаажуулаад эхний үлдэгдэл дээр нэмнэ.",
  "7-32": "Хяналтын ажлын минутыг 60-д хувааж цагаар илэрхийлнэ.",
  "7-33":
    "Нийт хугацааг нэг ажлын хугацаанд хуваагаад зөвхөн бүрэн дуусгах тоог авна.",
  "7-34":
    "Зэрэг эхэлсэн ажлуудаас хамгийн удаан үргэлжлэх ажлын хугацаагаар багийн хүлээлтийг тооцно.",
  "8-34":
    "Нийлбэрийг тэгээс эхлүүлж, жагсаалтын тоо бүрийг өмнөх дүн дээр нэг удаа нэмнэ.",
  "9-26":
    "Бүтэн багцуудыг эхлээд тооц. Үлдэгдэл байвал сүүлд нь нэг дутуу багц нэмнэ.",
  "9-27": "Бүтэн багцуудаар дамжсан мөрийн тоог нийтээс хасаж үлдэгдлийг олно.",
  "10-15":
    "Зорилтот хувийг зууны бутархай болгож, сорилын тоогоор үржүүлнэ. Бутархай гарвал босго хангахын тулд дээш бүхэлчилнэ.",
  "10-46":
    "Ижил сорил дээр шинэ хувилбарын зөв хариултын тооноос өмнөх зөв хариултын тоог хасна.",
  "10-47": "Шинэ ба хуучин хувийн зөрүүг нэгж хувиар илэрхийлнэ.",
};
