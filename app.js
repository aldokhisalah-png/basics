import { Cloth } from './engine.js';
import { API, KEY, DYES, PRODUCTS, CUT, LINE, LOOK, FUZZY, PAIR } from './data.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const kd = n => `${Number(n).toFixed(3)} KD`;
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('basics.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('basics.' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const say = t => { $('#say').textContent = ''; setTimeout(() => $('#say').textContent = t, 30); };
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const man = await (await fetch('g/manifest.json')).json();
let products = PRODUCTS.filter(p => man[p.id]?.front);
const by = id => products.find(p => p.id === id);
const look = (id, dye) => {
  const l = LOOK(id);
  if (id === 'boxers' && ['white', 'sky', 'sand', 'grey'].includes(dye)) l.trim = '#1b1c1e';
  return l;
};
const heather = (id, dye) => FUZZY.has(id) ? DYES[dye].heather || 0 : 0;

const state = {
  bag: store.get('bag', []), sizes: store.get('sizes', {}), all: null, tab: 'all',
  top: { i: 0, dye: 'white' }, bottom: { i: 0, dye: 'navy' }, place: 'hero', product: null,
};

/* ---------- garments ---------- */
function cloth(id, view, dye, opt = {}) {
  const c = document.createElement('canvas');
  c.className = 'cloth'; c.setAttribute('role', 'img');
  c.setAttribute('aria-label', `${DYES[dye].name} ${by(id).name.toLowerCase()}, ${{ front: 'front', back: 'back', close: 'close up' }[view]}`);
  c.style.aspectRatio = man[id][view].a; c.style.setProperty('--a', man[id][view].a);
  const k = new Cloth(c, `g/${id}-${view}`, DYES[dye].hex, look(id, dye), opt);
  k.heather = heather(id, dye); k.id = id; k.view = view; k.colour = dye;
  if (view !== 'front') k.noSmall = true;
  return k;
}
function recolour(k, dye, opt = {}) {
  k.colour = dye; k.look = look(k.id, dye);
  k.dye(DYES[dye].hex, { heather: heather(k.id, dye), ...opt });
  k.c.setAttribute('aria-label', k.c.getAttribute('aria-label').replace(/^\S+/, DYES[dye].name));
}
function dots(el, current, pick, name) {
  el.innerHTML = Object.entries(DYES).map(([k, d]) =>
    `<button type="button" class="dot" data-dye="${k}" style="--d:${d.hex}" aria-pressed="${k === current}" aria-label="${name ? name + ', ' : ''}${d.name}"></button>`).join('');
  el.onclick = e => { const b = e.target.closest('.dot'); if (b) { mark(el, b.dataset.dye); pick(b.dataset.dye); } };
}
const mark = (el, dye) => $$('.dot', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.dye === dye));

function ground() {
  const dye = state.product ? state.product.dye : state.place === 'wardrobe' && state.all ? state.all : state.top.dye;
  const g = DYES[dye].ground;
  document.documentElement.style.setProperty('--ground', g);
  $('meta[name=theme-color]').content = g;
}

