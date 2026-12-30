import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  FolderOpen,
  Search,
} from "lucide-react";
import { Bar, Rows, load, search, Empty } from "./common";
import { levels, levelOf } from "./level";
import { download, practiceKey } from "./studio";
import { useDraft, Privacy } from "./projects";

export function Missions({ ctx, id }) {
  const [filter, setFilter] = useState("Бүгд");
  const [q, query] = useState("");
  const lessons = ctx.lessons.filter((l) => l.mission);
  const map = new Map();
  for (const l of lessons) {
    if (!map.has(l.mission)) map.set(l.mission, []);
    map.get(l.mission).push(l);
  }
  if (id)
    return map.has(id) ? (
      <Workbook
        key={id + "/" + (ctx.user?.id || 0)}
        ctx={ctx}
        items={map.get(id)}
      />
    ) : (
      <Empty>Төсөл олдсонгүй.</Empty>
    );
  const projects = [...map.values()].filter((group) => {
    const first = group[0];
    return (
      (filter === "Бүгд" ||
        filter === levels[levelOf(first.course)].title ||
        (filter === "Үнэгүй" && group.some((l) => l.free)) ||
        (filter === "Эхэлсэн" && group.some((l) => ctx.done.has(l.id)))) &&
      (!q.trim() || search(q, group).length > 0)
    );
  });
  return (
    <div className="stack">
      <div className="stack tight">
        <small>RAINY · {lessons.length} ХИЧЭЭЛ</small>
        <h1>Төслөөр сурах</h1>
        <p>
          Төсөл бүрд таван хичээл бий. А жишээг Rainy багштай задлаад Б
          нөхцөлийг бие даан шийдээрэй. Таван хариулт, дүгнэлтээ нэг тайлангаар
          татаж болно.
        </p>
      </div>
      <label className="search wide">
        <Search />
        <input
          value={q}
          onChange={(e) => query(e.target.value)}
          placeholder="Төсөл, хичээл, хэрэгслээр хайх"
          aria-label="Төсөл хайх"
        />
      </label>
      <div className="inline" role="group" aria-label="Төслөө шүүх">
        {["Бүгд", "Үнэгүй", "Эхэлсэн", ...levels.map((l) => l.title)].map(
          (t) => (
            <button
              key={t}
              className={"soft " + (filter === t ? "active" : "")}
              aria-pressed={filter === t}
              onClick={() => setFilter(t)}
            >
              {t}
            </button>
          ),
        )}
      </div>
      <small role="status">
        {projects.length} / {map.size} төсөл · Батламж авахад заавал хийх
        шаардлагагүй.
      </small>
      <div className="missionGrid">
        {projects.map((items) => {
          const first = items[0],
            n = items.filter((l) => ctx.done.has(l.id)).length;
          return (
            <a
              key={first.id}
              className="missionCard panel stack tight"
              href={"#missions/" + first.mission}
            >
              <div className="inline between">
                <small>
                  {levels[levelOf(first.course)].title} ·{" "}
                  {items.every((x) => x.free)
                    ? "Үнэгүй"
                    : items.some((x) => x.free)
                      ? "Хэсэгчлэн үнэгүй"
                      : "Pro"}
                </small>
                {n === items.length ? <Check /> : <ArrowRight />}
              </div>
              <h3>{first.section}</h3>
              <small className="grow">{ctx.courses[first.course].title}</small>
              <Bar done={n} total={items.length} />
              <small>
                {n} / {items.length} хичээл
              </small>
            </a>
          );
        })}
      </div>
      {!projects.length && (
        <Empty>Тохирох төсөл алга. Өөр үг эсвэл түвшин сонгоорой.</Empty>
      )}
    </div>
  );
}

