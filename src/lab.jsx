import React, { useState, useRef, useEffect } from "react";
import { go, save, load } from "./common";
import { Teacher } from "./learning";
import {
  Copy,
  ArrowLeft,
  Play,
  RotateCcw,
  Check,
  Upload,
  Download,
  Image,
  Monitor,
} from "lucide-react";
const options = [
  [
    "Гол дүр",
    ["Цагаан морь", "A white horse"],
    ["Монгол гэр", "A traditional Mongolian ger"],
    ["Ноолууран ороолт", "A cashmere scarf"],
    ["Хар куртик", "A black winter jacket"],
    ["Аягатай сүүтэй цай", "A bowl of Mongolian milk tea"],
  ],
  [
    "Орчин",
    ["Монголын тал", "on the Mongolian steppe"],
    ["Улаанбаатар", "in Ulaanbaatar"],
    ["Хөвсгөл нуур", "by Lake Khuvsgul"],
    ["Цагаан студи", "against a white studio background"],
    ["Говийн манхан", "in the Gobi dunes"],
  ],
  [
    "Гэрэл",
    ["Нар жаргах үе", "warm sunset lighting"],
    ["Зөөлөн гэрэл", "soft diffused light"],
    ["Хажуугийн гэрэл", "side lighting"],
    ["Сарны гэрэл", "moonlight"],
  ],
  [
    "Дүрслэл",
    ["Киноны кадр", "cinematic still"],
    ["Бодит гэрэл зураг", "photorealistic photograph"],
    ["Усан будаг", "watercolor illustration"],
    ["Бүтээгдэхүүний реклам", "commercial product photography"],
  ],
  [
    "Харах өнцөг",
    ["Нүдний түвшин", "eye level"],
    ["Дээрээс", "overhead shot"],
    ["Доороос", "low angle"],
  ],
  [
    "Хөдөлгөөн",
    ["Хөдөлгөөнгүй", "static camera"],
    ["Тойрох", "slow orbit around the subject"],
    ["Ойртох", "gentle dolly in"],
    ["Баруун тийш эргэх", "slow pan right"],
  ],
];
function Prompt() {
  const [values, set] = useState(load("prompt", [1, 1, 1, 1, 1, 1])),
    [msg, note] = useState("");
  const result = options.map((o, i) => o[values[i]][1]).join(", ") + ".";
  return (
    <>
      <Teacher>
        Нэг удаад нэг утга өөрчилж англи заавар хэрхэн өөрчлөгдөхийг ажиглаарай.
        Энэ нь бэлтгэсэн үгсийг угсардаг дасгал.
      </Teacher>
      <div className="grid">
        {options.map(([name, ...pairs], i) => (
          <label key={name}>
            {name}
            <select
              value={values[i]}
              onChange={(e) => {
                const v = values.with(i, +e.target.value);
                set(v);
                save("prompt", v);
                note("");
              }}
            >
              {pairs.map(([mn], j) => (
                <option key={mn} value={j + 1}>
                  {mn}
                </option>
              ))}
            </select>
            <small>{pairs[values[i] - 1][1]}</small>
          </label>
        ))}
      </div>
      <div className="example stack">
        <h3>Англи заавар</h3>
        <div lang="en">{result}</div>
        <button
          className="primary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(result);
              note("Хууллаа");
            } catch {
              note("Заавраа сонгож Ctrl+C дарна уу.");
            }
          }}
        >
          <Copy />
          Хуулах
        </button>
        <small role="status">{msg}</small>
      </div>
    </>
  );
}
const initial = {
  lens: 35,
  angle: 25,
  light: 48,
  height: 18,
  distance: 10,
  pan: 0,
};
const cameraTasks = {
  "4-3": [
    "lens",
    70,
    "Фокусын зайг 70 мм болгож, кадрт багтах орон зайг харьцуулаарай.",
    "Ижил байрлалаас харахад хүрээ нарийсаж, гэр томорч харагдана.",
  ],
  "4-31": [
    "angle",
    0,
    "Тойрох өнцгийг 0° болгоод өндрийн өнцгийг 0° хүртэл буулгаарай.",
    "Хаалга голд харагдана. Өндрийн өнцөг 0° үед камер газрын түвшнээс 1 м өндөрт байна.",
  ],
  "4-32": [
    "height",
    60,
    "Өндрийн өнцгийг 60° болгоод гэрийн дээврийг ажиглаарай.",
    "Дээвэр илүү их, хана бага харагдаж байна.",
  ],
  "4-33": [
    "height",
    -4,
    "Өндрийн өнцгийг −4° болгож, доороос дээш хараарай.",
    "Камер доошилсноор дээвэр халхлагдаж, хана өндөр харагдана.",
  ],
  "4-34": [
    "height",
    90,
    "Өндрийн өнцгийг 90° болгож суурийн хэлбэрийг ажиглаарай.",
    "Дээрээс эгц харахад өрхийн эргэн тойронд дугуй дээвэр харагдана.",
  ],
  "4-35": [
    "angle",
    45,
    "Тойрох өнцгийг 45° болгоод хаалга хэрхэн харагдаж байгааг ажиглаарай.",
    "Хаалга кадрын төвөөс зөрж, хажуу хана илүү тод харагдана.",
  ],
  light: [
    "light",
    90,
    "Гэрлийн чиглэлийг 90° болгоорой.",
    "Гэрэл хажуугаас тусахад гэрийн нөгөө тал сүүдэрт орно.",
  ],
};
export function Scene({ embedded, light = false }) {
  const target = cameraTasks[light ? "light" : embedded];
  const startView = embedded ? { ...initial, distance: 13 } : initial;
  const [v, set] = useState(startView),
    [motion, move] = useState("orbit"),
    [failed, fail] = useState(false);
  const reached =
    target &&
    v[target[0]] === target[1] &&
    (embedded !== "4-31" || v.height === 0);
  const latest = useRef(startView);
  const canvas = useRef(null),
    app = useRef(null),
    frame = useRef(null);
  useEffect(() => {
    let active = true;
    import("./scene")
      .then(({ createScene }) => {
        if (active) {
          app.current = createScene(canvas.current);
          app.current.draw(latest.current);
        }
      })
      .catch(() => fail(true));
    return () => {
      active = false;
      cancelAnimationFrame(frame.current);
      app.current?.dispose();
    };
  }, []);
  useEffect(() => {
    latest.current = v;
    app.current?.draw(v);
  }, [v]);
  function update(x) {
    cancelAnimationFrame(frame.current);
    set(x);
  }
  function play() {
    cancelAnimationFrame(frame.current);
    const start = performance.now();
    function tick(t) {
      const f =
        (1 - Math.cos(Math.min(1, Math.max(0, (t - start) / 3500)) * Math.PI)) /
        2;
      set({
        ...v,
        ...(motion === "orbit"
          ? { angle: Math.round(-65 + 130 * f) }
          : motion === "zoom"
            ? { lens: Math.round(24 + 46 * f) }
            : motion === "pan"
              ? { pan: Math.round(-18 + 36 * f) }
              : { distance: 14 - 7 * f }),
      });
      if (t - start < 3500) frame.current = requestAnimationFrame(tick);
    }
    frame.current = requestAnimationFrame(tick);
  }
  return (
    <>
      {!embedded && (
        <Teacher>
          Монгол гэрийн эргэн тойронд камераа хөдөлгөөрэй. Линзийг 24 мм, дараа
          нь 70 мм болгоод арын уулс хэр харагдаж байгааг харьцуулаарай.
        </Teacher>
      )}
      {failed ? (
        <p>
          3D дүрслэлд WebGL 2 шаардлагатай. Хөтчийн график хурдатгалыг
          идэвхжүүлнэ үү.
        </p>
      ) : (
        <>
          <div className="scene">
            <canvas ref={canvas} aria-label="Монгол гэрийн 3D орчин" />
            <span>
              {v.lens} мм · {v.angle}° {embedded && "· 3D"}
            </span>
          </div>
          {embedded ? (
            <div className="between">
              <small role="status" className={reached ? "goalDone" : ""}>
                {reached ? "Зөв! " + target[3] : target[2]}
              </small>
              <button
                className="icon"
                aria-label="Сэргээх"
                onClick={() => update(startView)}
              >
                <RotateCcw />
              </button>
            </div>
          ) : (
            <div className="inline">
              {[
                ["orbit", "Тойрох"],
                ["dolly", "Ойртох"],
                ["zoom", "Линз солих"],
                ["pan", "Эргэх"],
              ].map(([m, t]) => (
                <button
                  key={m}
                  className={"soft " + (motion === m ? "active" : "")}
                  onClick={() => {
                    update(initial);
                    move(m);
                  }}
                >
                  {t}
                </button>
              ))}
              <button className="primary" onClick={play}>
                <Play />
                Турших
              </button>
              <button
                className="icon"
                aria-label="Сэргээх"
                onClick={() => update(initial)}
              >
                <RotateCcw />
              </button>
            </div>
          )}
          <div className="grid sceneControls">
            {[
              ["lens", "Линз", 14, 100, " мм"],
              ["angle", "Тойрох өнцөг", -180, 180, "°"],
              ["height", "Өндрийн өнцөг", embedded ? -4 : 0, 90, "°"],
              ["distance", "Камерын зай", 5, 18, " м"],
              ["pan", "Харах чиглэл", -30, 30, "°"],
              ["light", "Гэрлийн чиглэл", -180, 180, "°"],
            ]
              .filter(
                ([k]) =>
                  !embedded ||
                  ["lens", light ? "light" : "height", "angle"].includes(k),
              )
              .map(([k, t, min, max, u]) => (
                <label key={k}>
                  {t} · {Math.round(v[k])}
                  {u}
                  <input
                    type="range"
                    min={min}
                    max={max}
                    value={v[k]}
                    onChange={(e) => update({ ...v, [k]: +e.target.value })}
                  />
                </label>
              ))}
          </div>
        </>
      )}
    </>
  );
}
const tasks = [
  ["Upload", "Эхлээд төхөөрөмжөөс зураг оруулах товчийг олоорой.", Upload],
  ["Prompt", "Зураг дээр юуг хөдөлгөхөө заах талбарыг сонгоорой.", Image],
  ["Generate", "Заавраа өглөө. Одоо үүсгэх товчийг сонгоорой.", Play],
  ["Download", "Бэлэн жишээг төхөөрөмждөө авах товчийг сонгоорой.", Download],
];
function Simulator() {
  const [step, set] = useState(0),
    [note, msg] = useState("");
  return (
    <>
      <Teacher>
        {note ||
          tasks[step]?.[1] ||
          "Зөв! Зураг оруулах, заавар өгөх, үүсгэх, татах дарааллыг эзэмшлээ."}
      </Teacher>
      <div className="panel stack">
        <b>Image to Video · Дадлагын дэлгэц</b>
        <div className={"preview " + (step > 2 ? "moving" : "")}>
          {step === 0 ? (
            <Monitor size={42} />
          ) : (
            <img src="/orbit.webp" alt="Rainy багш сансарт" />
          )}
        </div>
        {step >= 2 && (
          <p>Slow dolly in, a friendly astronaut floating in space.</p>
        )}
        <div className="inline">
          {[2, 0, 3, 1].map((i) => {
            const [t, , Icon] = tasks[i];
            return (
              <button
                className="soft"
                disabled={i < step}
                key={t}
                onClick={() => {
                  if (i === step) {
                    set(step + 1);
                    msg("");
                  } else
                    msg(
                      [
                        "Upload нь зураг оруулна.",
                        "Prompt нь зааврын талбар.",
                        "Generate нь үр дүн үүсгэнэ.",
                        "Download нь татаж авна.",
                      ][i] +
                        " " +
                        tasks[step][1],
                    );
                }}
              >
                {i < step ? <Check /> : <Icon />}
                {t}
              </button>
            );
          })}
        </div>
        {step === 4 && (
          <button className="primary" onClick={() => set(0)}>
            Дахин оролдох
          </button>
        )}
      </div>
      <p>
        Энэ бол жишээ зурагтай симулятор. Бодит файл дамжуулахгүй, видео
        үүсгэхгүй. Үйлчилгээ бүрийн товч ялгаатай байж болно.
      </p>
    </>
  );
}
export function Lab({ ctx }) {
  const [, tab = "scene", from] = ctx.path.split("/");
  return (
    <div className="stack">
      {from && (
        <button className="link" onClick={() => go("lesson/" + from)}>
          <ArrowLeft />
          Хичээл рүү буцах
        </button>
      )}
      <h1>Лаборатори</h1>
      <div className="inline">
        {[
          ["scene", "3D камер ба гэрэл"],
          ["prompt", "Промпт угсрагч"],
          ["sim", "Видео симулятор"],
        ].map(([id, t]) => (
          <button
            className={"soft " + (tab === id ? "active" : "")}
            key={id}
            onClick={() => go("lab/" + id + (from ? "/" + from : ""))}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === "prompt" ? (
        <Prompt />
      ) : tab === "sim" ? (
        <Simulator />
      ) : (
        <Scene />
      )}
    </div>
  );
}