/* ---------- hero: two rails of clothes on one floor ---------- */
const TOPS = ['tee', 'sweatshirt', 'shirt', 'hoodie', 'polo', 'overshirt', 'longsleeve', 'tank'], BOTTOMS = ['chinos', 'jeans', 'joggers', 'shorts'];
const rails = {};
class Rail {
  constructor(key, ids) {
    this.key = key; this.el = $(`#rail-${key}`); this.ids = ids.filter(by); this.pos = this.goal = 0; this.v = 0;
    this.items = this.ids.map(id => { const k = cloth(id, 'front', state[key].dye); this.el.append(k.c); k.c.draggable = false; return k; });
    this.drag();
  }
  layout(scale, waist, gap) {
    this.gap = gap; this.scale = scale;
    this.items.forEach(k => {
      const m = man[k.id].front, room = 6, drop = .075 * scale;
      let f = 1, y;
      if (this.key === 'top') {            // tops hang from their hem; tall ones slide down a little, then shrink to fit
        const tall = (m.b[3] - m.b[1]) * m.h * scale, hem = waist + .085 * scale, over = tall + room - hem;
        const low = Math.max(0, Math.min(drop, over)); f = Math.min(1, (hem + low - room) / tall);
        y = hem + low - m.b[3] * m.h * scale * f;
      } else y = waist - m.b[1] * m.h * scale;
      const w = m.w * scale * f, h = m.h * scale * f;
      Object.assign(k.c.style, { width: w + 'px', height: h + 'px' });
      k.x0 = -(m.b[0] + m.b[2]) / 2 * w; k.y0 = y;
      k.draw();
    });
    this.place();
  }
  place() {
    const n = this.items.length, at = Math.round(this.pos);
    this.items.forEach((k, i) => {
      let d = ((i - this.pos) % n + n) % n; if (d > n / 2) d -= n;
      const seen = Math.abs(d) < 1.35;
      k.visible = seen; k.c.style.visibility = seen ? 'visible' : 'hidden';
      if (seen) {
        k.c.style.transform = `translate3d(${(k.x0 + d * this.gap).toFixed(1)}px,${k.y0.toFixed(1)}px,0)`;
        k.c.style.opacity = Math.max(0, 1 - Math.max(0, Math.abs(d) - .12) * (this.fade ?? .5)).toFixed(3);
        if (!k.asked) { k.asked = true; k.load(); }
      }
    });
    const i = (at % n + n) % n;
    if (i !== state[this.key].i || !this.told) { this.told = true; state[this.key].i = i; outfit(); }
  }
  go(by) { this.goal = Math.round(this.goal) + by; this.v = 0; this.run(); }
  run() {
    if (calm.matches) { this.pos = this.goal; this.place(); this.settled(); return; }
    if (this.raf) return;
    let last = performance.now();
    const f = now => {
      const dt = Math.min(.032, (now - last) / 1000); last = now;
      if (!this.held) {
        this.v += ((this.goal - this.pos) * 150 - this.v * 21) * dt; this.pos += this.v * dt;
        if (Math.abs(this.goal - this.pos) < .0008 && Math.abs(this.v) < .01) { this.pos = this.goal; this.v = 0; this.raf = 0; this.place(); this.settled(); return; }
        this.place();
      }
      this.raf = requestAnimationFrame(f);
    };
    this.raf = requestAnimationFrame(f);
  }
  settled() { const k = this.items[state[this.key].i]; k.upgrade(); }
  drag() {
    let sx, sp, lx, lt, moved, id = null;
    const box = $('#floor');
    box.addEventListener('pointerdown', e => {
      if (e.target.closest('.step') || (e.button && e.button !== 0)) return;
      const y = e.clientY - box.getBoundingClientRect().top;
      if ((y < this.split) !== (this.key === 'top')) return;
      id = e.pointerId; sx = lx = e.clientX; sp = this.pos; lt = e.timeStamp; moved = false; this.vx = 0;
    });
    addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 6) { moved = true; this.held = true; try { box.setPointerCapture(id); } catch { /* pointer already gone */ } box.classList.add('held'); }
      if (!moved) return;
      const dt = Math.max(1, e.timeStamp - lt);
      this.vx = .7 * this.vx + .3 * (e.clientX - lx) / dt; lx = e.clientX; lt = e.timeStamp;
      this.pos = sp - dx / this.gap; this.place();
    });
    const up = e => {
      if (e.pointerId !== id) return; id = null; box.classList.remove('held');
      if (!moved) { if (e.type === 'pointerup' && Math.abs(e.clientX - box.getBoundingClientRect().left - box.clientWidth / 2) < this.gap * .42) open(this.ids[state[this.key].i], state[this.key].dye); return; }
      this.held = false; const flick = -this.vx * 190 / this.gap;
      this.goal = Math.round(this.pos + Math.max(-1, Math.min(1, flick)));
      this.v = -this.vx * 1000 / this.gap; this.run();
    };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  dye(d, opt) { this.items.forEach((k, i) => recolour(k, d, i === state[this.key].i ? opt : { now: !k.visible, ...opt })); }
}
function layoutHero() {
  const f = $('#floor'), W = f.clientWidth, H = f.clientHeight; if (!W || !H) return;
  const wide = innerWidth >= 900, scale = Math.min(H / 1.735, W / (wide ? 1.12 : .98)), used = 1.735 * scale;
  const waist = (H - used) / 2 + .685 * scale;
  for (const k of ['top', 'bottom']) { rails[k].split = waist + .06 * scale; rails[k].fade = wide ? .8 : .45; }
  const gap = Math.max(W * (wide ? .92 : .98), scale * 1.16);
  rails.top.layout(scale, waist, gap); rails.bottom.layout(scale, waist, wide ? gap : W * .8);
  f.style.setProperty('--top-y', waist - .3 * scale + 'px'); f.style.setProperty('--bottom-y', waist + .5 * scale + 'px');
}
const current = k => by(rails[k]?.ids[state[k].i]);
function outfit() {
  if (!rails.top || !rails.bottom) return;
  let sum = 0;
  for (const k of ['top', 'bottom']) {
    const p = current(k), a = $(`#${k}-name`); sum += p.price;
    a.innerHTML = `<b>${esc(p.name)}</b> <span>${kd(p.price)}</span>`; a.href = `#/${p.id}/${state[k].dye}`;
  }
  $('#add-outfit').textContent = `Add outfit, ${kd(sum)}`;
}

