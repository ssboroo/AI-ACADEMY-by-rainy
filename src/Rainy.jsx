import { World } from "./World";
import { Cover } from "./Art";
import { Start, starts } from "./Start";
import { Guide } from "./Guide";
import React, { useEffect, useState, useRef } from "react";
import { api, go, load, save, Bar, Avatar } from "./common";
import {
  Check,
  LockKeyhole,
  ChevronRight,
  ArrowLeft,
  FolderOpen,
  FileText,
  MousePointer2,
  ClipboardCheck,
  Download,
} from "lucide-react";
const phases = [
  "Тайлбар",
  "Үзүүлэн",
  "Харьцуулалт",
  "Дагуулж хийх",
  "Алдаа засах",
  "Бие даалт",
  "Шалгалт",
  "Давтлага",
  "Бүтээлийн сан",
];
const actions = ["Даалгавар", "Засвар", "Хяналт"];
const icons = [FileText, MousePointer2, ClipboardCheck];
const tips = [
  "Эхлээд хүссэн эцсийн үр дүнгээ ол. Хийх зүйлээ нэрлэж чадахгүй бол асуултаа хоёр хэсэгт хуваа.",
  "Ганц өөрчлөлт хий. Үр дүн өөрчлөгдвөл яг аль засвар нөлөөлснийг мэднэ.",
  "Эхний нөхцөлтэй мөр бүрийг тулга. Алдаа үлдсэн бол засвартаа эргэж оч.",
];
const reasons = [
  "Эх файлаа хамгаалбал буруу үйлдлийн дараа анхны хувилбартаа эргэж очиж чадна.",
  "Туслахад өгөөгүй баримтыг хариунаас нь баттай мэдэх боломжгүй. Тоо, нэр, огноог эхээс шалга.",
  "Сайн хүсэлт хоёр өөр хүн уншихад адилхан шалгаж болох үр дүн заадаг.",
  "Зөв харагдсан хүснэгтийн томьёо нэг мөр алгассан байж болно. Захын мөрүүдийг тусад нь шалга.",
  "Зургийг жижигрүүлэхэд гол зүйл харагдахгүй бол чимэглэлээ багасга. Дараа нь бүтэн хэмжээгээр нарийвчлалыг шалга.",
  "Кадрын төгсгөл ба дараагийн эхлэлийг зэрэгцүүлж харвал хөдөлгөөний тасалдал амархан мэдэгдэнэ.",
  "Чанга сонсогдох нь үг тод байгааг батлахгүй. Нүдээ аниад сонссон өгүүлбэрээ бичиж эхтэй нь тулга.",
  "Анхаарал татсан зар заавал борлуулалт авчрахгүй. Үр дүнгээ сонгосон зорилгоороо хэмж.",
  "Хүссэн үйлдлээ оролт ба хүлээх үр дүнгээр тодорхойлбол өөр хүн ч давтаж шалгаж чадна.",
  "Ажлыг автоматаар олон давтахаас өмнө алдаатай нэг хүсэлт хаана зогсохыг турш.",
  "Төслийг хүлээн авах хүн таны тусламжгүйгээр үр дүнг давтаж чадвал заавар тань ойлгомжтой болжээ.",
];
const path = (a, b, c) =>
  "rainy/" +
  a +
  (b === undefined ? "" : "/" + b + (c === undefined ? "" : "/" + c));
