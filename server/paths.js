import { notes } from "./fieldnotes.js";
import { comparison, methodHint } from "./demonstrations.js";
import groups from "./cases.json" with { type: "json" };

// Append only. The positions identify saved progress and certificates.
export const paths = groups.map(({ name, cases }, i) => [
  name,
  cases.map((row) => row[0]).join(" · "),
  [1, 2, 4, 5, 0, 1, 3, 2, 0, 4][i],
]);
export const exercises = groups.flatMap(({ cases }, g) =>
  cases.flatMap(
    ([topic, input, goal, error, method, result, change, next], j) => {
      const course = 12 + g;
      const [sample, worked, review] = comparison(course + "-" + 5 * j);
      const [principle, drill, answer] = notes[topic];
      const units = [
        [
          "Зорилго",
          "Ямар үр дүн хэрэгтэйг эхлээд тодорхойл. Дараа нь түүнийг шалгах нэг шинж сонго.",
          "Юуг зорих вэ",
          goal,
          error,
          "Ямар үр дүн гаргах хэрэгтэй вэ? Нөхцөлөөс үүнийг тодорхойлоход туслах үг эсвэл тоог сонгож, яагаад чухлыг тайлбарла.",
          ["Өгөгдлийг унших", "Хэрэгцээг ялгах", "Шалгуур бичих"],
        ],
        [
          "Арга",
          "Эхний алхмаа сонгоод, энэ аргаар тухайн зорилгод хүрэх эсэхээ шалга. Нөхцөл дэх тоо болон хязгаарлалтыг тус тусад нь тэмдэглэ.",
          "Аль аргыг хэрэглэх вэ",
          method,
          error,
          "Ажлаа юунаас эхлэх вэ? Өгсөн мэдээллийг ашиглаад эхний алхмыг хийж үзүүл. Дараа нь үр дүнгээ яаж шалгахаа бич.",
          [
            "Эх нөхцөлийг тогтоох",
            "Шийдэх аргаа хэрэглэх",
            "Гарсан хариуг тулгах",
          ],
        ],
        [
          "Алдаа",
          "Санал болгосон шийдэлд ямар шаардлага зөрчигдөхийг жишээгээр шалга.",
          "Аль шийдвэрийг засах хэрэгтэй вэ",
          error,
          goal,
          "Санал болгосон аргыг хэрэглэвэл ямар алдаа гарах вэ? Нөхцөлөөс нэг баримт сонгож тайлбарлаад зөв хувилбараа бич.",
          ["Нооргийг унших", "Зөрчлийг нэрлэх", "Засвар санал болгох"],
        ],
        [
          "Үр дүн",
          "Жишиг хариуг харахаас өмнө өөрөө шийд. Ямар баримтад тулгуурласнаа тэмдэглэ.",
          "Аль нь анхны нөхцөлд тохирох үр дүн вэ",
          result,
          error,
          "Эхлээд дээрх нөхцөлийг ашиглан хариугаа гарга. Ямар үг, тоо эсвэл дүрэмд тулгуурласнаа бич.",
          ["Өгөгдөл сонгох", "Шийдэл гаргах", "Жишигтэй харьцуулах"],
        ],
        [
          "Шинэ нөхцөл",
          "Өмнөх шийдэлд нөлөөлөх өөрчлөлтийг ялгаад зөвхөн түүнтэй холбоотой алхмаа шинэчил.",
          change + " яах вэ",
          next,
          error,
          "Анхны хариунаас юу хэвээр үлдэх вэ? Өөрчлөх хэсгээ олоод дахин шийд.",
          [
            "Анхны үр дүнг тэмдэглэх",
            change + " гэж үзэх",
            "Шинэ хариуг шалгах",
          ],
        ],
      ];
      return units.map(([term, body, q, correct, wrong, prompt, steps], k) => ({
        id: course + "-" + (5 * j + k),
        course,
        free: false,
        context: input,
        section: topic,
        unitPart: k + 1,
        transfer: k === 4,
        term: topic + " · " + term,
        title: topic + " — " + term,
        body: [
          principle,
          methodHint(course + "-" + (5 * j + 1))[0] + " " + body,
          "Нэг хүн «" + error + "» гэсэн санал гаргажээ. " + body,
          body + " " + method + ".",
          body + " Эхний үр дүн — " + result.replace(/[.]+$/, "") + ".",
        ][k],
        example: [
          sample + " " + review,
          sample + " " + worked,
          "Алдааг олохын тулд энэ жишээг задлая. " +
            sample +
            " " +
            worked +
            " " +
            review,
          "Өөр жишээн дээр шалгая. " + sample + " " + worked,
          "Шалгах нөхцөл өөрчлөгдөхөд юуг дахин нягтлах вэ? " +
            sample +
            " " +
            review,
        ][k],
        question: topic + " • " + q + "?",
        correct,
        wrong,
        steps,
        hint:
          k === 4
            ? change + " ямар мэдээллийг дахин шалгах хэрэгтэй вэ?"
            : k === 1
              ? methodHint(course + "-" + (5 * j + k))[0]
              : method + ".",
        task: k === 4 ? change + " яах вэ? " + prompt : prompt,
        ...(k === 3 ? { extraTask: drill, extraAnswer: answer } : {}),
        solution:
          [
            goal + ". Шалгах жишиг — " + result,
            method + ". Зорилго нь «" + goal + "»",
            "«" + error + "» гэсэн саналыг засна. " + method,
            method + ". Үр дүн — " + result,
            "Анх — " +
              result.replace(/[.]+$/, "") +
              ". " +
              change +
              " яах вэ? " +
              next,
          ][k].replace(/[.]+$/, "") + ".",
      }));
    },
  ),
);
