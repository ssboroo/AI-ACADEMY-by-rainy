import React, { useState } from "react";
import { BookOpenCheck, Check, ChevronRight, LockKeyhole } from "lucide-react";
import { levels, levelOf } from "./level";

export function Series({ ctx, recent }) {
  const items = ctx.lessons.filter((l) => l.series);
  const groups = [...new Set(items.map((l) => l.series))];
  const [selected, choose] = useState(recent?.series || groups[0]);
  const list = items.filter((l) => l.series === selected);
  if (!list.length) return null;
  return (
    <section className="panel stack electives" aria-labelledby="elective-title">
      <div className="inline between">
        <div>
          <small>RAINY · {items.length} ХИЧЭЭЛ</small>
          <h2 id="elective-title">Сонгон суралцах дадлага</h2>
        </div>
        <span className="inline">
          <BookOpenCheck />
          {items.filter((l) => ctx.done.has(l.id)).length} / {items.length}{" "}
          сорил
        </span>
      </div>
      <div className="seriesMenu" role="group" aria-label="Дадлагын сэдэв">
        {groups.map((series) => (
          <button
            key={series}
            className={"soft " + (series === selected ? "active" : "")}
            aria-pressed={selected === series}
            onClick={() => choose(series)}
          >
            {series}
          </button>
        ))}
      </div>
      <div className="electiveList" key={selected}>
        {list.map((l, i) => (
          <a key={l.id} href={"#lesson/" + l.id}>
            <b>
              {ctx.done.has(l.id) ? <Check /> : String(i + 1).padStart(2, "0")}
            </b>
            <div className="grow">
              {l.title}
              <small>
                {levels[levelOf(l.course)].title} · {l.free ? "Үнэгүй" : "Pro"}
              </small>
            </div>
            {l.body ? <ChevronRight /> : <LockKeyhole />}
          </a>
        ))}
      </div>
      <small>
        Сэдэв бүр зургаан дадлагатай. Сорилын дүн нийт ахицад орно. Батламж
        авахад эдгээрийг заавал дуусгах шаардлагагүй.
      </small>
    </section>
  );
}

// These diagrams illustrate editing decisions without generating any media.
function MaskDemo() {
  const [x, move] = useState(168);
  const [radius, resize] = useState(34);
  const hit = Math.abs(x - 190) + 10 <= radius;
  const overlaps = x - radius <= 161;
  return (
    <section className="stack tight simulator" aria-label="Маскны туршилт">
      <b>Толбыг бүтэн сонгож, хайрцгийг хамгаалаарай</b>
      <svg
        viewBox="0 0 320 126"
        role="img"
        aria-label="Зүүн талд цайны хайрцаг, баруун талд толбо, тойрог дотор сонгосон хэсэг"
      >
        <rect width="320" height="126" rx="10" fill="#dfe6ed" />
        <path fill="#b5c1cc" d="M0 97H320V126H0Z" />
        <ellipse cx="112" cy="102" rx="72" ry="6" fill="#263f4970" />
        <path fill="#207766" d="M49 27H150V101H49Z" />
        <path fill="#90ba9e" d="M49 27L66 16H161L150 27Z" />
        <path fill="#124c45" d="M150 27L161 16V88L150 101Z" />
        <rect x="67" y="39" width="67" height="48" rx="4" fill="#ffedc8" />
        <text
          x="101"
          y="69"
          fontSize="15"
          fill="#124c45"
          fontWeight="bold"
          textAnchor="middle"
        >
          ЦАЙ
        </text>
        <circle cx="190" cy="59" r="10" fill="#865c4e" />
        <circle
          cx={x}
          cy="59"
          r={radius}
          fill="#ffffff99"
          stroke={hit && !overlaps ? "#0c7052" : "#b53b0b"}
          strokeWidth="2"
          strokeDasharray="5 3"
        />
      </svg>
      <label>
        Маскны төв · {x}
        <input
          type="range"
          min="60"
          max="265"
          value={x}
          onChange={(e) => move(+e.target.value)}
        />
      </label>
      <label>
        Радиус · {radius}
        <input
          type="range"
          min="6"
          max="48"
          value={radius}
          onChange={(e) => resize(+e.target.value)}
        />
      </label>
      <p role="status">
        {overlaps
          ? "Сонголт хайрцагт хүрлээ. Баруун тийш шилжүүлж эсвэл хүрээг багасга."
          : !hit
            ? "Толбоны хэсэг гадна үлдлээ. Төв эсвэл хэмжээг өөрчил."
            : "Толбо бүтэн багтлаа. Хайрцаг хамгаалагдсан."}
      </p>
      <small>
        Тасархай тойргийн доторх хэсгийг засна. Төв, радиусын утгыг бүдүүвчийн
        нэгжээр үзүүлэв.
      </small>
    </section>
  );
}
function FrameDemo() {
  const [fps, rate] = useState(16);
  const [frames, change] = useState(81);
  const n = frames - fps * 5;
  return (
    <section className="stack tight simulator" aria-label="Кадрын тооцоолуур">
      <b>Таван секундэд тааруулж үзээрэй</b>
      <label>
        Нийт кадр · {frames}
        <input
          type="range"
          value={frames}
          min="1"
          max="180"
          onChange={(e) => change(+e.target.value)}
        />
      </label>
      <label>
        Секундэд үзүүлэх кадр{" "}
        <select value={fps} onChange={(e) => rate(+e.target.value)}>
          {[12, 16, 24, 25, 30].map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </label>
      <div className="timeStrip" aria-hidden="true">
        <div style={{ width: (100 * frames) / 180 + "%" }} />
        <span style={{ left: (100 * fps * 5) / 180 + "%" }} />
      </div>
      <p role="status">
        {frames} ÷ {fps} = {Number((frames / fps).toFixed(4))} секунд.{" "}
        {n > 0
          ? n + " кадр илүү."
          : n < 0
            ? -n + " кадр дутуу."
            : "Яг 5 секунд боллоо."}
      </p>
      <small>
        Босоо зураас нь таван секундийн зааг. Кадр бүрийг нэг удаа тоглуулж,
        хугацааг дөрвөн орны нарийвчлалтай тоймлов.
      </small>
    </section>
  );
}
export function Experiment({ id }) {
  if (id === "4-64") return <MaskDemo />;
  if (id === "5-84") return <FrameDemo />;
  return null;
}
