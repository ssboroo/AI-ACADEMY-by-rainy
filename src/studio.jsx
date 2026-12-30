import { practiceCase } from "../server/rehearsal";
import {
  TrySteps,
  DraftEditor,
  ReviewPair,
  practiceText,
} from "./localPractice";
import React, { useRef, useState } from "react";
import {
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  Copy,
  Download,
  ChevronRight,
  BookOpen,
  Check,
  FlaskConical,
} from "lucide-react";
import { fieldwork, toolbook, purpose } from "../server/tools";
import { Privacy, useDraft } from "./projects";

const manual = [
  "Хэрэгслээ сонгох",
  "Бүртгүүлж нэвтрэх",
  "Аль товчийг дарах вэ?",
  "Хүсэлтээ оруулах",
  "Үр дүнгээ шалгах",
  "Алдаагаа засах",
  "Бие даан бүтээх",
];
function Links({ id, docs = false }) {
  const ids =
    id === "compare"
      ? ["claude", "gemini"]
      : id === "n8n"
        ? ["chat", "n8n"]
        : [id];
  return (
    <div className="inline">
      {ids.map((k) => {
        const t = toolbook[k],
          label = k === "n8n" ? "n8n" : t.name;
        return (
          <a
            key={k}
            className={docs ? "link inline" : "soft"}
            href={docs ? t.docs : t.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {docs ? <BookOpen /> : null}
            {label}
            {docs ? " · Заавар" : " нээх"}
            <ArrowUpRight />
          </a>
        );
      })}
    </div>
  );
}
function Prompt({ content }) {
  const [state, set] = useState(""),
    ref = useRef(null);
  async function copy() {
    try {
      await navigator.clipboard.writeText(content);
      set("Хууллаа");
    } catch {
      const r = document.createRange();
      r.selectNodeContents(ref.current);
      const s = window.getSelection();
      s.removeAllRanges();
      s.addRange(r);
      set("Сонгосон бичвэрийг Ctrl + C эсвэл Хуулах товчоор аваарай.");
    }
  }
  return (
    <div className="stack tight">
      <p className="promptText" ref={ref}>
        {content}
      </p>
      <div className="inline">
        <button className="soft copyPrompt" onClick={copy}>
          <Copy />
          Хуулах
        </button>
        <small role="status">{state}</small>
      </div>
    </div>
  );
}
export function download(name, content) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\uFEFF", content], { type: "text/plain;charset=utf-8" }),
  );
  a.download = "Rainy-" + name + ".txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export const practiceKey = (ctx, l) =>
  "practice/" + (ctx.user?.id || 0) + "/" + l.id;
