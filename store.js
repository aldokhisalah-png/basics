// The walk-in shop. The room is lit and baked in Blender; the clothes, rails and hangers are live,
// so any piece can change colour where it hangs.
import * as THREE from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { Reflector } from './vendor/objects/Reflector.js';
import { lin } from './engine.js';

const EYE = 1.6, NW = 1.95, RAIL = 2.11;
const BLOCKS = [[-.8, .8, 3.95, 6.85], [-1.05, 1.05, 13.3, 14.2], [-1.3, 1.3, 15.7, 16.95], [-1.6, 1.6, 18.75, 19.75]];   // x0, x1, depth0, depth1
let ctx, ui, renderer, scene, camera, room, info, ready, running = false, dirty = true, raf = 0, gender = null, mirror;
const cam = { pos: new THREE.Vector3(0, EYE, .7), yaw: 0, pitch: -.03, shiftX: 0, shiftY: 0 };
let tween = null, walk = null, keys = new Set(), picked = null, atBay = null;
let items = [], bays = [], labels = [];

/* ---------- page furniture ---------- */
function build(el) {
  el.innerHTML = `<canvas class="gl" tabindex="0" aria-label="3D shop. Drag to look around, tap the floor to walk, tap a piece to see it. Arrow keys also walk."></canvas>
    <div class="s-top"><div class="seg" role="group" aria-label="Department"><button type="button" data-sg="men">Men</button><button type="button" data-sg="women">Women</button></div><div class="s-jump" role="group" aria-label="Walk to"></div></div>
    <p class="s-hint">Drag to look. Tap the floor to walk. Tap a piece.</p>
    <div class="s-rack" hidden></div>
    <div class="s-card" hidden></div>
    <div class="s-load"><b>basics.</b><span>Opening the store</span><progress max="100" value="0"></progress></div>`;
  ui = { el, canvas: el.querySelector('canvas'), jump: el.querySelector('.s-jump'), hint: el.querySelector('.s-hint'), card: el.querySelector('.s-card'), rack: el.querySelector('.s-rack'), load: el.querySelector('.s-load'), seg: el.querySelector('.s-top .seg') };
  ui.seg.onclick = e => { const b = e.target.closest('[data-sg]'); if (b && b.dataset.sg !== gender) { ctx.setGender(b.dataset.sg); merchandise(b.dataset.sg); glide(entrance()); } };
  ui.jump.onclick = e => { const b = e.target.closest('button'); if (!b) return; closeCard(); if (b.dataset.cat) goBay(b.dataset.cat); else { atBay = null; rack(); press(null); glide(entrance()); } };
  ui.rack.onclick = e => { const b = e.target.closest('button'); if (b) select(items.find(i => i.p.id === b.dataset.id)); };
  input();
}