/* ---------- wardrobe ---------- */
const START = { tee: 'white', longsleeve: 'navy', tank: 'grey', polo: 'olive', shirt: 'sky', sweatshirt: 'wine', hoodie: 'grey', overshirt: 'olive', chinos: 'sand', jeans: 'navy', joggers: 'grey', shorts: 'navy', boxers: 'black', socks: 'white', beanie: 'wine' };
const TABS = { all: 'All', tops: 'Tops', layers: 'Layers', bottoms: 'Bottoms', underneath: 'Underneath' };
let tiles = [];
const seen = new IntersectionObserver(es => es.forEach(e => {
  const t = e.target._tile; t.visible = e.isIntersecting;
  if (e.isIntersecting) { if (!t.asked) { t.asked = true; t.load(); } else t.draw(); }
}), { rootMargin: '300px' });
function wardrobe() {
  $('#tabs').innerHTML = Object.entries(TABS).map(([k, n]) => `<button type="button" data-tab="${k}" aria-pressed="${state.tab === k}">${n}</button>`).join('');
  const g = $('#grid'); tiles.forEach(t => { seen.unobserve(t.c); t.free(); }); tiles = []; g.innerHTML = '';
  products.filter(p => state.tab === 'all' || p.category === state.tab).forEach(p => {
    const dye = state.all || START[p.id], m = man[p.id].front, li = document.createElement('li');
    li.innerHTML = `<a href="#/${p.id}/${dye}"><span class="spot"></span><span class="name">${esc(p.name)}</span><span class="price">${kd(p.price)}</span></a>`;
    const k = cloth(p.id, 'front', dye), big = Math.max(m.w / .97, m.h), f = Math.min(1, (big / 1.12) ** .5);
    Object.assign(k.c.style, m.w / m.h > .97 ? { width: f * 100 + '%' } : { height: f * 100 + '%' });
    k.link = $('a', li); $('.spot', li).append(k.c); k.c._tile = k; g.append(li); tiles.push(k); seen.observe(k.c);
  });
}
$('#tabs').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; state.tab = b.dataset.tab;
  if (document.startViewTransition && !calm.matches) { const vt = document.startViewTransition(wardrobe); vt.ready.catch(() => {}); vt.finished.catch(() => {}); } else wardrobe();
};
function dyeAll(d, e) {
  state.all = d; $('#dye-label').textContent = `All in ${DYES[d].name.toLowerCase()}`;
  const o = $('#all-dyes').getBoundingClientRect();
  tiles.forEach(k => {
    const r = k.c.getBoundingClientRect(), dist = Math.hypot(r.left + r.width / 2 - o.left - o.width / 2, r.top + r.height / 2 - o.top);
    recolour(k, d, { delay: Math.min(900, dist * .55), at: [.5, .05], now: !k.visible });
    k.link.href = `#/${k.id}/${d}`;
  });
  ground(); say(`Everything shown in ${DYES[d].name.toLowerCase()}`);
}

/* ---------- product ---------- */
const letters = s => ['S', 'M', 'L', 'XL', 'XXL'].includes(s);
const kind = p => p.sizes.length === 1 ? 'one' : letters(p.sizes[0]) ? 'abc' : p.id === 'socks' ? 'feet' : 'waist';
const stretch = i => [75, 86, 98, 111, 125][i] ?? 100;
const sizeOf = p => p.sizes.length === 1 ? p.sizes[0] : p.sizes.includes(state.sizes[kind(p)]) ? state.sizes[kind(p)] : null;
const cm = n => `${Number(n.toFixed(1))} cm`;
let views = [];

