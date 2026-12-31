import * as T from "three";
export function atmosphere(canvas, control) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) return;
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(40, 1, 0.1, 50);
  camera.position.z = 10;
  const geometry = new T.BufferGeometry();
  const count = 1480,
    points = new Float32Array(count * 3),
    colors = new Float32Array(count * 3);
  const src = Array.from({ length: count }, (_, i) => [
    Math.random(),
    Math.random(),
    Math.random(),
    Math.random(),
  ]);
  for (let i = 0; i < count; i++)
    colors.set(
      i < 860 ? [0.47, 0.78, 1] : i < 1190 ? [1, 0.55, 0.1] : [0.8, 0.88, 1],
      i * 3,
    );
  geometry.setAttribute("position", new T.BufferAttribute(points, 3));
  geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexColors: true,
    uniforms: { clock: { value: 0 }, scale: { value: 1 } },
    vertexShader: `
uniform float clock, scale;
varying vec3 tint;
void main(){tint=color; vec4 p=modelViewMatrix*vec4(position,1.0);
gl_Position=projectionMatrix*p;
gl_PointSize=max(1.0,scale*(3.0+2.0*sin(clock*2.0+float(gl_VertexID)))*10.0/-p.z);}`,
    fragmentShader: `
varying vec3 tint;
void main(){float a=1.-smoothstep(0.,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(tint,a*a*.78);}`,
  });
  const dust = new T.Points(geometry, material);
  dust.frustumCulled = false;
  scene.add(dust);
  const resize = new ResizeObserver(() => {
    const w = canvas.clientWidth || 1,
      h = canvas.clientHeight || 1;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    material.uniforms.scale.value = Math.max(0.6, w / 1350);
    dirty = true;
  });
  let dirty = true,
    visible = true,
    last = 0,
    t = 0,
    x = 0,
    y = 0;
  resize.observe(canvas);
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  io.observe(canvas);
  const move = (e) => {
    const r = canvas.getBoundingClientRect();
    x = (e.clientX - r.left) / r.width - 0.5;
    y = (e.clientY - r.top) / r.height - 0.5;
  };
  canvas.parentElement.addEventListener("pointermove", move);
  renderer.setAnimationLoop((now) => {
    if (!visible || now - last < 33 || (!dirty && control.current.paused))
      return;
    if (!control.current.paused) t += Math.min(0.06, (now - last) * 0.001);
    last = now;
    dirty = false;
    for (let i = 0; i < count; i++) {
      const [a, b, c, d] = src[i];
      let u, v, z;
      if (i < 860) {
        const h = (t * (0.67 + 0.21 * d) + a) % 1;
        const [cx, cy, width, len] = falls[i % falls.length];
        u = cx + (b - 0.5) * width + (c - 0.5) * 0.018 * h;
        v = cy + h * h * len;
        z = 0.45 * c;
      } else if (i < 1190) {
        const a1 = t * 0.42 + 6.283 * a;
        u = 0.67 + Math.cos(a1) * 0.19;
        v = 0.294 + 0.08 * Math.sin(a1) - 0.047 * Math.cos(a1) + 0.012 * b;
        z = Math.sin(a1) * 2;
        if (Math.sin(a1) < 0 && Math.abs(u - 0.67) < 0.15) v = -1;
      } else {
        u = a + x * 0.03 * d;
        v = b * 0.43 + y * 0.03 * d;
        z = c * 3;
      }
      const size = 2 * (10 - z) * Math.tan(Math.PI / 9);
      points[i * 3] = (u - 0.5) * size * camera.aspect;
      points[i * 3 + 1] = (0.5 - v) * size;
      points[i * 3 + 2] = z;
    }
    geometry.attributes.position.needsUpdate = true;
    material.uniforms.clock.value = t;
    renderer.render(scene, camera);
  });
  return () => {
    canvas.parentElement.removeEventListener("pointermove", move);
    resize.disconnect();
    io.disconnect();
    renderer.setAnimationLoop(null);
    geometry.dispose();
    material.dispose();
    renderer.dispose();
  };
}
const falls = [
  [0.434, 0.67, 0.027, 0.16],
  [0.47, 0.688, 0.021, 0.13],
  [0.8, 0.695, 0.014, 0.145],
];
