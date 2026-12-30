import { practiceText } from "./localPractice";
import { practiceKey, download } from "./studio";
import React, { useState } from "react";
import { Modal, api, save, load } from "./common";
import { toolbook, curriculum } from "../server/tools";
import {
  Check,
  Layers,
  ChevronDown,
  ChevronRight,
  LockKeyhole,
  GraduationCap,
} from "lucide-react";

export const levels = [
  [
    "Суурь",
    "Анхны хүсэлтээ илгээх",
    "ChatGPT-д монголоор бичиж, хариуг нь хуулж, зураг хавсаргаж, бэлэн эхээ хадгална.",
    "Хоёр хувилбартай урилгын эх",
  ],
  [
    "Анхан",
    "AI-г өдөр тутамдаа ашиглах",
    "Хүсэлтээ тодорхой бичиж, хариуг эхтэй тулган, имэйл ба хүснэгт бэлтгэнэ.",
    "Шалгасан баримт, имэйл, тооцооны хүснэгт",
  ],
  [
    "Дунд",
    "Зураг, видео, зар бүтээх",
    "Загваруудын хариуг харьцуулж, зураг, хөдөлгөөн, яриа, хөгжимтэй богино зар төлөвлөнө.",
    "15 секундийн зарын бүтээлийн багц",
  ],
  [
    "Ахисан",
    "Код бичүүлж, ажлаа автоматжуулах",
    "AI-аар веб хуудас бүтээж, кодын засвар, n8n урсгал, цуврал дүрс, локал загвар туршина.",
    "Хайлттай веб хуудас болон туршсан ажлын урсгал",
  ],
  [
    "Мэргэжлийн",
    "Захиалагчид төсөл хүлээлгэн өгөх",
    "Агентын эрхийг хязгаарлаж, хариуг баримтаар үнэлж, зардлаа тооцоод туршилтын тайлангаар төслөө хамгаална.",
    "Бүтээл, сорилын дүн, өртөг, хүлээлгэн өгөх заавар",
  ],
].map(([title, goal, body, output], i) => ({
  title,
  goal,
  body,
  output,
  first: curriculum[i][0],
  courses: curriculum[i],
}));
export const levelOf = (id) => curriculum.findIndex((ids) => ids.includes(id));
export const courseOrder = curriculum.flat();
export const studioPath = (ctx) =>
  courseOrder.flatMap((id) => ctx.by(id).filter((l) => l.focus));

export function Roadmap({ ctx, active }) {
  const [preview, select] = useState(levelOf(active));
  const level = levels[preview];
  const all = studioPath(ctx);
  const featured = all.filter((l) => level.courses.includes(l.course));
  const reports = featured
    .map((l) => ({ l, entry: load(practiceKey(ctx, l), null) }))
    .filter(
      ({ entry }) =>
        entry?.result?.trim() ||
        entry?.work?.trim() ||
        entry?.draft?.trim() ||
        entry?.revision?.trim(),
    );
  const reviewed = reports.filter(
    ({ entry }) =>
      entry.work.trim() && entry.result.trim() && entry.checked.length === 3,
  ).length;
  function portfolio() {
    download(
      "level-" + (preview + 1),
      [
        "Rainy AI Academy",
        level.title + " · " + level.output,
        ...reports.flatMap(({ l, entry }) => [
          "",
          l.focus,
          toolbook[l.tool].name,
          ...practiceText(entry),
          "Миний ажиглалт",
          entry.result,
          "Миний бүтээл",
          entry.work,
          "Өөрийн үнэлгээ " + entry.checked.length + "/3",
        ]),
      ].join("\n"),
    );
  }
  if (!all.length) return null;
  return (
    <section className="roadmap panel stack">
      <div className="between inline">
        <div>
          <small>RAINY · {all.length} ДАДЛАГА</small>
          <h2>AI ашиглаж сурах зам</h2>
        </div>
        <span className="inline">
          <GraduationCap /> {all.filter((l) => ctx.done.has(l.id)).length} /{" "}
          {all.length} сорил
        </span>
      </div>
      <div className="routeSteps" role="group" aria-label="Түвшнээр харах">
        {levels.map((l, i) => (
          <button
            key={i}
            aria-pressed={i === preview}
            onClick={() => select(i)}
          >
            <b>{i + 1}</b>
            {l.title}
          </button>
        ))}
      </div>
      <div className="routeDetail">
        <div className="stack tight">
          <h3>{level.goal}</h3>
          <p>{level.body}</p>
          <small>Бэлтгэх бүтээл</small>
          <b>{level.output}</b>
          <small>
            Энэ хөтөч дээр өөрөө шалгасан бүтээл · {reviewed} /{" "}
            {featured.length}
          </small>
          {reports.length > 0 && (
            <button className="soft" onClick={portfolio}>
              Түвшний тайлан татах
            </button>
          )}
          <a className="link inline" href={"#course/" + level.first}>
            Энэ түвшний эхний сургалт <ChevronRight />
          </a>
        </div>
        <div className="routeList" key={preview}>
          {featured.map((l) => (
            <a href={"#lesson/" + l.id + "/path"} key={l.id}>
              <b>
                {ctx.done.has(l.id) ? (
                  <Check />
                ) : (
                  String(all.indexOf(l) + 1).padStart(2, "0")
                )}
              </b>
              <div className="grow">
                {l.focus}
                <small>
                  {toolbook[l.tool]?.name} · {l.free ? "Үнэгүй" : "Pro"}
                </small>
              </div>
              {l.body ? <ChevronRight /> : <LockKeyhole />}
            </a>
          ))}
        </div>
      </div>
      <small>
        Сонгосон дадлагуудын сорилыг нийт ахицад тооцно. Бүтээлийн үнэлгээг
        өөрөө хийнэ. Rainy дотор дадлага хийхэд гаднын AI бүртгэл, кредит
        хэрэггүй.
      </small>
    </section>
  );
}
export function LevelPicker({ ctx }) {
  const [open, set] = useState(false),
    [busy, wait] = useState(false),
    [err, note] = useState("");
  async function choose(i) {
    wait(true);
    note("");
    try {
      if (ctx.user) await api("level", { level: i });
      else if (!save("level", i))
        throw Error("Төхөөрөмжид тохиргоо хадгалагдсангүй.");
      save("last" + (ctx.user?.id || 0), levels[i].first + "-0");
      save("guided" + (ctx.user?.id || 0), true);
      if (ctx.user) await ctx.refresh();
      else ctx.redraw();
      set(false);
    } catch (e) {
      note(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <button className="soft level" onClick={() => set(true)}>
        <Layers />
        {ctx.level == null
          ? "Түвшин сонгох"
          : levels[ctx.level].title + " түвшин"}
        <ChevronDown />
      </button>
      {open && (
        <Modal title="Суралцах түвшнээ сонгоорой" close={() => set(false)}>
          <p>
            Өөрт ойр тайлбарыг сонгоорой. Хичээлийн дараалал өөрчлөгдөнө. Өмнөх
            ахиц хэвээр үлдэнэ.
          </p>
          {levels.map((l, i) => (
            <button
              className={
                "choice levelChoice " + (ctx.level === i ? "picked" : "")
              }
              key={i}
              disabled={busy}
              onClick={() => choose(i)}
            >
              <span>{ctx.level === i ? <Check /> : i + 1}</span>
              <div>
                <b>
                  {l.title}
                  {i >= 2 ? " · Pro" : ""}
                </b>
                <small>{l.body}</small>
              </div>
            </button>
          ))}
          {err && <p role="alert">{err}</p>}
        </Modal>
      )}
    </>
  );
}
