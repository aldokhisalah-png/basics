// The store: one endless clothing rail on a white wall. Every piece is a real 3D shape that was
// hung by simulating the cloth, then dyed and lit here.
import * as THREE from 'three';
import { t, ar } from './i18n.js?v=4';

const SIDE = 1.30;          // how far a garment is turned away when it hangs on the rail (radians)
const SPACE = .158;         // room each one takes on the rail, metres
const HOOK = .088;          // from the top of a garment up to the rail
const BG = '#f1efec';

let ctx, ui, renderer, scene, camera, raf = 0, running = false, broken = false;
let gender = null, list = [], scroll = 0, vel = 0, goal = null, lastScroll = 0;
let picked = null, spin = 0, spinV = 0, backShown = false;
let hover = -1, keyFocus = false, pointerX = null, pointerY = null;
const items = new Map();    // product id -> the hanging piece
let meta = {};
const view = { w: 1, h: 1, W: 2.4, H: 1.4, dist: 6, railY: 0 };
const calm = () => ctx.calm.matches;
const mod = (a, n) => ((a % n) + n) % n;
const wrap = (u, n) => { u = mod(u, n); return u > n / 2 ? u - n : u; };
const lin = hex => new THREE.Color(hex);              // three keeps colours linear for us

/* ---------- cloth ---------- */
const VS = `
in float ao; in float au; in vec3 ax; in vec3 ay;
out vec3 vPos, vView, vN; out vec2 vUv; out float vAo, vU; flat out float vMat; out vec2 vX; out vec3 vY;
void main(){
  vPos = position; vUv = uv; vAo = ao; vU = au; vMat = floor(ax.x + .5); vX = ax.yz; vY = ay;
  vec4 mv = modelViewMatrix * vec4(position, 1.);
  vView = mv.xyz; vN = normalMatrix * normal;
  gl_Position = projectionMatrix * mv;
}`;
const FS = `
precision highp float;
uniform sampler2D map, lab;
uniform vec3 dye, trim, bg;
uniform float wash, fleck, sheen, gloss, twill, bumpK, noiseF, rough, spec, fade;
in vec3 vPos, vView, vN; in vec2 vUv; in float vAo, vU; flat in float vMat; in vec2 vX; in vec3 vY;
out vec4 outColor;
float hsh(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(mix(hsh(i),hsh(i+vec3(1,0,0)),f.x), mix(hsh(i+vec3(0,1,0)),hsh(i+vec3(1,1,0)),f.x), f.y),
             mix(mix(hsh(i+vec3(0,0,1)),hsh(i+vec3(1,0,1)),f.x), mix(hsh(i+vec3(0,1,1)),hsh(i+vec3(1,1,1)),f.x), f.y), f.z); }
float near(float f){ return clamp(1.5 - f*2., 0., 1.); }        // fade patterns too fine to show
void main(){
  float lum = dot(dye, vec3(.3, .6, .1));
  float h = 0., dyed = 1.;
  vec3 base;
  if (vMat > 3.5) {
    float ink = texture(lab, vUv).r;
    base = vec3(.74, .72, .67) * ink;
    dyed = 0.;
  } else if (vMat < 1.5) {
    vec2 q = clamp(vUv, .003, .997);
    float a = 1., d = 1.;
    if (vMat < .5) {
      h = (texture(map, vec2(q.x/3., q.y)).r - .5) * 10.;
      d = texture(map, vec2((q.x+1.)/3., q.y)).r;
      a = texture(map, vec2((q.x+2.)/3., q.y)).r * 1.25;
    }
    a = pow(max(a, .001), mix(1., .35, clamp(lum*1.25, 0., 1.) * wash));
    base = mix(trim, dye, d) * a;
    dyed = d;
  } else {
    dyed = vX.x / 255.;
    base = mix(trim, dye, dyed) * (vX.y / 255. / .8);
  }
  if (vY.x > 0. && vMat < 3.5) {
    float pitch = vY.x / 20., f = fwidth(vU / pitch);
    float r = mix(.64, pow(abs(sin(vU * 3.14159 / pitch)), .7), near(f));
    h += r * .8; base *= .9 + .1*r;
  }
  if (vY.z > 0.) { float g = vY.y*.1 - vY.z/20.; h -= .45 * exp(-g*g); }
  if (twill > 0. && vMat < 1.5 && dyed > .5) {
    float s = (vPos.x*.8 + vPos.y*.6) * 1000. / 1.9, k = near(fwidth(s));
    float w = sin(s * 6.28318) * k;
    h += w * twill; base *= .97 + .045*w;
  }
  vec3 np = vPos * noiseF;
  float grain = clamp(1.3 - length(fwidth(np))*2.6, 0., 1.);        // gone before it can shimmer
  h += (vn(np) - .5) * bumpK * 4. * grain;
  base *= 1. + fleck * (vn(vPos * 520.) - .5) * .7 * near(length(fwidth(vPos * 520.)) * .6);

  vec3 N = normalize(vN), V = normalize(-vView);
  float inside = 0.;
  if (!gl_FrontFacing) { N = -N; inside = 1.; }
  // surface relief from the height, using the slope across neighbouring pixels
  vec3 dpx = dFdx(vView), dpy = dFdy(vView);
  float hm = h * .001, dhx = dFdx(hm), dhy = dFdy(hm);
  vec3 r1 = cross(dpy, N), r2 = cross(N, dpx);
  float det = dot(dpx, r1);
  vec3 g = sign(det) * (dhx*r1 + dhy*r2);
  g *= min(1., .9 * abs(det) / (length(g) + 1e-12));
  N = normalize(abs(det)*N - g);

  float ao = pow(clamp(vAo, 0., 1.), 1.25);
  vec3 L1 = normalize(vec3(-.55, .55, .62)), L2 = normalize(vec3(.75, .15, .45));
  float d1 = clamp((dot(N, L1) + .25) / 1.25, 0., 1.), d2 = clamp((dot(N, L2) + .25) / 1.25, 0., 1.);
  float amb = mix(.26, .50, N.y*.5 + .5);
  float light = amb*ao + (d1*.66 + d2*.20) * mix(1., ao, .65);
  vec3 col = base * light;
  float edge = pow(1. - clamp(dot(N, V), 0., 1.), 3.);
  col += sheen * edge * (.05 + base*.5) * ao;
  vec3 H = normalize(L1 + V);
  float sp = pow(max(dot(N, H), 0.), mix(90., 6., rough));
  col += spec * sp * ao * .55;
  if (vMat > 2.5 && vMat < 3.5) col += pow(max(dot(N, H), 0.), 40.) * .35;
  if (inside > .5) col *= .5;
  col = col / (1. + max(col - .78, 0.) * .55);       // ease the brightest whites
  vec3 c = mix(12.92*col, 1.055*pow(max(col, 0.), vec3(1./2.4)) - .055, step(.0031308, col));
  c += (hsh(vec3(gl_FragCoord.xy, 1.)) - .5) / 255.;
  outColor = vec4(mix(c, bg, fade), 1.);
}`;