function product(id, dye) {
  const p = by(id), box = $('#product');
  views.forEach(v => v.free()); views = [];
  state.product = { id, dye, size: sizeOf(p) }; ground();
  document.title = `${p.name} in ${DYES[dye].name.toLowerCase()}, basics.`;
  const shots = ['front', 'back', 'close'].filter(v => man[id][v]), cut = CUT[id], n = p.sizes.length;
  box.innerHTML = `<div class="pdp">
  <div class="look">
    <div class="track" id="track" tabindex="0" aria-label="Pictures">${shots.map(() => '<div class="shot"></div>').join('')}</div>
    <div class="views" role="group" aria-label="View">${shots.map((v, i) => `<button type="button" data-v="${i}" aria-pressed="${!i}">${{ front: 'Front', back: 'Back', close: 'Close up' }[v]}</button>`).join('')}</div>
  </div>
  <div class="info">
    <a class="back" href="#/">Back to the wardrobe</a>
    <div class="head"><h1>${esc(p.name)}</h1><p class="cost">${kd(p.price)}</p></div>
    <p class="about">${esc(p.about)}</p>
    <div class="field"><p class="lab">Colour <b id="dye-name">${DYES[dye].name}</b></p><div class="dyes big" id="p-dyes"></div></div>
    <div class="field"><p class="lab">Size</p><div class="sizes" id="p-sizes" role="group" aria-label="Size">${p.sizes.map((s, i) =>
      `<button type="button" data-size="${esc(s)}" style="--w:${n === 5 ? stretch(i) : 100}%" aria-pressed="false">${esc(s)}</button>`).join('')}</div></div>
    <div class="buy"><button type="button" class="solid" id="add"></button></div>
    ${cut ? `<details class="tape" id="tape"><summary>Compare with one you own</summary>
      <p>Lay yours flat and measure straight across the ${cut.at.toLowerCase()}. The tape on the picture shows the difference.</p>
      <label for="mine">Yours measures <output id="mine-out"></output></label>
      <input type="range" id="mine" min="${Math.floor(cut.w - 5)}" max="${Math.ceil(cut.w + cut.dw * 4 + 5)}" step="0.5" value="${cut.w + cut.dw}">
      <p id="verdict"></p><button type="button" class="line" id="take"></button></details>
    <details><summary>Measurements</summary><table><thead><tr><th scope="col">Size</th><th scope="col">${cut.at}, flat</th><th scope="col">Length</th></tr></thead><tbody>${p.sizes.map((s, i) =>
      `<tr><th scope="row">${esc(s)}</th><td>${cm(cut.w + cut.dw * i)}</td><td>${cm(cut.l + cut.dl * i)}</td></tr>`).join('')}</tbody></table></details>` : ''}
    <details><summary>Fabric and delivery</summary><p>${esc(p.fabric)}. Pay when it arrives. We call to confirm before it leaves.</p></details>
  </div></div>
  <section class="pair" aria-labelledby="pair-t"><h2 id="pair-t">Wear it with</h2><ul class="grid" id="pair"></ul></section>`;

  shots.forEach((v, i) => {
    const s = $$('.shot', box)[i]; s.classList.add(v);
    const k = cloth(id, v, dye, { big: true }); s.append(k.c); views.push(k);
    if (v === 'front') k.load(); else setTimeout(() => !k.dead && k.load(), 350);
  });
  const front = views[0].c; front.style.viewTransitionName = 'garment';
  const fit = () => {                                    // the garment grows and shrinks with the size you pick
    const i = Math.max(0, p.sizes.indexOf(state.product?.size)), mid = 1, r = cut ? (cut.w + cut.dw * (state.product?.size ? i : mid)) / (cut.w + cut.dw * 4) : 1;
    $('.look', box).style.setProperty('--fit', (.35 + .65 * r).toFixed(4)); tape();
  };
  dots($('#p-dyes'), dye, d => {
    state.product.dye = d; $('#dye-name').textContent = DYES[d].name; ground();
    views.forEach(k => recolour(k, d, { at: k.view === 'close' ? [.5, .4] : [.5, .35] })); pairs();
    history.replaceState(null, '', `#/${id}/${d}`); here = location.hash; document.title = `${p.name} in ${DYES[d].name.toLowerCase()}, basics.`;
  });
  const track = $('#track'), tabs = $$('.views button', box);
  track.addEventListener('scroll', () => { const i = Math.round(track.scrollLeft / track.clientWidth); tabs.forEach((b, j) => b.setAttribute('aria-pressed', i === j)); }, { passive: true });
  tabs.forEach((b, i) => b.onclick = () => track.scrollTo({ left: i * track.clientWidth, behavior: calm.matches ? 'auto' : 'smooth' }));

  const sizes = $('#p-sizes'), add = $('#add');
  const choose = (s, keep = true) => {
    state.product.size = s; $$('button', sizes).forEach(b => b.setAttribute('aria-pressed', b.dataset.size === s));
    if (keep && s) { state.sizes[kind(p)] = s; store.set('sizes', state.sizes); }
    add.textContent = s ? `Add to bag, ${kd(p.price)}` : 'Choose a size'; fit();
  };
  sizes.onclick = e => { const b = e.target.closest('button'); if (b) choose(b.dataset.size); };
  add.onclick = () => {
    const { dye, size } = state.product;
    if (!size) { sizes.classList.remove('nudge'); void sizes.offsetWidth; sizes.classList.add('nudge'); $('button', sizes).focus(); return; }
    put(id, dye, size); add.textContent = 'Added'; add.classList.add('done');
    setTimeout(() => { if (state.product?.id === id) { add.classList.remove('done'); choose(state.product.size, false); } }, 1500);
  };

  function tape() {
    const d = $('#tape'); $('.rule', box)?.remove(); if (!d?.open) return;
    const mine = +$('#mine').value, i = p.sizes.map((_, j) => Math.abs(cut.w + cut.dw * j - mine)).reduce((a, v, j, l) => v < l[a] ? j : a, 0);
    const w = cut.w + cut.dw * i, diff = w - mine;
    $('#mine-out').textContent = cm(mine);
    $('#verdict').textContent = Math.abs(diff) < .3 ? `Same as our ${p.sizes[i]}.` : `Closest is ${p.sizes[i]} at ${cm(w)}, ${cm(Math.abs(diff))} ${diff > 0 ? 'wider' : 'narrower'} than yours.`;
    $('#take').textContent = `Choose ${p.sizes[i]}`; $('#take').onclick = () => { choose(p.sizes[i]); say(`${p.sizes[i]} chosen`); };
    const m = man[id].front, shown = p.sizes.indexOf(state.product.size), real = cut.w + cut.dw * (shown < 0 ? 1 : shown);
    const r = document.createElement('i'); r.className = 'rule'; r.dataset.cm = cm(mine);
    const body = cut.at === 'Waist' ? (m.b[2] - m.b[0]) * ({ chinos: .815, jeans: .81, joggers: .75, shorts: .70, boxers: .825 }[id]) : (cut.w + cut.dw) / 100 / m.w;
    r.style.width = body * mine / real * 100 + '%';
    r.style.left = (m.b[0] + m.b[2]) / 2 * 100 + '%';
    r.style.top = (cut.at === 'Waist' ? m.b[1] + .05 * (m.b[3] - m.b[1]) + (id === 'boxers' ? .03 : 0) : m.b[1] + LINE[id] * (m.b[3] - m.b[1])) * 100 + '%';
    $('.shot .wrap', box).append(r);
  }
  const wrap = document.createElement('div'); wrap.className = 'wrap'; front.replaceWith(wrap); wrap.append(front); wrap.style.aspectRatio = man[id].front.a; wrap.style.setProperty('--a', man[id].front.a);
  if (cut) { $('#mine').oninput = tape; $('#tape').ontoggle = () => { if ($('#tape')?.open) track.scrollTo({ left: 0 }); tape(); }; }

  let mates = [];
  function pairs() {
    const ds = DYES[state.product.dye].with, ul = $('#pair'), ids = PAIR[p.category].filter(x => x !== id && by(x)).slice(0, 3);
    if (mates.length) return mates.forEach((k, i) => { recolour(k, ds[i], { delay: 200 + i * 120 }); k.link.href = `#/${k.id}/${ds[i]}`; });
    ids.forEach((x, i) => {
      const q = by(x), li = document.createElement('li'), m = man[x].front;
      li.innerHTML = `<a href="#/${x}/${ds[i]}"><span class="spot"></span><span class="name">${esc(q.name)}</span><span class="price">${kd(q.price)}</span></a>`;
      const k = cloth(x, 'front', ds[i]), f = Math.min(1, (Math.max(m.w / .97, m.h) / 1.12) ** .5);
      Object.assign(k.c.style, m.w / m.h > .97 ? { width: f * 100 + '%' } : { height: f * 100 + '%' });
      k.link = $('a', li); $('.spot', li).append(k.c); ul.append(li); k.load(); mates.push(k); views.push(k);
    });
  }
  pairs(); choose(state.product.size, false);
}