/* ---------- loading ---------- */
const loadImage = src => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error(src)); im.src = src; });
async function load() {
  renderer = new THREE.WebGLRenderer({ canvas: ui.canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth < 900 ? 1.6 : 1.75));
  renderer.toneMapping = THREE.NoToneMapping;
  scene = new THREE.Scene(); scene.background = new THREE.Color('#1b1611');
  camera = new THREE.PerspectiveCamera(66, 1, .08, 60); camera.rotation.order = 'YXZ';
  let done = 0; const bar = ui.load.querySelector('progress'), tick = v => (bar.value = ++done / 7 * 100, v);
  const tl = new THREE.TextureLoader();
  const names = ['floor', 'walls', 'bays', 'furn'];
  const [gltf, meta, ...maps] = await Promise.all([
    new GLTFLoader().loadAsync('store/room.glb').then(tick),
    fetch('store/room.json').then(r => r.json()).then(tick),
    ...names.map(n => tl.loadAsync(`store/${n}.jpg`).then(tick)),
  ]);
  info = meta;
  maps.forEach(t => { t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); });
  room = gltf.scene;
  room.traverse(o => {
    if (!o.isMesh) return;
    const n = names.indexOf(o.name);
    if (n >= 0) o.material = new THREE.MeshBasicMaterial({ map: maps[n], side: THREE.DoubleSide });
    else if (o.name === 'leaves') o.material = new THREE.MeshBasicMaterial({ color: '#56643c', side: THREE.DoubleSide });
    else o.material = new THREE.MeshBasicMaterial({ color: '#fff4e2' });
    if (o.name === 'floor') { o.material.transparent = true; o.material.opacity = .84; o.renderOrder = -1; }
  });
  scene.add(room);
  // polished stone: a faint mirror under the floor
  mirror = new Reflector(new THREE.PlaneGeometry(info.w * 2 + 1, info.d + 2.4), { textureWidth: innerWidth < 900 ? 512 : 1024, textureHeight: innerWidth < 900 ? 512 : 1024, color: 0x999999 });
  mirror.rotation.x = -Math.PI / 2; mirror.position.set(0, -.004, -(info.d - 1.2) / 2); mirror.renderOrder = -2; scene.add(mirror);
  // warm studio light for the brass and wood
  const env = new THREE.Scene();
  env.background = new THREE.Color('#6d5c48');
  for (const [x, y, z, w, h, c] of [[0, 5, 0, 8, 8, '#fff2dc'], [-6, 1.5, 0, .2, 2, '#ffdcae'], [6, 1.5, 0, .2, 2, '#ffdcae'], [0, 1, 7, 4, 3, '#dfe8f2']]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, y > 4 ? .2 : h, y > 4 ? h : w > 1 ? .2 : 5), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); env.add(m);
  }
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(env, .04).texture; tick();
  scene.add(new THREE.HemisphereLight('#fff6e8', '#6b5540', .9));
  await document.fonts.load('800 100px "Mona Sans"').catch(() => {});
  sign('basics.', 2.5, .7, new THREE.Vector3(0, 3.95, -info.d + .02), 0, 800);
}

function textTexture(text, w, h, weight, colour) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w);
  const g = c.getContext('2d'); g.fillStyle = colour; g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = c.height * .72; const font = () => g.font = `${weight} ${size}px "Mona Sans", sans-serif`;
  font(); const wide = g.measureText(text).width; if (wide > c.width * .96) { size *= c.width * .96 / wide; font(); }
  g.fillText(text, c.width / 2, c.height * .54);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function sign(text, w, h, at, yaw, weight = 700) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: textTexture(text, w, h, weight, '#6e512c'), transparent: true, depthWrite: false }));
  m.position.copy(at); m.rotation.y = yaw; scene.add(m); return m;
}

