import React, { useState, useEffect, useRef } from "react";
import {
  Menu,
  Moon,
  Sun,
  BookOpen,
  FolderOpen,
  Crown,
  User,
  Search,
  X,
  ArrowUpRight,
  Play,
  ChevronRight,
  LogIn,
  GraduationCap,
} from "lucide-react";
import { load, save, Modal } from "./common";
import { Cover } from "./Art";
function Finder({ ctx, close }) {
  const [q, Q] = useState("");
  const words = q.trim().toLowerCase().split(/\s+/);
  const matches = ctx.lessons.filter((l) =>
    words.every((w) =>
      (l.title + " " + ctx.courses[l.course]?.title).toLowerCase().includes(w),
    ),
  );
  return (
    <Modal title="Хичээл хайх" close={close} className="finder">
      <input
        autoFocus
        type="search"
        aria-label="Хичээлийн нэр"
        placeholder="ChatGPT, Excel, постер…"
        value={q}
        onChange={(e) => Q(e.target.value)}
      />
      <small role="status">
        {matches.length
          ? matches.length + " хичээл"
          : "Хичээл олдсонгүй. Өөр түлхүүр үг оруулаарай."}
      </small>
      <div className="results">
        {matches.map((l) => (
          <a key={l.id} href={"#rainy/" + l.id} onClick={close}>
            <span>
              {l.title}
              <small>
                {ctx.courses[l.course]?.title} ·{" "}
                {l.free ? "Үнэгүй" : ctx.pro ? "Нээлттэй" : "Pro"}
              </small>
            </span>
            <ChevronRight />
          </a>
        ))}
      </div>
    </Modal>
  );
}
export function Navigation({ ctx, open, O, dark, B, login }) {
  const [find, F] = useState(false),
    [mobile, M] = useState(() => matchMedia("(max-width:980px)").matches);
  const menu = useRef(),
    trigger = useRef(),
    { path, user, pro } = ctx;
  const key = "rainy-resume-" + (user?.id || "guest");
  const here = ctx.lessons.find(
    (l) => "rainy/" + l.id === path && (l.free || pro),
  );
  const last = load(key, "");
  const recent =
    here || ctx.lessons.find((l) => l.id === last && (l.free || pro));
  function search() {
    O(false);
    F(true);
  }
  useEffect(() => {
    if (here) save(key, here.id);
  }, [here, key]);
  useEffect(() => {
    const mq = matchMedia("(max-width:980px)"),
      change = () => {
        M(mq.matches);
        O(false);
      };
    mq.addEventListener("change", change);
    return () => mq.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    if (open) menu.current.focus();
    function press(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && !login) {
        e.preventDefault();
        search();
      }
      if (open && e.key === "Escape") {
        O(false);
        requestAnimationFrame(() => trigger.current?.focus());
      }
    }
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [open, login]);
  const active =
    path === "rainy/work"
      ? path
      : path.startsWith("plans")
        ? "plans"
        : path === "account"
          ? "account"
          : path === "courses"
            ? "courses"
            : "levels";
  const links = [
    ["levels", "Хөтөлбөр", BookOpen],
    ["courses", "Хичээлүүд", Play],
    ["rainy/work", "Миний бүтээлүүд", FolderOpen],
    ["account", "Миний бүртгэл", User],
    ["plans", "Эрх ба төлбөр", Crown],
  ];
  return (
    <>
      {open && (
        <button
          className="mask"
          tabIndex={-1}
          aria-label="Цэсийг хаах"
          onClick={() => O(false)}
        />
      )}
      <aside
        id="academyNav"
        inert={mobile && !open}
        className={"academyNav " + (open ? "open" : "")}
      >
        <div className="between">
          <a className="logo" href="#rainy" onClick={() => O(false)}>
            <img width="40" alt="" src="/mark.svg" />
            <div>
              Rainy<span>AI ACADEMY</span>
            </div>
          </a>
          <button
            className="icon menu"
            aria-label="Цэс хаах"
            ref={menu}
            onClick={() => {
              O(false);
              requestAnimationFrame(() => trigger.current?.focus());
            }}
          >
            <X />
          </button>
        </div>
        <nav aria-label="Үндсэн цэс">
          <small>Суралцах</small>
          {links.map(([p, n, I], i) => (
            <React.Fragment key={p}>
              {i === 2 && <small>Хувийн хэсэг</small>}
              <a
                href={"#" + p}
                onClick={() => O(false)}
                aria-current={p === active ? "page" : undefined}
              >
                <I />
                {n}
              </a>
            </React.Fragment>
          ))}
        </nav>
        {recent && (
          <a
            href={"#rainy/" + recent.id}
            className="resumeTile"
            onClick={() => O(false)}
          >
            <Cover a={recent.course} />
            <small>
              <Play size={13} /> Сүүлд үзсэн
            </small>
            <b>{recent.title}</b>
          </a>
        )}
        <a
          href={pro ? "#account" : "#plans"}
          className="accessTile"
          onClick={() => O(false)}
        >
          <GraduationCap />
          <b>{pro ? "Миний ахиц" : "Бүх хичээлийг нээх"}</b>
          <span>
            {pro ? ctx.done.size + " / 1,000 хичээл" : "39,900 ₮ · 30 хоног"}
            <ArrowUpRight size={17} />
          </span>
        </a>
      </aside>
      <header className="topNav" inert={open}>
        <div className="between">
          <button
            className="icon menu"
            ref={trigger}
            aria-controls="academyNav"
            aria-expanded={open}
            aria-label="Цэс"
            onClick={() => O(true)}
          >
            <Menu />
          </button>
          <a className="mobilelogo" href="#rainy">
            <img width="31" alt="" src="/mark.svg" />
            Rainy
          </a>
          <button
            className="findButton"
            aria-label="Хичээл хайх"
            onClick={search}
          >
            <Search />
            <span>Хичээл хайх</span>
            <kbd>Ctrl K</kbd>
          </button>
          <button
            aria-label="Өнгө солих"
            aria-pressed={dark}
            className="icon"
            onClick={() => B(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          {user ? (
            <a className="profileLink" href="#account">
              <b>{user.name.charAt(0)}</b>
              <span>{user.name}</span>
            </a>
          ) : (
            <button className="primary" onClick={ctx.sign}>
              <LogIn size={17} />
              Нэвтрэх
            </button>
          )}
        </div>
      </header>
      {find && <Finder ctx={ctx} close={() => F(false)} />}
    </>
  );
}
