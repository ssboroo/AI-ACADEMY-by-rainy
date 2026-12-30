import { Graduation } from "./Graduation";
import React, { useState } from "react";
import { Modal, api, go, price, date, load, save } from "./common";
import {
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowRight,
  Crown,
  Check,
  LogOut,
} from "lucide-react";

export function Sign({ ctx, close }) {
  const [mode, setMode] = useState("login"),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [key, setKey] = useState("");
  const [name, setName] = useState("");
  const [visible, setVisible] = useState(false);
  function switchMode(next) {
    setVisible(false);
    setError("");
    setMode(next);
  }
  async function oauth() {
    setBusy(true);
    try {
      const { url } = await api("google/start", {});
      location.assign(url);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  const titles = {
    login: "Нэвтрэх",
    register: "Бүртгүүлэх",
    recover: "Нууц үг сэргээх",
  };
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await api(mode, Object.fromEntries(new FormData(e.target)));
      if (r.recovery) setKey(r.recovery);
      await ctx.refresh();
      if (!r.recovery) close();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title={key ? "Сэргээх код" : titles[mode]} close={close}>
      {key ? (
        <>
          <p>
            Энэ кодыг дахин харуулахгүй. Нууц үгээ мартсан үед хэрэгтэй тул
            аюулгүй газар хуулж хадгална уу.
          </p>
          <code>{key}</code>
          <button className="primary" onClick={close}>
            Хадгаллаа <Check />
          </button>
        </>
      ) : (
        <form className="academy-sign" onSubmit={submit} key={mode}>
          {mode !== "recover" && (
            <>
              <button
                className="sign-google"
                type="button"
                onClick={oauth}
                disabled={busy || !ctx.google || ctx.offline}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.09-1.92 3.27-4.75 3.27-8.09Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.29-2.66l-3.57-2.76c-.98.66-2.23 1.05-3.72 1.05-2.86 0-5.29-1.93-6.16-4.53H2.15v2.84A11 11 0 0 0 12 23Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.15a11 11 0 0 0 0 9.88Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.37c1.62 0 3.07.56 4.21 1.65l3.15-3.15A10.55 10.55 0 0 0 12 1a11 11 0 0 0-9.85 6.06L5.84 9.9C6.71 7.3 9.14 5.37 12 5.37Z"
                  />
                </svg>
                Google-ээр нэвтрэх
                {(!ctx.google || ctx.offline) && (
                  <span>{ctx.offline ? "Офлайн" : "Түр хаалттай"}</span>
                )}
              </button>
              <div className="sign-divider">эсвэл</div>
            </>
          )}
          <label>
            Gmail хаяг эсвэл хэрэглэгчийн нэр
            <input
              name="name"
              minLength={3}
              maxLength={74}
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoCapitalize="none"
              spellCheck={false}
              required
              autoComplete="username"
              placeholder="name@gmail.com"
            />
          </label>
          {mode === "register" &&
            (name.includes("@") ? (
              <>
                <small>
                  Google-ийн нууц үгээ ашиглалгүй тусдаа нууц үг сонгоорой.
                </small>
                <label>
                  Сертификат дээрх нэр
                  <input
                    name="display"
                    maxLength={40}
                    pattern="[a-zA-Zа-яА-ЯёЁөӨүҮ0-9 ._]{1,40}"
                    required
                    placeholder="Таны нэр"
                    autoComplete="name"
                  />
                </label>
              </>
            ) : (
              <small>
                Нэр 3–32 тэмдэгттэй байна. Үсэг, тоо, цэг, зураас болон доогуур
                зураас ашиглаж болно.
              </small>
            ))}
          {mode === "recover" && (
            <label>
              Сэргээх код
              <input
                required
                name="recovery"
                placeholder="Хадгалсан кодоо оруулна уу"
                autoComplete="off"
              />
            </label>
          )}
          <div className="sign-pass">
            <div className="between">
              <label htmlFor="academy-password">
                {mode === "recover" ? "Шинэ нууц үг" : "Нууц үг"}
              </label>
              {mode === "login" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => switchMode("recover")}
                >
                  Нууц үг мартсан уу?
                </button>
              )}
            </div>
            <div className="sign-field">
              <input
                id="academy-password"
                name="password"
                type={visible ? "text" : "password"}
                required
                minLength={10}
                maxLength={128}
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                placeholder={
                  mode === "login"
                    ? "Нууц үгээ оруулна уу"
                    : "10-аас доошгүй тэмдэгт"
                }
              />
              <button
                type="button"
                aria-label={visible ? "Нууц үг нуух" : "Нууц үг харуулах"}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>
          {mode === "register" && (
            <small>
              Нэр, ахиц, төлбөрийн мэдээллийг хадгална. Сертификатын холбоосоор
              нэр, сургалт, огноо харагдана.
            </small>
          )}
          {error && <p role="alert">{error}</p>}
          <button type="submit" className="primary" disabled={busy}>
            {busy ? "Түр хүлээнэ үү…" : titles[mode]}
            <ArrowRight size={18} />
          </button>
          <div className="sign-footer">
            {mode === "login"
              ? "Бүртгэлгүй юу?"
              : mode === "register"
                ? "Бүртгэлтэй юу?"
                : ""}
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                switchMode(mode === "login" ? "register" : "login")
              }
            >
              {mode === "login"
                ? "Бүртгүүлэх"
                : mode === "register"
                  ? "Нэвтрэх"
                  : "Нэвтрэх хэсэгт буцах"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
export function Plans({ ctx }) {
  const [invoice, set] = useState(null),
    [busy, wait] = useState(false),
    [msg, note] = useState("");
  async function run(f) {
    wait(true);
    note("");
    try {
      await f();
    } catch (e) {
      note(e.message);
    } finally {
      wait(false);
    }
  }
  const check = (id) =>
    run(async () => {
      const result = await api("orders/" + id + "/check", {});
      if (result.paid) {
        set(null);
        await ctx.refresh();
        note("Төлбөр баталгаажлаа. Эрх нээгдсэн.");
      } else note("Төлбөр хараахан баталгаажаагүй байна.");
    });
  const gateway = ctx.mode === "wire" ? "Wire.mn" : "QPay";
  React.useEffect(() => {
    const order = new URLSearchParams(location.search).get("order");
    if (ctx.user && ctx.mode === "wire" && /^[a-f0-9]{24}$/.test(order)) {
      history.replaceState(null, "", location.pathname + "#plans");
      check(order);
    }
  }, [ctx.user?.id, ctx.mode]);
  const active = ctx.mode !== "off";
  return (
    <div className="stack">
      <h1>Сургалтын эрх</h1>
      <p>
        Суурь, анхан түвшний 30 хичээл, лаборатори үнэгүй. Pro багцаар бүх
        чиглэл, дасгал, давтлага, сургалтын сертификат нээгдэнэ. Нэг удаа төлнө.
        Автоматаар сунгахгүй. Rainy дотор дадлага хийхэд AI үйлчилгээний төлбөр
        гарахгүй. Гаднын хэрэгслийг өөрөө ашиглавал тусдаа нөхцөл үйлчилнэ.
      </p>
      {ctx.pro && (
        <div className="example">
          Таны эрх ·{" "}
          {ctx.user.admin ? "Админ" : date(ctx.user.until) + " хүртэл"}
        </div>
      )}
      {!active && (
        <div className="example">
          Одоогоор онлайн төлбөр идэвхгүй байна. Үнэгүй хичээлээ үзэх боломжтой.
        </div>
      )}
      {ctx.mode === "sandbox" && (
        <b>QPay туршилтын орчин · Бодит төлбөр бүү шилжүүлээрэй.</b>
      )}
      <div className="plans">
        {ctx.plans.map(([name, days, amount, regular], plan) => (
          <div className="panel stack" key={name}>
            <div className="inline">
              <Crown />
              <b>Rainy Pro · {name}</b>
            </div>
            {amount < regular ? (
              <div className="newyear">
                <strong>Шинэ жилийн хямдрал</strong>
                <p>Эхний сар</p>
                <h2>
                  <del>{price(regular)}</del> {price(amount)}
                </h2>
                <p>
                  Эхний 30 хоногт {price(regular - amount)} хэмнэнэ. Дараагийн
                  сунгалт бүр {price(regular)}.
                </p>
              </div>
            ) : (
              <h2>{price(amount)}</h2>
            )}
            <button
              className="primary"
              disabled={!active || busy}
              onClick={() =>
                ctx.user
                  ? run(async () => {
                      set(await api("orders", { plan, amount, days }));
                      await ctx.refresh();
                    })
                  : ctx.sign()
              }
            >
              {!active ? "Түр хаалттай" : ctx.user ? gateway : "Нэвтрэх"}
            </button>
          </div>
        ))}
      </div>
      {invoice && (
        <Modal
          title={gateway + " · " + price(invoice.amount)}
          close={() => set(null)}
        >
          <p>
            {invoice.days} хоногийн эрх · Давхар төлөхөөс өмнө төлөв шалгана уу.
          </p>
          {invoice.qr && (
            <img
              className="qr"
              src={"data:image/png;base64," + invoice.qr}
              alt="Төлбөрийн QR код"
            />
          )}
          <div className="inline">
            {invoice.links.map((x, i) => (
              <a className="soft" href={x.link} key={i} rel="noreferrer">
                {x.name}
              </a>
            ))}
          </div>
          <p role="status">{msg}</p>
          <button
            className="primary"
            disabled={busy}
            onClick={() => check(invoice.id)}
          >
            Төлбөр шалгах
          </button>
        </Modal>
      )}
      {msg && !invoice && <p role="status">{msg}</p>}
      {ctx.orders.length > 0 && (
        <>
          <h2>Нэхэмжлэл</h2>
          {ctx.orders.map((o) => (
            <div className="between panel" key={o.id}>
              <span>
                {date(o.created)} · {price(o.amount)} · {o.days} хоног
              </span>
              {o.paid ? (
                "Төлсөн"
              ) : (
                <button
                  disabled={busy || ctx.mode !== o.mode}
                  className="soft"
                  onClick={() => check(o.id)}
                >
                  Шалгах
                </button>
              )}
            </div>
          ))}
        </>
      )}
      <p>
        Төлбөр, эрхтэй холбоотой асуудлаар{" "}
        <a href="mailto:business@rainy.studio">business@rainy.studio</a> хаягаар
        холбогдоорой.
      </p>
    </div>
  );
}
export function Account({ ctx }) {
  const [msg, set] = useState(""),
    [busy, wait] = useState(false);
  if (!ctx.user)
    return (
      <button className="primary" onClick={ctx.sign}>
        Нэвтрэх
      </button>
    );
  const pending = load("guest", []).filter(
    (p) =>
      !ctx.done.has(p.lesson) &&
      ctx.lessons.some(
        (l) => l.id === p.lesson && l.free && p.revision === (l.revision || 0),
      ),
  );
  async function run(f) {
    wait(true);
    try {
      await f();
      await ctx.refresh();
    } catch (e) {
      set(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="stack">
      <h1>Миний бүртгэл</h1>
      <div className="panel stack">
        <h2>{ctx.user.name}</h2>
        {ctx.user.email && (
          <p>
            {ctx.user.email} ·{" "}
            {ctx.user.verified
              ? "Google-ээр баталгаажсан"
              : "Нэвтрэх нэр · Хаяг баталгаажаагүй"}
          </p>
        )}
        <p>{ctx.pro ? "Pro эрх" : "Үнэгүй эрх"}</p>
        {pending.length > 0 && (
          <>
            <p>
              Энэ төхөөрөмж дээр зочноор дуусгасан {pending.length} дасгал
              байна. Зөвхөн өөрийн үр дүнг бүртгэлдээ нэмээрэй.
            </p>
            <button
              disabled={busy}
              className="soft"
              onClick={() =>
                run(async () => {
                  for (const p of pending) await api("attempt", p.attempt);
                  save("guest", []);
                  set("Ахиц нэмэгдлээ.");
                })
              }
            >
              Зочны ахиц нэмэх
            </button>
          </>
        )}
        <button className="soft" onClick={() => go("plans")}>
          Эрх ба төлбөр
        </button>
        <button
          disabled={busy}
          className="link"
          onClick={() =>
            run(async () => {
              await api("logout", {});
              go("home");
            })
          }
        >
          <LogOut />
          Гарах
        </button>
        <p role="status">{msg}</p>
      </div>
      <Graduation key={ctx.user.id + "-" + ctx.done.size} user={ctx.user} />
    </div>
  );
}
const blank = { course: 0, free: true, steps: ["", "", ""] };
export function Editor({ ctx }) {
  const [l, set] = useState(blank),
    [msg, note] = useState(""),
    [busy, wait] = useState(false);
  async function submit(e) {
    e.preventDefault();
    wait(true);
    try {
      set(await api("admin/lesson", l));
      await ctx.refresh();
      note("Нийтэллээ.");
    } catch (e) {
      note(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <form className="stack panel" onSubmit={submit}>
      <h1>Хичээл засварлах</h1>
      <select
        aria-label="Хичээл"
        value={l.id || ""}
        onChange={(e) => {
          note("");
          set({
            ...blank,
            ...ctx.lessons.find((x) => x.id === e.target.value),
          });
        }}
      >
        <option value="">Шинэ хичээл</option>
        {ctx.lessons.map((x) => (
          <option key={x.id} value={x.id}>
            {x.title}
          </option>
        ))}
      </select>
      <label>
        Чиглэл
        <select
          disabled={!!l.id}
          value={l.course}
          onChange={(e) => set({ ...l, course: +e.target.value })}
        >
          {ctx.courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </label>
      {Object.entries({
        title: "Гарчиг",
        term: "Англи нэр",
        body: "Тайлбар",
        question: "Асуулт",
        correct: "Зөв хариу",
        wrong: "Буруу хариу",
        hint: "Алдааны тайлбар",
        example: "Дэлгэрэнгүй жишээ",
        task: "Бие даалт",
        solution: "Жишиг хариу",
      }).map(([k, t]) => (
        <label key={k}>
          {t}
          <textarea
            value={l[k] || ""}
            required
            maxLength={
              ["body", "example", "task", "solution"].includes(k) ? 2000 : 200
            }
            onChange={(e) => set({ ...l, [k]: e.target.value })}
          />
        </label>
      ))}
      {l.steps.map((s, i) => (
        <label key={i}>
          Алхам {i + 1}
          <input
            required
            value={s}
            onChange={(e) =>
              set({ ...l, steps: l.steps.with(i, e.target.value) })
            }
          />
        </label>
      ))}
      <label className="inline">
        <input
          type="checkbox"
          checked={l.free}
          onChange={(e) => set({ ...l, free: e.target.checked })}
        />
        Үнэгүй
      </label>
      <p role="status">{msg}</p>
      <button className="primary" disabled={busy}>
        Нийтлэх
      </button>
    </form>
  );
}
