import * as T from "three";
export function createScene(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const world = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 2, 0.1, 200);
  world.background = new T.Color(0x9ad9ff);
  world.fog = new T.Fog(0xc1defb, 14, 55);
  const sun = new T.DirectionalLight(0xffedc3, 2.85);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 });
  sun.shadow.normalBias = 0.018;
  world.add(sun, new T.HemisphereLight(0xfffaff, 0x8c8299, 1.65));
  function shape(g, color, x, y, z) {
    const mesh = new T.Mesh(
      g,
      new T.MeshStandardMaterial({ color, flatShading: true }),
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    world.add(mesh);
    return mesh;
  }
  function cylinder(r, R, h, y, color, x = 0, z = 0) {
    return shape(new T.CylinderGeometry(r, R, h, 48), color, x, y, z);
  }
  function block(w, h, d, x, y, z, color) {
    return shape(new T.BoxGeometry(w, h, d), color, x, y, z);
  }
  cylinder(70, 70, 0.16, -0.08, 0x94bc6a);
  cylinder(2, 2, 1.55, 0.775, 0xfff7df);
  cylinder(0.53, 2.12, 0.76, 1.93, 0xfffaf0);
  for (const y of [0.12, 0.56, 1.18, 1.51])
    cylinder(2.02, 2.02, 0.065, y, 0x215189);
  cylinder(0.46, 0.56, 0.12, 2.34, 0x2f578a);
  cylinder(0.08, 0.08, 0.82, 2.7, 0x414c59, 0.38, 0);
  block(1.08, 1.54, 0.17, 0, 0.77, 1.99, 0xac371a);
  for (const x of [-0.225, 0.225]) {
    block(0.42, 1.36, 0.08, x, 0.73, 2.09, 0xf16a24);
    for (const y of [0.43, 1.04])
      block(0.21, 0.21, 0.04, x, y, 2.15, 0xffd161).rotation.z = Math.PI / 4;
  }
  block(1.22, 0.09, 0.42, 0, 0.045, 2.25, 0x8c5841);
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16,
      r = 28 + (i % 5),
      h = 5 + 4 * Math.sin(i * 4) ** 2;
    shape(
      new T.ConeGeometry(9, h, 7),
      i % 2 ? 0x566995 : 0x607aa4,
      r * Math.sin(a),
      h / 2 - 0.1,
      r * Math.cos(a),
    ).castShadow = false;
  }
  for (let i = 0; i < 65; i++) {
    const r = 3.8 + (i % 15);
    shape(
      new T.DodecahedronGeometry(0.12 + (i % 6) * 0.055),
      i % 2 ? 0x608846 : 0xadb665,
      r * Math.sin(i * 13),
      0.02,
      r * Math.cos(i * 13),
    );
  }
  let current;
  const rad = Math.PI / 180;
  function draw(v) {
    if (!v) return;
    current = v;
    const a = v.angle * rad,
      h = v.height * rad,
      d = v.distance;
    camera.position.set(
      Math.sin(a) * Math.cos(h) * d,
      1 + d * Math.sin(h),
      Math.cos(a) * Math.cos(h) * d,
    );
    camera.lookAt(0, 1, 0);
    camera.rotateY(-v.pan * rad);
    camera.fov = (2 * Math.atan(18 / v.lens / camera.aspect)) / rad;
    camera.updateProjectionMatrix();
    sun.position.set(
      10 * Math.sin(v.light * rad),
      6,
      10 * Math.cos(v.light * rad),
    );
    renderer.render(world, camera);
  }
  const resize = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (w && h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      draw(current);
    }
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  return {
    draw,
    dispose() {
      observer.disconnect();
      world.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
        o.shadow?.dispose();
      });
      renderer.dispose();
    },
  };
}