const FABRICS = {      // grain size, grain depth, twill, sheen, roughness, shine
  jersey: [1100, .10, 0, .28, .95, .04], fleece: [700, .22, 0, .34, .98, .02], oxford: [1500, .12, 0, .14, .9, .06],
  twill: [1800, .05, .10, .10, .88, .07], denim: [900, .14, .22, .06, .85, .08], knit: [520, .30, 0, .38, .98, .02],
  leather: [260, .18, 0, 0, .38, .42], nylon: [380, .06, 0, .05, .42, .32], silk: [2200, .02, 0, .25, .28, .55],
  linen: [650, .26, 0, .12, .95, .03], wool: [620, .34, 0, .45, 1, .01],
};
const fabricOf = p => {
  const f = (p.fabricEn || p.fabric || '').toLowerCase();
  for (const [re, k] of [[/leather|lambskin/, 'leather'], [/nylon/, 'nylon'], [/satin|modal/, 'silk'], [/linen/, 'linen'], [/fleece/, 'fleece'], [/waffle|knit|rib/, 'knit'], [/wool/, 'wool'],
    [/denim/, 'denim'], [/twill|corduroy/, 'twill'], [/oxford|poplin|flannel/, 'oxford']]) if (re.test(f)) return k;
  return 'jersey';
};

let labelTex;
function labelTexture() {
  if (labelTex) return labelTex;
  const c = document.createElement('canvas'); c.width = 256; c.height = 104;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 104);
  g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 56px "Mona Sans", sans-serif'; g.fillText('basics.', 128, 54);
  labelTex = new THREE.CanvasTexture(c); labelTex.anisotropy = 4;
  return labelTex;
}

const loader = new THREE.TextureLoader();
async function geometry(id, m) {
  const res = await fetch(`h/${id}.bin`); if (!res.ok) throw new Error('no shape for ' + id);
  let buf = await res.arrayBuffer();
  const head = new Uint8Array(buf, 0, 2);
  if (head[0] === 0x1f && head[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = m.nv; let o = 0;
  const take = (Type, count) => { const a = new Type(buf.slice(o, o + count * Type.BYTES_PER_ELEMENT)); o += count * Type.BYTES_PER_ELEMENT; return a; };
  const p16 = take(Int16Array, n * 3), nb = take(Int8Array, n * 4), uv = take(Uint16Array, n * 2), u = take(Int16Array, n), x = take(Uint8Array, n * 6), idx = take(Uint16Array, m.nt * 3);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), ao = new Float32Array(n), uu = new Float32Array(n), ax = new Float32Array(n * 3), ay = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) pos[i] = p16[i] / 20000 - (i % 3 === 1 ? m.dy || 0 : 0);
  for (let i = 0; i < n; i++) {
    nor[i * 3] = nb[i * 4] / 127; nor[i * 3 + 1] = nb[i * 4 + 1] / 127; nor[i * 3 + 2] = nb[i * 4 + 2] / 127;
    ao[i] = (nb[i * 4 + 3] + 128) / 255; uu[i] = u[i];
    ax[i * 3] = x[i * 6]; ax[i * 3 + 1] = x[i * 6 + 1]; ax[i * 3 + 2] = x[i * 6 + 2];
    ay[i * 3] = x[i * 6 + 3]; ay[i * 3 + 1] = x[i * 6 + 4]; ay[i * 3 + 2] = x[i * 6 + 5];
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true));
  g.setAttribute('ao', new THREE.BufferAttribute(ao, 1));
  g.setAttribute('au', new THREE.BufferAttribute(uu, 1));
  g.setAttribute('ax', new THREE.BufferAttribute(ax, 3));
  g.setAttribute('ay', new THREE.BufferAttribute(ay, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

/* ---------- hangers, tags, rail ---------- */
const PLAIN_VS = `out vec3 vN, vView; out vec2 vUv; void main(){ vUv = uv; vec4 mv = modelViewMatrix*vec4(position,1.); vView = mv.xyz; vN = normalMatrix*normal; gl_Position = projectionMatrix*mv; }`;
const PLAIN_FS = `precision highp float; uniform vec3 tint, bg; uniform float shine, fade; in vec3 vN, vView; in vec2 vUv; out vec4 o;
void main(){ vec3 N = normalize(vN), V = normalize(-vView), L = normalize(vec3(-.55,.55,.62));
  float d = .42 + .58*clamp(dot(N,L)*.8+.2, 0., 1.);
  vec3 col = tint*d + shine*(pow(max(dot(N, normalize(L+V)),0.), 36.)*.9 + pow(1.-clamp(dot(N,V),0.,1.), 2.)*.18);
  vec3 c = mix(12.92*col, 1.055*pow(max(col,0.), vec3(1./2.4))-.055, step(.0031308,col));
  o = vec4(mix(c, bg, fade), 1.); }`;
const uniformsBase = () => ({ bg: { value: new THREE.Vector3(...[1, 3, 5].map(i => parseInt(BG.slice(i, i + 2), 16) / 255)) }, fade: { value: 0 } });
const plain = (hex, shine) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: PLAIN_VS, fragmentShader: PLAIN_FS, uniforms: { ...uniformsBase(), tint: { value: lin(hex) }, shine: { value: shine } } });