/* ---------- the clothes ---------- */
const VS = `out vec2 vUv; out float vY; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.); vY = w.y; gl_Position = projectionMatrix*viewMatrix*w; }`;
const FS = `precision highp float;
uniform sampler2D T; uniform vec3 dye, trim; uniform float wash, fleck, gloss, shade, ghost;
in vec2 vUv; in float vY; out vec4 c;
float S(float x, float y){ return texture(T, (vec2(x,y)+clamp(vUv,.004,.996))*.5).r; }
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
vec3 srgb(vec3 x){ x=clamp(x,0.,1.); return mix(x*12.92, 1.055*pow(x,vec3(1./2.4))-.055, step(.0031308,x)); }
void main(){
  if (ghost > 0.) { float a = textureLod(T, (vec2(1.,0.)+clamp(vUv,.02,.98))*.5, 4.2).r; c = vec4(0.,0.,0., a*ghost); return; }
  float m = S(1.,0.); if (m < .35) discard;
  float L = S(0.,0.); L = L*L*1.7; float d = S(0.,1.);
  float lum = dot(dye, vec3(.3,.6,.1));
  L = pow(max(L,.0001), mix(1., .35, clamp(lum*1.25,0.,1.)*wash));
  vec3 D = dye*(1.+fleck*(h(floor(vUv*420.))-.5)*.4);
  vec3 b = mix(trim, D, d);
  b = pow(b, vec3(1.+.35*(1.-min(L,1.))));
  vec3 x = b*L + .013*L*L*(1.-max(b.r,max(b.g,b.b)));
  x += gloss*(.035*smoothstep(.62,1.25,L) + .5*pow(max(L-1.02,0.),1.5));
  x *= vec3(1.02,.985,.93)*shade*mix(.82, 1.04, smoothstep(.6, 2.2, vY));
  c = vec4(srgb(x), smoothstep(.35,.65,m));
}`;
function material(tex, extra = {}) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide,
    uniforms: { T: { value: tex }, dye: { value: new THREE.Vector3() }, trim: { value: new THREE.Vector3() }, wash: { value: 0 }, fleck: { value: 0 }, gloss: { value: 0 }, shade: { value: 1 }, ghost: { value: 0 } },
    ...extra,
  });
}
function atlas(im) {
  const t = new THREE.Texture(im); t.format = THREE.RedFormat; t.internalFormat = 'R8'; t.flipY = false; t.unpackAlignment = 1;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const N = 72;
function puffiness(im) {                 // how far each point of the grid is inside the garment
  const c = document.createElement('canvas'); c.width = c.height = N + 1;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(im, im.width / 2, 0, im.width / 2, im.height / 2, 0, 0, N + 1, N + 1);
  const d = g.getImageData(0, 0, N + 1, N + 1).data;
  let a = new Float32Array((N + 1) ** 2); for (let i = 0; i < a.length; i++) a[i] = d[i * 4] / 255;
  for (let pass = 0; pass < 3; pass++) {
    const b = new Float32Array(a.length);
    for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) {
      let s = 0, n = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && X <= N && Y >= 0 && Y <= N) { s += a[Y * (N + 1) + X]; n++; } }
      b[y * (N + 1) + x] = s / n;
    }
    a = b;
  }
  return a;
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function shape(p, m, puff, depth) {      // a grid the size of the real garment, sleeves let down from the shoulder
  const g = new THREE.PlaneGeometry(1, 1, N, N), at = g.attributes.position, uv = g.attributes.uv;
  const cx = (m.b[0] + m.b[2]) / 2;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const k = j * (N + 1) + i, u = i / N, v = j / N;
    let x = (u - cx) * m.w, y = (m.b[1] - v) * m.h, z = Math.sqrt(puff[k]) * depth;
    if (p.rig) {
      const [sh, drop, chest, arm, top] = p.rig, sg = x < 0 ? -1 : 1, qx = x * sg;
      const Sx = sh, Sy = -top - drop, Ux = chest, Uy = -top - arm;
      let d;
      if (y > Uy) { const tx = Ux - Sx, ty = Uy - Sy, l = Math.hypot(tx, ty); d = ((qx - Sx) * -ty + (y - Sy) * tx) / l; } else d = qx - chest - .025;
      const w = smooth(-.02, .08, d);
      if (w > 0) {
        const ox = Sx * .65 + Ux * .35, oy = Sy * .65 + Uy * .35, a = .42 * w, dx = qx - ox, dy = y - oy;
        x = sg * (ox + dx * Math.cos(a) + dy * Math.sin(a)); y = oy - dx * Math.sin(a) + dy * Math.cos(a); z -= .018 * w;
      }
    }
    at.setXYZ(k, x, y, z); uv.setXY(k, u, v);
  }
  return g;
}
const wood = new THREE.MeshStandardMaterial({ color: '#7a5330', roughness: .42, metalness: .1 });
const brass = new THREE.MeshStandardMaterial({ color: '#c69a55', roughness: .26, metalness: 1 });
function hanger(bottoms, halfWidth) {
  const g = new THREE.Group();
  if (bottoms) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, halfWidth * 2 + .02, 8), brass); bar.rotation.z = Math.PI / 2; g.add(bar);
    for (const s of [-1, 1]) { const clip = new THREE.Mesh(new THREE.BoxGeometry(.022, .045, .045), brass); clip.position.set(s * halfWidth * .86, -.015, 0); g.add(clip); }
  } else {
    const w = halfWidth, curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-w, -.085, 0), new THREE.Vector3(-w * .55, -.038, 0), new THREE.Vector3(0, .004, 0), new THREE.Vector3(w * .55, -.038, 0), new THREE.Vector3(w, -.085, 0)]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, .012, 8), wood));
  }
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.0035, .0035, .07, 6), brass); stem.position.y = .035; g.add(stem);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(.024, .0035, 6, 20, Math.PI * 1.45), brass); hook.position.y = .092; hook.rotation.z = -.9; g.add(hook);
  return g;
}
function roundedBox(w, h, d, r) {
  const s = new THREE.Shape(), x = w / 2 - r, y = d / 2 - r;
  s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: h - .012, bevelThickness: .006, bevelSize: .006, bevelSegments: 2, curveSegments: 4 });
  g.rotateX(-Math.PI / 2); return g;
}