function Workbook({ ctx, items }) {
  const first = items[0],
    sample = items.find((l) => l.body);
  const next = items.find((l) => !ctx.done.has(l.id)) || first;
  const [summary, write, ok] = useDraft(
    "report/" + (ctx.user?.id || 0) + "/" + first.mission,
    "",
  );
  const pages = items.map((l) => ({
    l,
    book: l.body ? load(practiceKey(ctx, l), {}) : {},
  }));
  const written = pages.filter((p) => p.book.work?.trim()).length;
  function exportReport() {
    download(
      "mission-" + first.mission,
      [
        "Rainy AI Academy",
        first.section,
        sample.guide.output,
        "",
        "Б нөхцөл",
        sample.context,
        ...pages.flatMap(({ l, book }, i) => [
          "",
          i + 1 + ". " + l.title,
          l.body ? l.question : "Pro",
          book.work?.trim() || "Бичээгүй",
          ...(book.result?.trim() ? ["Миний ажиглалт", book.result] : []),
          ctx.done.has(l.id) ? "Сорил дууссан" : "Сорил дуусаагүй",
        ]),
        "",
        "Нэгдсэн дүгнэлт",
        summary.trim() || "Бичээгүй",
      ].join("\n"),
    );
  }
  return (
    <div className="stack">
      <a className="inline link" href="#missions">
        <ArrowLeft />
        Бүх төсөл
      </a>
      <section className="stack panel">
        <small>
          {levels[levelOf(first.course)].title} ·{" "}
          {ctx.courses[first.course].title}
        </small>
        <h1>{first.section}</h1>
        {sample ? (
          <p>{sample.guide.output}</p>
        ) : (
          <p>Энэ төслийн хичээлүүд Pro эрхээр нээгдэнэ.</p>
        )}
        {first.guide?.model && (
          <details className="example stack tight">
            <summary>А жишээний гүйцэтгэлийг харах</summary>
            <small>Эх өгөгдөл</small>
            <p>{first.guide.demo}</p>
            <small>Rainy багшийн нэгтгэсэн шийдэл</small>
            <p>{first.guide.model}</p>
          </details>
        )}
        <div className="inline">
          <a className="primary" href={"#lesson/" + next.id}>
            {!next.body
              ? "Pro хичээл үзэх"
              : items.every((x) => ctx.done.has(x.id))
                ? "Давтах"
                : next === first
                  ? "Төсөл эхлэх"
                  : "Үргэлжлүүлэх"}
            <ArrowRight />
          </a>
          <span>
            {items.filter((l) => ctx.done.has(l.id)).length} / {items.length}{" "}
            сорил
          </span>
        </div>
      </section>
      <Rows items={items} ctx={ctx} />
      {sample && (
        <section className="panel stack workbook">
          <div className="inline between">
            <h2>Миний ажлын дэвтэр</h2>
            <small>
              {written} / {items.length} хариулт
            </small>
          </div>
          <p>{sample.context}</p>
          <small>
            Хичээл бүрийн 7-р алхамд бичсэн хариулт энд харагдана. Сорилын дүн
            болон бичсэн хариултын тоог тусад нь харуулна.
          </small>
          {pages.map(({ l, book }) => (
            <details key={l.id}>
              <summary>
                {l.title}
                {book.work?.trim() ? " · Бичсэн" : ""}
              </summary>
              <div className="stack tight">
                <p>{l.question}</p>
                <p className="promptText">
                  {book.work?.trim() || "Хариулт бичээгүй."}
                </p>
                {ctx.done.has(l.id) && l.solution && (
                  <div className="example stack tight">
                    <small>Б нөхцөлийн хариутай тулгаарай</small>
                    <p className="promptText">{l.solution}</p>
                  </div>
                )}
                <a className="inline link" href={"#lesson/" + l.id}>
                  Хичээл рүү очих <ArrowRight />
                </a>
              </div>
            </details>
          ))}
          <label className="stack tight">
            Нэгдсэн дүгнэлт
            <textarea
              rows={5}
              maxLength={5000}
              value={summary}
              onChange={(e) => write(e.target.value)}
              placeholder={sample.guide.output}
            />
          </label>
          <Privacy ok={ok} />
          <button
            className="soft"
            onClick={exportReport}
            disabled={!written && !summary.trim()}
          >
            <Download />
            Төслийн тайлан татах
          </button>
        </section>
      )}
    </div>
  );
}

export function MissionIntro({ l, items, ctx }) {
  return (
    <section className="stack tight missionIntro">
      <a className="inline link" href={"#missions/" + l.mission}>
        <FolderOpen />
        {l.section}
      </a>
      <div className="inline" aria-label="Төслийн хичээлүүд">
        {items.map((x, i) => (
          <a
            className={"soft " + (l.id === x.id ? "active" : "")}
            key={x.id}
            href={"#lesson/" + x.id}
            aria-label={i + 1 + ". " + x.title}
            aria-current={x.id === l.id ? "step" : undefined}
          >
            {ctx.done.has(x.id) ? <Check /> : i + 1}
          </a>
        ))}
      </div>
      <p className="instruction">{l.body}</p>
      <div className="example stack tight">
        <small>А · Хамтдаа задлах жишээ</small>
        <p>{l.guide.demo}</p>
        <b>{l.question}</b>
      </div>
    </section>
  );
}