const tube = (pts, r, seg = 24, sides = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, sides);
const hookGeo = (() => {              // the metal hook, curling over the rail
  const pts = [[0, -.004, 0], [0, .042, 0]], R = .019;
  for (let a = -90; a <= 205; a += 25) pts.push([Math.cos(a * Math.PI / 180) * R * -1 + 0, HOOK + Math.sin(a * Math.PI / 180) * R, 0]);
  pts.splice(2, 0, [R * .15, .060, 0]);
  return tube(pts, .0027, 40, 6);
})();
function hangerFor(m, wood, metal) {
  const g = new THREE.Group();
  if (m.kind === 'shoulder') {
    const w = m.sh * .78, y = -m.drop - .040;     // short and low enough to stay hidden inside the shoulders
    const bow = new THREE.Mesh(tube([[-w, y - .004, 0], [-w * .55, -.043, 0], [0, -.017, 0], [w * .55, -.043, 0], [w, y - .004, 0]], .0095), wood);
    bow.scale.z = .15; bow.position.z = .002; g.add(bow);          // flat, between the front and the back
  } else {
    const w = m.px + .014, y = m.kind === 'clip' ? m.max[1] + .012 : m.max[1] - .006;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(.0045, .0045, w * 2, 8), m.kind === 'clip' ? metal : wood);
    bar.rotation.z = Math.PI / 2; bar.position.y = y; g.add(bar);
    if (y < -.005) g.add(new THREE.Mesh(tube([[-w * .5, y, 0], [0, -.002, 0], [w * .5, y, 0]], .0028, 16, 6), metal));
    if (m.kind === 'clip') for (const s of [-1, 1]) {
      const clip = new THREE.Mesh(new THREE.BoxGeometry(.016, .042, .022), metal); clip.position.set(s * m.px * .94, m.max[1] - .008, 0); g.add(clip);
    }
  }
  return g;
}
function tagTexture(price) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 176;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 176);
  g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 125, 173);
  g.fillStyle = '#c9c6c1'; g.beginPath(); g.arc(64, 22, 7, 0, 7); g.fill();
  g.fillStyle = '#111'; g.textAlign = 'center';
  g.font = '800 26px "Mona Sans", sans-serif'; g.fillText('basics.', 64, 70);
  g.font = '600 30px "Mona Sans", sans-serif'; g.fillText(Number(price).toFixed(3), 64, 122);
  g.font = '500 22px "Mona Sans", "Alexandria", sans-serif'; g.fillText(t('KD'), 64, 152);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}
