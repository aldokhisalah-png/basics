// Draws each garment from one greyscale atlas (light, shape, dye mask, shadow) in any colour.
// A single WebGL context is shared by every garment on the page.
const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D T; uniform vec2 px; uniform vec3 A, B, trim; uniform float t, ar, wash, fleck, edge, gloss; uniform vec2 o;
in vec2 uv; out vec4 c;
float S(float x, float y){ vec2 q = clamp(uv, px*3., 1.-px*3.); return texture(T, (vec2(x,y)+q)*.5).r; }
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
vec3 srgb(vec3 x){ x=clamp(x,0.,1.); return mix(x*12.92, 1.055*pow(x,vec3(1./2.4))-.055, step(.0031308,x)); }
void main(){
  float m = S(1.,0.), sh = S(1.,1.)*.62;
  vec2 q = min(uv, 1.-uv); float w = mix(1., smoothstep(.004,.022,min(q.x,q.y)), edge); m *= w; sh = max(0., sh-.006)*w;
  if (m+sh < .004) { c = vec4(0.); return; }
  float L = S(0.,0.); L = L*L*1.7;
  float d = S(0.,1.);
  vec2 a = vec2(ar,1.);
  float r = length((uv-o)*a) + (n(uv*a*7.)*.6+n(uv*a*19.)*.28+n(uv*a*60.)*.12-.5)*.34;
  float f = t*1.9-.2;
  float k = t>=1. ? 1. : 1.-smoothstep(f-.05, f, r);
  float wet = t>=1. ? 0. : k*smoothstep(f-.42, f-.04, r)*(1.-smoothstep(.8,1.,t));
  vec3 dye = mix(A, B, k);
  float lum = dot(dye, vec3(.3,.6,.1));
  L = pow(max(L,.0001), mix(1., .35, clamp(lum*1.25,0.,1.)*wash));
  dye *= 1.+fleck*(n(uv*a*420.)-.5)*.55;
  vec3 b = mix(trim, dye, d);
  b = pow(b, vec3(1.+.35*(1.-min(L,1.))));
  vec3 x = b*L*(1.-.34*wet) + .013*L*L*(1.-max(b.r,max(b.g,b.b)));
  x += gloss*(.035*smoothstep(.62,1.25,L) + .5*pow(max(L-1.02,0.),1.5));
  c = vec4(srgb(x)*m, m+(1.-m)*sh);
}`;

export const lin = hex => [1, 3, 5].map(i => {
  const v = parseInt(hex.slice(i, i + 2), 16) / 255;
  return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
});

const still = matchMedia('(prefers-reduced-motion: reduce)');
let gl, glc, U, prog;
const cache = new Map();
const live = new Set();      // cloths currently animating
const all = new Set();

function start() {
  glc = document.createElement('canvas');
  gl = glc.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return;
  setup();
  glc.addEventListener('webglcontextlost', e => { e.preventDefault(); cache.clear(); });
  glc.addEventListener('webglcontextrestored', () => { setup(); all.forEach(c => { c.tex = null; c.load(); }); });
}
function setup() {
  prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    gl.attachShader(prog, s);
  }
  gl.bindAttribLocation(prog, 0, 'p'); gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  U = {}; for (const k of ['px', 'A', 'B', 'trim', 't', 'ar', 'wash', 'fleck', 'edge', 'gloss', 'o']) U[k] = gl.getUniformLocation(prog, k);
}
start();

function texture(url) {
  if (cache.has(url)) return cache.get(url);
  const p = new Promise((ok, no) => {
    const im = new Image(); im.decoding = 'async';
    im.onload = async () => {
      try { await im.decode(); } catch { /* onload already fired */ }
      if (!gl) return ok({ im, w: im.naturalWidth, h: im.naturalHeight });
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, im);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      ok({ tex, w: im.naturalWidth, h: im.naturalHeight });
    };
    im.onerror = () => { cache.delete(url); no(new Error('image ' + url)); };
    im.src = url;
  });
  cache.set(url, p);
  return p;
}

const srgb = x => 255 * (x <= .0031308 ? x * 12.92 : 1.055 * Math.min(1, x) ** (1 / 2.4) - .055);
function drawCPU(ctx, W, H, T, o) {            // browsers without WebGL 2
  const c = new OffscreenCanvas(T.w, T.h), x = c.getContext('2d'); x.drawImage(T.im, 0, 0);
  const s = x.getImageData(0, 0, T.w, T.h).data, w = T.w >> 1, h = T.h >> 1, out = new ImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const at = (a, b) => s[4 * ((j + b * h) * T.w + i + a * w)] / 255;
    const m = at(1, 0), sh = at(1, 1) * .62, d = at(0, 1), L = at(0, 0) ** 2 * 1.7, a = m + (1 - m) * sh, q = 4 * (j * w + i);
    for (let k = 0; k < 3; k++) out.data[q + k] = a ? srgb((o.trim[k] * (1 - d) + o.B[k] * d) * L + .02 * L * L) * m / a : 0;
    out.data[q + 3] = a * 255;
  }
  const b = new OffscreenCanvas(w, h); b.getContext('2d').putImageData(out, 0, 0);
  ctx.drawImage(b, 0, 0, W, H);
}

export class Cloth {
  /** canvas is sized by CSS; `look` = {trim, wash, fleck} */
  constructor(canvas, base, hex, look, { big = false } = {}) {
    this.c = canvas; this.ctx = canvas.getContext('2d'); this.base = base; this.look = look; this.big = big;
    this.A = this.B = lin(hex); this.t = 1; this.o = [.5, .4]; this.tex = null;
    all.add(this);
  }
  async load() {
    const go = async s => { const T = await texture(`${this.base}-${s}.webp`); if (!this.dead) { this.tex = T; this.draw(); } };
    try {
      if (!this.big) await go('s');
      else {
        if (!cache.has(this.base + '-l.webp') && !this.noSmall) await go('s').catch(() => { this.noSmall = true; });
        await go('l');
      }
      this.c.classList.add('in');
    } catch (e) { console.warn(e.message); }
  }
  upgrade() { if (!this.big) { this.big = true; this.load(); } }
  size() {
    const r = Math.min(devicePixelRatio || 1, 2.5), w = Math.round(this.c.clientWidth * r), h = Math.round(this.c.clientHeight * r);
    if (w && h && (this.c.width !== w || this.c.height !== h)) { this.c.width = w; this.c.height = h; }
    return [this.c.width, this.c.height];
  }
  draw() {
    if (!this.tex || this.dead) return;
    const [w, h] = this.size(); if (!w || !h || !this.c.clientWidth) return;
    this.ctx.clearRect(0, 0, w, h);
    const trim = lin(this.look.trim);
    if (!gl) return drawCPU(this.ctx, w, h, this.tex, { trim, B: this.B });
    if (glc.width < w || glc.height < h) { glc.width = Math.max(glc.width, w); glc.height = Math.max(glc.height, h); }
    gl.viewport(0, 0, w, h);
    gl.bindTexture(gl.TEXTURE_2D, this.tex.tex);
    gl.uniform2f(U.px, 1 / this.tex.w, 1 / this.tex.h);
    gl.uniform3fv(U.A, this.A); gl.uniform3fv(U.B, this.B); gl.uniform3fv(U.trim, trim);
    gl.uniform1f(U.t, this.t); gl.uniform1f(U.ar, w / h); gl.uniform2fv(U.o, this.o);
    gl.uniform1f(U.wash, this.look.wash || 0); gl.uniform1f(U.fleck, this.heather || 0); gl.uniform1f(U.edge, this.view === 'close' ? 0 : 1); gl.uniform1f(U.gloss, this.look.sheen || 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.ctx.drawImage(glc, 0, glc.height - h, w, h, 0, 0, w, h);
  }
  /** soak in a new colour, starting where the finger landed */
  dye(hex, { at, delay = 0, heather = 0, now = false } = {}) {
    const to = lin(hex);
    if (to.join() === this.B.join()) return;
    if (this.t < 1 && this.t > .45) this.A = this.B; else if (this.t >= 1) this.A = this.B;
    this.B = to; this.heather = heather;
    if (now || still.matches || !this.tex) { this.t = 1; this.draw(); return; }
    this.o = at || [.3 + Math.random() * .4, .15 + Math.random() * .3];
    this.t = 0; this.t0 = performance.now() + delay;
    live.add(this); tick();
  }
  free() { this.dead = true; all.delete(this); live.delete(this); }
}
let raf = 0;
function tick() { if (!raf) raf = requestAnimationFrame(frame); }
function frame(now) {
  raf = 0;
  for (const c of live) {
    const p = Math.max(0, Math.min(1, (now - c.t0) / 1150));
    c.t = p < 1 ? 1 - (1 - p) ** 1.7 : 1;
    if (c.visible !== false || p >= 1) c.draw();
    if (p >= 1) live.delete(c);
  }
  if (live.size) tick();
}
let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => all.forEach(c => c.draw()), 120); });