/* ---------- moving between pages ---------- */
let here = null, homeY = 0;
history.scrollRestoration = 'manual';
const open = (id, dye) => { location.hash = `#/${id}/${dye}`; };
function route() {
  if (location.hash === here) return;
  const [, id, dye] = location.hash.split('/'), was = here; here = location.hash;
  const show = () => {
    const onP = by(id);
    if (onP) {
      if (!$('#home').hidden) homeY = scrollY;
      const t = tiles.find(k => k.id === id); if (t) t.c.style.viewTransitionName = '';
      $('#home').hidden = true; $('#product').hidden = false; product(id, DYES[dye] ? dye : 'white'); scrollTo(0, 0);
    } else {
      const last = state.product; state.product = null; views.forEach(v => v.free()); views = [];
      $('#product').hidden = true; $('#product').innerHTML = ''; $('#home').hidden = false; document.title = 'basics. Men’s clothing in eight colours';
      layoutHero(); tiles.forEach(t => t.draw()); scrollTo(0, homeY); ground();
      if (last) { const t = tiles.find(k => k.id === last.id); if (t && t.visible !== false) { t.c.style.viewTransitionName = 'garment'; setTimeout(() => t.c.style.viewTransitionName = '', 700); } }
    }
  };
  if (was !== null && document.startViewTransition && !calm.matches) {
    const t = tiles.find(k => k.id === id); if (t && !$('#home').hidden && state.place === 'wardrobe') t.c.style.viewTransitionName = 'garment';
    const vt = document.startViewTransition(show); vt.ready.catch(() => {}); vt.finished.catch(() => {});
  } else show();
}
addEventListener('hashchange', route);
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (!g) return;
  if (state.product) { homeY = 0; location.hash = '#/'; setTimeout(() => $('#wardrobe').scrollIntoView({ behavior: 'auto' }), 80); }
  else $('#wardrobe').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
});
$('.mark').onclick = () => { homeY = 0; if (!state.product) scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); };