let shadowTex;
function shadowTexture() {
  if (shadowTex) return shadowTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  r.addColorStop(0, 'rgba(40,34,28,.55)'); r.addColorStop(.55, 'rgba(40,34,28,.22)'); r.addColorStop(1, 'rgba(40,34,28,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return shadowTex = new THREE.CanvasTexture(c);
}

/* ---------- one hanging piece ---------- */
function make(p) {
  const m = meta[p.id]; if (!m) return null;
  const f = FABRICS[fabricOf(p)];
  const it = { p, m, dye: null, turn: 0, show: 0, swing: (Math.random() - .5) * .05, swingV: 0, x: 0, ready: false, gone: false };
  it.root = new THREE.Group();                        // sits on the rail
  it.sway = new THREE.Group(); it.body = new THREE.Group(); it.body.position.y = -HOOK; it.sway.add(it.body); it.root.add(it.sway);
  const wood = plain('#c9a574', .18), metal = plain('#b9bcc0', .75);
  it.flat = [wood, metal];
  it.turner = new THREE.Group(); it.body.add(it.turner);
  it.turner.add(hangerFor(m, wood, metal));
  const hook = new THREE.Mesh(hookGeo, metal); hook.rotation.y = Math.PI / 2 - .12; hook.position.y = 0; it.body.add(hook);
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(.048, .066), new THREE.MeshBasicMaterial({ map: tagTexture(p.price), transparent: true }));
  tag.rotation.z = -.07; it.tag = tag; it.body.add(tag);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: .2 }));
  const len = -m.min[1];
  sh.scale.set(.30, len * 1.22, 1); sh.position.set(.075, -HOOK - len * .56, -.26); sh.renderOrder = -1; it.shadow = sh; it.root.add(sh);
  it.mat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide,
    uniforms: { ...uniformsBase(), map: { value: null }, lab: { value: labelTexture() }, dye: { value: new THREE.Color() }, trim: { value: new THREE.Color() }, wash: { value: 0 }, fleck: { value: 0 },
      noiseF: { value: f[0] }, bumpK: { value: f[1] }, twill: { value: f[2] }, sheen: { value: f[3] }, rough: { value: f[4] }, spec: { value: f[5] } },
  });
  paint(it, ctx.dyeOf(p.id), true);
  it.root.visible = false; scene.add(it.root);
  return it;
}
async function fetchPiece(it) {
  if (it.asked) return; it.asked = true;
  try {
    const [geo, tex] = await Promise.all([geometry(it.p.id, it.m), loader.loadAsync(`h/${it.p.id}.webp`)]);
    if (it.gone) { geo.dispose(); tex.dispose(); return; }
    tex.flipY = false; tex.needsUpdate = true; tex.anisotropy = 4;
    it.mat.uniforms.map.value = tex; it.tex = tex;
    const mesh = new THREE.Mesh(geo, it.mat); mesh.frustumCulled = false; it.mesh = mesh; it.turner.add(mesh);
    it.ready = true; it.show = calm() ? 1 : 0; wake();
  } catch (e) { console.warn(e.message); it.asked = false; it.failed = (it.failed || 0) + 1; }
}
function paint(it, dye, now) {
  if (it.dye === dye) return;
  const look = ctx.look(it.p, dye), d = lin(ctx.DYES[dye].hex), tr = lin(look.trim);
  it.dye = dye;
  const u = it.mat.uniforms;
  u.wash.value = look.wash; u.fleck.value = ctx.heather(it.p, dye);
  u.trim.value.copy(tr);
  if (now || calm()) { u.dye.value.copy(d); it.to = null; }
  else { it.from = u.dye.value.clone(); it.to = d; it.mix = 0; }
  wake();
}
function disposeAll() {
  items.forEach(it => {
    it.gone = true; scene.remove(it.root);
    it.root.traverse(o => { if (o.geometry && o.geometry !== hookGeo) o.geometry.dispose(); if (o.material?.map && o.material.map !== shadowTex) o.material.map.dispose(); o.material?.dispose?.(); });
    it.tex?.dispose(); it.mat.dispose(); it.flat.forEach(m => m.dispose());
  });
  items.clear();
}

/* ---------- the rail ---------- */
const BOW = .012;                                     // the rail lifts gently towards its ends
const railYat = x => view.railY + BOW * x * x;
const railZat = x => -.05 * x * x;
let rail;
function buildRail() {
  if (rail) { scene.remove(rail); rail.geometry.dispose(); }
  const half = view.W / 2 + .5, pts = [];
  for (let i = 0; i <= 24; i++) { const x = -half + 2 * half * i / 24; pts.push([x, railYat(x), railZat(x)]); }
  rail = new THREE.Mesh(tube(pts, .0085, 96, 12), rail?.material || plain('#aeb2b7', .9));
  scene.add(rail);
}

/* ---------- layout ---------- */
function resize() {
  const c = ui.stage, w = c.clientWidth, h = c.clientHeight; if (!w || !h) return;
  view.w = w; view.h = h;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);
  const a = w / h;
  // phones: about six pieces across. wide screens: as many as fit at a comfortable height
  view.H = Math.max(1.52, (a < 1 ? 1.02 : 2.3) / a);
  if (a < 1) view.H = Math.min(view.H, 2.05);
  view.W = view.H * a;
  camera.aspect = a; camera.fov = 22;
  view.dist = view.H / 2 / Math.tan(camera.fov * Math.PI / 360);
  camera.position.set(0, 0, view.dist); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
  // the rail sits high; the longest pieces still clear the bottom
  view.railY = Math.min(view.H / 2 - .17, .66);
  buildRail(); wake();
}
const pxPerItem = () => SPACE / view.W * view.w;

