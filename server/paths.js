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
          "Зорилгыг нэг мөрөөр бичээд өгөгдлөөс нотолгоо ол.",
          ["Өгөгдлийг унших", "Хэрэгцээг ялгах", "Шалгуур бичих"],
        ],
        [
          "Арга",
          "Эхний алхмаа сонгоод, энэ аргаар тухайн зорилгод хүрэх эсэхээ шалга. Нөхцөл дэх тоо болон хязгаарлалтыг тус тусад нь тэмдэглэ.",
          "Аль аргыг хэрэглэх вэ",
          method,
          error,
          "Ашиглах аргаа бичиж, эхний алхмыг үзүүл.",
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
          "Энэ нөхцөлд гарч болох нэг алдааг олж, хэрхэн засахаа бич.",
          ["Нооргийг унших", "Зөрчлийг нэрлэх", "Засвар санал болгох"],
        ],
        [
          "Үр дүн",
          "Жишиг хариуг харахаас өмнө өөрөө шийд. Ямар баримтад тулгуурласнаа тэмдэглэ.",
          "Аль нь анхны нөхцөлд тохирох үр дүн вэ",
          result,
          error,
          "Эх нөхцөлийн шийдлийг гаргаад тайлбарла.",
          ["Өгөгдөл сонгох", "Шийдэл гаргах", "Жишигтэй харьцуулах"],
        ],
        [
          "Шинэ нөхцөл",
          "Өмнөх шийдэлд нөлөөлөх өөрчлөлтийг ялгаад зөвхөн түүнтэй холбоотой алхмаа шинэчил.",
          change + " яах вэ",
          next,
          error,
          "Шинэ нөхцөлд шийдэл яаж өөрчлөгдөхийг бич.",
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
          "Ноорогт «" + error + "» гэж санал болгожээ. " + body,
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
            ? change + " анхны нөхцөлөөс юу ялгаатайг анхаар."
            : k === 1
              ? methodHint(course + "-" + (5 * j + k))[0]
              : method + ".",
        task:
          k === 3 ? prompt + " Дараа нь өөр нөхцөлд бодоорой. " + drill :
          topic + " • " + prompt + (k === 4 ? " " + change + " яах вэ?" : ""),
        solution:
          topic +
          " • " +
          [
            goal + ". Шалгах жишиг — " + result,
            method + ". Ингэснээр дараах зорилгод хүрнэ — " + goal,
            "«" + error + "» гэсэн саналыг засна. " + method,
            method + ". Үр дүн — " + result.replace(/[.]+$/, "") + ". Нэмэлт дасгал. " + answer,
            "Анх — " +
              result.replace(/[.]+$/, "") +
              ". " +
              change +
              " авах арга хэмжээ — " +
              next,
          ][k].replace(/[.]+$/, "") +
          ".",
      }));
    },
  ),
);