export function Studio({ l, ctx, onQuiz }) {
  const g = fieldwork(l),
    tool = toolbook[g.tool],
    panel = useRef(null);
  const [book, write, ok] = useDraft(practiceKey(ctx, l), {
    step: 0,
    work: "",
    result: "",
    checked: [],
  });
  const step = book.step;
  const [external, openExternal] = useState(false);
  const names = external
    ? manual
    : [
        "Хэрэгслээ таних",
        "Эхлэхийн өмнө",
        "Дарааллыг турших",
        "Хүсэлтээ бичих",
        "Үр дүнгээ шалгах",
        "Хүсэлтээ сайжруулах",
        "Бие даан бүтээх",
      ];
  const scenario = practiceCase(l, g);
  const update = (patch) => write({ ...book, ...patch });
  const practice = {
    book,
    update,
    scenario,
    ok,
  };

  const criteria = [
    "Хүсэлтээ өөрийн нөхцөлд тохируулж туршсан.",
    "Өөрийн шийдлийг жишиг ба шалгууртай харьцуулсан.",
    "Зөрүүгээ засаж эсвэл яагаад хэвээр үлдээхээ тайлбарласан.",
  ];
  const show = (step) => {
    update({ step });
    requestAnimationFrame(() => {
      const el = panel.current;
      if (!el) return;
      if (el.getBoundingClientRect().top < 0)
        el.scrollIntoView({ block: "start" });
      el.querySelector("h3")?.focus({ preventScroll: true });
    });
  };
  const notes = (field, label, placeholder) => (
    <label className="practiceNote">
      {label}
      <textarea
        maxLength={4500}
        rows={4}
        value={book[field]}
        placeholder={placeholder}
        onChange={(e) => update({ [field]: e.target.value })}
      />
    </label>
  );
  function exportWork() {
    download(
      "practice-" + l.id,
      [
        l.focus || l.title,
        tool.name,
        tool.url,
        "",
        names[3],
        g.prompt,
        g.english || "",
        ...practiceText(book),
        "",
        names[4],
        g.expect,
        g.check,
        book.result,
        "",
        names[5],
        g.fix,
        "",
        external || l.series || l.mission ? g.project : scenario.task,
        book.work,
        "",
        ...criteria.map(
          (c, i) => (book.checked.includes(i) ? "[✓] " : "[ ] ") + c,
        ),
      ].join("\n"),
    );
  }
  return (
    <section
      className="studio stack tight"
      aria-label="Долоон алхамтай AI дадлага"
      ref={panel}
    >
      <div className="inline between">
        <small className="studioLabel">
          <FlaskConical />
          {tool.name}
        </small>
        <small>Алхам {step + 1} / 7</small>
      </div>
      <div className="practiceMode" role="group" aria-label="Дадлагын горим">
        <button aria-pressed={!external} onClick={() => openExternal(false)}>
          Rainy дотор
        </button>
        <button aria-pressed={external} onClick={() => openExternal(true)}>
          Хэрэгслийн заавар
        </button>
      </div>
      <div className="stepRail" role="group" aria-label="Дадлагын алхам">
        {names.map((name, i) => (
          <button
            key={i}
            title={name}
            aria-label={i + 1 + ". " + name}
            aria-current={step === i ? "step" : undefined}
            onClick={() => show(i)}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <div className="stack tight studioPage" key={step}>
        <h3 tabIndex={-1}>
          {step === 3 && g.tool === "voice"
            ? "Уншуулах эхээ оруулах"
            : names[step]}
        </h3>
        {step === 0 && (
          <>
            <p>{purpose[g.tool]}</p>
            {external ? (
              <>
                <Links id={g.tool} />
                {g.target && (
                  <>
                    <small>
                      Хүсэлтээрээ эхлээд ажлын төлөвлөгөө гаргана. Бэлтгэсэн
                      заавраа дараа нь дараах хэрэгсэлд өөрөө туршиж болно.
                    </small>
                    <Links id={g.target} docs />
                  </>
                )}
                {l.source && (
                  <a
                    className="link inline"
                    href={l.source}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    Сэдвийн эх сурвалж · GitHub (англи)
                  </a>
                )}
                <small>
                  Гаднын үйлчилгээнд тусдаа бүртгэл, төлбөр эсвэл кредит
                  хэрэгтэй байж болно. Хүсэлтээ зөвхөн өөрөө илгээнэ.
                </small>
              </>
            ) : (
              <div className="localReview stack tight">
                <b>Энэ хичээлд</b>
                <p>
                  {l.guide?.scenario
                    ? scenario.task
                    : "Жишээний гол нөхцөлийг ялгаад, өөрийн хүсэлтээ бичиж туршаарай. «" +
                      l.title +
                      "» сэдвээр зассан хувилбараа хадгална."}
                </p>
                <small>
                  Дадлагаа энд хийнэ. Гаднын бүртгэл, AI түлхүүр, кредит
                  хэрэггүй. Жишээ, шалгалтыг Rainy урьдчилан бэлдсэн.
                </small>
              </div>
            )}
          </>
        )}
        {step === 1 && (
          <>
            {external ? (
              <>
                <p>{tool.access}</p>
                <Links id={g.tool} />
              </>
            ) : (
              <>
                <p>
                  Жишээний нөхцөлийг уншаад, ямар үр дүн гарах ёстойг өөрийн
                  үгээр бодож үзээрэй.
                </p>
                <div className="promptText">
                  {l.guide
                    ? g.prompt
                    : (l.context && l.course >= 12 ? l.context + " " : "") +
                      l.task}
                </div>
                <details>
                  <summary>Бодит хэрэгсэлд нэвтрэх заавар</summary>
                  <p>{tool.access}</p>
                </details>
              </>
            )}
            <small>
              Нууц үг, хувийн мэдээлэл, баталгаажуулах кодоо хичээлд бүү
              оруулаарай.
            </small>
          </>
        )}
        {step === 2 &&
          (external ? (
            <>
              <ol>
                {tool.clicks.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ol>
              <small>
                Зураг шаардсан бол ашиглах эрхтэй, хувийн мэдээлэлгүй эхийг
                хавсаргаарай. Товчны нэр хувилбараас шалтгаалж өөр байж болно.
              </small>
              <Links id={g.tool} docs />
            </>
          ) : (
            <TrySteps steps={tool.clicks} {...practice} />
          ))}
        {step === 3 && (
          <>
            {g.english && (
              <div className="inline" role="group" aria-label="Промптын хэл">
                {[false, true].map((english) => (
                  <button
                    key={String(english)}
                    className={
                      "soft " + (!!book.english === english ? "active" : "")
                    }
                    aria-pressed={!!book.english === english}
                    onClick={() => update({ english })}
                  >
                    {english ? "English" : "Монгол"}
                  </button>
                ))}
              </div>
            )}
            <Prompt
              key={String(!!book.english)}
              content={book.english && g.english ? g.english : g.prompt}
            />
            {external ? (
              <>
                <small>
                  {g.tool === "voice"
                    ? "Өгүүлбэрүүдийг дангаар нь уншуул."
                    : g.tool === "n8n"
                      ? "Хүсэлтээ ChatGPT-д өгч, n8n дээр зааврыг шалгана."
                      : "Сонгосон хэрэгсэлдээ буулгаж, мэдээллээ нягтлаад илгээгээрэй."}{" "}
                  Хүсэлтийг Rainy автоматаар илгээхгүй.
                </small>
                <Links id={g.tool} />
              </>
            ) : (
              <DraftEditor {...practice} />
            )}
          </>
        )}
        {step === 4 && (
          <>
            {!external && <ReviewPair {...practice} l={l} />}
            <details open={external || book.choice === scenario.right}>
              <summary>Жишиг үр дүн ба шалгуур</summary>
              <p>{g.expect}</p>
              {g.check && <p>{g.check}</p>}
            </details>
            {notes(
              "result",
              "Миний ажиглалт",
              "Аль хэсэг нь нөхцөлтэй таарч, аль нь зөрөв?",
            )}
            <Privacy ok={ok} />
          </>
        )}
        {step === 5 && (
          <>
            {external ? (
              <p>{g.fix}</p>
            ) : (
              <>
                <p>{scenario.why}</p>
                <details>
                  <summary>Rainy багшийн нэмэлт зөвлөгөө</summary>
                  <p>{g.fix}</p>
                </details>
              </>
            )}
            <p>
              Анхны хувилбараа хадгал. Нэг удаад ганц нөхцөл өөрчлөөд өмнөхтэй
              нь харьцуул.
            </p>
            {!external && <DraftEditor {...practice} revision />}
            <button className="soft" onClick={() => show(3)}>
              Хүсэлт рүү буцах
            </button>
          </>
        )}
        {step === 6 && (
          <>
            {l.mission && <small>Б · Шинэ нөхцөлд өөрөө шийдээрэй</small>}
            <p className="promptText">
              {external || l.series || l.mission ? g.project : scenario.task}
            </p>
            {notes(
              "work",
              "Миний бүтээл",
              "Хэрэглэсэн хүсэлт, файлын нэр, засвар ба шалгасан үр дүн…",
            )}
            <Privacy ok={ok} />
            {l.mission && (
              <a className="inline link" href={"#missions/" + l.mission}>
                Төслийн дэвтэрт харах <ArrowRight />
              </a>
            )}
            <b>Өөрийн үнэлгээ · {book.checked.length}/3</b>
            {criteria.map((c, i) => (
              <label className="criterion" key={i}>
                <input
                  type="checkbox"
                  checked={book.checked.includes(i)}
                  onChange={(e) =>
                    update({
                      checked: e.target.checked
                        ? [...book.checked, i]
                        : book.checked.filter((x) => x !== i),
                    })
                  }
                />
                {c}
              </label>
            ))}
            <small>
              Бүтээлээ та өөрөө үнэлнэ. Доорх сорил нь хичээлийн ойлголтыг
              шалгана.
            </small>
            <div className="inline">
              <button className="soft" onClick={exportWork}>
                <Download />
                Дадлагаа татах
              </button>
              <a className="link inline" href={"#project/" + l.course}>
                Бие даах төсөл
                <ChevronRight />
              </a>
            </div>
          </>
        )}
      </div>
      <div className="inline between">
        <button
          className="icon"
          aria-label="Өмнөх алхам"
          disabled={step === 0}
          onClick={() => show(step - 1)}
        >
          <ArrowLeft />
        </button>
        <button
          className="primary"
          onClick={() => (step === 6 ? onQuiz() : show(step + 1))}
        >
          {step === 6 ? "Дарааллаа шалгах" : "Дараагийн алхам"}
          {step === 6 ? <Check /> : <ArrowRight />}
        </button>
      </div>
    </section>
  );
}