/* ---------- each frame ---------- */
let last = 0;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
function focusIndex() {
  const n = list.length; if (!n) return -1;
  if (picked) return -1;
  if (drag.on && drag.moved) return -1;
  if (hover >= 0) return hover;
  const phone = !matchMedia('(hover: hover)').matches;
  if ((phone || keyFocus) && Math.abs(vel) < 1.2) return mod(Math.round(goal ?? scroll), n);
  return -1;
}
function frame(now) {
  raf = 0; if (!running) return;
  const dt = Math.min(.034, (now - last) / 1000 || .016); last = now;
  const n = list.length;
  let busy = false;

  // moving along the rail
  if (!drag.on || !drag.moved) {
    if (goal !== null) {
      const d = goal - scroll;
      vel += (d * 55 - vel * 14.5) * dt; scroll += vel * dt;
      if (Math.abs(d) < .002 && Math.abs(vel) < .02) { scroll = goal; vel = 0; goal = null; } else busy = true;
    } else if (Math.abs(vel) > .01) {
      scroll += vel * dt; vel *= Math.exp(-2.6 * dt); busy = true;
      if (Math.abs(vel) < 1.1 && (keyFocus || !matchMedia('(hover: hover)').matches)) goal = Math.round(scroll + vel * .25);
    } else vel = 0;
  } else busy = true;
  const moved = scroll - lastScroll; lastScroll = scroll;
  const speed = calm() ? 0 : Math.max(-14, Math.min(14, moved / Math.max(dt, .008)));

  if (pointerX !== null && !drag.on && !picked) hover = pick(pointerX, pointerY);
  const focus = focusIndex();

  // which pieces are on screen
  const reach = Math.ceil(view.W / 2 / SPACE) + 3;
  const shown = [];
  for (let i = 0; i < n; i++) {
    const u = wrap(i - scroll, n), it = list[i];
    const on = Math.abs(u) <= reach;
    it.u = u; it.index = i;
    if (Math.abs(u) <= reach + 4 && !it.asked && !(it.failed > 2)) fetchPiece(it);
    it.root.visible = on || it === lifted;
    if (it.root.visible) shown.push(it);
  }

  // turning, parting, swinging
  for (const it of shown) {
    const want = it === picked ? it.turn : it.index === focus && it.ready ? 1 : 0;     // a piece in your hand keeps its angle
    const before = it.turn;
    it.turn = calm() ? want : damp(it.turn, want, 9, dt);
    if (Math.abs(it.turn - want) > .002) busy = true; else it.turn = want;
    const push = (it.turn - before) * 9;
    const acc = -speed * .11 - push * .02;
    it.swingV += (-46 * it.swing - 2.6 * it.swingV + acc * 9) * dt;
    it.swing += it.swingV * dt;
    it.swing = Math.max(-.22, Math.min(.22, it.swing));
    if (calm()) it.swing = it.swingV = 0;
    if (Math.abs(it.swing) > .002 || Math.abs(it.swingV) > .01) busy = true;
    if (it.ready && it.show < 1) { it.show = Math.min(1, it.show + Math.max(dt, .08) * 2.5); busy = true; }
    if (it.to) { it.mix = Math.min(1, it.mix + dt * 2.6); it.mat.uniforms.dye.value.copy(it.from).lerp(it.to, it.mix); if (it.mix >= 1) it.to = null; busy = true; }
  }

  pickedAmount = calm() ? (picked ? 1 : 0) : damp(pickedAmount, picked ? 1 : 0, 7.5, dt);
  if (Math.abs(pickedAmount - (picked ? 1 : 0)) > .002) busy = true; else pickedAmount = picked ? 1 : 0;
  if (!picked && pickedAmount === 0) lifted = null;

  const EXTRA = .205;                                  // the room a piece needs to face you
  for (const it of shown) {
    let x = it.u * SPACE;
    for (const o of shown) if (o !== it && o.turn > .001) x += o.turn * EXTRA * Math.sign(it.u - o.u);
    it.x = x;
    const e = it.turn * it.turn * (3 - 2 * it.turn);
    const side = SIDE + Math.max(-.14, Math.min(.14, x * .08));
    let yaw = side * (1 - e);
    let px = x, py = railYat(x), pz = railZat(x) + e * .16, s = 1;
    const isUp = it === lifted;
    const k = isUp ? pickedAmount * pickedAmount * (3 - 2 * pickedAmount) : 0;
    if (isUp) {
      const to = liftTarget(it);
      px += (to.x - px) * k; py += (to.y - py) * k; pz += (to.z - pz) * k; s += (to.s - 1) * k;
      if (!drag.on) {
        spin += spinV * dt; spinV *= Math.exp(-3.2 * dt);
        if (Math.abs(spinV) > .02) busy = true;
        else { const face = (backShown ? Math.PI : 0); const d = Math.atan2(Math.sin(face - spin), Math.cos(face - spin)); if (Math.abs(spinV) <= .02 && spinSnap && Math.abs(d) > .002) { spin += d * Math.min(1, dt * 6); busy = true; } }
      }
      yaw = yaw * (1 - k) + spin * k;
    }
    it.root.position.set(px, py, pz); it.root.scale.setScalar(s);
    it.sway.rotation.z = it.swing * (1 - k) * (1 - .6 * e);
    it.turner.rotation.y = yaw; it.turner.position.y = -(1 - it.show) * .03;
    it.tag.visible = k < .5;
    it.tag.position.set(.014 + .09 * e, -.052 - .02 * e, .30 - .18 * e);      // in front of the shoulder, wherever it is
    it.shadow.material.opacity = (.17 + .06 * e) * it.show * (1 - pickedAmount);
    it.mesh && (it.mesh.visible = it.show > .02);
    const fade = isUp ? 0 : pickedAmount * .9;
    it.mat.uniforms.fade.value = Math.max(fade, 1 - it.show);
    for (const f of it.flat) f.uniforms.fade.value = fade;
    it.tag.material.opacity = (1 - fade) * it.show;
  }
  rail.material.uniforms.fade.value = pickedAmount * .9;

  if (!ui.wait.hidden && n && (list[mod(Math.round(scroll), n)].ready || list[mod(Math.round(scroll), n)].failed > 2)) ui.wait.hidden = true;
  renderer.render(scene, camera);
  caption(focus);
  progress();
  if (busy || drag.on) wake();
}
function wake() { if (running && !raf) { raf = requestAnimationFrame(frame); } }

