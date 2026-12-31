import { classroom } from "./board";
import { terrain } from "./island";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
export function mount(canvas, state) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) return;
  const renderer = new T.WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    antialias: true,
  });
  const w = Math.max(
    400,
    Math.min(
      1000,
      Math.round(canvas.clientWidth * Math.min(1.5, devicePixelRatio)),
    ),
  );
  renderer.setSize(state ? w : 540, state ? Math.round(w * 0.8) : 460, false);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-2.7, 2.7, 2.3, -2.3, 0.1, 20);
  camera.position.z = 9;
  const robot = new T.Group(),
    head = new T.Group();
  scene.add(robot);
  robot.add(head);
  head.position.y = 0.67;
  const shell = new T.MeshStandardMaterial({
      color: 0xfff9ef,
      roughness: 0.24,
    }),
    orange = new T.MeshStandardMaterial({ color: 0xff6209, roughness: 0.26 }),
    glass = new T.MeshStandardMaterial({ color: 0x101839, roughness: 0.18 }),
    cyan = new T.MeshBasicMaterial({ color: 0x63faff });
  function mesh(parent, geo, mat, x, y, z) {
    let m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  function ball(parent, mat, x, y, z, w, h, d) {
    let m = mesh(parent, new T.SphereGeometry(1, 36, 24), mat, x, y, z);
    m.scale.set(w, h, d);
    return m;
  }
  const box = (p, m, x, y, z, w, h, d, r) =>
    mesh(p, new RoundedBoxGeometry(w, h, d, 5, r), m, x, y, z);
  box(head, shell, 0, 0, 0, 2.34, 1.65, 1.55, 0.64);
  box(head, orange, 0, 0, 0.52, 2.13, 1.42, 0.64, 0.32);
  box(head, glass, 0, 0, 0.59, 2.05, 1.34, 0.65, 0.32);
  ball(head, orange, 0.47, 1.11, 0, 0.11, 0.11, 0.11);
  box(head, glass, 0.47, 0.9, 0, 0.05, 0.42, 0.05, 0.02);
  const eyes = [];
  for (const s of [-1, 1]) {
    ball(head, orange, s * 1.13, 0, 0, 0.24, 0.46, 0.44);
    ball(head, shell, s * 1.31, 0, 0, 0.1, 0.28, 0.26);
    eyes.push(ball(head, cyan, s * 0.4, 0.08, 0.93, 0.085, 0.17, 0.045));
    ball(robot, shell, s * 0.39, -1.51, 0.29, 0.33, 0.34, 0.51);
    ball(robot, orange, s * 0.39, -1.63, 0.57, 0.29, 0.18, 0.26);
  }
  mesh(
    head,
    new T.TorusGeometry(0.155, 0.028, 10, 30, Math.PI),
    cyan,
    0,
    -0.12,
    0.93,
  ).rotation.z = Math.PI;
  ball(robot, shell, 0, -0.76, 0, 0.8, 0.8, 0.62);
  box(robot, orange, 0, -0.69, 0.59, 0.7, 0.4, 0.15, 0.075);
  box(robot, cyan, 0, -0.69, 0.68, 0.32, 0.09, 0.04, 0.02);
  ball(robot, shell, -0.87, -0.77, 0, 0.25, 0.51, 0.27).rotation.z = -0.32;
  const arm = new T.Group();
  robot.add(arm);
  arm.position.set(0.68, -0.58, 0);
  ball(arm, shell, 0.39, 0.19, 0.1, 0.51, 0.21, 0.24).rotation.z = 0.45;
  ball(arm, orange, 0.79, 0.44, 0.13, 0.23, 0.21, 0.22);
  ball(arm, shell, 0.89, 0.68, 0.15, 0.28, 0.31, 0.26);
  ball(arm, shell, 0.66, 0.73, 0.26, 0.13, 0.16, 0.13);
  scene.add(new T.HemisphereLight(0xfffaff, 0x9988f0, 1.75));
  for (const [color, x, y, z, k] of [
    [0xffedd0, 4, 6, 5, 2.25],
    [0x92deff, -3, 2, -3, 4],
    [0xffab67, 4, 1, -5, 4],
  ]) {
    const light = new T.DirectionalLight(color, k);
    light.position.set(x, y, z);
    scene.add(light);
  }
  const world = state && terrain(scene, camera, robot, mesh, state);
  const room = state && classroom(canvas, scene, camera, state);
  const fit = () => {
    if (!state) return;
    const scale = Math.min(
      1.5,
      devicePixelRatio,
      1550 / Math.max(canvas.clientWidth, 1),
    );
    renderer.setSize(
      Math.round(canvas.clientWidth * scale),
      Math.round(canvas.clientHeight * scale),
      false,
    );
  };
  const sizes = new ResizeObserver(fit);
  sizes.observe(canvas);
  fit();
  let prev = -1,
    clock = 0,
    prior = 0;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let turn = -0.28,
    wave = 0,
    last = -100,
    visible = true;
  const observer = new IntersectionObserver(
    ([e]) => (visible = e.isIntersecting),
  );
  observer.observe(canvas);
  canvas.onpointermove = (e) => {
    const r = canvas.getBoundingClientRect();
    turn = ((e.clientX - r.left) / r.width) * 1.6 - 0.8;
    last = -100;
  };
  canvas.onpointerleave = () => (turn = -0.28);
  canvas.onclick = () => (wave = performance.now());
  renderer.setAnimationLoop((ms) => {
    const frozen = state ? state.current.paused : motion.matches;
    if (
      !visible ||
      ms - last < 55 ||
      (frozen && last >= 0 && prev === state?.current && !room?.dirty)
    )
      return;
    if (!frozen) clock += Math.min(ms - prior, 60);
    prior = ms;
    prev = state?.current;
    last = ms;
    const t = clock / 1000;
    robot.position.y = 0.1 + Math.sin(t * 2) * 0.07;
    robot.rotation.y = turn * 0.45;
    head.rotation.y = turn * 0.65;
    head.rotation.z = 0.08 * Math.cos(t);
    arm.rotation.z =
      0.2 +
      (!frozen && ms - wave < 1900
        ? 0.32 * Math.sin(t * 10)
        : 0.06 * Math.sin(t * 3));
    eyes.forEach((m) => (m.scale.y = t % 4 > 3.85 ? 0.025 : 0.17));
    world?.(t, turn);
    room?.update();
    renderer.render(scene, camera);
  });
  return () => {
    sizes.disconnect();
    room?.dispose();
    observer.disconnect();
    renderer.setAnimationLoop(null);
    scene.traverse((m) => {
      m.geometry?.dispose();
      m.material?.dispose();
    });
    renderer.dispose();
    canvas.onpointermove = canvas.onpointerleave = canvas.onclick = null;
  };
}