/* ---------- bag and checkout ---------- */
const count = () => state.bag.reduce((n, l) => n + l.qty, 0), total = () => state.bag.reduce((n, l) => n + l.qty * (by(l.id)?.price || 0), 0);
function save() { store.set('bag', state.bag); const c = $('#bag-count'), n = count(); if (c.textContent !== String(n)) { c.textContent = n; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } }
function put(id, dye, size) {
  const l = state.bag.find(l => l.id === id && l.dye === dye && l.size === size);
  if (l) l.qty = Math.min(20, l.qty + 1); else state.bag.push({ id, dye, size, qty: 1 });
  save(); say(`${by(id).name} in ${DYES[dye].name.toLowerCase()}, ${size}, added to bag`);
}
let bagCloths = [];
const form = store.get('details', {});
function bag(step = 'bag', note = '') {
  const b = $('#bag-body'); bagCloths.forEach(k => k.free()); bagCloths = [];
  state.bag = state.bag.filter(l => by(l.id) && DYES[l.dye] && by(l.id).sizes.includes(l.size));
  const top = (t, back) => `<div class="dhead"><h2 id="bag-title">${t}</h2><button type="button" class="link" data-x="${back ? 'back' : 'close'}">${back ? 'Back to bag' : 'Close'}</button></div>`;
  if (step === 'done') {
    b.innerHTML = `${top('Order placed')}<div class="done-msg"><p class="num">${esc(note.number)}</p><p>That’s your order number. We’ll call ${esc(note.phone)} to confirm, then you pay ${kd(note.total)} when it arrives.</p><button type="button" class="solid" data-x="close">Keep looking</button></div>`;
  } else if (!state.bag.length) {
    b.innerHTML = `${top('Bag')}<div class="empty"><p>Nothing in here yet. Start with a tee.</p><button type="button" class="solid" data-x="tee">See the crew tee</button></div>`;
  } else if (step === 'bag') {
    b.innerHTML = `${top('Bag')}<ul class="lines">${state.bag.map((l, i) => { const p = by(l.id); return `<li data-i="${i}"><a class="thumb" href="#/${l.id}/${l.dye}" style="background:${DYES[l.dye].ground}" aria-label="${esc(p.name)}"></a><div><p class="n">${esc(p.name)}</p><p>${DYES[l.dye].name}, ${esc(l.size)}</p><div class="qty"><button type="button" data-q="-1" aria-label="${l.qty > 1 ? 'One fewer' : 'Remove'}">−</button><span>${l.qty}</span><button type="button" data-q="1" aria-label="One more">+</button></div></div><p class="sum">${kd(p.price * l.qty)}</p></li>`; }).join('')}</ul>
      <div class="end"><p class="tot"><span>Total</span><b>${kd(total())}</b></p><button type="button" class="solid" data-x="checkout">Check out</button></div>`;
    $$('.thumb', b).forEach((el, i) => { const l = state.bag[i], k = cloth(l.id, 'front', l.dye), m = man[l.id].front; Object.assign(k.c.style, m.a > .8 ? { width: '92%' } : { height: '92%' }); el.append(k.c); k.load(); bagCloths.push(k); });
  } else {
    const f = (n, lab, attrs = '') => `<label>${lab}<input name="${n}" value="${esc(form[n] || '')}" ${attrs}></label>`;
    b.innerHTML = `${top('Delivery', true)}<form id="order" novalidate>
      ${f('customer', 'Name', 'autocomplete="name" maxlength="80" required')}
      ${f('phone', 'Mobile number', 'type="tel" inputmode="tel" autocomplete="tel-national" placeholder="8 digits" maxlength="16" required')}
      ${f('area', 'Area', 'autocomplete="address-level2" placeholder="Salmiya" maxlength="60" required')}
      ${f('address', 'Block, street and house', 'autocomplete="street-address" maxlength="200" required')}
      <label>Anything the driver should know (optional)<textarea name="notes" rows="2" maxlength="300">${esc(form.notes || '')}</textarea></label>
      <p class="err" role="alert" id="err"></p>
      <div class="end"><p class="tot"><span>Pay on delivery</span><b>${kd(total())}</b></p><button class="solid" id="place">Place order</button></div></form>`;
    $('#order').onsubmit = placeOrder;
    $('#order').oninput = e => { form[e.target.name] = e.target.value; store.set('details', form); e.target.removeAttribute('aria-invalid'); $('#err').textContent = ''; };
  }
}
const WHY = {
  bad_phone: ['phone', 'Enter a Kuwaiti mobile number with 8 digits.'], bad_details: ['address', 'Check your name, area and address, then try again.'],
  bad_items: [null, 'Something in your bag is no longer sold in that size or colour. Go back to the bag and change it.'],
  too_many_orders: [null, 'Too many orders from this number in the last hour. Try again later.'],
};
async function placeOrder(e) {
  e.preventDefault();
  const el = e.target, v = Object.fromEntries(new FormData(el)), err = (n, t) => { const m = $('#err'); m.textContent = t; if (n) { el[n].after(m); el[n].setAttribute('aria-invalid', 'true'); el[n].focus(); } else $('.end', el).before(m); m.scrollIntoView({ block: 'nearest' }); };
  const ph = v.phone.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '').replace(/^(00)?965(?=\d{8}$)/, '');
  if (v.customer.trim().length < 2) return err('customer', 'Enter your name.');
  if (!/^[24569]\d{7}$/.test(ph)) return err(...WHY.bad_phone);
  if (v.area.trim().length < 2) return err('area', 'Enter your area.');
  if (v.address.trim().length < 3) return err('address', 'Enter your block, street and house number.');
  const go = $('#place'); go.disabled = true; go.textContent = 'Placing order'; $('#err').textContent = '';
  try {
    const r = await fetch(`${API}/rpc/basics_place_order`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_customer: v.customer, p_phone: ph, p_area: v.area, p_address: v.address, p_notes: v.notes, p_items: state.bag.map(l => ({ product: l.id, colour: l.dye, size: l.size, qty: l.qty })) }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const w = WHY[j.message]; throw w ? Object.assign(new Error(), { w }) : new Error(); }
    state.bag = []; save(); bag('done', { ...j, phone: ph });
  } catch (x) {
    go.disabled = false; go.textContent = 'Place order';
    err(...(x.w || [null, 'The order didn’t go through. Check your connection and try again. Your bag is saved.']));
  }
}
const dlg = $('#bag');
$('#open-bag').onclick = () => { bag(); dlg.showModal(); };
$('#bag-body').onclick = e => {
  const x = e.target.closest('[data-x]')?.dataset.x, q = e.target.closest('[data-q]');
  if (x === 'close') dlg.close(); else if (x === 'back') bag(); else if (x === 'checkout') { bag('form'); $('#bag-body input').focus({ preventScroll: true }); } else if (x === 'tee') { dlg.close(); open('tee', 'white'); }
  if (q) { const i = +q.closest('li').dataset.i, l = state.bag[i]; l.qty = Math.min(20, l.qty + +q.dataset.q); if (l.qty < 1) state.bag.splice(i, 1); save(); bag(); $(`#bag-body li[data-i="${i}"] [data-q="${q.dataset.q}"]`)?.focus(); }
  if (e.target.closest('a.thumb')) dlg.close();
};
for (const d of $$('dialog')) d.addEventListener('click', e => { if (e.target === d) d.close(); });