/* ---------- taking a piece off the rail ---------- */
let lifted = null, pickedAmount = 0, spinSnap = false;
function liftTarget(it) {
  const wide = view.w >= 900, z = .9, at = (view.dist - z) / view.dist;
  const len = -it.m.min[1] + HOOK + .02, wid = Math.max(.56, it.m.max[0] - it.m.min[0]);
  // where on screen the piece should end up, as a share of the stage
  const panel = ui.panel.hidden ? 0 : wide ? ui.panel.offsetWidth : ui.panel.offsetHeight;
  const freeW = wide ? view.w - panel : view.w, freeH = wide ? view.h : view.h - panel;
  const s = Math.min(1.7, freeH / view.h * view.H * at * .84 / len, freeW / view.w * view.W * at * .86 / wid);
  const cxPx = wide ? (ar ? panel + freeW / 2 : freeW / 2) : view.w / 2, cyPx = wide ? view.h / 2 : freeH / 2 + 8;
  const x = (cxPx / view.w - .5) * view.W * at, y = -(cyPx / view.h - .5) * view.H * at + len * s / 2;
  return { x, y, z, s };
}
function take(i) {
  const it = list[i]; if (!it || !it.ready) { goal = scroll + wrap(i - scroll, list.length); wake(); return; }
  picked = lifted = it; spin = it.turner.rotation.y; spinV = 0; backShown = false; spinSnap = true; hover = -1; pointerX = null;
  goal = null; vel = 0;
  panel(it); ui.el.classList.add('taken'); wake();
}
function putBack() {
  if (!picked) return;
  const it = picked; picked = null; ui.panel.hidden = true; ui.el.classList.remove('taken');
  spin = Math.atan2(Math.sin(spin), Math.cos(spin));     // never unwind several turns on the way back
  goal = scroll + wrap(it.index - scroll, list.length);
  ui.canvas.focus({ preventScroll: true }); wake();
}
function panel(it) {
  const p = it.p, el = ui.panel, size = ctx.sizeOf(p), n = String(list.length).padStart(2, '0');
  el.hidden = false;
  el.innerHTML = `<div class="r-row"><p class="r-no" dir="ltr">${String(it.index + 1).padStart(2, '0')} / ${n}</p><button type="button" class="link" data-x>${t('Close')}</button></div>
    <h2 id="r-name">${ctx.esc(p.name)}</h2>
    <p class="r-price">${ctx.kd(p.price)}</p>
    <p class="r-fab">${ctx.esc(p.fabric)}</p>
    <div class="r-views" role="group" aria-label="${t('View')}"><button type="button" data-v="0" aria-pressed="true">${t('Front')}</button><button type="button" data-v="1" aria-pressed="false">${t('Back')}</button><span>${t('Drag the piece to turn it')}</span></div>
    <div class="dyes wrapdyes"></div>
    <div class="sizes" role="group" aria-label="${t('Size')}">${p.sizes.map(s => `<button type="button" data-size="${ctx.esc(s)}" aria-pressed="${s === size}">${ctx.esc(t(s))}</button>`).join('')}</div>
    <div class="r-acts"><button type="button" class="solid" data-add>${size ? t('Add to bag') : t('Choose a size')}</button><a class="link" href="#/p/${p.id}/${it.dye}">${t('Details')}</a></div>`;
  ctx.dots(el.querySelector('.dyes'), p.colours, it.dye, d => { paint(it, d); ctx.setDye(p.id, d); el.querySelector('.r-acts a').href = `#/p/${p.id}/${d}`; ctx.say(t('{name} in {colour}', { name: p.name, colour: ar ? ctx.DYES[d].name : ctx.DYES[d].name.toLowerCase() })); }, p.name);
  el.onclick = e => {
    if (e.target.closest('[data-x]')) return putBack();
    const v = e.target.closest('[data-v]');
    if (v) { backShown = v.dataset.v === '1'; spinSnap = true; spinV = 0; el.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b === v)); wake(); return; }
    const s = e.target.closest('[data-size]'), add = el.querySelector('[data-add]');
    if (s) { el.querySelectorAll('[data-size]').forEach(b => b.setAttribute('aria-pressed', b === s)); ctx.setSize(p, s.dataset.size); add.textContent = t('Add to bag'); return; }
    if (e.target.closest('[data-add]')) {
      const z = ctx.sizeOf(p);
      if (!z) { const box = el.querySelector('.sizes'); box.classList.remove('nudge'); void box.offsetWidth; box.classList.add('nudge'); return; }
      ctx.put(p.id, it.dye, z); add.textContent = t('Added'); add.classList.add('done');
      setTimeout(() => { add.textContent = t('Add to bag'); add.classList.remove('done'); }, 1400);
    }
  };
  el.querySelector('[data-x]').focus({ preventScroll: true });
}

/* ---------- what's under your finger ---------- */
const v3 = new THREE.Vector3();
const toPx = (x, y, z) => { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * view.w, (1 - v3.y) / 2 * view.h]; };
function pick(px, py) {
  let best = -1, bd = 1e9;
  for (const it of list) {
    if (!it.root.visible || !it.ready) continue;
    const [sx, top] = toPx(it.x, railYat(it.x), 0), [, bottom] = toPx(it.x, railYat(it.x) - HOOK + it.m.min[1], 0);
    if (py < top - 18 || py > bottom + 24) continue;
    const half = (SPACE / 2 + it.turn * .24) / view.W * view.w;
    const d = Math.abs(px - sx) / half;
    if (d < 1 && d < bd) { bd = d; best = it.index; }
  }
  return best;
}

