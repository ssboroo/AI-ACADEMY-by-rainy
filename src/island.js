import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
export function terrain(scene, camera, robot, mesh, state) {
  Object.assign(camera, { left: -5, right: 5, top: 4, bottom: -4, far: 45 });
  camera.position.set(0, 6, 17);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  const root = new T.Group();
  scene.add(root);
  root.position.y = -1;
  let seed = 119;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const parts = [];
  function piece(g, color, x, y, z, w, h, d, rot = 0) {
    if (g.index) g = g.toNonIndexed();
    g.deleteAttribute("uv");
    g.scale(w, h, d);
    g.rotateY(rot);
    g.translate(x, y, z);
    const rgb = new T.Color(color),
      a = new Float32Array(g.attributes.position.count * 3);
    for (let j = 0; j < a.length; j += 3) rgb.toArray(a, j);
    g.setAttribute("color", new T.BufferAttribute(a, 3));
    parts.push(g);
  }
  const rock = (...args) => piece(new T.DodecahedronGeometry(1), ...args);
  const cyl = (c, x, y, z, r, h, t = 1) =>
    piece(new T.CylinderGeometry(t, 1, 1, 24), c, x, y, z, r, h, r);
  const grass = [0x86b743, 0xaec954, 0x678d36, 0xb6ca53],
    slate = [0x544675, 0x514473, 0x394875, 0x71618a];
  piece(
    new T.CylinderGeometry(1, 0.59, 1, 40),
    0x474372,
    0,
    -0.84,
    0,
    4,
    1.56,
    2.66,
  );
  for (let i = 0; i < 100; i++) {
    const a = i * 2.4,
      s = 0.5 + rand() * 0.52,
      k = 0.74 + rand() * 0.19;
    rock(
      slate[i % 4],
      4 * k * Math.cos(a),
      -0.92 - rand() * 0.5,
      2.65 * k * Math.sin(a),
      s,
      0.66 + rand() * 0.38,
      s * 0.68,
      a,
    );
  }
  piece(
    new T.CylinderGeometry(0.99, 1, 1, 48),
    grass[0],
    0,
    -0.05,
    0,
    4.1,
    0.32,
    2.78,
  );
  for (let i = 0; i < 85; i++) {
    const a = i * 0.39,
      k = 0.95;
    rock(
      grass[i % 4],
      4 * k * Math.cos(a),
      0.01,
      2.65 * k * Math.sin(a),
      0.43,
      0.16 + rand() * 0.12,
      0.31,
      a,
    );
  }
  for (let i = 0; i < 31; i++) {
    const x = rand() * 6.3 - 3.15,
      z = -1.5 + rand() * 1.28;
    if (Math.abs(x) < 0.84) continue;
    const h = 0.45 + rand() * 0.95;
    cyl(0x754929, x, 0.26, z, 0.052, 0.41);
    for (let j = 0; j < 3; j++)
      piece(
        new T.ConeGeometry(1, 1, 8),
        [0x11594b, 0x148063, 0x56ac67][j],
        x,
        0.3 + h * (0.28 + j * 0.22),
        z,
        h * (0.3 - j * 0.05),
        h * 0.67,
        h * (0.3 - j * 0.05),
      );
  }
  for (let i = 0; i < 270; i++) {
    const x = rand() * 7.5 - 3.75,
      z = rand() * 4.5 - 2.25;
    if ((x * x) / 14 + (z * z) / 5 > 1 || Math.abs(x) < 0.65) continue;
    rock(i % 3 ? 0xffce47 : 0xfffadd, x, 0.135, z, 0.028, 0.043, 0.028);
  }
  for (const [x, z, r] of [
    [-2.69, 0.66, 0.66],
    [-1.95, -0.13, 0.41],
    [2.84, 0.35, 0.54],
  ]) {
    cyl(0xfff3da, x, 0.12 + 0.31 * r, z, r, 0.63 * r);
    cyl(0xfff9ea, x, 0.12 + 0.82 * r, z, r * 1.07, 0.42 * r, 0.19);
    for (const j of [0.09, 0.54, 0.64])
      cyl(
        j === 0.64 ? 0xcd492d : 0x603e40,
        x,
        0.12 + j * r,
        z,
        r * 1.01,
        0.034,
      );
    cyl(0xbc4132, x, 0.12 + 1.04 * r, z, r * 0.22, 0.055);
    piece(
      new T.BoxGeometry(),
      0xed5220,
      x,
      0.12 + r * 0.31,
      z + r,
      r * 0.4,
      r * 0.63,
      0.08,
    );
    piece(
      new T.BoxGeometry(),
      0xffcb5a,
      x,
      0.12 + r * 0.3,
      z + r + 0.05,
      r * 0.26,
      r * 0.5,
      0.02,
    );
  }
  for (let i = 0; i < 52; i++) {
    const z = -2.5 + i * 0.111,
      x = 0.36 * Math.sin(z * 2);
    rock(
      0x43c7e5,
      z > 2.6 ? -0.33 : x,
      z > 2.1 ? 0.27 : 0.12,
      z,
      0.46,
      0.058,
      0.19,
    );
  }
  const geo = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  mesh(
    root,
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, flatShading: true }),
    0,
    0,
    0,
  );
  const streams = [];
  for (let i = 0; i < 18; i++) {
    const m = mesh(
      root,
      new T.CylinderGeometry(0.03, 0.065, 1, 6),
      new T.MeshBasicMaterial({
        color: i % 3 ? 0x7adfff : 0xe8ffff,
        transparent: true,
        opacity: 0.58,
      }),
      -0.71 + i * 0.045,
      0,
      3.1 + rand() * 0.12,
    );
    streams.push(m);
  }
  const points = Array.from(
    { length: 9 },
    (_, i) =>
      new T.Vector3(-2 + i * 0.5, 0.32, 1.28 + 0.68 * Math.sin(i * 0.79)),
  );
  const lights = points.map((p, i) => {
    const light = mesh(
      root,
      new T.SphereGeometry(0.087, 12, 8),
      new T.MeshBasicMaterial(),
      p.x,
      p.y,
      p.z,
    );
    return light;
  });
  mesh(
    root,
    new T.TubeGeometry(new T.CatmullRomCurve3(points), 64, 0.026, 6),
    new T.MeshBasicMaterial({ color: 0xffc03a }),
    0,
    0,
    0,
  );
  robot.scale.setScalar(0.83);
  robot.rotation.x = 0.24;
  return (time, yaw) => {
    root.rotation.y = yaw * 0.31;
    root.position.y = -1 + Math.sin(time * 1.5) * 0.055;
    const focus = state.current.index;
    robot.position.y = 1.77 + Math.sin(time * 2) * 0.105;
    robot.position.x = focus == null ? 0 : (focus - 4) * 0.23;
    streams.forEach((m, i) => {
      const h = 1.83 + Math.sin(time * 4 + i) * 0.25;
      m.scale.y = h;
      m.position.y = 0.17 - h / 2;
    });
    lights.forEach((m, i) => {
      m.material.color.setHex(
        i === focus
          ? 0xff591a
          : focus != null && i > focus
            ? 0x706b8f
            : 0xfff591,
      );
      m.scale.setScalar(i === focus ? 1.86 : 1);
    });
  };
}
