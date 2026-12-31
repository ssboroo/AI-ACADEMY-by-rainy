import { Graduation } from "./Graduation";
import React, { useEffect, useState } from "react";
import { Modal, api, go, price, date, load, save } from "./common";
import {
  ShieldCheck,
  ArrowRight,
  Crown,
  Check,
  LogOut,
  Eye,
  EyeOff,
  UserRound,
  LockKeyhole,
  ChevronLeft,
  LoaderCircle,
  CircleCheck,
  Copy,
} from "lucide-react";

export function Sign({ ctx, close }) {
  const [mode, setMode] = useState("login"),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [key, setKey] = useState(""),
    [copied, setCopied] = useState(false),
    [visible, reveal] = useState(false),
    [name, setName] = useState("");
  const register = mode === "register",
    recover = mode === "recover",
    google = ctx.google && !ctx.offline && !recover;
  function change(next) {
    setMode(next);
    setError("");
    reveal(false);
  }
  async function oauth() {
    setBusy(true);
    setError("");
    try {
      const { url } = await api("google/start", {
        returnTo: ctx.page === "plans" ? "plans" : "account",
      });
      location.assign(url);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  const title = key
    ? "Сэргээх код"
    : register
      ? "Бүртгүүлэх"
      : recover
        ? "Нууц үг сэргээх"
        : "Нэвтрэх";
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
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
    <Modal title={title} close={close} brand className="signDialog">
      {key ? (
        <div className="signForm">
          <p>
            Нууц үгээ мартвал энэ кодоор сэргээнэ. Зөвхөн нэг удаа харагдах тул
            найдвартай газар хадгалаарай.
          </p>
          <code>{key}</code>
          <button
            className="soft"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(key);
                setCopied(true);
              } catch {
                setError("Кодоо сонгоод хуулж авна уу.");
              }
            }}
          >
            {copied ? <Check /> : <Copy />}
            {copied ? "Хууллаа" : "Код хуулах"}
          </button>
          {error && <p role="alert">{error}</p>}
          <button className="primary" onClick={close}>
            Хадгаллаа <Check />
          </button>
        </div>
      ) : (
        <>
          <form className="signForm" key={mode} onSubmit={submit}>
            {google && (
              <>
                <button
                  className="googleSign"
                  type="button"
                  onClick={oauth}
                  disabled={busy}
                >
                  <img src="/google-g.svg" width="20" height="20" alt="" />
                  Google-ээр үргэлжлүүлэх
                </button>
                <div className="orLine">эсвэл</div>
              </>
            )}
            {recover && (
              <p>
                Бүртгүүлэхдээ хадгалсан сэргээх кодоо оруулж, шинэ нууц үг
                сонгоорой.
              </p>
            )}
            <label htmlFor="signName">Gmail хаяг эсвэл хэрэглэгчийн нэр</label>
            <div className="signField">
              <UserRound />
              <input
                id="signName"
                name="name"
                minLength={3}
                maxLength={74}
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoCapitalize="none"
                spellCheck={false}
                required
                autoComplete="username"
                placeholder="bolor23"
              />
            </div>
            {register &&
              (name.includes("@") ? (
                <>
                  <label htmlFor="signDisplay">Батламж дээрх нэр</label>
                  <div className="signField">
                    <UserRound />
                    <input
                      id="signDisplay"
                      name="display"
                      maxLength={40}
                      pattern="[a-zA-Zа-яА-ЯёЁөӨүҮ0-9 ._]{1,40}"
                      required
                      placeholder="Болор"
                      autoComplete="name"
                    />
                  </div>
                </>
              ) : (
                <small>3–32 тэмдэгттэй нэр сонгоно уу.</small>
              ))}
            {recover && (
              <>
                <label htmlFor="signCode">Сэргээх код</label>
                <div className="signField">
                  <ShieldCheck />
                  <input
                    id="signCode"
                    name="recovery"
                    required
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="Хадгалсан кодоо оруулна уу"
                  />
                </div>
              </>
            )}
            <div className="between signPass">
              <label htmlFor="signPassword">
                {recover ? "Шинэ нууц үг" : "Нууц үг"}
              </label>
              {mode === "login" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => change("recover")}
                >
                  Нууц үг мартсан уу?
                </button>
              )}
            </div>
            <div className="signField">
              <LockKeyhole />
              <input
                id="signPassword"
                name="password"
                type={visible ? "text" : "password"}
                required
                minLength={10}
                maxLength={128}
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                placeholder={mode === "login" ? "Нууц үг" : "10+ тэмдэгт"}
              />
              <button
                type="button"
                aria-label={visible ? "Нууц үг нуух" : "Нууц үг харуулах"}
                aria-pressed={visible}
                onClick={() => reveal(!visible)}
              >
                {visible ? <EyeOff /> : <Eye />}
              </button>
            </div>
            {register && name.includes("@") && (
              <small>
                Google-ийн нууц үгээс өөр нууц үг сонгоорой.{" "}
                {ctx.welcome &&
                  "Эхний хичээлийн холбоосыг таны имэйлээр илгээнэ."}
              </small>
            )}
            {error && <p role="alert">{error}</p>}
            <button className="primary" disabled={busy}>
              {busy ? (
                <>
                  <LoaderCircle className="signSpinner" />
                  Түр хүлээнэ үү
                </>
              ) : (
                <>
                  {recover ? "Нууц үг шинэчлэх" : title}
                  <ArrowRight />
                </>
              )}
            </button>
            <div className="signSwitch">
              {recover ? (
                <button
                  type="button"
                  onClick={() => change("login")}
                  disabled={busy}
                >
                  <ChevronLeft />
                  Нэвтрэх хэсэг рүү буцах
                </button>
              ) : (
                <>
                  {register ? "Бүртгэлтэй юу?" : "Бүртгэлгүй юу?"}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => change(register ? "login" : "register")}
                  >
                    {register ? "Нэвтрэх" : "Бүртгүүлэх"}
                  </button>
                </>
              )}
            </div>
          </form>
          <a
            className="signPrivacy"
            href="/privacy/"
            target="_blank"
            rel="noopener"
          >
            Нууцлалын бодлого
          </a>
        </>
      )}
    </Modal>
  );
}

