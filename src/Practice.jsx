import React, { useState } from "react";
import { load, save } from "./common";
import { download } from "./studio";
import "./practice.css";

export function Clinic({ item }) {
  const [order] = useState(() => (Math.random() < 0.5 ? [0, 1] : [1, 0]));
  const [choice, pick] = useState(null),
    [hint, reveal] = useState(false);
  const correct = choice === item.correct;
  return (
    <section className="stack tight caseStudy">
      <small>Бататгах дасгал · Оноонд нөлөөлөхгүй</small>
      <h3>Та яаж шийдэх вэ?</h3>
      <p>{item.situation}</p>
      {order.map((i) => (
        <button
          key={i}
          className="choice"
          aria-pressed={choice === i}
          disabled={correct}
          onClick={() => pick(i)}
        >
          {item.options[i]}
        </button>
      ))}
      {!correct && choice === null && (
        <button
          className="link"
          aria-expanded={hint}
          onClick={() => reveal(!hint)}
        >
          {hint ? "Зөвлөмжийг хаах" : "Санаа авах"}
        </button>
      )}
      <div role="status">
        {correct ? (
          <div className="example">
            <b>Зөв шийдлээ.</b> {item.reason}
          </div>
        ) : choice !== null ? (
          <div className="example">
            <b>Дахин бодоод үзээрэй.</b> {item.hint}
          </div>
        ) : hint ? (
          <p>{item.hint}</p>
        ) : null}
      </div>
      {correct && (
        <button
          className="link"
          onClick={() => {
            pick(null);
            reveal(false);
          }}
        >
          Дахин турших
        </button>
      )}
    </section>
  );
}

export function Practice({
  l,
  storage,
  hideExample,
  title = "Бие дааж туршаарай",
}) {
  const [work, set] = useState(() =>
    load(storage, {
      draft: "",
      second: "",
      first: "",
      firstExtra: "",
      checks: [],
    }),
  );
  const [shown, reveal] = useState(false),
    [ok, status] = useState(true);
  const { draft, second, first, firstExtra, checks } = work;
  const revise = first.length > 0;
  const edit = (patch) => {
    const next = { ...work, ...patch };
    set(next);
    status(save(storage, next));
  };
  const ready = draft.trim() && (!l.extraTask || second.trim());
  const changed =
    revise &&
    (first.trim() !== draft.trim() || firstExtra.trim() !== second.trim());
  const criteria = l.challenge?.criteria;
  function input(label, key, placeholder) {
    return (
      <label>
        {label}
        <textarea
          maxLength={2400}
          rows={4}
          value={work[key]}
          onChange={(e) => edit({ [key]: e.target.value, checks: [] })}
          onFocus={() => {
            if (l.unitPart && !l.transfer) hideExample();
          }}
          placeholder={placeholder}
        />
      </label>
    );
  }
  const report = [
    l.title,
    l.task,
    ...(revise ? ["Эхний хариу", first, firstExtra] : []),
    revise ? "Зассан хариу" : "Миний хариу",
    draft,
    ...(l.extraTask ? [l.extraTask, second] : []),
  ].join("\n\n");
  return (
    <section className="stack tight practice">
      <h3>{title}</h3>
      {!l.series && !l.challenge && (!l.unitPart || l.course >= 12) && (
        <div className="workSource">
          <small>{l.context ? "Бодох нөхцөл" : "Дасгалын жишээ"}</small>
          <p>{l.context || l.example}</p>
        </div>
      )}
      {revise && (
        <div className="workSource">
          <small>Эхний хариу</small>
          <p>{first}</p>
          {firstExtra && <p>{firstExtra}</p>}
        </div>
      )}
      {input(
        l.task,
        "draft",
        revise ? "Зассан хариугаа бичээрэй…" : "Өөрийн хариуг энд бичээрэй…",
      )}
      {l.extraTask && (
        <>
          <b>Дараагийн дасгал</b>
          {input(l.extraTask, "second", "Хоёр дахь хариугаа бичээрэй…")}
        </>
      )}
      <small role="status">
        {ok
          ? "Хариу зөвхөн энэ хөтөч дээр хадгалагдана. Хувийн мэдээлэл бүү бичээрэй."
          : "Хөтөч хариуг хадгалж чадсангүй. Гарахын өмнө татаж аваарай."}
      </small>
      {criteria && (
        <div className="stack tight">
          <b>Өөрийгөө үнэлээрэй</b>
          {criteria.map((c, i) => (
            <label className="criterion" key={c}>
              <input
                type="checkbox"
                checked={checks.includes(i)}
                onChange={(e) =>
                  edit({
                    checks: e.target.checked
                      ? [...checks, i]
                      : checks.filter((x) => x !== i),
                  })
                }
              />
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
        <div className="example stack tight">
          <small>Жишиг хариу</small>
          <p>{l.solution}</p>
          {l.extraAnswer && (
            <>
              <small>Дараагийн дасгалын хариу</small>
              <p>{l.extraAnswer}</p>
            </>
          )}
          {ready && !revise && (
            <>
              <p>
                Хариугаа жишигтэй харьцуулаад дутуу орхисон нөхцөл, үндэслэлээ
                нөхөж бичээрэй.
              </p>
              <button
                className="soft"
                onClick={() => edit({ first: draft, firstExtra: second })}
              >
                Эхний хариугаа үлдээж засах
              </button>
            </>
          )}
        </div>
      )}
      {revise && (
        <small role="status">
          {changed
            ? "Хоёр хувилбараа харьцуулаарай. Аль өөрчлөлт хариуг илүү тодорхой болгосон бэ?"
            : "Эхний хариу дээд хэсэгт үлдлээ. Бичих талбарт засвараа хийгээрэй."}
        </small>
      )}
      {(draft || second || revise) && (
        <div className="inline">
          <button
            className="link"
            onClick={() => download("answer-" + l.id, report)}
          >
            Хариугаа татах
          </button>
          <button
            className="link"
            onClick={() => {
              if (
                window.confirm(
                  "Энэ хичээлийн бие даалтын ноорог болон засварыг арилгах уу?",
                )
              ) {
                edit({
                  draft: "",
                  second: "",
                  first: "",
                  firstExtra: "",
                  checks: [],
                });
                reveal(false);
              }
            }}
          >
            Ноорог арилгах
          </button>
        </div>
      )}
    </section>
  );
}
