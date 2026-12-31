import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

// Native 3D controls share the lesson's validation handlers with the keyboard form.
export function classroom(canvas, scene, camera, state) {
  const island = new T.Group();
  for (const obj of [...scene.children]) if (obj.isGroup) island.add(obj);
  scene.add(island, camera);
  const desk = new T.Group();
  camera.add(desk);
  const ray = new T.Raycaster(),
    pointer = new T.Vector2();
  let signature = "",
    cards = [],
    dirty = true,
    hover = null;
  const size = () => {
    const width = canvas.clientWidth || 1,
      height = canvas.clientHeight || 1,
      ratio = width / height;
    const narrow = ratio < 1.55;
    const half = narrow ? 5.45 : Math.max(9.6, 4.45 * ratio);
    camera.left = -half;
    camera.right = half;
    camera.top = half / ratio;
    camera.bottom = -half / ratio;
    camera.updateProjectionMatrix();
    island.scale.setScalar(narrow ? 0.72 : 1);
    island.position.set(
      narrow ? 0 : -half * 0.55,
      narrow ? camera.top - 2.7 : 0,
      0,
    );
    desk.position.set(
      narrow ? 0 : half * 0.41,
      narrow ? camera.bottom + 4.15 : 0,
      -10,
    );
    desk.rotation.y = narrow ? 0 : -0.095;
    dirty = true;
  };
  const observer = new ResizeObserver(size);
  observer.observe(canvas);
  size();
  function plate(w, h, x, y, fill, text, action, font = 42, fg = "#ffffff") {
    const group = new T.Group();
    group.position.set(x, y, 0);
    desk.add(group);
    const frame = new T.Mesh(
      new RoundedBoxGeometry(w, h, 0.22, 3, 0.11),
      new T.MeshStandardMaterial({
        color: action ? 0x525399 : 0x242354,
        metalness: 0.2,
        roughness: 0.4,
      }),
    );
    group.add(frame);
    const sheet = document.createElement("canvas");
    sheet.width = Math.round(w * 130);
    sheet.height = Math.round(h * 130);
    const g = sheet.getContext("2d");
    g.fillStyle = fill;
    g.beginPath();
    g.roundRect(0, 0, sheet.width, sheet.height, 25);
    g.fill();
    g.fillStyle = fg;
    g.textBaseline = "middle";
    let lines = [];
    do {
      g.font = "650 " + font + "px sans-serif";
      lines = [];
      let line = "";
      for (const word of text.trim().split(/\s+/)) {
        if (line && g.measureText(line + " " + word).width > sheet.width - 76) {
          lines.push(line);
          line = "";
        }
        line += (line ? " " : "") + word;
      }
      lines.push(line);
      if (lines.length * font * 1.15 < sheet.height - 16 || font <= 26) break;
      font -= 2;
    } while (true);
    lines.forEach((l, i) =>
      g.fillText(
        l,
        36,
        sheet.height / 2 + (i - (lines.length - 1) / 2) * font * 1.15,
        sheet.width - 72,
      ),
    );
    const map = new T.CanvasTexture(sheet);
    map.colorSpace = T.SRGBColorSpace;
    const front = new T.Mesh(
      new T.PlaneGeometry(w - 0.06, h - 0.06),
      new T.MeshBasicMaterial({ map, transparent: true }),
    );
    front.position.z = 0.116;
    group.add(front);
    if (action) {
      front.userData.run = action;
      cards.push(front);
    }
  }
  function clear() {
    desk.traverse((o) => {
      o.geometry?.dispose();
      o.material?.map?.dispose();
      o.material?.dispose();
    });
    desk.clear();
    cards = [];
    hover = null;
    canvas.style.cursor = "grab";
  }
  function draw() {
    const { index, label, board } = state.current;
    const key = JSON.stringify([index, label, board]);
    if (key === signature) return;
    signature = key;
    clear();
    plate(
      9.7,
      0.89,
      0,
      3.23,
      "#221e53",
      "RAINY     /     " + (index + 1) + " · " + label,
      null,
      48,
      "#ffe2b5",
    );
    plate(9.7, 2.05, 0, 1.61, "#f8f8ff", board.prompt, null, 49, "#181638");
    const n = board.options.length,
      height = 3.96 / n;
    board.options.forEach(({ text, checked, disabled }, i) => {
      const run = disabled ? null : () => state.current.board.options[i]?.run();
      plate(
        9.7,
        height - 0.16,
        0,
        0.35 - height * (i + 0.5),
        checked
          ? "#087c71"
          : disabled
            ? "#36385b"
            : n === 1
              ? "#c4450b"
              : "#493ab1",
        (checked ? "✓  " : n > 1 ? i + 1 + ".  " : "") + text,
        run,
        45,
      );
    });
  }
  function pick(event) {
    const r = canvas.getBoundingClientRect();
    pointer.set(
      (2 * (event.clientX - r.left)) / r.width - 1,
      1 - (2 * (event.clientY - r.top)) / r.height,
    );
    ray.setFromCamera(pointer, camera);
    return ray.intersectObjects(cards, false)[0]?.object;
  }
  function move(e) {
    const hit = pick(e);
    if (hit === hover) return;
    if (hover) hover.parent.position.z = 0;
    hover = hit;
    if (hit) hit.parent.position.z = 0.14;
    canvas.style.cursor = hit ? "pointer" : "grab";
    dirty = true;
  }
  function click(e) {
    pick(e)?.userData.run();
  }
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("click", click);
  return {
    update() {
      draw();
      island.rotation.y = (state.current.angle * Math.PI) / 180;
      dirty = false;
    },
    get dirty() {
      return dirty;
    },
    dispose() {
      observer.disconnect();
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("click", click);
      clear();
    },
  };
}