const BOTTOM = new Set(['jeans', 'trousers', 'joggers', 'leggings', 'shorts', 'skirts', 'underwear']);
const SMALL = new Set(['socks', 'hats']);
function paint(it, id) {
  const p = it.p, look = ctx.look(p, id), col = lin(ctx.DYES[id].hex), trim = lin(look.trim);
  it.dye = id;
  for (const m of it.mats) { const u = m.uniforms; u.dye.value.fromArray(col); u.trim.value.fromArray(trim); u.wash.value = look.wash; u.gloss.value = look.sheen; u.fleck.value = ctx.heather(p, id); }
  it.folded?.material.color.setStyle(ctx.DYES[id].hex);
  dirty = true;
}
async function hang(p, bay, slot) {
  const m = ctx.man[p.id].front, im = await loadImage(`g/${p.id}-front-s.webp`), tex = atlas(im), puff = puffiness(im);
  const small = SMALL.has(p.cat), bottoms = BOTTOM.has(p.cat);
  const geo = shape(p, m, puff, small ? .015 : .05); 
  const vis = { w: (m.b[2] - m.b[0]) * m.w, h: (m.b[3] - m.b[1]) * m.h };
  let realW = 0;
  { const a = geo.attributes.position; for (let i = 0; i < a.count; i++) if (puff[i] > .5) realW = Math.max(realW, Math.abs(a.getX(i))); }
  realW = realW * 2 || vis.w;
  const scale = small ? Math.min(1.25, .34 / realW) : Math.min(1.08, .66 / realW, 1.32 / vis.h);
  const front = material(tex, { transparent: false, alphaToCoverage: true });
  const rear = material(tex, { transparent: false, alphaToCoverage: true });
  rear.uniforms.shade.value = .55;
  const ghost = material(tex, { transparent: true, depthWrite: false }); ghost.uniforms.ghost.value = .3;
  const g = new THREE.Group();
  const f = new THREE.Mesh(geo, front), r = new THREE.Mesh(geo, rear), s = new THREE.Mesh(geo, ghost);
  r.scale.z = -.45; s.scale.z = 0; s.position.set(.012, -.03, -.2 / scale);
  g.add(s, r, f); g.scale.setScalar(scale);
  const n = new THREE.Vector3(bay.nx, 0, -bay.ny), t = new THREE.Vector3(n.z, 0, -n.x);
  const base = new THREE.Vector3(bay.x, 0, -bay.y).addScaledVector(t, slot * .63);
  const top = small ? 1.45 + vis.h * scale : bottoms ? 1.93 : 1.99;
  const holder = new THREE.Group();
  holder.position.copy(base).addScaledVector(n, -.23); holder.position.y = top; holder.rotation.y = Math.atan2(n.x, n.z);
  holder.add(g);
  const it = { p, bay, slot, n, scale, holder, mats: [front, rear], tex, sharp: false, centre: holder.position.clone() };
  it.centre.y = top - vis.h * scale / 2; it.h = vis.h * scale; it.w = realW * scale;
  if (!small) {
    const half = p.rig ? Math.min(.24, p.rig[0] * scale * .98) : Math.min(.22, vis.w * scale * (bottoms ? .46 : .34));
    const hg = hanger(bottoms, half);
    hg.position.y = bottoms ? .005 : p.rig ? -(p.rig[4] * scale) - .012 : -.012; hg.position.z = -.005; holder.add(hg);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, Math.max(.02, RAIL - top - hg.position.y - .09), 6), brass);
    rod.position.y = (hg.position.y + .09 + (RAIL - top)) / 2; holder.add(rod);
    // a folded stack of the same piece underneath
    const fold = new THREE.MeshStandardMaterial({ roughness: .92, metalness: 0 });
    const stack = new THREE.Group(), geoF = roundedBox(.36, .042, .27, .035);
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(geoF, fold); b.position.set((i % 2) * .008 - .004, i * .043, 0); b.rotation.y = (i - 1) * .025; stack.add(b); }
    stack.position.copy(base).addScaledVector(n, -.2); stack.position.y = .47; stack.rotation.y = holder.rotation.y;
    scene.add(stack); it.folded = stack.children[0]; it.stack = stack;
  } else {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(.44, .028, .26), wood); shelf.position.y = -(top - 1.42); shelf.position.z = .01; holder.add(shelf);
  }
  const hit = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(.34, it.w), Math.max(.34, it.h)), new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }));
  hit.position.copy(it.centre).addScaledVector(n, .09); hit.rotation.y = holder.rotation.y; hit.userData.it = it; it.hit = hit;
  scene.add(holder, hit);
  paint(it, ctx.dyeOf(p.id));
  return it;
}
function drop(it) {                        // take a piece off the floor and free what it used
  for (const o of [it.holder, it.hit, it.stack]) if (o) { scene.remove(o); o.traverse(m => m.geometry?.dispose()); }
  it.tex.dispose(); it.mats.forEach(m => m.dispose()); it.folded?.material.dispose();
}
function strip() {
  items.forEach(drop);
  items = [];
  for (const l of labels) { scene.remove(l); l.geometry.dispose(); if (l.material.map) { l.material.map.dispose(); l.material.dispose(); } }
  labels = [];
}
let stock = 0;
async function merchandise(g) {
  gender = g; const turn = ++stock;
  ui.seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.sg === g));
  closeCard(); strip(); atBay = null; rack();
  const cats = ctx.catsOf(g);
  // the first categories are nearest the door, one side then the other
  const order = info.bays.filter(b => b.side === 0).flatMap((b, i) => [b, info.bays.filter(x => x.side === 1)[8 - i]]).concat(info.bays.filter(b => b.side === 2));
  bays = cats.slice(0, order.length).map((c, i) => ({ cat: c, ...order[i] }));
  ui.jump.innerHTML = `<button type="button" aria-pressed="true">Entrance</button>` + bays.map(b => `<button type="button" data-cat="${b.cat}" aria-pressed="false">${ctx.CATS[b.cat]}</button>`).join('');
  const jobs = [];
  for (const b of bays) {
    const n = new THREE.Vector3(b.nx, 0, -b.ny), at = new THREE.Vector3(b.x, 2.93, -b.y).addScaledVector(n, .012);
    labels.push(sign(ctx.CATS[b.cat], 1.6, .24, at, Math.atan2(n.x, n.z)));
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, NW, 10), brass);
    rail.rotation.order = 'YXZ'; rail.rotation.set(0, Math.atan2(n.x, n.z), Math.PI / 2); rail.position.set(b.x, RAIL, -b.y).addScaledVector(n, -.23); scene.add(rail); labels.push(rail);
    ctx.itemsOf(g, b.cat).slice(0, 3).forEach((p, i) => jobs.push([p, b, i - 1]));
  }
  // nearest first
  jobs.sort((a, b) => a[1].y - b[1].y);
  for (let i = 0; i < jobs.length; i += 6) {
    const got = await Promise.all(jobs.slice(i, i + 6).map(j => hang(...j).catch(e => (console.warn(e.message), null))));
    if (turn !== stock) { got.forEach(it => it && drop(it)); return; }
    items.push(...got.filter(Boolean)); dirty = true;
  }
}
async function sharpen(it) {             // the large picture once you are close
  if (it.sharp) return; it.sharp = true;
  try {
    const t = atlas(await loadImage(`g/${it.p.id}-front-l.webp`));
    if (!items.includes(it)) return t.dispose();
    it.tex.dispose(); it.tex = t; it.holder.traverse(o => { if (o.material?.uniforms) o.material.uniforms.T.value = t; }); dirty = true;
  } catch { it.sharp = false; }
}

