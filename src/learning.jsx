import React, { useEffect, useState } from "react";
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
            {n} / {items.length} хичээл
          </small>
          <Bar done={n} total={items.length} />
          <button className="primary" onClick={() => go("lesson/" + next.id)}>
            {n === items.length ? "Давтах" : n ? "Үргэлжлүүлэх" : "Эхлэх"}
            <ArrowRight />
          </button>
        </div>
      </div>
      <h2>Хичээлүүд</h2>
      <Rows items={items} ctx={ctx} />
    </div>
  );
}
export function Teacher({ children }) {
  return (
    <div className="teacher">
      <Avatar />
      <div>
        <b>Бороо багш</b>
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
          <h1>{l.title}</h1>
          <p>
            Энэ хичээл Pro багцад багтсан. Эхний 20 хичээлд үнэгүй хамрагдаарай.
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
  return <Study ctx={ctx} l={l} />;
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
  const [choices] = useState(() => shuffle([l.wrong, l.correct]));
  const group = ctx.by(l.course),
    pos = group.indexOf(l),
    next =
      group.slice(pos + 1).find((x) => !ctx.done.has(x.id)) ||
      group.find((x) => x.id !== l.id && !ctx.done.has(x.id));
  const lab = [3, 4, 5].includes(l.course);
  useEffect(() => {
    save("last" + (ctx.user?.id || 0), l.id);
  }, []);
  function advance(n) {
    setStage(n);
    setTip("");
    setBad("");
    window.scrollTo(0, 0);
  }
  function step(s) {
    if (s !== l.steps[selected.length]) {
      setBad(s);
      miss((e) => e + 1);
      setTip(
        "Энэ алхам арай болоогүй байна. Эхлээд “" +
          l.steps[selected.length] +
          "” алхмыг сонгоорой.",
      );
      return;
    }
    pick([...selected, s]);
    setBad("");
    setTip(
      selected.length === 2
        ? "Бүх алхам зөв байна. Одоо бодит жишээ дээр шийдвэр гаргая."
        : "Зөв! Дараагийн алхам аль вэ?",
    );
  }
  async function answer(s) {
    if (s !== l.correct) {
      setBad(s);
      miss((e) => e + 1);
      setTip(l.hint + " Дахиад бодоод үзье.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await ctx.complete({ id: l.id, answer: s, steps: selected, errors });
      advance(3);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="study stack">
      <div className="between">
        <Back to={"course/" + l.course} label={ctx.courses[l.course].title} />
        <SaveBtn ctx={ctx} id={l.id} />
      </div>
      <div className="between">
        <small>
          Хичээл {pos + 1} / {group.length} · {l.term}
        </small>
        <small>{["Ойлгох", "Дадлага", "Шалгах", "Дууссан"][stage]}</small>
      </div>
      <Bar done={stage} total={3} />
      <section className="panel stack">
        <h1>{l.title}</h1>
        <Teacher>
          {tip ||
            [
              l.body,
              "Доорх үйлдлүүдийг хийх дарааллаар нь нэг нэгээр сонгоорой.",
              "Одоо сурсан зүйлээ ашиглаад зөв хариултыг сонгоорой.",
              errors
                ? "Сайн ажиллалаа! Алдсан зүйлээ бататгахын тулд 15 минутын дараа давтаарай."
                : "Сайн байна! Та бүх алхмыг зөв гүйцэтгэлээ.",
            ][stage]}
        </Teacher>
        {stage === 0 && (
          <>
            <div className="inline">
              <button
                className="soft"
                onClick={() => setTip(l.example || l.hint)}
              >
                <Lightbulb />
                Жишээ үзэх
              </button>
              <button className="soft" onClick={() => setTip("")}>
                <RotateCcw />
                Дахин унших
              </button>
            </div>
            <div className="example">
              <small>Хэрхэн хийх вэ?</small>
              <h3>{l.steps.join(" → ")}</h3>
              <p>Дарааллыг тогтоогоод өөрөө туршаарай.</p>
            </div>
            {l.task && <Practice l={l} />}
            {lab && (
              <button
                className="link"
                onClick={() =>
                  go(
                    "lab/" +
                      (l.course === 3
                        ? "prompt"
                        : l.course === 5 && ![4, 5, 6].includes(pos)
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
            <button
              className="primary"
              disabled={selected.length !== 3}
              onClick={() => advance(2)}
            >
              Өөрийгөө шалгах <ArrowRight />
            </button>
          </>
        )}
        {stage === 2 && (
          <>
            <h2>{l.question}</h2>
            {choices.map((s, i) => (
              <button
                key={s}
                className={"choice " + (s === bad ? "bad" : "")}
                onClick={() => answer(s)}
                disabled={busy}
              >
                <span>{"AB"[i]}</span>
                {s}
              </button>
            ))}
            {error && <p role="alert">{error}</p>}
          </>
        )}
        {stage === 3 && (
          <>
            <h2 className="inline">
              <Trophy />
              Хичээл дууслаа
            </h2>
            <p>{l.hint}</p>
            {!ctx.user && (
              <p>
                Ахиц энэ төхөөрөмж дээр хадгалагдлаа. Сертификат авахын тулд
                бүртгэлээрээ нэвтэрч дасгалаа баталгаажуулна уу.
              </p>
            )}
            <div className="inline">
              <button
                className="primary"
                onClick={() => go(next ? "lesson/" + next.id : "progress")}
              >
                {next ? "Дараагийн хичээл" : "Миний ахиц"}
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
          <p>“{c.title}” сургалтын бүх дасгалыг амжилттай дуусгав.</p>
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
function Practice({ l }) {
  const [draft, set] = useState(""),
    [shown, reveal] = useState(false);
  return (
    <section className="stack tight practice">
      <h3>Бие дааж туршаарай</h3>
      <label>
        {l.task}
        <textarea
          maxLength={2400}
          rows={3}
          value={draft}
          onChange={(e) => set(e.target.value)}
          placeholder="Өөрийн хариуг энд бичээрэй…"
        />
      </label>
      <small>
        Энэ хэсгээс гарахад бичсэн хариулт арилна. Энэ талбарт бичсэн зүйлийг
        серверт илгээхгүй.
      </small>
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
