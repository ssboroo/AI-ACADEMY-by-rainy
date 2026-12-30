import { MissionIntro } from "./missions";
import { Experiment } from "./series";
import { Studio } from "./studio";
import { studioPath, levels, levelOf } from "./level";
import { toolbook } from "../server/tools";
import { ProjectLink, Notes } from "./projects";
import { Scene } from "./lab";
import React, { useEffect, useState, useRef } from "react";
import {
  go,
  load,
  save,
  Avatar,
  Bar,
  SaveBtn,
  Rows,
  Empty,
  Art,
  date,
  search,
  api,
} from "./common";
import {
  ArrowRight,
  ArrowLeft,
  BookOpen,
  LockKeyhole,
  Check,
  ChevronRight,
  Lightbulb,
  RotateCcw,
  Trophy,
  Printer,
  Search,
  FlaskConical,
  GraduationCap,
} from "lucide-react";
function Back({ to, label }) {
  return (
    <button className="link" onClick={() => go(to)}>
      <ArrowLeft />
      {label}
    </button>
  );
}
function sections(items) {
  const groups = [];
  for (const l of items) {
    const title =
      l.section ||
      (/^[0-9]+-[0-9]+$/.test(l.id) ? "Үндсэн ойлголт" : "Нэмэлт хичээл");
    if (groups.at(-1)?.title !== title)
      groups.push({ title, items: [], offset: items.indexOf(l) });
    groups.at(-1).items.push(l);
  }
  return groups;
}
export function Syllabus({ ctx, lesson, close }) {
  const items = ctx.by(lesson.course),
    n = items.filter((l) => ctx.done.has(l.id)).length;
  const list = useRef(null);
  useEffect(() => {
    const current = list.current?.querySelector('[aria-current="page"]');
    if (current)
      list.current.scrollTop =
        current.offsetTop - list.current.clientHeight / 3;
  }, [lesson.id]);
  return (
    <div className="syllabus stack tight">
      <a
        href={"#course/" + lesson.course}
        onClick={close}
        className="inline link"
      >
        <ArrowLeft size={17} />
        Сургалт руу буцах
      </a>
      <h3>{ctx.courses[lesson.course].title}</h3>
      <div className="between">
        <small>
          {n} / {items.length} хичээл
        </small>
        <b>{Math.round((n / items.length) * 100)}%</b>
      </div>
      <Bar done={n} total={items.length} />
      <div ref={list} className="syllabusList">
        {sections(items).map((g) => (
          <div key={g.offset}>
            <small>{g.title}</small>
            {g.items.map((x, i) => (
              <a
                key={x.id}
                href={"#lesson/" + x.id}
                onClick={close}
                aria-current={x.id === lesson.id ? "page" : undefined}
              >
                <span className={ctx.done.has(x.id) ? "complete" : ""}>
                  {ctx.done.has(x.id) ? (
                    <Check size={15} />
                  ) : !x.body ? (
                    <LockKeyhole size={14} />
                  ) : (
                    String(g.offset + i + 1).padStart(2, "0")
                  )}
                </span>
                {x.focus || x.title}
              </a>
            ))}
          </div>
        ))}
      </div>
      <a href={"#project/" + lesson.course} onClick={close} className="soft">
        <Trophy size={17} />
        Бие даах төсөл
      </a>
    </div>
  );
}
export function Course({ ctx, id }) {
  const course = ctx.courses[id];
  if (!course) return <Empty>Сургалт олдсонгүй.</Empty>;
  const items = ctx.by(id),
    n = items.filter((l) => ctx.done.has(l.id)).length,
    next = items.find((l) => !ctx.done.has(l.id)) || items[0];
  return (
    <div className="stack">
      <Back to="courses" label="Бүх сургалт" />
      <div className="split panel">
        <Art art={course.art} />
        <div className="stack">
          <h1>{course.title}</h1>
          <p>{course.description}</p>
          <small>
            {[
              ...new Set(
                items.map((l) => toolbook[l.tool]?.name).filter(Boolean),
              ),
            ].join(" · ")}
          </small>
          <small>
            {n} / {items.length} хичээл
          </small>
          <Bar done={n} total={items.length} />
          <button className="primary" onClick={() => go("lesson/" + next.id)}>
            {n === items.length ? "Давтах" : n ? "Үргэлжлүүлэх" : "Эхлэх"}
            <ArrowRight />
          </button>
        </div>
      </div>
      {items
        .filter((l) => l.challenge || l.section === "Нэмэлт дадлага")
        .map((l) => (
          <a key={l.id} href={"#lesson/" + l.id} className="panel extraLesson">
            <Lightbulb />
            <div>
              <small>
                Нэмэлт дадлага · {l.free ? "Үнэгүй" : "Pro"} · Тооцоо ба сорил
              </small>
              <h3>{l.title}</h3>
            </div>
            <ArrowRight />
          </a>
        ))}
      {items.some((l) => l.series) && (
        <section className="stack tight">
          <h2>Сонгон суралцах дадлага</h2>
          <Rows
            ctx={ctx}
            items={items.filter((l) => l.series)}
            offset={items.findIndex((l) => l.series)}
          />
        </section>
      )}
      {items.some((l) => l.mission) && (
        <section className="stack tight">
          <h2>Төслөөр сурах</h2>
          {items
            .filter((x) => x.id === x.mission)
            .map((x) => (
              <a
                key={x.id}
                className="panel projectLink"
                href={"#missions/" + x.id}
              >
                <BookOpen />
                <div>
                  <small>
                    Төслийн хичээл ·{" "}
                    {
                      items.filter(
                        (y) => y.mission === x.id && ctx.done.has(y.id),
                      ).length
                    }{" "}
                    / 5
                  </small>
                  <h3>{x.section}</h3>
                </div>
                <ArrowRight />
              </a>
            ))}
        </section>
      )}
      <h2>Үндсэн хичээлүүд</h2>
      <div className="list modules">
        {sections(items)
          .filter(
            (g) =>
              g.title !== "Нэмэлт дадлага" &&
              !g.items[0].series &&
              !g.items[0].mission,
          )
          .map((g) => (
            <details key={g.offset} open={g.items.includes(next)}>
              <summary>
                {g.title}{" "}
                <small>
                  {" "}
                  · {g.items.filter((l) => ctx.done.has(l.id)).length} /{" "}
                  {g.items.length}
                </small>
              </summary>
              <Rows items={g.items} offset={g.offset} ctx={ctx} />
            </details>
          ))}
      </div>
      <ProjectLink id={id} />
    </div>
  );
}
export function Teacher({ children }) {
  return (
    <div className="teacher">
      <Avatar />
      <div>
        <b>Rainy багш</b>
        <div aria-live="polite">{children}</div>
      </div>
    </div>
  );
}
const shuffle = (a) => {
  let s = a.slice();
  for (let i = s.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [s[i], s[j]] = [s[j], s[i]];
  }
  return s;
};
export function Lesson({ ctx, id }) {
  const l = ctx.lessons.find((l) => l.id === id);
  if (!l) return <Empty>Хичээл олдсонгүй.</Empty>;
  if (!l.body)
    return (
      <div className="stack">
        <Back to={"course/" + l.course} label={ctx.courses[l.course].title} />
        <div className="panel center stack">
          <LockKeyhole size={36} />
          <h1>{l.focus || l.title}</h1>
          <small>
            {toolbook[l.tool]?.name} · {levels[levelOf(l.course)].title} түвшин
          </small>
          <p>
            Энэ хичээл Pro багцад багтсан. Суурь болон анхан түвшний 40 хичээлд
            үнэгүй хамрагдаарай.
          </p>
          <button className="primary" onClick={() => go("plans")}>
            Багц үзэх <ArrowRight />
          </button>
          {!ctx.user && (
            <button className="link" onClick={ctx.sign}>
              Нэвтрэх
            </button>
          )}
        </div>
      </div>
    );
  return <Study key={l.id + "/" + (ctx.user?.id || 0)} ctx={ctx} l={l} />;
}
function Study({ ctx, l }) {
  const [stage, setStage] = useState(0),
    [tip, setTip] = useState(""),
    [selected, pick] = useState([]),
    [bad, setBad] = useState(""),
    [errors, miss] = useState(0),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [actions] = useState(() => {
    const s = shuffle(l.steps);
    return s[0] === l.steps[0] ? [s[1], s[2], s[0]] : s;
  });
  const challenge = l.challenge;
  const [checkpoint, record] = useState(null);
  const [choices] = useState(() =>
    shuffle([
      l.wrong,
      l.correct,
      ...(challenge ? [challenge.alternative] : []),
    ]),
  );
  const pathMode = !!l.focus && ctx.path.endsWith("/path");
  const featured = l.mission
    ? ctx.lessons.filter((x) => x.mission === l.mission)
    : l.series
      ? ctx.lessons.filter((x) => x.series === l.series)
      : pathMode
        ? studioPath(ctx)
        : [];
  const stop = featured.findIndex((x) => x.id === l.id);
  const group = ctx.by(l.course),
    pos = group.indexOf(l),
    next =
      pathMode || l.series || l.mission
        ? featured[stop + 1]
        : group.slice(pos + 1).find((x) => !ctx.done.has(x.id)) ||
          group.find((x) => x.id !== l.id && !ctx.done.has(x.id));
  const lab = [3, 4, 5, 12, 13, 14, 15].includes(l.course);
  const camera =
    l.course === 4 &&
    (["4-3", "4-4"].includes(l.id) ||
      ["Камерын байрлал", "Гэрэлтүүлгийн бүтэц"].includes(l.section));
  const light = l.id === "4-4" || l.section === "Гэрэлтүүлгийн бүтэц";
  const noteKey = "note/" + (ctx.user?.id || 0) + "/" + l.id;
  const [example, showExample] = useState(false);
  const sample = useRef(null);
  useEffect(() => {
    if (example) sample.current?.scrollIntoView({ block: "center" });
  }, [example]);
  useEffect(() => {
    save("last" + (ctx.user?.id || 0), l.id);
    save("guided" + (ctx.user?.id || 0), pathMode);
  }, []);
  function advance(n) {
    if (n <= 1) {
      pick([]);
      record(null);
    }
    setStage(n);
    showExample(false);
    setTip("");
    setBad("");
    window.scrollTo(0, 0);
  }
  function step(s) {
    if (s !== l.steps[selected.length]) {
      setBad(s);
      miss((e) => e + 1);
      setTip(
        !bad
          ? selected.length === 0
            ? "Эхлэхийн өмнө юу бэлэн байх хэрэгтэй вэ? Бусад үйлдэл юунаас хамаарч байгааг бодоорой."
            : "Өмнөх алхмаар юу олж авсан бэ? Түүнийг ашиглах үйлдлийг олоорой."
          : "Дараагийн алхам нь “" + l.steps[selected.length] + "”.",
      );
      return;
    }
    pick([...selected, s]);
    setBad("");
    setTip(
      selected.length === 2
        ? challenge
          ? "Дараалал зөв байна. Одоо өөрөө тооцоод хариугаа оруулаарай."
          : "Бүх алхам зөв байна. Одоо бодит жишээ дээр шийдвэр гаргая."
        : "Зөв! Дараагийн алхам аль вэ?",
    );
  }
  async function answer(s) {
    if (s !== l.correct) {
      setBad(s);
      miss((e) => e + 1);
      setTip(
        (challenge ? challenge.feedback[s === l.wrong ? 0 : 1] : l.hint) +
          " Дахиад бодоод үзье.",
      );
      return;
    }
    if (challenge && checkpoint !== challenge.answer) return;
    setBusy(true);
    setError("");
    try {
      await ctx.complete({
        id: l.id,
        answer: s,
        steps: selected,
        errors,
        ...(challenge ? { checkpoint } : {}),
      });
      advance(3);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="study lessonGrid">
      <div className="lessonHeading stack">
        <div className="between">
          <Back to={"course/" + l.course} label={ctx.courses[l.course].title} />
          <SaveBtn ctx={ctx} id={l.id} />
        </div>
        <small>
          {l.mission
            ? "Төслийн хичээл " + (stop + 1) + " / " + featured.length
            : l.series
              ? l.series + " · Дадлага " + (stop + 1) + " / " + featured.length
              : pathMode
                ? levels[levelOf(l.course)].title +
                  " · Дадлага " +
                  (stop + 1) +
                  " / " +
                  featured.length
                : challenge
                  ? "Нэмэлт дадлага"
                  : "Хичээл " + (pos + 1) + " / " + group.length}{" "}
          · {l.term}
        </small>
        <h1>{l.focus || l.title}</h1>
        <div className="phases" aria-label="Хичээлийн үе шат">
          {["AI дадлага", "Дараалал", "Сорил"].map((s, i) => (
            <button
              key={s}
              disabled={i >= stage || busy}
              aria-current={i === stage ? "step" : undefined}
              onClick={() => advance(i)}
            >
              <span>{i < stage ? <Check size={15} /> : i + 1}</span>
              {s}
            </button>
          ))}
        </div>
      </div>
      <div className="coach panel stack tight">
        <img src="/rainy.webp" alt="" width="780" height="520" />
        <div className="coachBody stack tight">
          <h3>Rainy багш</h3>
          <div className="advice" aria-live="polite">
            {tip ||
              [
                l.mission
                  ? "А жишээний хоёр хариуг тав дахь алхамд харьцуулна. Долоо дахь алхамд Б нөхцөлийн шийдлээ бичээд төслийн дэвтэртээ хадгалаарай."
                  : challenge
                    ? "Энэ дадлага төгсөлтийн шаардлагад орохгүй. Эхлээд жишээг судалж, дараа нь өөр тоотой бодлогыг бие даан бодоорой."
                    : camera
                      ? light
                        ? "Гэрлийн чиглэлийг өөрчлөхөд гэрийн сүүдэр хаашаа шилжиж байгааг ажиглаарай."
                        : "Камерын нэг тохиргоог өөрчлөөд, өмнөх харагдацтай нь харьцуулаарай."
                      : "Эхлээд хүсэлтээ туршаарай. Тав дахь алхамд хариугаа жишигтэй тулгаад, долоо дахь алхамд бие даан бүтээл хийнэ.",
                "Үйлдлүүдийг хийх дарааллаар нь нэг нэгээр сонгоорой.",
                "Сурсан зүйлээ ашиглаад зөв хариултыг сонгоорой.",
                errors
                  ? "Сайн ажиллалаа! Алдсан зүйлээ бататгахын тулд 15 минутын дараа давтаарай."
                  : "Сайн байна! Та бүх алхмыг зөв гүйцэтгэлээ.",
              ][stage]}
          </div>
          {stage === 0 && !challenge && !l.series && !l.mission && (
            <button
              className="soft"
              aria-expanded={example}
              onClick={() => showExample(!example)}
            >
              <Lightbulb />
              {example ? "Жишээг хаах" : "Жишээ үзэх"}
            </button>
          )}
          {stage !== 0 && (
            <button className="soft" disabled={busy} onClick={() => advance(0)}>
              <RotateCcw />
              Дахин унших
            </button>
          )}
          <Notes key={noteKey} name={noteKey} />
        </div>
      </div>
      <section className="lessonContent panel stack">
        {stage === 0 && (
          <>
            {l.series && (
              <div className="stack tight">
                <small>
                  Сонгон суралцах дадлага · Батламж авахад заавал үзэхгүй
                </small>
                <p className="instruction">{l.body}</p>
                <div className="example">
                  <small>Жишээ</small>
                  <p>{l.example}</p>
                </div>
                <Experiment id={l.id} />
              </div>
            )}
            {l.mission && <MissionIntro l={l} items={featured} ctx={ctx} />}
            <Studio l={l} ctx={ctx} onQuiz={() => advance(1)} />
            {!l.series && !l.mission && (
              <div className="stack tight">
                <small>Хичээлийн тайлбар{l.focus ? " · " + l.title : ""}</small>
                <p className="instruction">{l.body}</p>
                {l.context && <p>{l.context}</p>}
              </div>
            )}
            {(example || challenge) && (
              <div className="example" ref={sample}>
                <small>Жишээ</small>
                <p>{l.example || l.hint}</p>
              </div>
            )}
            {camera && <Scene embedded={l.id} light={light} />}
            <div className="workflow">
              <h3>{l.section ? "Ажлын дараалал" : "Хэрхэн хийх вэ?"}</h3>
              <ol>
                {l.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </div>
            {l.task && !l.mission && (
              <Practice
                l={l}
                hideExample={() => showExample(false)}
                title={l.transfer ? "Шинэ нөхцөлд турших" : undefined}
              />
            )}
            {lab && (
              <button
                className="link"
                onClick={() =>
                  go(
                    "lab/" +
                      ([3, 12, 13].includes(l.course)
                        ? "prompt"
                        : [5, 15].includes(l.course) &&
                            ![4, 5, 6].includes(pos) &&
                            l.section !== "Камерын зам"
                          ? "sim"
                          : "scene") +
                      "/" +
                      l.id,
                  )
                }
              >
                <FlaskConical />
                Лабораторид турших
              </button>
            )}
            <button className="primary" onClick={() => advance(1)}>
              Дасгал хийх <ArrowRight />
            </button>
          </>
        )}
        {stage === 1 && (
          <>
            <div className="stack tight">
              {[
                ...selected,
                ...actions.filter((s) => !selected.includes(s)),
              ].map((s) => (
                <button
                  key={s}
                  className={
                    "choice " +
                    (selected.includes(s) ? "good" : s === bad ? "bad" : "")
                  }
                  disabled={selected.includes(s)}
                  onClick={() => step(s)}
                >
                  <span>
                    {selected.includes(s) ? selected.indexOf(s) + 1 : "?"}
                  </span>
                  {s}
                </button>
              ))}
            </div>
            {challenge && selected.length === 3 && (
              <Checkpoint
                challenge={challenge}
                onError={() => miss((e) => e + 1)}
                onPass={(n) => {
                  record(n);
                  setTip(
                    "Тооцоо зөв байна. Доорх тайлбартай бодолтоо тулгаад сорилд ороорой.",
                  );
                }}
              />
            )}
            <button
              className="primary"
              disabled={
                selected.length !== 3 || (challenge && checkpoint === null)
              }
              onClick={() => advance(2)}
            >
              Өөрийгөө шалгах <ArrowRight />
            </button>
          </>
        )}
        {stage === 2 && (
          <>
            {l.mission && <small>Б · Бие даах сорил</small>}
            {l.context && <div className="example">{l.context}</div>}
            <h2>{l.question}</h2>
            {choices.map((s, i) => (
              <button
                key={s}
                className={"choice " + (s === bad ? "bad" : "")}
                onClick={() => answer(s)}
                disabled={busy}
              >
                <span>{"ABC"[i]}</span>
                {s}
              </button>
            ))}
            {bad && (
              <div className="example" role="status">
                {tip}
              </div>
            )}
            {error && <p role="alert">{error}</p>}
          </>
        )}
        {stage === 3 && (
          <>
            <h2 className="inline">
              <Trophy />
              Хичээл дууслаа
            </h2>
            <p className="promptText">{l.mission ? l.solution : l.hint}</p>
            {l.mission && (
              <a className="inline link" href={"#missions/" + l.mission}>
                Төслийн дэвтэр рүү очих <ArrowRight />
              </a>
            )}
            {l.series && (
              <p>
                {next
                  ? "Дараагийн дадлага · " + next.title
                  : "Энэ сэдвийн сүүлийн дадлага. Нүүр хуудаснаас өөр сэдэв сонгож болно."}
              </p>
            )}
            {pathMode &&
              (next ? (
                <p>
                  Дараагийн дадлага · {next.focus} · {toolbook[next.tool].name}
                  {next.free ? "" : " · Pro"}
                </p>
              ) : (
                <p>
                  Сонгосон замын сүүлийн дадлага. Өмнөх дадлагын ажлуудаа
                  шалгаж, төслийн тайлангаа бэлтгээрэй.
                </p>
              ))}
            {!next && !l.series && !l.mission && <ProjectLink id={l.course} />}
            {!ctx.user && (
              <p>
                Ахиц энэ төхөөрөмж дээр хадгалагдлаа. Сертификат авахын тулд
                бүртгэлээрээ нэвтэрч дасгалаа баталгаажуулна уу.
              </p>
            )}
            <div className="inline">
              <button
                className="primary"
                onClick={() =>
                  go(
                    next
                      ? "lesson/" + next.id + (pathMode ? "/path" : "")
                      : l.mission
                        ? "missions/" + l.mission
                        : l.series
                          ? "home"
                          : "progress",
                  )
                }
              >
                {next
                  ? "Дараагийн хичээл"
                  : l.mission
                    ? "Тайлангаа бэлтгэх"
                    : l.series
                      ? "Сэдэв сонгох"
                      : "Миний ахиц"}
                <ArrowRight />
              </button>
              <button className="soft" onClick={() => go("course/" + l.course)}>
                Хичээлүүд
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
export function Progress({ ctx }) {
  return (
    <div className="stack">
      <h1>Миний ахиц</h1>
      <div className="grid">
        {[
          [
            BookOpen,
            ctx.done.size + " / " + ctx.lessons.length,
            "Дууссан хичээл",
          ],
          [RotateCcw, ctx.reviews.length, "Давтах хичээл"],
          [GraduationCap, ctx.certs.length, "Сертификат"],
        ].map(([Icon, n, t]) => (
          <div className="panel stack tight" key={t}>
            <Icon />
            <h2>{n}</h2>
            <p>{t}</p>
          </div>
        ))}
      </div>
      {!ctx.user && (
        <Teacher>
          Зочны ахиц энэ хөтөч дээр хадгалагдана. Бүртгэлээрээ нэвтэрч ахицаа
          баталгаажуулбал бүлэг бүрийн төгсгөлд Rainy Academy-ийн сертификат
          авна.
        </Teacher>
      )}
      {ctx.certs.map((c) => (
        <button
          key={c.code}
          className="soft"
          onClick={() => go("certificate/" + c.code)}
        >
          <Trophy />
          {ctx.courses[c.course].title} · Сертификат
        </button>
      ))}
      {ctx.user && (
        <a className="panel projectLink" href="#account">
          <GraduationCap />
          <div>
            <small>Багшийн үнэлгээ · 5 шалгуур</small>
            <h3>Төгсөлтийн төсөл ба батламж</h3>
          </div>
          <ArrowRight />
        </a>
      )}
      {ctx.corrections.length > 0 && (
        <section className="stack panel tight corrections">
          <h2>Алдаагаа засах</h2>
          <p>
            Сүүлийн оролдлогод алдсан хичээлүүд. Дараалал болон сорилыг алдаагүй
            гүйцэтгэвэл энэ жагсаалтаас хасагдана.
          </p>
          <Rows ctx={ctx} items={ctx.corrections} />
        </section>
      )}
      <h2>Давтлага</h2>
      {ctx.reviews.length ? (
        <Rows items={ctx.reviews} ctx={ctx} />
      ) : (
        <p>
          Одоогоор хугацаа нь болсон давтлага алга. Алдсан дасгалыг 15 минутын
          дараа, зөв хийснийг маргааш дахин үзээрэй.
        </p>
      )}
      <h2>Чиглэл тус бүрээр</h2>
      <div className="list">
        {ctx.courses.map((c) => {
          const items = ctx.by(c.id),
            n = items.filter((l) => ctx.done.has(l.id)).length;
          return (
            <button
              className="rowbtn"
              key={c.id}
              onClick={() => go("course/" + c.id)}
            >
              <div className="grow">
                <div className="between">
                  <b>{c.title}</b>
                  <small>
                    {n}/{items.length}
                  </small>
                </div>
                <Bar done={n} total={items.length} />
              </div>
              <ChevronRight />
            </button>
          );
        })}
      </div>
    </div>
  );
}
export function Glossary({ ctx }) {
  const [q, set] = useState("");
  const items = search(q, ctx.lessons).sort((a, b) =>
    a.term.localeCompare(b.term),
  );
  return (
    <div className="stack">
      <h1>Нэр томьёоны сан</h1>
      <Teacher>
        Англи, монгол үгээр хайж үзээрэй. Жишээлбэл “prompt gej yu ve” гэж бичиж
        болно. Би бэлдсэн хичээлүүдээсээ хайж тайлбарлана.
      </Teacher>
      <label className="search wide">
        <Search />
        <input
          value={q}
          onChange={(e) => set(e.target.value)}
          placeholder="Үг, ойлголт хайх"
        />
      </label>
      {items.length ? (
        <div className="list">
          {items.map((l) => (
            <details key={l.id}>
              <summary>
                {l.term} · {l.title}
              </summary>
              <p>{l.body || "Дэлгэрэнгүй тайлбар Pro багцад багтсан."}</p>
              <button className="link" onClick={() => go("lesson/" + l.id)}>
                Хичээл үзэх <ArrowRight />
              </button>
            </details>
          ))}
        </div>
      ) : (
        <Empty>Тохирох нэр томьёо олдсонгүй.</Empty>
      )}
    </div>
  );
}
export function Certificate({ code }) {
  const [c, set] = useState(null);
  useEffect(() => {
    api("certificate/" + code)
      .then(set)
      .catch(() => set(false));
  }, [code]);
  return c === false ? (
    <Empty>Сертификат шалгаж чадсангүй.</Empty>
  ) : (
    c && (
      <div className="stack center">
        <div className="cert panel stack center">
          <img src="/mark.svg" width="62" />
          <b>RAINY AI ACADEMY</b>
          <h1>Сертификат</h1>
          <h2>{c.name}</h2>
          <p>“{c.title}” сургалтын бүх үндсэн дасгалыг амжилттай дуусгав.</p>
          <b>{date(c.created)}</b>
          <small>Хувийн платформын сургалтын батламж</small>
          <small>
            {location.origin}/#certificate/{c.code}
          </small>
        </div>
        <button className="primary" onClick={() => print()}>
          <Printer />
          Хэвлэх / PDF
        </button>
      </div>
    )
  );
}
function Practice({ l, hideExample, title = "Бие дааж туршаарай" }) {
  const [draft, set] = useState(""),
    [shown, reveal] = useState(false);
  return (
    <section className="stack tight practice">
      <h3>{title}</h3>
      {l.unitPart && !l.transfer && (
        <small>Эхлээд өөрөө хариулаарай. Бичиж эхлэхэд жишээ хаагдана.</small>
      )}
      <label>
        {l.task}
        <textarea
          maxLength={2400}
          rows={3}
          value={draft}
          onChange={(e) => set(e.target.value)}
          onFocus={() => {
            if (l.unitPart && !l.transfer) hideExample();
          }}
          placeholder="Өөрийн хариуг энд бичээрэй…"
        />
      </label>
      <small>
        Энэ хэсгээс гарахад бичсэн хариулт арилна. Энэ талбарт бичсэн зүйлийг
        серверт илгээхгүй.
      </small>
      {l.challenge && (
        <div className="stack tight">
          <b>Өөрийгөө үнэлээрэй</b>
          {l.challenge.criteria.map((c) => (
            <label key={c} className="criterion">
              <input type="checkbox" />
              {c}
            </label>
          ))}
        </div>
      )}
      <button
        className="soft"
        aria-expanded={shown}
        onClick={() => reveal(!shown)}
      >
        {shown ? "Хариуг нуух" : "Жишиг хариутай тулгах"}
      </button>
      {shown && (
        <div className="example">
          <small>Жишиг хариу</small>
          <p>{l.solution}</p>
        </div>
      )}
    </section>
  );
}

function Checkpoint({ challenge: c, onPass, onError }) {
  const [input, write] = useState(""),
    [tries, retry] = useState(0),
    [passed, pass] = useState(false),
    [message, say] = useState("");
  function check(e) {
    e.preventDefault();
    if (passed) return;
    const s = input.trim();
    if (!/^(?:[0-9]+|[0-9]{1,3}(?:[ ,\u00a0\u202f][0-9]{3})+)$/.test(s)) {
      say("Зөвхөн бүхэл тоо оруулна уу. Хэмжих нэгжийг бичих шаардлагагүй.");
      return;
    }
    const n = Number(s.replace(/[ ,\u00a0\u202f]/g, ""));
    if (n !== c.answer) {
      onError();
      retry(tries + 1);
      say("Дахиад бодоорой. " + c.clue);
      return;
    }
    pass(true);
    onPass(n);
    say("Зөв! " + c.explanation);
  }
  return (
    <form className="stack tight example checkpoint" onSubmit={check}>
      <h3>Тооцоогоо шалгаарай</h3>
      <label>
        {c.prompt}
        <input
          aria-label="Тооцооны хариу"
          type="text"
          inputMode="numeric"
          maxLength={18}
          placeholder="Бүхэл тоогоор бичнэ үү"
          value={input}
          onChange={(e) => write(e.target.value)}
          readOnly={passed}
        />
      </label>
      {!passed && <button className="soft">Хариугаа шалгах</button>}
      <p role="status">{message}</p>
      {!passed && tries >= 2 && (
        <details>
          <summary>Бодолтыг харах</summary>
          <p>{c.explanation}</p>
        </details>
      )}
    </form>
  );
}
