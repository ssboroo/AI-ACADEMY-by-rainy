import React, { useState, useRef, useEffect } from "react";
import {
  ArrowUpRight,
  Pause,
  Play,
  MessageCircle,
  Image,
  Clapperboard,
  Music,
} from "lucide-react";
const routes = [
  ["Чат", "Чат ашиглах", "1/0/0", MessageCircle, 51.5, 49],
  ["Зураг", "Зураг бүтээх", "4/0/0", Image, 67, 55],
  ["Видео", "Видео бүтээх", "5", Clapperboard, 77.5, 43],
  ["Дуу", "Дуу бүтээх", "6", Music, 87, 52],
];
export function Panorama() {
  const [active, A] = useState(1),
    [ready, R] = useState(false),
    [paused, P] = useState(
      () => matchMedia("(prefers-reduced-motion:reduce)").matches,
    );
  const ref = useRef(),
    control = useRef({});
  control.current.paused = paused;
  useEffect(() => {
    let live = true,
      dispose;
    const canvas = ref.current,
      lost = () => R(false);
    canvas.addEventListener("webglcontextlost", lost);
    if (window.WebGL2RenderingContext)
      import("./atmosphere")
        .then((m) => {
          if (live) {
            dispose = m.atmosphere(canvas, control);
            R(!!dispose);
          }
        })
        .catch(lost);
    return () => {
      live = false;
      dispose?.();
      canvas.removeEventListener("webglcontextlost", lost);
    };
  }, []);
  return (
    <div className="panorama">
      <div className="isle">
        <img
          fetchPriority="high"
          src="/home/isle.webp"
          alt="Хүрхрээтэй хөвөгч арал дээрх Rainy багш"
        />
        <canvas ref={ref} aria-hidden="true" />
        {[
          ...routes.slice(0, 3),
          ["Камер", "Зургийн зохиомж", "4/1", Image, 87, 52],
        ].map(([title, caption, to, Icon, left, top], i) => (
          <a
            key={title}
            className="poi"
            aria-label={caption}
            style={{ left: left + "%", top: top + "%" }}
            href={"#rainy/" + to}
            onFocus={() => A(i === 3 ? 4 : i)}
            onMouseEnter={() => A(i === 3 ? 4 : i)}
          >
            {active === (i === 3 ? 4 : i) && (
              <span>
                {caption}
                <ArrowUpRight />
              </span>
            )}
          </a>
        ))}
      </div>
      <div className="worldDock">
        {routes.map(([title, caption, to, Icon], i) => (
          <a
            key={title}
            className={active === i ? "chosen" : ""}
            onFocus={() => A(i)}
            onMouseEnter={() => A(i)}
            href={"#rainy/" + to}
          >
            <Icon />
            {title}
          </a>
        ))}
      </div>
      {ready && (
        <button
          className="stopWorld"
          aria-label={paused ? "Хөдөлгөөн эхлүүлэх" : "Хөдөлгөөн зогсоох"}
          onClick={() => P(!paused)}
        >
          {paused ? <Play /> : <Pause />}
        </button>
      )}
    </div>
  );
}