/* ---------- where you stand ---------- */
const entrance = () => ({ pos: new THREE.Vector3(0, EYE, .7), yaw: 0, pitch: -.03, shiftX: 0, shiftY: 0 });
const hfov = () => 2 * Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect);
function glide(to, ms = 1200) {
  walk = null;
  if (ctx.calm.matches) ms = 0;
  let dy = to.yaw - cam.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  tween = { from: { ...cam, pos: cam.pos.clone() }, to: { ...to, yaw: cam.yaw + dy }, t0: performance.now(), ms };
  dirty = true;
}
function press(cat) {
  ui.jump.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.cat || null) === cat));
  const on = ui.jump.querySelector('[aria-pressed=true]'); if (on) ui.jump.scrollTo({ left: on.offsetLeft - ui.jump.clientWidth / 2 + on.offsetWidth / 2, behavior: 'smooth' });
}
function goBay(cat) {
  const b = bays.find(x => x.cat === cat); if (!b) return;
  atBay = b; press(cat); rack();
  const n = new THREE.Vector3(b.nx, 0, -b.ny), d = Math.min(3.2, Math.max(2.05, 1.02 / Math.tan(hfov() / 2)));
  glide({ pos: new THREE.Vector3(b.x, EYE, -b.y).addScaledVector(n, d), yaw: Math.atan2(n.x, n.z), pitch: -.02, shiftX: 0, shiftY: innerWidth < 900 ? -.07 : -.02 });
  items.filter(i => i.bay.cat === cat).forEach(sharpen);
}
function rack() {                         // the three pieces in front of you, as buttons
  const list = atBay && !picked ? ctx.itemsOf(gender, atBay.cat).slice(0, 3) : [];
  ui.rack.hidden = !list.length;
  ui.rack.innerHTML = list.map(p => `<button type="button" data-id="${p.id}"><b>${ctx.esc(p.name)}</b><span>${ctx.kd(p.price)}</span></button>`).join('');
  if (list.length) ui.hint.style.opacity = 0;
}
function select(it) {
  if (!it) return;
  picked = it; atBay = bays.find(b => b.cat === it.bay.cat); press(it.bay.cat); rack(); sharpen(it); ui.hint.style.opacity = 0;
  card(it);
  const wide = innerWidth >= 900, d = Math.max(1.05, Math.min(2.4, Math.max(it.h / 2 / Math.tan(camera.fov * Math.PI / 360) / (wide ? .72 : .36), it.w / 2 / Math.tan(hfov() / 2) / .8)));
  glide({ pos: new THREE.Vector3(it.centre.x, Math.max(1.15, Math.min(1.75, it.centre.y)), it.centre.z).addScaledVector(it.n, d), yaw: Math.atan2(it.n.x, it.n.z), pitch: 0, shiftX: wide ? .16 : 0, shiftY: wide ? 0 : .18 }, 900);
}
function card(it) {
  const p = it.p, el = ui.card, size = ctx.sizeOf(p);
  el.hidden = false;
  el.innerHTML = `<div class="row"><h2>${ctx.esc(p.name)}</h2><button type="button" class="link" data-x>Close</button></div>
    <div class="row"><p>${ctx.esc(p.fabric)}</p><p class="cost">${ctx.kd(p.price)}</p></div>
    <div class="dyes"></div>
    <div class="sizes" role="group" aria-label="Size">${p.sizes.map(s => `<button type="button" data-size="${ctx.esc(s)}" aria-pressed="${s === size}">${ctx.esc(s)}</button>`).join('')}</div>
    <div class="acts"><button type="button" class="solid" data-add>${size ? 'Add to bag' : 'Choose a size'}</button><a class="line" href="#/p/${p.id}/${it.dye}">Details</a></div>`;
  ctx.dots(el.querySelector('.dyes'), p.colours, it.dye, d => { paint(it, d); ctx.setDye(p.id, d); el.querySelector('a').href = `#/p/${p.id}/${d}`; ctx.say(`${p.name} in ${ctx.DYES[d].name.toLowerCase()}`); }, p.name);
  el.onclick = e => {
    if (e.target.closest('[data-x]')) return closeCard(true);
    const s = e.target.closest('[data-size]'), add = el.querySelector('[data-add]');
    if (s) { el.querySelectorAll('[data-size]').forEach(b => b.setAttribute('aria-pressed', b === s)); ctx.setSize(p, s.dataset.size); add.textContent = 'Add to bag'; return; }
    if (e.target.closest('[data-add]')) {
      const z = ctx.sizeOf(p);
      if (!z) { const box = el.querySelector('.sizes'); box.classList.remove('nudge'); void box.offsetWidth; box.classList.add('nudge'); return; }
      ctx.put(p.id, it.dye, z); add.textContent = 'Added'; add.classList.add('done');
      setTimeout(() => { add.textContent = 'Add to bag'; add.classList.remove('done'); }, 1400);
    }
  };
}
function closeCard(stepBack) {
  if (!picked) { if (ui) ui.card.hidden = true; return; }
  const it = picked; picked = null; ui.card.hidden = true;
  if (stepBack) goBay(it.bay.cat); else { cam.shiftX = cam.shiftY = 0; rack(); dirty = true; }
}

