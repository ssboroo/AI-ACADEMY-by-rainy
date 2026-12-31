import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import "./style.css";
import "./academy.css";
import {
  Check,
  ArrowRight,
  ArrowLeft,
  LockKeyhole,
  Moon,
  Sun,
  Printer,
  ChevronRight,
  BookOpen,
  Search,
} from "lucide-react";
import { api, load, save, go, date, Bar, Empty, Modal } from "./common";
import { Sign, Account, Plans } from "./account";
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
const number = (i) => String(i + 1).padStart(2, "0");
const link = (l) => "#lesson/" + l.id;
function Index({ ctx: c }) {
  const [query, set] = useState("");
  const next = c.lessons.find((l) => !c.done.has(l.id));
  const groups = [
    "Эхлэх нь",
    "Бүтээл ба хэрэглээ",
    "Техникийн суурь",
    "Бүтээгдэхүүн ба төгсөлт",
  ];
  return (
    <>
      <div className="roadHero">
        <div>
          <small>RAINY AI ACADEMY　 /　 СУРАЛЦАХ ЗАМ</small>
          <h1>
            Хиймэл оюуныг
            <br />
            эхнээс нь суръя
          </h1>
          <p>15 түвшин · {c.lessons.length} хичээл · Монгол хэлээр</p>
          <a className="primary" href={next ? link(next) : "#account"}>
            {!next
              ? "Төгсөлтийн төсөл"
              : c.done.size
                ? "Үргэлжлүүлэх"
                : "Эхний хичээлээ үзэх"}{" "}
            <ArrowRight size={18} />
          </a>
        </div>
        <div
          className="dial"
          style={{ "--value": (360 * c.done.size) / c.lessons.length + "deg" }}
        >
          <div>
            <b>
              {c.done.size}
              <small> / {c.lessons.length}</small>
            </b>
            <span>Дууссан хичээл</span>
          </div>
        </div>
      </div>
      <div className="roadTools">
        <h2>Сургалтын хөтөлбөр</h2>
        <label>
          <Search size={17} />
          <input
            aria-label="Хичээл хайх"
            placeholder="Хичээл хайх"
            value={query}
            onChange={(e) => set(e.target.value)}
          />
        </label>
      </div>
      {groups.map((name, g) => {
        const list = c.courses.filter(
          (x) =>
            [0, 3, 9, 12][g] <= x.id &&
            x.id < [3, 9, 12, 15][g] &&
            [x.title, ...c.by(x.id).map((l) => l.title + " " + l.source)]
              .join(" ")
              .toLowerCase()
              .includes(query.trim().toLowerCase()),
        );
        return (
          !!list.length && (
            <section key={name} className="roadGroup">
              <h3>{name}</h3>
              {list.map((x) => {
                const items = c.by(x.id),
                  n = items.filter((l) => c.done.has(l.id)).length;
                return (
                  <div key={x.id} className="levelCard">
                    <div className="levelTop">
                      <span>{number(x.id)}</span>
                      <h2>{x.title}</h2>
                      <small>
                        {n}/{items.length}
                      </small>
                    </div>
                    {items.map((l) => (
                      <a key={l.id} href={link(l)}>
                        <span>
                          {c.done.has(l.id) ? (
                            <Check />
                          ) : l.body ? (
                            <BookOpen />
                          ) : (
                            <LockKeyhole />
                          )}
                        </span>
                        <div>
                          {l.title}
                          <small>{l.source}</small>
                        </div>
                        <ChevronRight />
                      </a>
                    ))}
                  </div>
                );
              })}
            </section>
          )
        );
      })}
      {query && (
        <button className="soft" onClick={() => set("")}>
          Бүх хичээлийг харах
        </button>
      )}
    </>
  );
}
function Reader({ ctx: c, l }) {
  const [choice, choose] = useState(null),
    [busy, wait] = useState(false),
    [error, report] = useState("");
  const q = l.quiz,
    complete = c.done.has(l.id),
    i = c.lessons.indexOf(l),
    next = c.lessons[i + 1],
    prev = c.lessons[i - 1];
  async function finish() {
    wait(true);
    report("");
    try {
      await c.complete({ id: l.id, read: true, answer: choice, errors: 0 });
    } catch (e) {
      report(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="readPage stack">
      <a className="backlink" href="#home">
        <ArrowLeft size={17} /> Бүх хичээл
      </a>
      <div className="readKicker">
        {number(l.course)}　/　{c.courses[l.course].title}
      </div>
      <h1>{l.title}</h1>
      <small>{l.source} · Монгол хөрвүүлэг</small>
      {!l.body ? (
        <div className="panel stack">
          <h2>{c.offline ? "Холболт шаардлагатай" : "Pro хичээл"}</h2>
          <p>
            {c.offline
              ? "Интернэтэд холбогдоод дахин нээнэ үү."
              : "Эхний гурван түвшнийг үнэгүй үзэж болно. Үлдсэн хичээлүүд Pro эрхтэй нээгдэнэ."}
          </p>
          {!c.offline && (
            <a href="#plans" className="primary">
              Сургалтын эрх үзэх
            </a>
          )}
        </div>
      ) : (
        <>
          <article
            className="reading"
            dangerouslySetInnerHTML={{ __html: l.body }}
          />
          {q && (
            <div className="panel stack tight testCard">
              <small>ОЙЛГОСНОО ШАЛГАХ</small>
              <h3>{q.question}</h3>
              {q.choices.map((s, j) => (
                <button
                  key={s}
                  className={
                    "soft " +
                    (choice === j
                      ? choice === q.answer
                        ? "right"
                        : "incorrect"
                      : "")
                  }
                  aria-pressed={choice === j}
                  onClick={() => choose(j)}
                >
                  {j + 1}. {s}
                </button>
              ))}
              <div aria-live="polite">
                {choice !== null &&
                  (choice === q.answer
                    ? q.reason
                    : "Дахин бодоод өөр хариу сонгоорой.")}
              </div>
            </div>
          )}
          {error && <p role="alert">{error}</p>}
          {complete ? (
            <p className="backlink">
              <Check /> Хичээл дууссан
            </p>
          ) : (
            <button
              className="primary"
              disabled={busy || (!!q && choice !== q.answer)}
              onClick={finish}
            >
              {busy ? "Хадгалж байна…" : "Үзэж дууссанаа тэмдэглэх"}
            </button>
          )}
          {!c.user && <small>Зочны ахиц энэ хөтөч дээр хадгалагдана.</small>}
        </>
      )}
      <div className="between inline">
        {prev ? (
          <a className="soft" href={link(prev)}>
            ← Өмнөх
          </a>
        ) : (
          <span />
        )}
        <a className="soft" href={next ? link(next) : "#account"}>
          {next ? "Дараагийн хичээл →" : "Төсөл илгээх →"}
        </a>
      </div>
    </div>
  );
}
function Shell({ ctx: c, modal, show }) {
  const [dark, toggle] = useState(() => load("night", false));
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    save("night", dark);
  }, [dark]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [c.path]);
  const id = c.path.split("/")[1],
    l = c.lessons.find((l) => l.id === id);
  return (
    <div className="school">
      <div className="schoolTop">
        <a className="logo" href="#home">
          <img src="/mark.svg" width="34" alt="" />
          Rainy <small>AI ACADEMY</small>
        </a>
        <div className="inline">
          <a href="#plans">Сургалтын эрх</a>
          <button aria-label="Өнгө солих" onClick={() => toggle(!dark)}>
            {dark ? <Sun /> : <Moon />}
          </button>
          {c.user ? (
            <a className="soft" href="#account">
              Миний бүртгэл
            </a>
          ) : (
            <button className="primary" onClick={c.sign}>
              Нэвтрэх
            </button>
          )}
        </div>
      </div>
      <div className="schoolBody" key={c.path}>
        {c.page === "lesson" && l ? (
          <Reader ctx={c} l={l} />
        ) : c.page === "plans" ? (
          <Plans ctx={c} />
        ) : c.page === "account" ? (
          <>
            <Account ctx={c} />
            {c.certs.map((v) => (
              <a className="soft" href={"#certificate/" + v.code} key={v.code}>
                Батламж · {date(v.created)}
              </a>
            ))}
          </>
        ) : c.page === "certificate" ? (
          <Certificate code={id} />
        ) : c.page === "google-error" ? (
          <div className="stack">
            <h2>Google нэвтрэлт амжилтгүй боллоо</h2>
            <button onClick={c.sign}>Дахин оролдох</button>
          </div>
        ) : (
          <Index ctx={c} />
        )}
      </div>
      <div className="schoolFoot">
        <a href="#home">Сургалтын хөтөлбөр</a>
        <button onClick={() => show("source")}>Эх сурвалж ба лиценз</button>
        <a href="/privacy/">Нууцлал</a>
      </div>
      {modal === "sign" && <Sign ctx={c} close={() => show("")} />}
      {modal === "source" && (
        <Modal title="Эх сурвалж ба лиценз" close={() => show("")}>
          <p>
            Rainy AI Academy нь сонгосон бүлгүүдийг монгол хэлээр хөрвүүлж,
            жишээ болон хүснэгтийг суралцах дараалалд тохируулан найруулсан.
            Сургалтын батламжийг Rainy AI Academy олгоно.
          </p>
          <p>
            Microsoft Corporation · Веб хөгжүүлэлт, хиймэл оюун, машин сургалт,
            өгөгдлийн шинжлэх ухаан, үүсгэгч хиймэл оюуны анхан шатны
            сургалтууд.
          </p>
          <a className="link" href="/mdn-license.txt" download>
            MDN · Орчуулгыг CC BY-SA 2.5 лицензээр түгээв
          </a>
          <a className="link" href="/python-license.txt" download>
            Олексий Трехлеб · MIT лиценз
          </a>
          <a className="link" href="/microsoft-license.txt" download>
            Microsoft · MIT лиценз
          </a>
          <a className="link" href="/made-license.txt" download>
            Made With ML · MIT лиценз
          </a>
          <a className="link" href="/agent-license.txt" download>
            Агентын сургалтын зам · MIT лиценз
          </a>
          <a className="link" href="/apache-license.txt" download>
            Hugging Face · Apache 2.0 лиценз
          </a>
        </Modal>
      )}
    </div>
  );
}
const path = () => location.hash.slice(1) || "home";
function App() {
  const [route, set] = useState(path),
    [data, state] = useState(null),
    [modal, show] = useState(""),
    [error, setError] = useState(""),
    [tick, update] = useState(0);
  async function refresh() {
    const d = await api("state");
    if (!d.lessons?.[0]?.id?.startsWith("mn1-"))
      throw Error("Хөтөлбөр шинэчлэгдэж байна. Дахин ачаална уу.");
    save("offline-mn1", {
      ...d,
      mode: "off",
      pro: false,
      user: null,
      lessons: d.lessons.map((l) =>
        l.free
          ? l
          : {
              id: l.id,
              term: l.term,
              title: l.title,
              section: l.section,
              tool: l.tool,
              focus: l.focus,
              series: l.series,
              course: l.course,
              free: false,
            },
      ),
      progress: [],
      orders: [],
      certs: [],
      offline: true,
    });
    state(d);
    setError("");
  }
  useEffect(() => {
    const init = () =>
      refresh().catch((e) => {
        state(load("offline-mn1", null));
        setError(e.message);
      });
    const change = () => {
      set(path());
      show("");
    };
    init();
    window.addEventListener("hashchange", change);
    window.addEventListener("online", init);
    window.addEventListener("offline", init);
    const t = setInterval(() => update((x) => x + 1), 60000);
    return () => {
      clearInterval(t);
      window.removeEventListener("hashchange", change);
      window.removeEventListener("online", init);
      window.removeEventListener("offline", init);
    };
  }, []);
  if (!data)
    return (
      <div className="loading stack center">
        <img src="/mark.svg" width="54" />
        {error || "Хичээлээ бэлдэж байна…"}
        {error && (
          <button className="primary" onClick={() => location.reload()}>
            Дахин оролдох
          </button>
        )}
      </div>
    );
  const guest = load("guest", []),
    activeIds = new Set(data.lessons.map((l) => l.id)),
    progress = (data.user ? data.progress : guest).filter((p) =>
      activeIds.has(p.lesson),
    ),
    done = new Set(progress.map((p) => p.lesson));
  const storage = "saved" + (data.user?.id || 0),
    saved = load(storage, []);
  const selectedLevel = null;
  const ctx = {
    ...data,
    redraw: () => update((x) => x + 1),
    path: route,
    page: route.split("/")[0],
    done,
    saved,
    refresh,
    sign: () => show("sign"),
    reviews: data.lessons.filter((l) =>
      progress.some((p) => p.lesson === l.id && p.due <= Date.now()),
    ),
    by: (id) => data.lessons.filter((l) => l.course === id),
    toggle: (id) => {
      save(
        storage,
        saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id],
      );
      update((x) => x + 1);
    },
    complete: async (attempt) => {
      if (data.user) {
        const result = await api("attempt", attempt);
        if (result.pro !== data.pro) await refresh();
        else
          state((d) =>
            d?.user?.id === data.user.id
              ? { ...d, progress: result.progress, certs: result.certs }
              : d,
          );
        return;
      }
      const lesson = attempt.id,
        entry = {
          lesson,
          attempt,
          due: Date.now() + (attempt.errors ? 900000 : 86400000),
          revision: data.lessons.find((l) => l.id === lesson)?.revision || 0,
        };
      if (!save("guest", [...guest.filter((p) => p.lesson !== lesson), entry]))
        throw Error("Төхөөрөмжийн хадгалах зайг шалгана уу.");
      update((x) => x + 1);
    },
  };
  return <Shell ctx={ctx} modal={modal} show={show} />;
}
createRoot(document.querySelector("#root")).render(<App />);
if ("serviceWorker" in navigator)
  navigator.serviceWorker
    .register("/sw.js")
    .catch(() => console.warn("Offline cache unavailable"));