const now = () => Date.now();
export function Rainy({ ctx }) {
  const [, a, b, c] = ctx.path.split("/"),
    key = "rainy-v1-" + (ctx.user?.id || "guest");
  const [menu, M] = useState(null),
    [unit, U] = useState(null),
    [err, E] = useState(""),
    [works, W] = useState(() => load(key, {}));
  const stage = /^(10|[0-9])$/.test(a) ? menu?.[a] : null,
    topic = /^([0-9]|1[0-4])$/.test(b) ? stage?.topics?.[b] : null,
    can = topic && (ctx.pro || topic.free);
  useEffect(() => {
    let live = true;
    async function init() {
      try {
        const m = await api("rainy");
        if (!live) return;
        M(m);
        const t = m[a]?.topics?.[b];
        if (t && (t.free || ctx.pro)) {
          const u = await api("rainy/" + a + "/" + b);
          if (live) U(u);
        }
      } catch (e) {
        if (live) E(e.message);
      }
    }
    init();
    return () => {
      live = false;
    };
  }, [ctx.pro, ctx.user?.id]);
  const ids = Object.keys(works),
    due = ctx.user
      ? ctx.progress
          .filter((x) => x.due <= now())
          .sort((a, b) => a.due - b.due)
          .map((x) => x.lesson)
      : ids.filter((k) => works[k].due <= now());
  const count = (k) =>
    [...new Set([...ids, ...ctx.done])].filter((id) => id.startsWith(k + "/"))
      .length;
  const store = (next) => {
    if (!save(key, next)) return false;
    W(next);
    return true;
  };
  if (err) return <p role="alert">{err}</p>;
  if (!menu) return <p>Хөтөлбөрийг нээж байна…</p>;
  if (a === "work")
    return (
      <div className="stack">
        <a href="#rainy">← Хөтөлбөр</a>
        <h1>Миний бүтээлүүд</h1>
        <p>
          Бүтээлүүд зөвхөн энэ хөтөч дотор хадгалагдана. Хуваалцдаг төхөөрөмж
          дээр нууц мэдээлэл бүү бичээрэй.
        </p>
        {ids.length === 0 ? (
          <p>Хичээлийн ес дэх алхамд хадгалсан ажил энд харагдана.</p>
        ) : (
          <button
            className="soft"
            onClick={() => {
              const link = document.createElement("a");
              link.href = URL.createObjectURL(
                new Blob(
                  [
                    ids
                      .map(
                        (k) =>
                          works[k].name +
                          "\n" +
                          works[k].text +
                          "\n" +
                          works[k].proof,
                      )
                      .join("\n\n"),
                  ],
                  { type: "text/plain;charset=utf-8" },
                ),
              );
              link.download = "Rainy-бүтээлүүд.txt";
              link.click();
              setTimeout(() => URL.revokeObjectURL(link.href), 1000);
            }}
          >
            <Download />
            Бүгдийг татах
          </button>
        )}
        {ids
          .sort((x, y) => works[y].at - works[x].at)
          .map((id) => (
            <article className="panel stack tight" key={id}>
              <a href={"#rainy/" + id}>
                <b>{works[id].name} ↗</b>
              </a>
              <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                {works[id].text}
              </p>
              <p>{works[id].proof}</p>
              <button
                className="link"
                onClick={() => {
                  if (confirm("Энэ бүтээл болон түүний ахицыг арилгах уу?")) {
                    const n = { ...works };
                    delete n[id];
                    store(n);
                  }
                }}
              >
                Устгах
              </button>
            </article>
          ))}
      </div>
    );
  if (!stage)
    return (
      <div className="stack">
        {ctx.path === "levels" ? (
          <h1>Сургалтын хөтөлбөр</h1>
        ) : (
          <Start menu={menu} pro={ctx.pro} />
        )}
        {Number.isInteger(ctx.user?.level) && menu[ctx.user.level] && (
          <a className="primary" href={"#rainy/" + ctx.user.level}>
            Үргэлжлүүлэх · {menu[ctx.user.level].name}
          </a>
        )}
        <div className="inline">
          <a href="#rainy/work" className="soft">
            <FolderOpen />
            Миний бүтээлүүд · {ids.length}
          </a>
          {due.length > 0 && (
            <a className="primary" href={"#rainy/" + due[0]}>
              Давтах · {due.length}
            </a>
          )}
        </div>
        <div className="grid">
          {menu.map(({ name, level, topics }) => (
            <a
              key={level}
              href={"#" + path(level)}
              className="panel stack tight"
            >
              <Cover a={level} />
              <b style={{ color: "var(--strong)" }}>{level}-р түвшин</b>
              <h2>{name}</h2>
              <small>
                {topics[0].title} → {topics.at(-1).title}
              </small>
              <Bar done={count(level)} total={topics.length * 10} />
              <small>
                {count(level)} / {topics.length * 10} хичээл
              </small>
            </a>
          ))}
        </div>
        <p>
          Энд хийсэн дадлага энэ хөтөч дээр хадгалагдана. Батламжийн шалгуур,
          төгсөлтийн ажлыг “Миний бүртгэл” хэсгээс үзнэ үү.
        </p>
      </div>
    );
  const back = topic ? path(a) : "rainy";
  if (can && unit?.lessons?.[c] && /^\d$/.test(c))
    return <Coach {...{ ctx, unit, topic, a, b, c, works, store }} />;
  return (
    <div className="stack">
      <a href={"#" + back} className="inline">
        <ArrowLeft />
        Буцах
      </a>
      <h1>{topic?.title || stage.name}</h1>
      {!topic && ctx.user && (
        <button
          className="soft"
          disabled={ctx.user.level === +a}
          onClick={async () => {
            try {
              await api("level", { level: +a });
              await ctx.refresh();
            } catch (e) {
              E(e.message);
            }
          }}
        >
          {ctx.user.level === +a
            ? "Миний сонгосон түвшин"
            : "Энэ түвшнийг сонгох"}
        </button>
      )}
      {!topic ? (
        <div className="artList">
          {stage.topics.map(({ title, free }, i) => (
            <a href={"#" + path(a, i)} key={i}>
              <Cover a={a} b={i} />
              <b>
                {i + 1}. {title}
              </b>
              <small>
                {free ? "Үнэгүй" : ctx.pro ? "" : "Pro"} · {count(a + "/" + i)}
                /10
              </small>
              {!free && !ctx.pro ? <LockKeyhole /> : <ChevronRight />}
            </a>
          ))}
        </div>
      ) : !can ? (
        <a className="primary" href="#plans">
          Pro эрхийн мэдээлэл
        </a>
      ) : unit ? (
        <>
          <p>{unit.task}.</p>
          <div className="artList">
            {unit.lessons.map(([title], i) => (
              <a key={i} href={"#" + path(a, b, i)}>
                <Cover a={a} b={b} c={i} />
                {i + 1}. {title}
                {ctx.done.has([a, b, i].join("/")) ||
                works[a + "/" + b + "/" + i] ? (
                  <Check />
                ) : (
                  <ChevronRight />
                )}
              </a>
            ))}
          </div>
        </>
      ) : (
        <p>Түр хүлээнэ үү…</p>
      )}
    </div>
  );
}
function Coach({ ctx, unit, topic, a, b, c, works, store }) {
  const intro = b === "0" && c === "0" ? starts[a] : null;
  const [skill, good, bad] = unit.lessons[c],
    task = unit.task,
    id = [a, b, c].join("/"),
    prev = works[id];
  const [s, S] = useState(0),
    [pos, P] = useState(0),
    [note, N] = useState(""),
    [errors, F] = useState(0),
    [work, T] = useState(prev?.text || ""),
    [proof, V] = useState(prev?.proof || ""),
    [saved, D] = useState(false);
  const [flip] = useState(() => Math.random() < 0.5);
  const [checks, C] = useState([false, false, false]);
  function fail(msg) {
    N(msg);
    F((v) => v + 1);
  }
  function next() {
    N("");
    S((n) => n + 1);
  }
  const title = topic.title + " · " + skill;
  const items = [
    "Би даалгаврын нөхцөлийг хадгалсан.",
    "Би «" + good + "» гэсэн зөвлөмжийг хэрэгжүүлсэн.",
    "Би үр дүнгээ эхтэй тулгаж, ялгааг бичсэн.",
  ];
  const fields = [
    task,
    good,
    "«" + bad + "» гэсэн алдааг гаргасан эсэхээ шалга.",
  ];
  const list = [good, bad];
  if (flip) list.reverse();
  const lesson = useRef();
  const order = flip ? [1, 2, 0] : [2, 0, 1];
  const find = (selector, i = 0) =>
    lesson.current?.querySelectorAll(selector)[i];
  const act =
    (selector, i = 0) =>
    () =>
      find(selector, i)?.click();
  const focus = (i) => () => {
    const e = find("textarea", i);
    e?.focus();
    e?.scrollIntoView({ block: "center" });
  };
  const forward = { text: "Үргэлжлүүлэх →", run: act(".stepNext") };
  const board = [
    { prompt: task, options: [{ text: good + " →", run: act(".stepNext") }] },
    {
      prompt: "Дараалсан гурван үйлдлийг туршаарай.",
      options: actions.map((text, i) => ({ text, run: () => N(fields[i]) })),
    },
    {
      prompt: "Хоёр аргаас ялгааг нь олж хараарай.",
      options: [
        { text: bad, run: () => N("Засах зүйл · " + good) },
        { text: good, run: () => N("Зөв арга · " + good) },
        forward,
      ],
    },
    {
      prompt:
        pos < 3
          ? "Зөв дарааллаар сонгоорой. " + (pos + 1) + " / 3"
          : "Гурван үйлдэл дууслаа.",
      options:
        pos === 3
          ? [forward]
          : order.map((i, j) => ({
              text: actions[i],
              checked: i < pos,
              disabled: i < pos,
              run: act(".rainDesk button", j),
            })),
    },
    {
      prompt: "Аль зааврыг засах хэрэгтэй вэ?",
      options: list.map((text, i) => ({ text, run: act(".answerChoice", i) })),
    },
    {
      prompt: "Шийдлээ бичээд шалгасан ялгаагаа тайлбарлаарай.",
      options: [
        {
          text: "Миний шийдэл · " + work.trim().length + " тэмдэгт",
          run: focus(0),
        },
        {
          text: "Шалгасан ялгаа · " + proof.trim().length + " тэмдэгт",
          run: focus(1),
        },
        forward,
      ],
    },
    {
      prompt: "Ажлаа шалгаад тохирох мөр бүрийг сонгоорой.",
      options: items.map((text, i) => ({
        text,
        checked: checks[i],
        run: act('input[type="checkbox"]', i),
      })),
    },
    {
      prompt: "Одоо зөв аргыг сонгоорой.",
      options: list.map((text, i) => ({ text, run: act(".answerChoice", i) })),
    },
    {
      prompt: saved ? "Бүтээл хадгалагдлаа." : title,
      options: [
        saved
          ? { text: "Миний бүтээлүүд", run: () => go("rainy/work") }
          : { text: "Бүтээлээ хадгалах", run: act(".saveWork") },
      ],
    },
  ][s];
  if (s === 1 || s === 6) board.options.push(forward);
  async function finish() {
    if (ctx.user)
      try {
        await api("attempt", { id, answer: good, steps: actions, errors });
        await ctx.refresh();
      } catch (e) {
        N(e.message);
        return;
      }
    const at = now();
    if (
      store({
        ...works,
        [id]: {
          name: title,
          text: work,
          proof,
          at,
          due: at + (errors ? 900000 : 86400000),
          errors,
        },
      })
    ) {
      D(true);
      N("");
    } else N("Хөтчийн сан дүүрсэн тул хадгалж чадсангүй. Эхээ хуулж аваарай.");
  }
  return (
    <div className="stack coach">
      <a href={"#" + path(a, b)}>
        ← {topic.title} · Хичээл {+c + 1}/10
      </a>
      <div className="lessonSky">
        <div>
          <h1>{intro?.[0] || skill}</h1>
          <Bar done={s + 1} total={9} />
        </div>
      </div>
      <World index={s} label={phases[s]} board={board} />
      {note && (
        <p role="status" className="labNote">
          {note}
        </p>
      )}
      <section ref={lesson} className="panel stack">
        <div className="inline">
          <Avatar />
          <b>
            Rainy · {s + 1}/9 · {phases[s]}
          </b>
        </div>
        <div className="example">{task}.</div>
        {s === 0 && (
          <>
            <h2>{good}.</h2>
            <p>{intro?.[1] || reasons[a]}</p>
            <p>
              Өнөөдрийн алдаа бол «{bad}» гэсэн сонголт. Дараагийн алхамд зөв
              аргыг туршъя.
            </p>
          </>
        )}
        {s === 1 && <Guide level={+a} />}
        {(s === 1 || s === 3) && (
          <>
            <p>
              {s === 1
                ? "Доорх зурагт нэгээс гурав хүртэлх дарааллыг ажигла. Энэ бол Rainy-ийн дадлагын самбар."
                : "Самбарын гурван товчийг зөв дарааллаар дар. Сүүлд хийсэн үйлдлээ шалгаарай."}
            </p>
            <div className="rainDesk">
              {(s === 1 ? [0, 1, 2] : flip ? [1, 2, 0] : [2, 0, 1]).map((i) => {
                const Icon = icons[i];
                return (
                  <button
                    type="button"
                    disabled={s === 1 || i < pos}
                    key={i}
                    onClick={() => {
                      if (i !== pos) return fail(tips[pos]);
                      P(i + 1);
                      N(fields[i]);
                    }}
                  >
                    {i < pos ? <Check /> : <Icon />}
                    {s === 1 ? i + 1 + ". " : ""}
                    {actions[i]}
                  </button>
                );
              })}
            </div>
            {s === 1 &&
              fields.map((x, i) => (
                <p key={i}>
                  <b>
                    {i + 1}. {actions[i]}
                  </b>{" "}
                  — {x}
                </p>
              ))}
          </>
        )}
        {s === 2 && intro && (
          <>
            <b>Дутуу заавар</b>
            <blockquote>{intro[2]}</blockquote>
            <b>Тодорхой заавар</b>
            <blockquote>{intro[3]}</blockquote>
            <p style={{ whiteSpace: "pre-line" }}>{intro[4]}</p>
            <p>{intro[5]}</p>
          </>
        )}
        {s === 2 && !intro && (
          <>
            <p>Бүдэг хүсэлт</p>
            <blockquote>«{task}. Гоё болго.»</blockquote>
            <p>Шалгаж болох хүсэлт</p>
            <blockquote>
              «{task}. {good}. Өөрчилсөн нэг зүйлээ тайлбарла. Мэдээлэл дутвал
              надаас асуу.»
            </blockquote>
            <p>
              Эхний хүсэлтэд “гоё” гэдгийг юугаар хэмжих нь тодорхойгүй. Хоёр
              дахь хүсэлтэд {skill.toLowerCase()} гэсэн шалгуур бий.
            </p>
          </>
        )}
        {(s === 4 || s === 7) && (
          <>
            <h2>
              {s === 4
                ? "Аль зааврыг засах хэрэгтэй вэ?"
                : "Одоо зөв аргыг сонгоорой."}
            </h2>
            {list.map((x) => (
              <button
                className="soft answerChoice"
                key={x}
                onClick={() =>
                  x === (s === 4 ? bad : good)
                    ? next()
                    : fail(
                        (s === 4
                          ? "Энэ бол зөв арга. "
                          : "Энэ аргыг засах хэрэгтэй. ") +
                          good +
                          ". " +
                          reasons[a],
                      )
                }
              >
                {x}
              </button>
            ))}
          </>
        )}
        {s === 5 && (
          <>
            <label>
              {intro?.[10] ||
                "Өөр жишээ сонгоод «" +
                  skill +
                  "» алхмыг хэрэглэн өөрийн шийдлийг бич."}
              <textarea
                rows={5}
                maxLength={3000}
                value={work}
                onChange={(e) => T(e.target.value)}
              />
            </label>
            <label>
              Өмнөх ба шинэ хувилбарын ямар ялгааг шалгасан бэ?
              <textarea
                rows={3}
                maxLength={1000}
                value={proof}
                onChange={(e) => V(e.target.value)}
              />
            </label>
          </>
        )}
        {s === 6 && (
          <>
            <p>
              Дүрмийн шалгалт нь бичвэрийн урт, давхардал, сонголтыг шалгана.
              Утга, чанарыг та өөрөө дараах шалгуураар үнэлнэ.
            </p>
            <p>{work}</p>
            <p>{proof}</p>
            {items.map((x, i) => (
              <label className="inline" key={x}>
                <input
                  type="checkbox"
                  checked={checks[i]}
                  onChange={() => C(checks.map((v, j) => (i === j ? !v : v)))}
                />
                {x}
              </label>
            ))}
          </>
        )}
        {s === 8 && (
          <>
            <h2>{title}</h2>
            <p>{work}</p>
            <p>{proof}</p>
            <small>
              Дахин давтах хугацаа · {errors ? "15 минутын дараа" : "маргааш"}.
              Бүтээлээ энэ хөтөч дээр хадгална.
            </small>
            {!saved ? (
              <button className="primary saveWork" onClick={finish}>
                Бүтээлээ хадгалах
              </button>
            ) : (
              <div className="inline">
                <a className="soft" href="#rainy/work">
                  Миний бүтээлүүд
                </a>
                <a
                  className="primary"
                  href={"#" + (+c < 9 ? path(a, b, +c + 1) : path(a))}
                >
                  {+c < 9 ? "Дараагийн хичээл" : "Төслүүдээ үзэх"}
                </a>
              </div>
            )}
          </>
        )}
        {note && <p>{note}</p>}
        {!saved && (
          <div className="between">
            {s > 0 && (
              <button
                className="link"
                onClick={() => {
                  S(s - 1);
                  N("");
                  P(0);
                  C([false, false, false]);
                }}
              >
                Буцах
              </button>
            )}
            {![4, 7, 8].includes(s) && (
              <button
                className="primary stepNext"
                disabled={s === 3 && pos !== 3}
                onClick={() => {
                  if (s === 5) {
                    if (work.trim().length < 30 || proof.trim().length < 15)
                      return fail(
                        "Шийдлээ 30-аас, шалгасан ялгаагаа 15-аас доошгүй тэмдэгтээр бичээрэй.",
                      );
                    if (
                      work.trim() === proof.trim() ||
                      work.trim() === task ||
                      work.trim() === good
                    )
                      return fail(
                        "Бэлэн өгүүлбэрийг давтахгүйгээр өөрийн жишээг бичээрэй.",
                      );
                  }
                  if (s === 6 && !checks.every(Boolean))
                    return fail(
                      "Шалгуураа нэг бүрчлэн нягтал. Дутуу бол буцаж засах боломжтой.",
                    );
                  next();
                }}
              >
                Үргэлжлүүлэх <ChevronRight />
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
