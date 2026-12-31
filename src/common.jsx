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
