import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { Menu, Moon, BookOpen, FolderOpen, Crown, User } from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";
import { api, load, save, date } from "./common";
import { Sign, Account, Plans } from "./account";
import { Rainy } from "./Rainy";
function Certificate({ code }) {
  const [r, set] = useState();
  useEffect(() => {
    api("certificate/" + encodeURIComponent(code))
      .then(set)
      .catch(() => set({}));
  }, [code]);
  return (
    <section className="panel stack">
      <h1>
        {!r
          ? "Шалгаж байна…"
          : r.name
            ? "Батламж баталгаажлаа"
            : "Батламж олдсонгүй"}
      </h1>
      {r?.name && (
        <>
          <h2>{r.name}</h2>
          {r.title} · {date(r.created)}
        </>
      )}
    </section>
  );
}
function App() {
  const route = () => location.hash.slice(1) || "rainy";
  const [path, R] = useState(route),
    [data, A] = useState(),
    [open, O] = useState(false),
    [login, L] = useState(false),
    [dark, B] = useState(load("dark", false)),
    [error, E] = useState("");
  async function refresh() {
    A(await api("state"));
  }
  useEffect(() => {
    refresh().catch((e) => E(e.message));
    onhashchange = () => {
      R(route());
      O(false);
      L(false);
      scrollTo(0, 0);
    };
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    save("dark", dark);
  }, [dark]);
  if (!data) return <main>{error || "Rainy · Хөтөлбөрийг нээж байна…"}</main>;
  const page = path.split("/")[0],
    ctx = {
      ...data,
      sign: () => L(true),
      refresh,
      page,
      path,
      done: new Set(data.progress.map((p) => p.lesson)),
    };
  return (
    <>
      {open && (
        <button className="mask" aria-label="Хаах" onClick={() => O(false)} />
      )}
      <aside className={open ? "open" : ""}>
        <a className="logo" href="#rainy">
          <img width="39" src="/mark.svg" />
          <div>
            Rainy<span>AI ACADEMY</span>
          </div>
        </a>
        <nav>
          {[
            ["rainy", "Хөтөлбөр", BookOpen],
            ["rainy/work", "Миний бүтээлүүд", FolderOpen],
            ["account", "Миний бүртгэл", User],
            ["plans", "Эрх ба төлбөр", Crown],
          ].map(([p, n, I]) => (
            <a
              key={p}
              onClick={() => O(false)}
              href={"#" + p}
              className={path === p ? "active" : ""}
            >
              <I />
              {n}
            </a>
          ))}
        </nav>
      </aside>
      <div className="workspace">
        <header>
          <div className="between">
            <button
              className="icon menu"
              onClick={() => O(true)}
              aria-label="Цэс"
            >
              <Menu />
            </button>
            <a href="#rainy" className="mobilelogo">
              Rainy
            </a>
            <div className="inline">
              <button
                aria-label="Өнгө солих"
                className="icon"
                onClick={() => B(!dark)}
              >
                <Moon />
              </button>
              {data.user ? (
                <a href="#account">{data.user.name}</a>
              ) : (
                <button className="primary" onClick={ctx.sign}>
                  Нэвтрэх
                </button>
              )}
            </div>
          </div>
        </header>
        <main key={path + "-" + (data.user?.id || 0)}>
          {page === "account" ? (
            <Account ctx={ctx} />
          ) : page === "plans" ? (
            <Plans ctx={ctx} />
          ) : page === "certificate" ? (
            <Certificate code={path.split("/")[1]} />
          ) : (
            <Rainy ctx={ctx} />
          )}
        </main>
      </div>
      {login && <Sign ctx={ctx} close={() => L(false)} />}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js");
