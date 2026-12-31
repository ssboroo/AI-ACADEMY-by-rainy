import {Track, TrackLinks} from "./Tracks";
import Microsoft from "./Microsoft";
import { Goals, GoalLink, GoalReturn } from "./Goals";
import {
  Roadmap,
  courseOrder,
  studioPath,
  LevelPicker,
  levelOf,
  levels,
} from "./level";
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import "./style.css";
import {
  House,
  LibraryBig,
  FlaskConical,
  BookOpen,
  ChartNoAxesColumn,
  Bookmark,
  Crown,
  Moon,
  Sun,
  Search,
  ArrowRight,
  Menu,
  UserRound,
  X,
  GraduationCap,
  Clock,
  Layers,
  ChevronRight,
  LayoutGrid,
  Settings,
  ArrowUpRight,
  Sparkles,
  CircleHelp,
  Check,
  LogIn,
  BookOpenText,
  Orbit,
  ChevronDown,
} from "lucide-react";
import {
  go,
  save,
  load,
  api,
  Bar,
  Art,
  Avatar,
  Modal,
  Rows,
  SaveBtn,
  search,
  Empty,
} from "./common";
import { Sign, Plans, Account, Editor } from "./account";
import { Project } from "./projects";
import {
  Syllabus,
  Course,
  Lesson,
  Progress,
  Glossary,
  Certificate,
} from "./learning";
import { Series } from "./series";
import { Lab } from "./lab";

