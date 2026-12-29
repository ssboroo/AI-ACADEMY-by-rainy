import React, { useState } from "react";
import { Modal, api, save } from "./common";
import { Check, Layers, ChevronDown } from "lucide-react";

export const levels = [
  {
    title: "Суурь",
    body: "Компьютер, утсаа ашиглаж сурч байна. Товч дарах, файл хуулах, хөтөч ашиглахаас эхэлье.",
    first: 0,
  },
  {
    title: "Анхан",
    body: "Компьютер ашигладаг ч хиймэл оюунтай дөнгөж танилцаж байна. AI хэрхэн ажилладгийг ойлгоё.",
    first: 1,
  },
  {
    title: "Дунд",
    body: "AI-тай харилцаж үзсэн. Заавраа сайжруулж, зураг, видео, реклам бүтээх арга суръя.",
    first: 3,
  },
  {
    title: "Ахисан",
    body: "AI-г ажилдаа ашигладаг. Программчлал, автоматжуулалт, туслахын туршилтыг үзье.",
    first: 8,
  },
];
export const levelOf = (id) =>
  id === 0
    ? 0
    : id < 3
      ? 1
      : id < 8 || [12, 13, 14, 15, 19].includes(id)
        ? 2
        : 3;
export function LevelPicker({ ctx }) {
  const [open, set] = useState(false),
    [busy, wait] = useState(false),
    [err, note] = useState("");
  async function choose(i) {
    wait(true);
    note("");
    try {
      if (ctx.user) await api("level", { level: i });
      else if (!save("level", i))
        throw Error("Төхөөрөмжид тохиргоо хадгалагдсангүй.");
      save("last" + (ctx.user?.id || 0), levels[i].first + "-0");
      if (ctx.user) await ctx.refresh();
      else ctx.redraw();
      set(false);
    } catch (e) {
      note(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <button className="soft level" onClick={() => set(true)}>
        <Layers />
        {ctx.level == null
          ? "Түвшин сонгох"
          : levels[ctx.level].title + " түвшин"}
        <ChevronDown />
      </button>
      {open && (
        <Modal title="Суралцах түвшнээ сонгоорой" close={() => set(false)}>
          <p>
            Өөрт ойр тайлбарыг сонгоорой. Хичээлийн дараалал өөрчлөгдөнө. Өмнөх
            ахиц хэвээр үлдэнэ.
          </p>
          {levels.map((l, i) => (
            <button
              className={
                "choice levelChoice " + (ctx.level === i ? "picked" : "")
              }
              key={i}
              disabled={busy}
              onClick={() => choose(i)}
            >
              <span>{ctx.level === i ? <Check /> : i + 1}</span>
              <div>
                <b>
                  {l.title}
                  {i >= 2 ? " · Pro" : ""}
                </b>
                <small>{l.body}</small>
              </div>
            </button>
          ))}
          {err && <p role="alert">{err}</p>}
        </Modal>
      )}
    </>
  );
}
