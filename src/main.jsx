import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { Navigation } from "./Navigation";

import "@fontsource-variable/inter";
import "./style.css";
import "./navigation.css";
import { api, load, save, date } from "./common";
import { Sign, Account, Plans } from "./account";
import { Rainy } from "./Rainy";
import { Home } from "./Home";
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
      {["home", "rainy"].includes(path) ? (
        <Home ctx={ctx} />
      ) : (
        <div className="workspace">
          <Navigation {...{ ctx, open, O, dark, B, login }} />
          <main inert={open} key={path + "-" + (data.user?.id || 0)}>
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
      )}
      {login && <Sign ctx={ctx} close={() => L(false)} />}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js");
