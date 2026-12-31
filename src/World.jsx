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
export function World({ index, label, board }) {
  const [angle, setAngle] = useState(0);
  const ref = useRef(),
    state = useRef({}),
    [ready, R] = useState(false),
    [paused, P] = useState(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  state.current = { index, label, paused, board, angle };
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
    <div className="classScene" data-webgl={ready}>
      {!ready && (
        <div className="staticClass">
          <b>
            {index + 1} / 9 · {label}
          </b>
        </div>
      )}
      <canvas
        ref={ref}
        aria-label={"Rainy · " + label + " · " + board.prompt}
      />
      {ready && (
        <div className="classTools">
          <button
            type="button"
            aria-label={paused ? "Хөдөлгөөн эхлүүлэх" : "Хөдөлгөөн зогсоох"}
            onClick={() => P(!paused)}
          >
            {paused ? <Play /> : <Pause />}
          </button>
          <label>
            Арлыг эргүүлэх
            <input
              type="range"
              min="-55"
              max="55"
              value={angle}
              onChange={(e) => setAngle(+e.target.value)}
            />
          </label>
          <button type="button" onClick={() => setAngle(0)}>
            Төвлөрүүлэх
          </button>
        </div>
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