/* sizes for a whole outfit, asked once */
$('#add-outfit').onclick = () => {
  const ps = ['top', 'bottom'].map(k => [current(k), state[k].dye]);
  const add = () => { ps.forEach(([p, d]) => put(p.id, d, sizeOf(p))); const b = $('#add-outfit'); b.textContent = 'Added'; b.classList.add('done'); setTimeout(() => { b.classList.remove('done'); outfit(); }, 1500); };
  if (ps.every(([p]) => sizeOf(p))) return add();
  const body = $('#sizes-body'), need = ps.map(([p]) => p).filter((p, i, a) => a.findIndex(q => kind(q) === kind(p)) === i);
  const draw = () => {
    body.innerHTML = `<div class="dhead"><h2 id="sizes-title">Your sizes</h2><button type="button" class="link" data-x>Close</button></div><p class="hint">We’ll remember these on this device.</p>${need.map(p =>
      `<div class="field"><p class="lab">${kind(p) === 'waist' ? 'Waist' : 'Size'}</p><div class="sizes" data-k="${kind(p)}">${p.sizes.map((s, i) => `<button type="button" data-size="${s}" style="--w:${stretch(i)}%" aria-pressed="${state.sizes[kind(p)] === s}">${s}</button>`).join('')}</div></div>`).join('')}<button type="button" class="solid" ${need.every(sizeOf) ? '' : 'disabled'}>Add outfit to bag</button>`;
  };
  draw(); $('#sizes').showModal();
  body.onclick = e => {
    if (e.target.closest('[data-x]')) return $('#sizes').close();
    const s = e.target.closest('[data-size]');
    if (s) { state.sizes[s.parentElement.dataset.k] = s.dataset.size; store.set('sizes', state.sizes); draw(); $(`[data-k="${s.parentElement.dataset.k}"] [aria-pressed=true]`, body)?.focus(); }
    else if (e.target.closest('.solid')) { $('#sizes').close(); add(); }
  };
};