/* ---------- hands ---------- */
const drag = { on: false, moved: false, id: null };
function input() {
  const c = ui.canvas;
  let sx, sy, lx, lt, v = 0, start;
  const at = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  c.addEventListener('pointerdown', e => {
    if (drag.on || (e.button && e.button !== 0)) return;
    drag.on = true; drag.moved = false; drag.id = e.pointerId; sx = lx = e.clientX; sy = e.clientY; lt = e.timeStamp; v = 0;
    start = picked ? spin : scroll; goal = null; vel = 0; spinV = 0; keyFocus = false;
    try { c.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    wake();
  });
  c.addEventListener('pointermove', e => {
    if (!drag.on) {
      if (e.pointerType !== 'mouse') return;
      [pointerX, pointerY] = at(e);
      const h = picked ? -1 : pick(pointerX, pointerY);
      c.style.cursor = picked ? 'grab' : h >= 0 ? 'pointer' : 'grab';
      if (h !== hover) { hover = h; wake(); }
      return;
    }
    if (e.pointerId !== drag.id) return;
    const dx = e.clientX - sx;
    if (!drag.moved && Math.abs(dx) > 7) { drag.moved = true; hover = -1; pointerX = null; c.style.cursor = 'grabbing'; ui.hint.classList.add('gone'); }
    if (!drag.moved) return;
    const dt = Math.max(8, e.timeStamp - lt) / 1000, step = e.clientX - lx;
    lx = e.clientX; lt = e.timeStamp;
    if (picked) {
      spinSnap = false; spin = start + dx * .011; v = .6 * v + .4 * (step * .011 / dt);
    } else {
      scroll = start - dx / pxPerItem(); v = .6 * v + .4 * (-step / pxPerItem() / dt);
    }
    wake();
  });
  const up = e => {
    if (!drag.on || e.pointerId !== drag.id) return;
    drag.on = false; c.style.cursor = 'grab';
    const idle = e.timeStamp - lt > 90;
    if (drag.moved) {
      if (picked) { spinV = idle ? 0 : Math.max(-9, Math.min(9, v)); }
      else {
        vel = idle || calm() ? 0 : Math.max(-16, Math.min(16, v));
        if (Math.abs(vel) < 1.1 && e.pointerType !== 'mouse') goal = Math.round(scroll + vel * .25);
      }
    } else if (e.type === 'pointerup' && !picked) {
      const [px, py] = at(e), i = pick(px, py);
      if (i >= 0) {
        // a finger first brings a piece round to face you, and takes it on the next tap
        if (e.pointerType === 'mouse' || i === focusIndex()) take(i);
        else goal = scroll + wrap(i - scroll, list.length);
      }
    }
    wake();
  };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !drag.on) { pointerX = null; hover = -1; wake(); } });
  ui.stage.addEventListener('wheel', e => {
    if (picked || e.ctrlKey) return;
    e.preventDefault();
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    const px = e.deltaMode === 1 ? d * 30 : d;
    goal = null; vel = Math.max(-16, Math.min(16, vel * .6 + px * .045)); ui.hint.classList.add('gone'); wake();
  }, { passive: false });
  addEventListener('keydown', e => {
    if (!running || document.querySelector('dialog[open]')) return;
    if (e.key === 'Escape' && picked) return putBack();
    if (document.activeElement !== c && document.activeElement !== document.body) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault(); if (picked) { backShown = !backShown; spinSnap = true; wake(); } else step(e.key === 'ArrowRight' ? 1 : -1);
    } else if ((e.key === 'Enter' || e.key === ' ') && !picked && document.activeElement === c) {
      e.preventDefault(); keyFocus = true; take(mod(Math.round(goal ?? scroll), list.length));
    }
  });
}
function step(d) {
  keyFocus = true; hover = -1; pointerX = null;
  goal = Math.round(goal ?? scroll) + d; ui.hint.classList.add('gone'); wake();
  const it = list[mod(goal, list.length)]; if (it) ctx.say(`${it.p.name}, ${ctx.kd(it.p.price)}`);
}

/* ---------- words on the page ---------- */
let told = null, atCat = null;
function caption(focus) {
  const i = focus >= 0 ? focus : -1;
  if (i >= 0) {
    const it = list[i];
    if (told !== it) { told = it; ui.cap.innerHTML = `<b>${ctx.esc(it.p.name)}</b><span>${ctx.kd(it.p.price)}</span>`; }
    const [sx] = toPx(it.x, railYat(it.x), .16), [, sy] = toPx(it.x, railYat(it.x) - HOOK + it.m.min[1], .16);
    const half = ui.cap.offsetWidth / 2 + 8;
    ui.cap.style.transform = `translate(${Math.max(half, Math.min(view.w - half, sx)) - half + 8}px, ${Math.min(view.h - ui.cap.offsetHeight - 30, sy + 14)}px)`;
    ui.cap.classList.add('on');
  } else ui.cap.classList.remove('on');
}
function progress() {
  const n = list.length; if (!n) return;
  const i = mod(Math.round(scroll), n);
  ui.bar.style.insetInlineStart = '0';
  ui.bar.style.width = Math.max(8, view.W / SPACE / n * 100) + '%';
  ui.bar.style.left = mod(scroll, n) / n * 100 + '%';
  const cat = list[i].p.cat;
  if (cat !== atCat) {
    atCat = cat;
    ui.cats.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === cat));
    const on = ui.cats.querySelector('[aria-pressed=true]');
    if (on) { const a = on.getBoundingClientRect(), b = ui.cats.getBoundingClientRect(); ui.cats.scrollBy({ left: a.left + a.width / 2 - b.left - b.width / 2, behavior: calm() ? 'auto' : 'smooth' }); }
  }
}