/* ---------- walking and looking ---------- */
function free(x, z) {
  const depth = -z;
  if (Math.abs(x) > info.w - .75 || depth < -1.15 || depth > info.d - .8) return false;
  if (Math.hypot(x, depth - 10.6) < 1.85) return false;
  return !BLOCKS.some(([a, b, c, d]) => x > a - .22 && x < b + .22 && depth > c - .22 && depth < d + .22);
}
function step(dx, dz) {                    // slide along whatever is in the way
  let moved = false;
  if (dx && free(cam.pos.x + dx, cam.pos.z)) { cam.pos.x += dx; moved = true; }
  if (dz && free(cam.pos.x, cam.pos.z + dz)) { cam.pos.z += dz; moved = true; }
  return moved;
}
const ray = new THREE.Raycaster();
function under(e) {
  const r = ui.canvas.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), camera);
  const hit = ray.intersectObjects(items.map(i => i.hit), false)[0];
  const t = -ray.ray.origin.y / ray.ray.direction.y, floor = t > 0 ? ray.ray.at(t, new THREE.Vector3()) : null;
  return { it: hit && (!floor || hit.distance < t) ? hit.object.userData.it : null, floor };
}
function leave() { if (picked) closeCard(); atBay = null; rack(); press(undefined); cam.shiftX = cam.shiftY = 0; }
function input() {
  const c = ui.canvas; let id = null, sx, sy, lx, ly, moved;
  c.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; sx = lx = e.clientX; sy = ly = e.clientY; moved = false; c.setPointerCapture(id); });
  c.addEventListener('pointermove', e => {
    if (e.pointerId !== id) { if (id === null && e.pointerType === 'mouse' && camera) c.style.cursor = under(e).it ? 'pointer' : ''; return; }
    if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) > 7) { moved = true; tween = null; ui.hint.style.opacity = 0; }
    if (!moved) return;
    cam.yaw += (e.clientX - lx) * .0042; cam.pitch = Math.max(-.6, Math.min(.5, cam.pitch + (e.clientY - ly) * .003)); lx = e.clientX; ly = e.clientY; dirty = true;
  });
  const up = e => {
    if (e.pointerId !== id) return; id = null;
    if (moved || e.type !== 'pointerup') return;
    const { it, floor } = under(e);
    if (it) return select(it);
    if (picked) return closeCard(true);
    if (floor) {
      leave(); ui.hint.style.opacity = 0; tween = null;
      walk = new THREE.Vector3(Math.max(-info.w + .8, Math.min(info.w - .8, floor.x)), EYE, Math.max(-info.d + .9, Math.min(1.1, floor.z))); dirty = true;
    }
  };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('wheel', e => { e.preventDefault(); leave(); tween = walk = null; const d = -Math.max(-80, Math.min(80, e.deltaY)) * .006; step(-Math.sin(cam.yaw) * d, -Math.cos(cam.yaw) * d); dirty = true; }, { passive: false });
  const MOVE = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'];
  addEventListener('keydown', e => {
    if (!running) return;
    if (e.key === 'Escape' && picked) return closeCard(true);
    const k = e.key.toLowerCase();
    if (MOVE.includes(k) && !e.metaKey && !e.ctrlKey && (document.activeElement === c || document.activeElement === document.body)) { e.preventDefault(); if (!keys.size) leave(); keys.add(k); tween = walk = null; }
  });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());
}