export function Plans({ ctx }) {
  const [, result, id] = ctx.path.split("/");
  const [busy, wait] = useState(false),
    [msg, note] = useState("");
  const active = ctx.mode === "wire",
    [name, days, amount] = ctx.plans[0];
  const pending = ctx.orders.find(
    (o) => o.mode === "wire" && !o.paid && o.created > Date.now() - 3600000,
  );
  const order = ctx.orders.find((o) => o.id === id && o.mode === "wire");
  async function check(id) {
    wait(true);
    note("");
    try {
      const status = await api("orders/" + id + "/check", {});
      if (status.paid) {
        await ctx.refresh();
        note("Төлбөр баталгаажлаа. Таны Pro эрх идэвхтэй байна.");
      } else
        note(
          status.canceled
            ? "Нэхэмжлэл хаагдсан байна. Та шинээр үүсгэж болно."
            : "Төлбөр хараахан баталгаажаагүй байна. Түр хүлээгээд дахин шалгаарай.",
        );
    } catch (e) {
      note(e.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (result === "return" && order && active) check(order.id);
    else if (result === "cancel")
      note("Төлбөрийн хуудаснаас буцлаа. Хэрэв төлсөн бол төлөвөө шалгаарай.");
    else note("");
  }, [ctx.path, ctx.user?.id]);
  async function start() {
    if (!ctx.user) {
      ctx.sign();
      return;
    }
    if (!active || busy) return;
    wait(true);
    note("");
    try {
      const invoice = await api("orders", { plan: 0, amount });
      if (invoice.paid) {
        await ctx.refresh();
        note("Таны эрх идэвхжлээ.");
        return;
      }
      if (!/^https:\/\/pay\.wire\.mn\/c\/cs_[a-zA-Z0-9_-]+$/.test(invoice.url))
        throw Error("Төлбөрийн холбоосыг шалгаж чадсангүй.");
      location.assign(invoice.url);
    } catch (e) {
      note(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <section className="offerPage">
      <h1>Сургалтын эрх</h1>
      <div className="offer">
        <div className="offerBody">
          <div className="inline">
            <span className="proIcon">
              <Crown />
            </span>
            <h2>Rainy Pro</h2>
          </div>
          <ul>
            {[
              "22 чиглэлийн 1,000 хичээл",
              "40 төсөл, дадлагын лаборатори",
              "Ахицын хяналт, давтлага",
              "Сургалт төгссөн гэрчилгээ",
            ].map((x) => (
              <li key={x}>
                <CircleCheck />
                {x}
              </li>
            ))}
          </ul>
        </div>
        <div className="offerPrice">
          <span>
            {name}ын эрх · {days} хоног
          </span>
          <strong>{price(amount)}</strong>
          <p>Нэг удаа төлнө. Автоматаар сунгахгүй.</p>
          {ctx.pro && (
            <b>
              {ctx.user.admin
                ? "Админ эрхтэй"
                : date(ctx.user.until) + " хүртэл идэвхтэй"}
            </b>
          )}
          {!ctx.user?.admin && (
            <button
              className="primary"
              onClick={start}
              disabled={busy || (!active && !!ctx.user)}
            >
              {busy
                ? "Шалгаж байна…"
                : !ctx.user
                  ? "Нэвтэрч үргэлжлүүлэх"
                  : !active
                    ? "Төлбөр түр идэвхгүй"
                    : pending
                      ? "Төлбөрөө үргэлжлүүлэх"
                      : ctx.pro
                        ? "Wire.mn-ээр сунгах"
                        : "Wire.mn-ээр төлөх"}
              <ArrowRight />
            </button>
          )}
          {!active && <small>Wire.mn төлбөр хараахан нээгдээгүй байна.</small>}
          {active && <small>Төлбөр баталгаажмагц эрх нээгдэнэ.</small>}
        </div>
      </div>
      {msg && (
        <p className="example" role="status">
          {msg}
        </p>
      )}
      <p>
        Та 40 хичээлийг үнэгүй үзэх боломжтой.{" "}
        <a className="offerLink" href="#courses">
          Сургалтуудыг үзэх
        </a>
      </p>
      {ctx.orders.length > 0 && (
        <div className="stack tight">
          <h2>Төлбөрийн түүх</h2>
          {ctx.orders.map((o) => (
            <div className="between panel receipt" key={o.id}>
              <span>
                {date(o.created)} · {price(o.amount)} · {o.days} хоног
              </span>
              {o.paid ? (
                "Төлсөн"
              ) : o.mode === "wire" && active ? (
                <button
                  disabled={busy}
                  className="soft"
                  onClick={() => check(o.id)}
                >
                  Төлбөр шалгах
                </button>
              ) : (
                "Төлөгдөөгүй"
              )}
            </div>
          ))}
        </div>
      )}
      <small>
        Төлбөр болон эрхийн талаар{" "}
        <a href="mailto:business@rainy.studio">business@rainy.studio</a> хаягаар
        холбогдоорой.
      </small>
    </section>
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