const nav = [
  ["home", "Нүүр хуудас", House],
  ["microsoft", "Үүсгэгч AI", BookOpen],
  ["courses", "Бүх сургалт", LibraryBig],
  ["goals", "Зорилгоор сурах", Sparkles],
  ["lab", "Лаборатори", FlaskConical],
  ["words", "Нэр томьёо", BookOpen],
  ["progress", "Миний ахиц", ChartNoAxesColumn],
  ["saved", "Хадгалсан", Bookmark],
];
const more = [
  ["plans", "Сургалтын эрх", Crown],
  ["account", "Миний бүртгэл", UserRound],
  ["admin", "Хичээл засах", Settings],
  ["certificate", "Сертификат", GraduationCap],
];
function Cards({ ctx, courses }) {
  return (
    <div className="grid">
      {courses.map((c) => {
        const items = ctx.by(c.id),
          n = items.filter((l) => ctx.done.has(l.id)).length,
          free = items.filter((l) => l.free).length;
        return (
          <article className="card" key={c.id}>
            <a href={"#course/" + c.id}>
              <Art art={c.art}>
                <span className="number">
                  {String(courseOrder.indexOf(c.id) + 1).padStart(2, "0")}
                </span>
              </Art>
              <div className="info stack tight">
                <h3>{c.title}</h3>
                <div className="inline meta">
                  <BookOpenText />
                  {items.length} хичээл
                  <i /> <Layers />
                  {levels[levelOf(c.id)].title}{" "}
                  {free ? (
                    <small>{free} үнэгүй</small>
                  ) : (
                    <strong className="pro">PRO</strong>
                  )}
                </div>
                <div className="inline percent">
                  <Bar done={n} total={items.length} />
                  {Math.round((n * 100) / items.length)}%
                </div>
              </div>
            </a>
            <SaveBtn ctx={ctx} id={"c" + c.id} />
          </article>
        );
      })}
    </div>
  );
}
function Dashboard({ ctx }) {
  const [filter, set] = useState("Бүгд");
  const first = ctx.level == null ? 0 : levels[ctx.level].first;
  const start = courseOrder.indexOf(first);
  const ordered = [
    ...courseOrder.slice(start),
    ...courseOrder.slice(0, start),
  ].map((id) => ctx.courses[id]);
  const path = ordered.flatMap((c) => ctx.by(c.id));
  const recent = load("last" + (ctx.user?.id || 0), null);
  const recentLesson = path.find((l) => l.id === recent);
  const guided =
    load("guided" + (ctx.user?.id || 0), true) &&
    (recentLesson?.focus || !recentLesson);
  const journey = recentLesson?.series
    ? ctx.lessons.filter((l) => l.series === recentLesson.series)
    : guided
      ? studioPath(ctx)
      : path;
  const last = recentLesson || path.find((l) => l.course === first);
  const current = ctx.done.has(last.id)
    ? journey
        .slice(journey.indexOf(last) + 1)
        .find((l) => !ctx.done.has(l.id)) ||
      journey.find((l) => !ctx.done.has(l.id)) ||
      last
    : last;
  if (ctx.page === "courses") {
    const items = ordered.filter(
      (c) =>
        filter === "Бүгд" ||
        (levels.some((x) => x.title === filter)
          ? levels[levelOf(c.id)].title === filter
          : ctx
              .by(c.id)
              .some((l) =>
                filter === "Үнэгүй"
                  ? l.free
                  : filter === "Эхэлсэн"
                    ? ctx.done.has(l.id)
                    : !l.free,
              )),
    );
    return (
      <div className="stack">
        <div className="between">
          <h1>Бүх сургалт</h1>
          <LevelPicker ctx={ctx} />
        </div>
        <div className="inline">
          {[
            "Бүгд",
            "Үнэгүй",
            "Pro",
            "Эхэлсэн",
            ...levels.map((l) => l.title),
          ].map((x) => (
            <button
              className={"soft " + (filter === x ? "active" : "")}
              onClick={() => set(x)}
              key={x}
            >
              {x}
            </button>
          ))}
        </div>
        {items.length ? (
          <Cards courses={items} ctx={ctx} />
        ) : (
          <p>Эхэлсэн сургалт алга.</p>
        )}
      </div>
    );
  }
  if (ctx.page === "saved") {
    const items = ctx.lessons.filter((l) => ctx.saved.includes(l.id)),
      courses = ctx.courses.filter((c) => ctx.saved.includes("c" + c.id));
    return (
      <div className="stack">
        <h1>Хадгалсан</h1>
        <p>Энэ төхөөрөмж дээр хадгалсан сургалт, хичээлүүд.</p>
        {courses.length > 0 && <Cards ctx={ctx} courses={courses} />}
        {items.length > 0 && <Rows items={items} ctx={ctx} />}
        {!items.length && !courses.length && (
          <Empty>
            Хичээл, сургалтын булан дахь хавчуургыг дарж энд хадгална.
          </Empty>
        )}
      </div>
    );
  }
  return (
    <>
      <div className="between welcome">
        <h1>
          Сайн байна уу{ctx.user ? ", " + ctx.user.name : ""}! <span>👋</span>
        </h1>
        <div className="inline levelTools">
          <LevelPicker ctx={ctx} />
          <button onClick={() => go("progress")} className="metric">
            <span
              className="ring"
              style={{
                "--progress":
                  (ctx.done.size / ctx.lessons.length) * 360 + "deg",
              }}
            />
            <span>
              Нийт ахиц{" "}
              <b>
                {ctx.done.size}/{ctx.lessons.length}
              </b>
            </span>
          </button>
        </div>
      </div>
      {current && (
        <section className="hero">
          <div>
            <div className="hero-label">
              <Sparkles />
              {ctx.done.size ? "ҮРГЭЛЖЛҮҮЛЭХ ХИЧЭЭЛ" : "ЭХНИЙ ХИЧЭЭЛ"}
            </div>
            <h2>{current.focus || current.title}</h2>
            <p>
              {current.id === "0-0"
                ? levels[0].body
                : current.id === "1-0"
                  ? "Rainy багштай хамт AI хэрхэн ажилладгийг энгийн жишээгээр ойлгож авъя."
                  : ctx.courses[current.course].description}
            </p>
            <button
              className="primary"
              onClick={() =>
                go("lesson/" + current.id + (guided ? "/path" : ""))
              }
            >
              {!current.body
                ? "Pro хичээл үзэх"
                : ctx.done.size
                  ? "Үргэлжлүүлэх"
                  : "Хичээл эхлэх"}
              <ArrowRight />
            </button>
          </div>
        </section>
      )}
      <a className="panel between" href="#microsoft"><strong>Үүсгэгч AI-г эхнээс нь суръя · Microsoft</strong><span>21 хичээл →</span></a>
      <TrackLinks />
      <GoalLink ctx={ctx} />
      <Roadmap key={ctx.level ?? "all"} ctx={ctx} active={current.course} />
      <Series ctx={ctx} recent={recentLesson} />
      <div className="between heading">
        <h2>Санал болгох сургалтууд</h2>
        <button className="link" onClick={() => go("courses")}>
          Бүгдийг үзэх <ArrowRight />
        </button>
      </div>
      <Cards ctx={ctx} courses={ordered.slice(0, 6)} />
      <div className="between heading">
        <h2>Туршиж үзэх</h2>
      </div>
      <div className="split">
        {[
          ["scene", Orbit, "3D камер ба гэрэл"],
          ["prompt", Sparkles, "Промпт угсрагч"],
        ].map(([id, Icon, t]) => (
          <a key={id} className="panel between" href={"#lab/" + id}>
            <span className="inline">
              <Icon />
              {t}
            </span>
            <ArrowUpRight />
          </a>
        ))}
      </div>
    </>
  );
}
function Finder({ ctx, close }) {
  const [q, set] = useState(""),
    items = search(q, ctx.lessons);
  return (
    <Modal title="Хичээл хайх" close={close}>
      <label className="search wide">
        <Search />
        <input
          autoFocus
          placeholder="Хичээл, түлхүүр үг..."
          value={q}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <small>{items.length} хичээл</small>
      <div
        className="results"
        onClick={(e) => {
          if (e.target.closest(".rowbtn,.soft")) close();
        }}
      >
        <Rows ctx={ctx} items={items} />
      </div>
    </Modal>
  );
}
function Shell({ ctx, modal, show, refresh }) {
  const [dark, theme] = useState(load("dark", false)),
    [open, toggle] = useState(false);
  const studying =
    ctx.page === "lesson" &&
    ctx.lessons.find((l) => l.id === ctx.path.split("/")[1] && l.body);
  const active = ["lesson", "course", "project"].includes(ctx.page)
    ? "courses"
    : ctx.page;
  const label =
    [...nav, ...more].find((x) => x[0] === active)?.[1] || "Нүүр хуудас";
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    save("dark", dark);
  }, [dark]);
  useEffect(() => {
    toggle(false);
    window.scrollTo(0, 0);
    document.title = label + " · Rainy AI Academy";
  }, [ctx.path]);
  useEffect(() => {
    function shortcut(e) {
      if (e.key === "Escape") toggle(false);
      if ((e.metaKey || e.ctrlKey) && e.key === "k" && !modal) {
        e.preventDefault();
        show("search");
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [modal]);
  const close = () => show("");
  function page() {
    const id = ctx.path.split("/")[1] || "";
    switch (ctx.page) {
      case "google-error":
        return (
          <section className="stack panel">
            <h1>Google-ээр нэвтрэхэд алдаа гарлаа</h1>
            <p>
              Хүсэлтийн хугацаа дууссан эсвэл нэвтрэлтийг цуцалсан байж болно.
            </p>
            <button className="primary" onClick={ctx.sign}>
              Дахин оролдох
            </button>
          </section>
        );
      case "agents": case "prompts": return <Track key={ctx.path+(ctx.user?.id||0)} ctx={ctx} id={id} />;
      case "microsoft": return <Microsoft key={ctx.user?.id || "guest"} id={id} ctx={ctx} />;
      case "goals":
        return <Goals key={ctx.user?.id || "guest"} ctx={ctx} />;
      case "course":
        return <Course ctx={ctx} id={+id} />;
      case "project":
        return <Project ctx={ctx} id={+id} />;
      case "lesson":
        return (
          <>
            <GoalReturn ctx={ctx} id={id} />
            <Lesson ctx={ctx} id={id} />
          </>
        );
      case "lab":
        return <Lab ctx={ctx} />;
      case "words":
        return <Glossary ctx={ctx} />;
      case "progress":
        return <Progress ctx={ctx} />;
      case "account":
        return <Account ctx={ctx} />;
      case "certificate":
        return <Certificate code={id} />;
      case "plans":
        return <Plans ctx={ctx} />;
      case "admin":
        return ctx.user?.admin ? (
          <Editor ctx={ctx} />
        ) : (
          <Empty>Хандах эрхгүй.</Empty>
        );
      default:
        return <Dashboard ctx={ctx} />;
    }
  }
  return (
    <>
      {open && (
        <button
          aria-label="Цэс хаах"
          className="mask"
          onClick={() => toggle(false)}
        />
      )}
      <aside className={open ? "open" : ""}>
        <a href="#home" className="logo" onClick={() => toggle(false)}>
          <img src="/mark.svg" width="39" height="39" />
          <div>
            Rainy<span>AI ACADEMY</span>
          </div>
        </a>
        {studying ? (
          <Syllabus ctx={ctx} lesson={studying} close={() => toggle(false)} />
        ) : (
          <>
            <nav>
              {(ctx.user?.admin ? [...nav, more[2]] : nav).map(
                ([p, title, Icon], i) => (
                  <React.Fragment key={p}>
                    {(i === 0 || i === 6) && (
                      <small>{i ? "МИНИЙ ХЭСЭГ" : "СУРАЛЦАХ"}</small>
                    )}
                    <a
                      href={"#" + p}
                      onClick={() => toggle(false)}
                      className={active === p ? "active" : ""}
                    >
                      <Icon />
                      {title}
                      {p === "progress" && ctx.reviews.length > 0 && (
                        <span className="count">{ctx.reviews.length}</span>
                      )}
                    </a>
                  </React.Fragment>
                ),
              )}
            </nav>
            <div className="bottom">
              <a
                href="#plans"
                className="upgrade"
                onClick={() => toggle(false)}
              >
                <div className="inline">
                  <Crown />
                  Rainy Pro
                </div>
                <p>
                  {ctx.pro
                    ? "Таны эрх идэвхтэй"
                    : ctx.plans?.[0]?.[2] < ctx.plans?.[0]?.[3]
                      ? "Шинэ жилийн хямдрал · Эхний сар 39,000₮"
                      : "Бүх хичээлийн эрхээ нээгээрэй."}
                </p>
                <b>
                  Багц үзэх <ArrowRight />
                </b>
              </a>
              <button
                className="help"
                onClick={() => {
                  toggle(false);
                  show("help");
                }}
              >
                <CircleHelp />
                Тусламж
              </button>
            </div>
          </>
        )}
      </aside>
      <div className={"workspace" + (studying ? " studyMode" : "")}>
        <header>
          <div className="between">
            <button
              className="icon menu"
              aria-label="Цэс"
              onClick={() => toggle(!open)}
            >
              <Menu />
            </button>
            <a href="#home" className="mobilelogo">
              <img src="/mark.svg" width="32" />
              Rainy
            </a>
            <button
              className="search topsearch"
              onClick={() => show("search")}
              aria-label="Хайх"
            >
              <Search />
              <span>Хичээл хайх...</span>
              <kbd>Ctrl K</kbd>
            </button>
            <div className="inline tools">
              <button
                className="icon"
                aria-label="Өнгө солих"
                onClick={() => theme(!dark)}
              >
                {dark ? <Sun /> : <Moon />}
              </button>
              <i />
              <button
                className="profile"
                onClick={() => (ctx.user ? go("account") : show("sign"))}
              >
                <span>
                  <UserRound />
                </span>
                {ctx.user?.name || "Нэвтрэх"}
                <ChevronDown size={16} />
              </button>
            </div>
          </div>
        </header>
        <main key={ctx.path} data-route={ctx.path}>
          {ctx.offline && (
            <div className="example">
              Офлайн горим · Үнэгүй хичээлүүдийг зочноор үзэж байна.
            </div>
          )}
          {page()}
        </main>
        <footer className="between">
          <small>© Rainy Studio</small>
          <a className="link" href="/privacy/">
            Нууцлалын бодлого
          </a>
          <button className="link" onClick={() => show("help")}>
            Хэрэглээ ба нууцлал
          </button>
        </footer>
      </div>
      {modal === "search" && <Finder ctx={ctx} close={close} />}
      {modal === "sign" && <Sign ctx={ctx} close={close} />}
      {modal === "help" && (
        <Modal title="Тусламж ба нууцлал" close={close}>
          <Avatar />
          <p>
            Rainy бол урьдчилан бэлдсэн дүрмээр тайлбарлаж, алдааг засдаг
            дижитал багш. «Rainy дотор» горимд хүсэлтээ бичиж, түлхүүр үгээ
            тулгаж, бэлтгэсэн жишээн дээр туршина. Хүсэлтийг AI үйлчилгээнд
            илгээхгүй. Шинэ зураг, видео үүсгэхгүй. Гаднын хэрэгслийн холбоосыг
            зөвхөн та нээнэ.
          </p>
          <p>
            Хичээлээ сонгож алхмыг эрэмбэлээд асуултад хариулаарай. Зочноор
            суралцсан бол нэвтэрсний дараа “Миний бүртгэл” хэсэгт ахицаа нэмнэ.
          </p>
          <p>
            Зочны ахиц, хадгалсан хичээл, тэмдэглэл, бие даах төслийн ноорог энэ
            хөтөч дээр үлдэнэ. Төгсөлтийн төслийг илгээвэл серверт хадгалж, багш
            үнэлнэ. Бүртгэлтэй суралцагчийн нэр, өгсөн имэйл хаяг, нууц үгийн
            хэш, ахиц, төлбөр, сертификатын бүртгэл серверт хадгалагдана. Төлбөр
            хийхэд дотоод дугаар, дүнг төлбөрийн үйлчилгээ үзүүлэгч рүү илгээнэ.
            Нууц үг, сэргээх кодоо бусдад бүү өг.
          </p>
          <p>
            Бүртгэл устгуулах, төлбөрийн асуудал шийдвэрлүүлэх болон санал
            хүсэлт гаргах бол Rainy Studio-д хандана уу.
          </p>
          <a href="mailto:business@rainy.studio">business@rainy.studio</a>
        </Modal>
      )}
    </>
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
    save("offline", {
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
        state(load("offline", null));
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
    activeIds = new Set(data.lessons.map(l=>l.id)),
    progress = (data.user ? data.progress : guest).filter(p=>activeIds.has(p.lesson)),
    done = new Set(progress.map((p) => p.lesson));
  const storage = "saved" + (data.user?.id || 0),
    saved = load(storage, []);
  const selectedLevel = data.user ? data.user.level : load("level", null);
  const ctx = {
    ...data,
    level:
      Number.isInteger(selectedLevel) && levels[selectedLevel]
        ? selectedLevel
        : null,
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