/* ---------- drawing ---------- */
function resize() {
  const w = ui.el.clientWidth, h = ui.el.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.fov = w < h ? 72 : 60; camera.updateProjectionMatrix(); dirty = true;
}
let last = 0;
function frame(now) {
  raf = requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
  if (tween) {
    const k = tween.ms ? Math.min(1, (now - tween.t0) / tween.ms) : 1, e = k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2, { from: a, to: b } = tween;
    cam.pos.lerpVectors(a.pos, b.pos, e);
    for (const p of ['yaw', 'pitch', 'shiftX', 'shiftY']) cam[p] = a[p] + (b[p] - a[p]) * e;
    if (k >= 1) tween = null; dirty = true;
  }
  if (walk) {
    const dx = walk.x - cam.pos.x, dz = walk.z - cam.pos.z, d = Math.hypot(dx, dz), s = Math.min(d, 3.2 * dt);
    if (d < .05 || !step(dx / d * s, dz / d * s)) walk = null; dirty = true;
  }
  if (keys.size) {
    const f = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
    const turn = (keys.has('arrowleft') ? 1 : 0) - (keys.has('arrowright') ? 1 : 0), side = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0);
    cam.yaw += turn * 1.9 * dt;
    step((-Math.sin(cam.yaw) * f + Math.cos(cam.yaw) * side) * 2.6 * dt, (-Math.cos(cam.yaw) * f - Math.sin(cam.yaw) * side) * 2.6 * dt);
    dirty = true;
  }
  if (!dirty) return; dirty = false;
  camera.position.copy(cam.pos); camera.rotation.set(cam.pitch, cam.yaw, 0);
  const w = ui.canvas.width, h = ui.canvas.height;
  if (cam.shiftX || cam.shiftY) camera.setViewOffset(w, h, w * cam.shiftX, h * cam.shiftY, w, h); else camera.clearViewOffset();
  renderer.render(scene, camera);
}

export async function open(context) {
  ctx = context; running = true;
  if (!ui) build(ctx.el);
  if (!ready) {
    ready = load();
    try { await ready; }
    catch (e) {
      console.warn(e); ready = null; renderer?.dispose();
      ui.load.querySelector('span').textContent = 'The store did not open on this device. The Men and Women pages have everything in it.';
      ui.load.querySelector('progress').hidden = true; return;
    }
    new ResizeObserver(resize).observe(ui.el);
    resize();
    await merchandise(ctx.gender());
    ui.load.hidden = true;
  } else {
    await ready;
    resize(); if (gender !== ctx.gender()) await merchandise(ctx.gender()); else items.forEach(it => { if (it.dye !== ctx.dyeOf(it.p.id)) paint(it, ctx.dyeOf(it.p.id)); });
    if (picked) card(picked);
  }
  if (!running) return;
  cancelAnimationFrame(raf); dirty = true; raf = requestAnimationFrame(frame);
}
export function close() { running = false; keys.clear(); cancelAnimationFrame(raf); }
