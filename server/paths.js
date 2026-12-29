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
          method + ".",
          "Аль аргыг хэрэглэх вэ",
          method,
          error,
          "Ашиглах аргаа бичиж, эхний алхмыг үзүүл.",
          ["Эх нөхцөлийг тогтоох", method, "Гарсан хариуг тулгах"],
        ],
        [
          "Алдаа",
          "Санал болгосон шийдэлд ямар шаардлага зөрчигдөхийг жишээгээр шалга.",
          "Аль шийдвэрийг засах хэрэгтэй вэ",
          error,
          goal,
          "Буруу саналын оронд хэрэгжүүлэх засвараа бич.",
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
          body + " Энэ ажлын зорилго бол «" + goal + "».",
          body +
            " Дараа нь гарсан үр дүнгээ «" +
            goal +
            "» гэсэн зорилготой тулга.",
          body + " Эхлээд «" + error + "» гэсэн саналыг шалга.",
          body + " Ашиглах арга — " + method + ".",
          body + " Анхны шийдэл нь «" + result + "».",
        ][k],
        example: [
          "Эх нөхцөл — " + input + " Анхаарах зүйл — " + method + ".",
          "Зорилго — " + goal + ". Ашиглах өгөгдөл — " + input,
          "Хянах санал — «" +
            error +
            "». Үүнийг анхны нөхцөлтэй тулга. " +
            input,
          "Дадлагын нөхцөл — " + input + " Ажиллах арга — " + method + ".",
          "Өмнөх шийдэл — " +
            result +
            ". " +
            change +
            " ямар өөрчлөлт гарах вэ?",
        ][k],
        question: topic + " • " + q + "?",
        correct,
        wrong,
        steps,
        hint:
          k === 4
            ? change + " анхны нөхцөлөөс юу ялгаатайг анхаар."
            : method + ".",
        task:
          topic + " • " + prompt + (k === 4 ? " " + change + " яах вэ?" : ""),
        solution:
          topic +
          " • " +
          [
            goal + ". Шалгах жишиг — " + result,
            method + ". Ингэснээр дараах зорилгод хүрнэ — " + goal,
            "«" + error + "» гэсэн саналыг засна. " + method,
            method + ". Үр дүн — " + result,
            "Анх — " + result + ". " + change + " авах арга хэмжээ — " + next,
          ][k].replace(/[.]+$/, "") +
          ".",
      }));
    },
  ),
);