/* ---------- stocking the rail ---------- */
function stock(g) {
  gender = g; disposeAll(); picked = lifted = null; pickedAmount = 0; ui.panel.hidden = true; ui.el.classList.remove('taken');
  ui.seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.rg === g));
  const cats = ctx.catsOf(g);
  list = cats.flatMap(c => ctx.itemsOf(g, c)).map(p => { const it = make(p); if (it) items.set(p.id, it); return it; }).filter(Boolean);
  const here = cats.filter(c => list.some(i => i.p.cat === c));
  ui.cats.innerHTML = here.map(c => `<button type="button" data-cat="${c}" aria-pressed="false">${ctx.CATS[c]}</button>`).join('');
  scroll = lastScroll = 0; vel = 0; goal = null; told = atCat = null; hover = -1;
  wake();
}

function build(el) {
  el.innerHTML = `
  <div class="r-top">
    <h1 class="sr">${t('The rack')}</h1>
    <div class="seg" role="group" aria-label="${t('Shop for')}"><button type="button" data-rg="men">${t('Men')}</button><button type="button" data-rg="women">${t('Women')}</button></div>
    <div class="r-cats" role="group" aria-label="${t('Kind of clothing')}"></div>
  </div>
  <div class="r-stage" dir="ltr">
    <canvas tabindex="0" aria-label="${t('The clothing rack. Use the arrow keys to move along it and Enter to take a piece off.')}"></canvas>
    <p class="r-cap" dir="${ar ? 'rtl' : 'ltr'}" aria-hidden="true"></p>
    <button type="button" class="r-step prev" aria-label="${t('Previous piece')}"></button>
    <button type="button" class="r-step next" aria-label="${t('Next piece')}"></button>
    <p class="r-hint" dir="${ar ? 'rtl' : 'ltr'}">${t('Drag to browse. Tap a piece to take it off the rail.')}</p>
    <div class="r-line" aria-hidden="true"><i></i></div>
    <div class="r-wait"><b>basics.</b><p>${t('Hanging the clothes')}</p></div>
  </div>
  <aside class="r-panel" hidden aria-labelledby="r-name"></aside>`;
  ui = { el, seg: el.querySelector('.seg'), cats: el.querySelector('.r-cats'), stage: el.querySelector('.r-stage'), canvas: el.querySelector('canvas'), cap: el.querySelector('.r-cap'), hint: el.querySelector('.r-hint'), bar: el.querySelector('.r-line i'), wait: el.querySelector('.r-wait'), panel: el.querySelector('.r-panel') };
  ui.seg.onclick = e => { const b = e.target.closest('[data-rg]'); if (b && b.dataset.rg !== gender) { ctx.setGender(b.dataset.rg); stock(b.dataset.rg); } };
  ui.cats.onclick = e => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    if (picked) putBack();
    const i = list.findIndex(it => it.p.cat === b.dataset.cat); if (i < 0) return;
    keyFocus = true; hover = -1; pointerX = null;
    goal = scroll + wrap(i - scroll, list.length);
    // a long way off: jump most of the way, then glide in
    if (Math.abs(goal - scroll) > 14) scroll = lastScroll = goal - Math.sign(goal - scroll) * 8;
    ui.hint.classList.add('gone'); wake();
  };
  el.querySelector('.r-step.prev').onclick = () => step(-1);
  el.querySelector('.r-step.next').onclick = () => step(1);
  renderer = new THREE.WebGLRenderer({ canvas: ui.canvas, antialias: true, alpha: false });
  renderer.setClearColor(new THREE.Color(BG), 1);
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(22, 1, .5, 30);
  ui.canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  ui.canvas.addEventListener('webglcontextrestored', wake);
  input();
  new ResizeObserver(() => { if (running) resize(); }).observe(ui.stage);
}

const sorry = el => { el.innerHTML = `<div class="r-fail"><b>basics.</b><p>${t('The rack couldn’t open on this device. The Men and Women pages have everything.')}</p></div>`; };
export async function open(context) {
  ctx = context; running = true;
  if (broken) return;
  try {
    if (!ui) {
      build(ctx.el);
      const [m] = await Promise.all([fetch('h/index.json').then(r => r.ok ? r.json() : Promise.reject(new Error('no index'))), document.fonts.ready]);
      // socks and beanies are measured from their lower end: bring their top up to the hanger like everything else
      for (const k of Object.values(m)) if (k.kind === 'clip' && k.max[1] > .02) { k.dy = k.max[1]; k.min[1] -= k.dy; k.py -= k.dy; k.max[1] = 0; }
      meta = m;
    }
    if (!running || !Object.keys(meta).length) return;
    resize();
    if (gender !== ctx.gender()) stock(ctx.gender());
    else list.forEach(it => { it.asked || (it.failed = 0); paint(it, ctx.dyeOf(it.p.id), true); });
    last = performance.now(); wake();
    if (picked) panel(picked);
  } catch (e) {
    console.error(e); broken = true; renderer?.dispose(); sorry(ctx.el);
  }
}
export function close() {
  running = false; cancelAnimationFrame(raf); raf = 0; hover = -1; pointerX = null; drag.on = false;
}