/* ---------- start ---------- */
for (const k of ['top', 'bottom']) {
  rails[k] = new Rail(k, k === 'top' ? TOPS : BOTTOMS);
  dots($(`#${k}-dyes`), state[k].dye, d => { state[k].dye = d; rails[k].dye(d, { at: k === 'top' ? [.5, .3] : [.5, .1] }); ground(); outfit(); }, k === 'top' ? 'Top' : 'Bottoms');
}
$$('.step').forEach(b => b.onclick = () => rails[b.dataset.rail].go(+b.dataset.by));
dots($('#all-dyes'), null, dyeAll, 'Everything');
wardrobe(); save(); layoutHero(); outfit(); ground(); route();
rails.top.settled(); rails.bottom.settled();
new ResizeObserver(() => layoutHero()).observe($('#floor'));
new IntersectionObserver(([e]) => { if (state.product) return; state.place = e.isIntersecting || e.boundingClientRect.top < 0 ? 'wardrobe' : 'hero'; ground(); }, { rootMargin: '-45% 0px -45% 0px' }).observe($('#wardrobe'));
document.documentElement.classList.add('ready');

// live names, prices and sizes
fetch(`${API}/basics_products?select=id,name,category,price,fabric,about,sizes,colours&order=sort`, { headers: { apikey: KEY } })
  .then(r => r.ok ? r.json() : Promise.reject()).then(rows => {
    const next = rows.filter(r => man[r.id]?.front).map(r => ({ ...r, price: +r.price })); if (!next.length) return;
    const same = JSON.stringify(next.map(({ id, name, price }) => [id, name, price])) === JSON.stringify(products.map(({ id, name, price }) => [id, name, price]));
    products = next; if (same) return;
    for (const r of Object.values(rails)) if (r.ids.some(i => !by(i))) return location.reload();
    wardrobe(); outfit();
  }).catch(() => { /* the built-in list is already on screen */ });
