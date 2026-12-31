import { toolbook } from "../server/tools";
import React, { useEffect, useRef, useState } from "react";
import {
  X,
  Check,
  Bookmark,
  LockKeyhole,
  ChevronRight,
  BookOpen,
  ArrowRight,
} from "lucide-react";
export const go = (page) => {
  location.hash = page;
};
export const load = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem("ra:" + key)) ?? fallback;
  } catch {
    return fallback;
  }
};
export const save = (key, value) => {
  try {
    localStorage.setItem("ra:" + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};
export const date = (time) =>
  new Date(time).toLocaleDateString("mn-MN", { timeZone: "Asia/Ulaanbaatar" });
export const price = (amount) => amount.toLocaleString("en-US") + " ₮";
export async function api(path, body) {
  let r;
  try {
    r = await fetch("/api/" + path, {
      ...(body !== undefined
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }
        : {}),
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw Error("Сервертэй холбогдож чадсангүй. Сүлжээгээ шалгаарай.");
  }
  if (!r.ok)
    throw Error(
      {
        400: "Талбаруудыг шалгана уу.",
        401: "Нэвтрэх мэдээлэл буруу эсвэл эрх дууссан байна.",
        403: "Энэ үйлдлийг хийх эрхгүй байна.",
        404: "Мэдээлэл олдсонгүй.",
        409: "Мэдээлэл давхардсан эсвэл өөрчлөгдсөн байна.",
        422: path.startsWith("graduation/")
          ? "Хэсэг бүрийн бичвэр, шалгуур болон тэмдэгтийн тоог нягтална уу."
          : "Хичээл шинэчлэгдсэн байна. Дахин нээнэ үү.",
        503: path.startsWith("orders")
          ? "Wire.mn-тэй холбогдож чадсангүй. Төлбөрийн түүхээ шалгаад дахин оролдоорой."
          : "Үйлчилгээ түр боломжгүй байна.",
        429: "Хэт олон хүсэлт ирлээ. Түр хүлээгээрэй.",
      }[r.status] || "Үйлдэл амжилтгүй. Дахин оролдоно уу.",
    );
  return r.json();
}
export function Modal({ title, close, children, className, brand }) {
  const ref = useRef();
  useEffect(() => {
    let d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={className}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="stack">
        <div className="between">
          {brand && (
            <img
              src="/mark.svg"
              width="44"
              height="44"
              alt="Rainy AI Academy"
            />
          )}
          <h2>{title}</h2>
          <button className="icon" onClick={close} aria-label="Хаах">
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Avatar() {
  return <div className="avatar" role="img" aria-label="Rainy багш" />;
}
export function Bar({ done, total }) {
  return (
    <div className="bar" aria-label={done + " / " + total}>
      <i style={{ width: (total ? (100 * done) / total : 0) + "%" }} />
    </div>
  );
}
export function Art({ art, children }) {
  return (
    <div
      className="art"
      style={{
        backgroundPosition:
          (art % 2 ? "100%" : "0%") + " " + Math.floor(art / 2) * 50 + "%",
      }}
    >
      {children}
    </div>
  );
}
export function Empty({ children }) {
  return (
    <div className="panel center stack">
      <BookOpen size={34} />
      <p>{children}</p>
      <button className="soft" onClick={() => go("courses")}>
        Сургалт үзэх <ArrowRight />
      </button>
    </div>
  );
}
export function SaveBtn({ ctx, id }) {
  const saved = ctx.saved.includes(id);
  return (
    <button
      className={"icon save " + (saved ? "selected" : "")}
      aria-label={saved ? "Хадгалснаас хасах" : "Хадгалах"}
      aria-pressed={saved}
      onClick={() => ctx.toggle(id)}
    >
      <Bookmark fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
export function Rows({ ctx, items, offset = 0 }) {
  return items.length ? (
    <div className="list">
      {items.map((l, i) => (
        <div className="row" key={l.id}>
          <button className="rowbtn" onClick={() => go("lesson/" + l.id)}>
            <span className={"num " + (ctx.done.has(l.id) ? "complete" : "")}>
              {ctx.done.has(l.id) ? (
                <Check />
              ) : l.body ? (
                String(offset + i + 1).padStart(2, "0")
              ) : (
                <LockKeyhole size={16} />
              )}
            </span>
            <div>
              <b>{l.focus || l.title}</b>
              <small>
                {toolbook[l.tool]?.name || l.term} · {l.free ? "Үнэгүй" : "Pro"}
              </small>
            </div>
            <ChevronRight className="end" />
          </button>
          <SaveBtn ctx={ctx} id={l.id} />
        </div>
      ))}
    </div>
  ) : (
    <Empty>Энд одоогоор хичээл алга.</Empty>
  );
}
export function search(q, items) {
  const clean = (x) =>
    x
      .toLowerCase()
      .replace(/[?.,!]/g, "")
      .trim()
      .replace(/ (gej yu ve|gej yu we|гэж юу вэ|гэж юу гэсэн үг вэ)$/, "");
  const term = clean(q);
  const translit = (x) =>
    x.replace(
      /[а-яөүё]/gu,
      (c) =>
        "a b v g d e j z i i k l m n o p r s t u f h ts ch sh shch  y  e yu ya".split(
          " ",
        )["абвгдежзийклмнопрстуфхцчшщъыьэюя".indexOf(c)] ??
        { ө: "u", ү: "u", ё: "yo" }[c],
    );
  return items.filter((l) => {
    const value = clean(
      [l.title, l.term, l.focus, l.series, toolbook[l.tool]?.name]
        .filter(Boolean)
        .join(" "),
    );
    return (
      value.includes(term) ||
      translit(value).includes(term) ||
      l.body?.toLowerCase().includes(term)
    );
  });
}
