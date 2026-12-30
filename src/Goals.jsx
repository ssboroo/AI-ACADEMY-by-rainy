import React, { useState } from "react";
import {
  ArrowRight,
  Check,
  LockKeyhole,
  Download,
  Compass,
  ChevronRight,
} from "lucide-react";
import { load, save, Bar } from "./common";
import { download } from "./studio";
import "./goals.css";

const goals = [
  [
    "prompt",
    "AI-д зөв заавар өгөх",
    ["1-5", "1-7", "1-8"],
    "Сургуулийн зар",
    "Номын клуб баасан гарагт 15 цагт сургуулийн номын санд уулзана. Дунд ангийн сурагчдыг урих хоёр өгүүлбэртэй зар бичүүлэх заавар зохио.",
    "Эхэд бүртгэлийн холбоос байхгүй. AI холбоос нэмжээ. Яах вэ?",
    [
      "Холбоосыг хасаж, эхэд байгаа мэдээллээр хязгаарлана",
      "Бодит хаяг шиг харагдаж байвал үлдээнэ",
    ],
    0,
    "Бодит мэт харагдах хаяг өөр газар руу чиглэж болно. Эхэд байгаа мэдээллийг л ашигла.",
    [
      "Уншигч, зорилго хоёрыг нэрлэсэн",
      "Өдөр, цаг, газрыг зөв оруулсан",
      "Хоёр өгүүлбэрт багтааж, шинэ баримт нэмэхгүйг заасан",
    ],
  ],
  [
    "office",
    "Мэдээлэл нягталж бичих",
    ["2-43", "2-44", "2-45"],
    "Хуваарийн өөрчлөлт",
    "Хуучин зар дээр танхим 10 цагт нээнэ гэжээ. Шинэ зарын дагуу 9 сарын 1-нээс 9 цагт нээнэ. Эхний өдөр сурагч болон жижүүрт явуулах хоёр тусдаа мэдэгдэл бич.",
    "Шинэ зар 8 сарын 28-нд гарсан. 8 сарын 30-нд хэдэн цагт нээх вэ?",
    ["9 цагт", "10 цагт"],
    1,
    "Шинэ хуваарь есдүгээр сарын 1-нээс мөрдөгдөнө. Нийтэлсэн өдөр, мөрдөх өдөр хоёрыг ялга.",
    [
      "Хоёр өөр уншигчид хандсан",
      "Шинэ цагийг огноотой нь бичсэн",
      "Уншигч бүрийн хийх зүйл тодорхой",
    ],
  ],
  [
    "visual",
    "Бүтээгдэхүүний зураг бүтээх",
    ["4-0", "4-4", "4-19"],
    "Ноолууран ороолтын постер",
    "Улаан ноолууран ороолтын ширхэг, зөөлөн байдлыг харуулах босоо зураг үүсгэх заавар бич. Гарчиг зүүн дээд буланд орно.",
    "Гарчгийн ард ороолтын нугалаа давхцаад байна. Ямар засвар сонгох вэ?",
    ["Гарчгийн ард хээ нэмэх", "Ороолтыг баруун доош зөөж сул зай гаргах"],
    1,
    "Завгүй дэвсгэр дээр бичиг уусна. Текстийн талбайг зураг үүсгэхээс өмнө төлөвлө.",
    [
      "Өнгө, материалыг тодорхойлсон",
      "Ширхэгийг тодруулах гэрлийн чиглэл заасан",
      "Гарчгийн зайг үлдээсэн",
    ],
  ],
  [
    "video",
    "Богино реклам зохиох",
    ["5-0", "6-0", "6-3"],
    "15 секундийн реклам",
    "Түлхүүрийн тусдаа халаастай цүнхийг гурван кадраар сурталчил. Кадр бүрийн эхлэх, дуусах секунд болон дэлгэцэд гарах үгийг бич.",
    "Эхлэл 4, үзүүлэн 8 секунд бол төгсгөлд хэд үлдэх вэ?",
    ["3 секунд", "4 секунд"],
    0,
    "15 − 4 − 8 = 3 секунд. Сүүлийн гурван секундэд уншиж амжих ганц үйлдэл сонго.",
    [
      "Асуудал эхэнд харагдсан",
      "Халаасыг ашиглаж буйг үзүүлсэн",
      "Нийт 15 секундэд захиалах заавар багтсан",
    ],
  ],
  [
    "web",
    "Веб хуудас хийх",
    ["8-0", "8-1", "8-2"],
    "Клубийн бүртгэлийн хуудас",
    "Клубийн нэр, уулзалтын өдөр, бүртгүүлэх товчтой хуудасны HTML, CSS, JavaScript кодыг ноорогло. Товч дарахад «Хүсэлт бэлэн» гэсэн бичиг гарга.",
    "Товчны өнгө зөв ч дарахад юу ч болохгүй бол эхлээд юуг шалгах вэ?",
    ["CSS дэх өнгө", "JavaScript дэх товшилтын үйлдэл"],
    1,
    "Товчны өнгийг CSS тохируулдаг. Дарахад бичиг солигдох эсэх нь JavaScript үйлдэлтэй холбоотой.",
    [
      "Гарчиг, өдөр тодорхой",
      "Товчийг хялбар ялгаж харна",
      "Товшилтын дараах бичгийг заасан",
    ],
  ],
  [
    "flow",
    "Давтагдах ажлыг автоматжуулах",
    ["9-0", "9-1", "9-5"],
    "Захиалгын урсгал",
    "Төлбөр нь батлагдсан захиалгад нэг л удаа баталгаажуулах зурвас илгээх дарааллыг бич. Давхар ирсэн болон төлөгдөөгүй захиалгыг яахаа тусга.",
    "Нэг төлбөрийн мэдэгдэл хоёр удаа ирвэл юугаар ялгах вэ?",
    ["Төлбөрийн давтагдашгүй дугаараар", "Зөвхөн худалдан авагчийн нэрээр"],
    0,
    "Ижил нэртэй хүмүүс байж болно. Мөн нэг хүн өөр өөр захиалга өгч болно.",
    [
      "Эхлэх үйл явдлыг заасан",
      "Төлбөрийн төлөв шалгасан",
      "Давхар мэдэгдлийг ялгасан",
    ],
  ],
].map(
  ([
    id,
    title,
    ids,
    output,
    task,
    question,
    choices,
    right,
    why,
    criteria,
  ]) => ({
    id,
    title,
    ids,
    output,
    task,
    question,
    choices,
    right,
    why,
    criteria,
  }),
);
const key = (ctx) => "goals/" + (ctx.user?.id || "guest");
function selected(ctx) {
  return goals.find((g) => g.id === load(key(ctx), "")) || goals[0];
}
export function GoalLink({ ctx }) {
  const g = selected(ctx),
    n = g.ids.filter((id) => ctx.done.has(id)).length;
  return (
    <a className="panel goalLink" href="#goals">
      <Compass />
      <div>
        <small>Зорилгоор сурах</small>
        <h3>{load(key(ctx), "") ? g.title : "Юу хийж сурмаар байна?"}</h3>
        <p>
          {load(key(ctx), "")
            ? n + " / 3 хичээл · " + g.output
            : "6 чиглэлээс сонгоод гурван хичээлээр нэг бүтээл хийгээрэй."}
        </p>
      </div>
      <ArrowRight />
    </a>
  );
}
export function GoalReturn({ ctx, id }) {
  const g = selected(ctx);
  return load(key(ctx), "") && g.ids.includes(id) ? (
    <a className="link" href="#goals">
      <Compass />
      Миний зорилго · {g.output}
    </a>
  ) : null;
}
export function Goals({ ctx }) {
  const [g, set] = useState(() => selected(ctx)),
    [error, warn] = useState(false);
  return (
    <section className="stack">
      <h1>Зорилгоор сурах</h1>
      <p>
        Хийх бүтээлээ сонгоорой. Эхний хоёр чиглэлийн бүх хичээл үнэгүй. Аль ч
        чиглэлийн сорил, бүтээлийн хэсэг нээлттэй.
      </p>
      <div className="goalGrid">
        {goals.map((item, i) => (
          <button
            key={item.id}
            aria-pressed={g.id === item.id}
            onClick={() => {
              warn(!save(key(ctx), item.id));
              set(item);
            }}
          >
            <small>{i < 2 ? "Үнэгүй" : "Pro хичээлтэй"}</small>
            <strong>{item.title}</strong>
          </button>
        ))}
      </div>
      {error && <p role="alert">Сонголтыг хөтөч хадгалж чадсангүй.</p>}
      <Plan key={key(ctx) + g.id} ctx={ctx} g={g} />
    </section>
  );
}
function Plan({ ctx, g }) {
  const k = key(ctx) + "/" + g.id,
    [data, update] = useState(() =>
      load(k, { draft: "", checked: [], answer: null }),
    ),
    [error, warn] = useState(false);
  const set = (patch) => {
    let next = { ...data, ...patch };
    update(next);
    warn(!save(k, next) || !save(key(ctx), g.id));
  };
  const lessons = g.ids
    .map((id) => ctx.lessons.find((l) => l.id === id))
    .filter(Boolean);
  const n = lessons.filter((l) => ctx.done.has(l.id)).length;
  const solved = data.answer === g.right,
    ready =
      solved && data.draft.trim() && data.checked.length === g.criteria.length;
  return (
    <div className="goalPlan">
      <section className="panel stack">
        <small>01 · Хичээлийн дараалал</small>
        <h2>{g.title}</h2>
        <Bar done={n} total={lessons.length} />
        <p>
          {n} / {lessons.length} хичээл дууссан
        </p>
        {lessons.map((l, i) => (
          <a
            className="goalRow"
            key={l.id}
            href={"#lesson/" + l.id}
            onClick={() => save(key(ctx), g.id)}
          >
            <span>
              {ctx.done.has(l.id) ? <Check aria-label="Дууссан" /> : i + 1}
            </span>
            <strong>{l.title}</strong>
            {l.body ? (
              <ChevronRight />
            ) : (
              <span>
                <LockKeyhole />
                Pro
              </span>
            )}
          </a>
        ))}
        <small>02 · Өөрийгөө сорих</small>
        <h3>{g.question}</h3>
        {g.choices.map((c, i) => (
          <button
            className="goalChoice"
            aria-pressed={data.answer === i}
            key={c}
            onClick={() => set({ answer: i })}
          >
            {c}
          </button>
        ))}
        <div aria-live="polite">
          {data.answer !== null && (
            <div className="example">
              <b>{solved ? "Зөв хариуллаа." : "Дахин оролдоорой."}</b> {g.why}
            </div>
          )}
        </div>
      </section>
      <section className="panel stack">
        <small>03 · Миний бүтээл</small>
        <h2>{g.output}</h2>
        <p>{g.task}</p>
        <label>
          Миний ноорог
          <textarea
            rows="7"
            placeholder="Энд бичээрэй…"
            value={data.draft}
            onChange={(e) => set({ draft: e.target.value, checked: [] })}
          />
        </label>
        <small role="status">
          {error
            ? "Хадгалж чадсангүй. Бичсэнээ татаж аваарай."
            : "Ноорог энэ хөтөч дээр хадгалагдана. Хувийн мэдээлэл бүү оруулаарай."}
        </small>
        <h3>Өөрөө шалгах · {data.checked.length} / 3</h3>
        {g.criteria.map((c, i) => (
          <label className="goalCheck" key={c}>
            <input
              type="checkbox"
              disabled={!data.draft.trim()}
              checked={data.checked.includes(i)}
              onChange={(e) =>
                set({
                  checked: e.target.checked
                    ? [...data.checked, i]
                    : data.checked.filter((x) => x !== i),
                })
              }
            />
            {c}
          </label>
        ))}
        {ready && (
          <strong role="status">Сорил зөв, гурван шалгуурыг нягталлаа.</strong>
        )}
        <button
          className="primary"
          disabled={!data.draft.trim()}
          onClick={() =>
            download(
              g.id,
              [
                g.output,
                g.task,
                data.draft,
                ...g.criteria.map(
                  (c, i) => (data.checked.includes(i) ? "[✓] " : "[ ] ") + c,
                ),
              ].join("\n\n"),
            )
          }
        >
          <Download />
          Бүтээлээ татах
        </button>
      </section>
    </div>
  );
}
