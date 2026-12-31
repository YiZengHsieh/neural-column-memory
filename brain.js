// The brain modelled in Blender (brain.json), drawn as instanced columns that can glow.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export async function makeBrain(canvas) {
  const data = await (await fetch('brain.json')).json(), raw = Uint8Array.from(atob(data.columns), c => c.charCodeAt(0)), n = data.n, p = data.pitch;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)]; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, .1, 50); camera.up.set(0, 0, 1);
  const light = (color, power, x, y, z) => { const l = new THREE.DirectionalLight(color, power); l.position.set(x, y, z); scene.add(l); };
  light(0xc3d6ff, 5.2, -3.4, 2.6, 1.7); light(0xe4ecff, 3.6, 3.6, 2.0, 1.2); light(0xf0f3ff, .55, 0, .4, 5); light(0xc4d2f5, .75, -1.6, -4.2, 1.6); scene.add(new THREE.AmbientLight(0xaab4cc, .06));

  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(data.position, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(data.normal, 3));
  const glow = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('glow', glow);
  const mat = new THREE.MeshStandardMaterial({ color: 0x7f858f, metalness: .72, roughness: .34 });
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 glow; varying vec2 vGlow; varying float vDeep;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow=glow; vDeep=position.z;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vGlow; varying float vDeep;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=exp(vDeep*5.5);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.36,.03)*(.35*vGlow.x+2.3*vGlow.x*vGlow.x)*exp(vDeep*2.)+vec3(1.,.30,.03)*vGlow.y*vGlow.y*.7*exp(vDeep*6.);');
  };
  const mesh = new THREE.InstancedMesh(geo, mat, n), m = new THREE.Matrix4(), col = new THREE.Color(), at = [];
  for (let i = 0; i < n; i++) {
    const x = (raw[4 * i] - 60 + .5) * p, y = (raw[4 * i + 1] - 76 + .5) * p, z = raw[4 * i + 2] / 200, ao = raw[4 * i + 3] / 255;
    at.push([x, y, z, ao]); mesh.setMatrixAt(i, m.makeTranslation(x, y, z)); const v = .05 + .95 * ao ** 1.5; mesh.setColorAt(i, col.setRGB(v, v, v));
  }
  mesh.frustumCulled = false; scene.add(mesh);

  // places for memory units: open spots on the ridges, each new one far from those already used
  const cand = at.map((c, i) => [i, c]).filter(([, c]) => c[3] > .8 && c[2] > .5 && c[1] < .62), spots = [], far = cand.map(() => 9);
  let next = cand.reduce((b, [, c], k) => { const d = Math.hypot(c[0] - .33, c[1] + .42); return d < b[0] ? [d, k] : b; }, [9, 0])[1];
  while (spots.length < 90) {
    const [, c] = cand[next], list = [];
    at.forEach((q, i) => { const d = Math.hypot(q[0] - c[0], q[1] - c[1]); if (d < .17) list.push([i, d < p * 1.45 && Math.abs(q[2] - c[2]) < .06 ? 1 : 0, Math.exp(-((d / .062) ** 2))]); });
    spots.push(list); cand.forEach(([, q], k) => { far[k] = Math.min(far[k], Math.hypot(q[0] - c[0], q[1] - c[1])); }); next = far.indexOf(Math.max(...far));
  }
  const rest = new Float32Array(90), now = new Float32Array(90), pulse = new Float32Array(90);

  const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .5, .6, .8); composer.addPass(bloom); composer.addPass(new OutputPass());
  const controls = new OrbitControls(camera, canvas); controls.enableZoom = controls.enablePan = false; controls.enableDamping = true; controls.minPolarAngle = .35; controls.maxPolarAngle = 1.35; controls.target.set(0, 0, .34); controls.rotateSpeed = .7; canvas.style.touchAction = 'pan-y';
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches; controls.autoRotate = !still; controls.autoRotateSpeed = -.45;
  let idle; controls.addEventListener('start', () => { controls.autoRotate = false; clearTimeout(idle); }); controls.addEventListener('end', () => { if (!still) idle = setTimeout(() => { controls.autoRotate = true; }, 5000); });
  const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); camera.aspect = w / h; const d = 5.35 * Math.max(1, 1.08 / camera.aspect), dir = camera.position.clone().sub(controls.target); if (dir.lengthSq() < 1e-6 || !size.done) dir.set(Math.cos(-1.18) * .72, Math.sin(-1.18) * .72, .69); camera.position.copy(controls.target).add(dir.setLength(d)); camera.updateProjectionMatrix(); size.done = 1; };
  size(); const ro = new ResizeObserver(size); ro.observe(canvas);
  let seen = true, last = 0; const io = new IntersectionObserver(e => { seen = e[0].isIntersecting; }); io.observe(canvas);
  renderer.setAnimationLoop(t => {
    if (!seen || document.hidden) return;
    const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; let moved = false;
    for (let s = 0; s < 90; s++) { pulse[s] = Math.max(0, pulse[s] - dt * 1.7); const want = Math.max(rest[s], pulse[s]), d = want - now[s]; if (Math.abs(d) > .002) { now[s] += d * Math.min(1, dt * 14); moved = true; } }
    if (moved || !glow.done) { const g = glow.array; g.fill(0); for (let s = 0; s < 90; s++) if (now[s] > .003) for (const [i, a, b] of spots[s]) { g[2 * i] = Math.max(g[2 * i], a * now[s]); g[2 * i + 1] += b * now[s]; } glow.needsUpdate = true; glow.done = 1; }
    controls.update(dt); composer.render();
  });
  return { rest(map) { rest.fill(0); for (const [u, v] of map) rest[u % 90] = Math.max(rest[u % 90], v); }, pulse(u, v = 1) { pulse[u % 90] = v * 1.25; } };
}
