import React, { useRef, useState, useEffect } from "react";
import {
  Pause,
  Play,
  MessageCircle,
  Image,
  Clapperboard,
  Music,
} from "lucide-react";
import "./world.css";
const entries = [
  ["Чат", "1/0/0", MessageCircle],
  ["Зураг", "4/0/0", Image],
  ["Видео", "5", Clapperboard],
  ["Дуу", "6", Music],
];
export function World({ index, label }) {
  const ref = useRef(),
    state = useRef({}),
    [ready, R] = useState(false),
    [paused, P] = useState(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  state.current = { index, paused };
  useEffect(() => {
    let active = true,
      dispose;
    const el = ref.current;
    const lost = () => R(false);
    el.addEventListener("webglcontextlost", lost);
    if (window.WebGL2RenderingContext)
      import("./mentor")
        .then((m) => {
          if (active) {
            dispose = m.mount(el, state);
            R(!!dispose);
          }
        })
        .catch(lost);
    return () => {
      active = false;
      el.removeEventListener("webglcontextlost", lost);
      dispose?.();
    };
  }, []);
  return (
    <div className={index == null ? "worldView" : "worldView miniWorld"}>
      {!ready && (
        <img className="stillRain" alt="Rainy багш" src="/rainy.webp" />
      )}
      <canvas
        ref={ref}
        aria-label="Rainy багшийн хөвөгч арал"
        style={{ opacity: +ready }}
      />
      {ready && (
        <button
          type="button"
          className="stopWorld"
          aria-label={paused ? "Хөдөлгөөн эхлүүлэх" : "Хөдөлгөөн зогсоох"}
          onClick={() => P(!paused)}
        >
          {paused ? <Play /> : <Pause />}
        </button>
      )}
      {index == null ? (
        <div className="worldDock">
          {entries.map(([text, id, Icon]) => (
            <a key={id} href={"#rainy/" + id}>
              <Icon />
              {text}
            </a>
          ))}
        </div>
      ) : (
        <b>
          {index + 1} / 9 · {label}
        </b>
      )}
    </div>
  );
}
export function Laptop({ step, name, value, angle, children }) {
  const ref = useRef(),
    app = useRef(),
    [live, L] = useState(false);
  useEffect(() => {
    let active = true;
    if (window.WebGL2RenderingContext)
      import("./laptop")
        .then((m) => {
          if (active) {
            app.current = m.boot(ref.current);
            L(!!app.current);
          }
        })
        .catch(() => L(false));
    return () => {
      active = false;
      app.current?.dispose();
    };
  }, []);
  useEffect(() => {
    if (live) app.current.draw(step, name, value, angle);
  }, [step, name, value, angle, live]);
  return (
    <>
      <canvas className="labGL" hidden={!live} ref={ref} />
      {live ? (
        <div className="screen3 srLab" aria-live="polite">
          {name} · {value}
        </div>
      ) : (
        children
      )}
    </>
  );
}
