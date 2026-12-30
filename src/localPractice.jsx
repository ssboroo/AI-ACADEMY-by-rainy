import React, { useState } from "react";
import {
  Check,
  RotateCcw,
  PenLine,
  CheckCircle2,
  Lightbulb,
} from "lucide-react";
import { inspectDraft, pairFor } from "../server/rehearsal";
import { Privacy } from "./projects";

export function TrySteps({ steps, book, update }) {
  const [mistake, flag] = useState(false);
  const n = book.actions || 0;
  return (
    <div className="stack tight">
      <p>
        Товч, цэсийн дарааллыг энд туршина. Эхний үйлдлээс эхэлж нэг нэгээр
        сонгоорой.
      </p>
      <div className="trialSteps">
        {[
          [2, 0, 1],
          [1, 0, 2],
          [2, 1, 0],
        ][steps[0].length % 3].map((i) => (
          <button
            key={i}
            className="trialAction"
            disabled={i < n}
            onClick={() => {
              flag(i !== n);
              if (i === n) update({ actions: n + 1 });
            }}
          >
            <span>{i < n ? <Check /> : "?"}</span>
            {steps[i]}
          </button>
        ))}
      </div>
      <div className="inline between">
        <small role="status">
          {mistake
            ? "Энэ алхам арай эрт байна. Эхлээд дараах үйлдлийг сонгоорой. " +
              steps[n]
            : n === 3
              ? "Дараалал зөв боллоо. Одоо хүсэлтээ туршаарай."
              : "Сонгосон алхам · " + n + " / 3"}
        </small>
        {n > 0 && (
          <button
            className="link"
            onClick={() => {
              update({ actions: 0 });
              flag(false);
            }}
          >
            <RotateCcw />
            Эхнээс нь
          </button>
        )}
      </div>
    </div>
  );
}

export function DraftEditor({ scenario, book, update, ok, revision = false }) {
  const name = revision ? "revision" : "draft";
  const text = book[name] ?? (revision ? book.draft || "" : "");
  const [reviewed, review] = useState(false);
  const check = inspectDraft(text, scenario);
  const earlier = inspectDraft(book.draft || "", scenario);
  const missing = check.hits.filter((k) => !k.seen).map((k) => k.key);
  return (
    <div className="localEditor stack tight">
      {revision && book.draft && (
        <details>
          <summary>Эхний хувилбар</summary>
          <p className="promptText">{book.draft}</p>
        </details>
      )}
      <label className="practiceNote">
        {revision ? "Зассан хүсэлт" : "Миний хүсэлт"}
        <textarea
          rows={4}
          maxLength={2400}
          value={text}
          placeholder="Юу хийлгэх, ямар нөхцөлтэй, ямар хэлбэрээр авахыг бичээрэй…"
          onChange={(e) => {
            update({ [name]: e.target.value });
            review(false);
          }}
        />
      </label>
      <div className="inline between">
        <button
          className="soft"
          disabled={!text.trim()}
          onClick={() => review(true)}
        >
          <PenLine />
          Түлхүүр үгээ шалгах
        </button>
        <small>{check.length} үг</small>
      </div>
      {reviewed && (
        <div className="localReview stack tight" role="status">
          <b>
            Тохирсон түлхүүр үг · {revision ? earlier.count + " → " : ""}
            {check.count} / {check.hits.length}
          </b>
          <div className="inline">
            {check.hits.map((hit) => (
              <span key={hit.key} className={hit.seen ? "matched" : "absent"}>
                {hit.seen ? <Check /> : <Lightbulb />}
                {hit.key}
              </span>
            ))}
          </div>
          <p>
            {missing.length
              ? "«" +
                missing.join("», «") +
                "» гэсэн хэсэг жишээнээс зөрж байна. Өөр үгээр илэрхийлсэн бол утгаа жишигтэй тулгаарай."
              : "Жишигт орсон түлхүүр үгс байна. Нөхцөл, утга, дараалал зөв эсэхийг өөрөө нягтлаарай."}
          </p>
        </div>
      )}
      <small>
        Rainy зөвхөн монгол жишгийн түлхүүр үгийг энэ хөтөч дээр тулгана. Утга,
        найруулгад оноо өгөхгүй.
      </small>
      <Privacy ok={ok} />
    </div>
  );
}

export function ReviewPair({ scenario, l, book, update }) {
  const choices = pairFor(l.id, scenario);
  const chosen = choices.includes(book.choice) ? book.choice : null;
  return (
    <div className="localPair stack tight">
      <small>
        {scenario.gap
          ? "Орхисон үгийг олох дасгал"
          : "Rainy багшийн бэлтгэсэн хоёр жишээ"}
      </small>
      <b>{scenario.question}</b>
      {scenario.gap ? (
        <p className="promptText">{scenario.gap}</p>
      ) : (
        <details>
          <summary>Өгсөн хүсэлтийг харах</summary>
          <p className="promptText">{l.guide.prompt}</p>
        </details>
      )}
      {choices.map((x, i) => (
        <button
          key={x}
          className={
            "trialAction " +
            (chosen === x ? (x === scenario.right ? "pass" : "retry") : "")
          }
          aria-pressed={chosen === x}
          onClick={() => update({ choice: x })}
        >
          <span>{i === 0 ? "А" : "Б"}</span>
          {x}
        </button>
      ))}
      {chosen && (
        <div className="localReview stack tight" role="status">
          <b className="inline">
            {chosen === scenario.right ? (
              <>
                <CheckCircle2 />
                Зөв сонголт
              </>
            ) : (
              <>
                <Lightbulb />
                Дахин бодоод үзээрэй
              </>
            )}
          </b>
          <p>{scenario.why}</p>
        </div>
      )}
    </div>
  );
}

export function practiceText(book) {
  return [
    ...(book.draft ? ["Анхны хүсэлт", book.draft] : []),
    ...(book.choice ? ["Сонгосон хувилбар", book.choice] : []),
    ...(book.revision ? ["Зассан хүсэлт", book.revision] : []),
  ];
}
