import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
export function boot(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) return;
  const renderer = new T.WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    antialias: true,
  });
  renderer.setSize(1000, 600, false);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(35, 5 / 3, 0.1, 40),
    model = new T.Group();
  scene.add(model, new T.HemisphereLight(0xfffaff, 0x8683cb, 2.1));
  const light = new T.DirectionalLight(0xffefdc, 2.5);
  light.position.set(-3, 5, 4);
  scene.add(light);
  camera.position.set(0, 2.2, 8.5);
  camera.lookAt(0, -0.1, 0);
  const box = (w, h, d, x, y, z, color, r = 0.04) => {
    const m = new T.Mesh(
      new RoundedBoxGeometry(w, h, d, 3, r),
      new T.MeshStandardMaterial({ color, metalness: 0.28, roughness: 0.38 }),
    );
    model.add(m);
    m.position.set(x, y, z);
    return m;
  };
  box(5.8, 3.5, 0.24, 0, 0.35, -0.87, 0x24233f, 0.12);
  box(5.82, 0.19, 3, 0, -1.41, 0.52, 0xc7cced);
  box(1.95, 0.022, 0.74, 0, -1.3, 1.47, 0x959aba);
  const key = new T.InstancedMesh(
    new T.BoxGeometry(0.36, 0.08, 0.34),
    new T.MeshStandardMaterial({ color: 0x302f51 }),
    52,
  );
  for (let j = 0; j < 52; j++)
    key.setMatrixAt(
      j,
      new T.Matrix4().makeTranslation(
        ((j % 13) - 6) * 0.41,
        -1.27,
        -0.56 + Math.floor(j / 13) * 0.42,
      ),
    );
  model.add(key);
  const sheet = document.createElement("canvas");
  sheet.width = 1100;
  sheet.height = 640;
  const g = sheet.getContext("2d"),
    map = new T.CanvasTexture(sheet);
  map.colorSpace = T.SRGBColorSpace;
  const face = new T.Mesh(
    new T.PlaneGeometry(5.5, 3.2),
    new T.MeshBasicMaterial({ map }),
  );
  face.position.set(0, 0.35, -0.735);
  model.add(face);
  return {
    draw(i, name, value, angle) {
      model.rotation.y = (angle * Math.PI) / 180;
      g.fillStyle = "#f7f6ff";
      g.fillRect(0, 0, 1100, 640);
      g.fillStyle = "#2a2260";
      g.fillRect(0, 0, 1100, 118);
      g.font = "bold 46px sans-serif";
      g.fillStyle = "#fff";
      g.fillText("RAINY   /   0" + (i + 1), 55, 76);
      g.fillStyle = "#201d4d";
      g.font = "bold 66px sans-serif";
      g.fillText(name, 50, 230, 990);
      g.font = "bold 54px sans-serif";
      let y = 348,
        line = "";
      for (const word of value.split(" ")) {
        if (line && g.measureText(line + word).width > 990) {
          g.fillText(line, 54, y, 990);
          y += 68;
          line = "";
        }
        line += word + " ";
      }
      g.fillText(line, 54, y, 990);
      for (let n = 0; n < 3; n++) {
        g.fillStyle = n <= i ? "#ff6424" : "#dad6ef";
        g.fillRect(54 + 335 * n, 559, 310, 18);
      }
      map.needsUpdate = true;
      renderer.render(scene, camera);
    },
    dispose() {
      scene.traverse((m) => {
        m.geometry?.dispose();
        m.material?.dispose();
      });
      key.dispose();
      map.dispose();
      renderer.dispose();
    },
  };
}
