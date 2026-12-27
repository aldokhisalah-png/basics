import { Cloth } from './engine.js?v=3';
import { API, KEY, DYES, CATS, ORDER, PRODUCTS } from './data.js?v=3';
import { t, ar, lang, setLang, localise, localiseShared, localisePage } from './i18n.js?v=3';

localiseShared(CATS, DYES);
localisePage();

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const kd = n => `${Number(n).toFixed(3)} ${t('KD')}`;
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('basics.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('basics.' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const say = t => { $('#say').textContent = ''; setTimeout(() => $('#say').textContent = t, 30); };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const G = { men: t('Men'), women: t('Women') };
const low = s => ar ? s : s.toLowerCase();
const inColour = (p, dye) => t('{name} in {colour}', { name: p.name, colour: low(DYES[dye].name) });

const man = await (await fetch('g/manifest.json')).json();
let products = PRODUCTS.filter(p => man[p.id]?.front).map(localise);
let index = new Map(products.map(p => [p.id, p]));
const by = id => index.get(id);
const inGender = (p, g) => p.gender === g || p.gender === 'unisex';
const catsOf = g => ORDER[g].filter(c => products.some(p => p.cat === c && inGender(p, g)));
const itemsOf = (g, c) => products.filter(p => p.cat === c && inGender(p, g));

const state = {
  bag: store.get('bag', []), sizes: store.get('sizes', {}), dyes: {}, gender: store.get('gender', 'men'), product: null,
  top: { i: 0, dye: null }, bottom: { i: 0, dye: null }, outfit: null,
};
const dyeOf = id => state.dyes[id] || by(id).start;
const setGender = g => { state.gender = g; store.set('gender', g); };

/* ---------- garments ---------- */
const look = (p, dye) => ({
  trim: p.id === 'boxers' && ['white', 'sky', 'sand', 'grey'].includes(dye) ? '#1b1c1e' : p.trim || '#ebe8df',
  wash: p.wash || 0, sheen: p.sheen || 0,
});
const heather = (p, dye) => p.fuzzy ? DYES[dye].heather || 0 : 0;
const label = (p, dye, view) => `${inColour(p, dye)}, ${t({ front: 'front', back: 'back', close: 'close up' }[view])}`;
function cloth(id, view, dye, opt = {}) {
  const p = by(id), c = document.createElement('canvas');
  c.className = 'cloth'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', label(p, dye, view));
  c.style.aspectRatio = man[id][view].a; c.style.setProperty('--a', man[id][view].a);
  const k = new Cloth(c, `g/${id}-${view}`, DYES[dye].hex, look(p, dye), opt);
  k.heather = heather(p, dye); k.id = id; k.view = view; k.colour = dye;
  if (view !== 'front') k.noSmall = true;
  return k;
}
function recolour(k, dye, opt = {}) {
  const p = by(k.id);
  k.colour = dye; k.look = look(p, dye);
  k.dye(DYES[dye].hex, { heather: heather(p, dye), ...opt });
  k.c.setAttribute('aria-label', label(p, dye, k.view));
}
function dots(el, colours, current, pick, name) {
  el.innerHTML = colours.map(k =>
    `<button type="button" class="dot" data-dye="${k}" style="--d:${DYES[k].hex}" aria-pressed="${k === current}" aria-label="${name ? esc(name) + ', ' : ''}${DYES[k].name}"></button>`).join('');
  el.onclick = e => { const b = e.target.closest('.dot'); if (b) { mark(el, b.dataset.dye); pick(b.dataset.dye); } };
}
const mark = (el, dye) => $$('.dot', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.dye === dye));
const fitSpot = (k, id) => {          // wide things fill the width, tall things the height, small things stay small
  const m = man[id].front, big = Math.max(m.w / .97, m.h), f = Math.min(1, (big / 1.12) ** .5);
  Object.assign(k.c.style, m.w / m.h > .97 ? { width: f * 100 + '%' } : { height: f * 100 + '%' });
};

/* garments on the page are only downloaded and drawn when they are near the screen */
const seen = new IntersectionObserver(es => es.forEach(e => {
  const t = e.target._cloth; if (!t || t.dead) return; t.visible = e.isIntersecting;
  if (e.isIntersecting) { if (!t.asked) { t.asked = true; t.load(); } else t.draw(); }
}), { rootMargin: '400px' });
const pageCloths = [];
function lazy(k, spot) { fitSpot(k, k.id); spot.append(k.c); k.c._cloth = k; pageCloths.push(k); seen.observe(k.c); }
function clearPage() { pageCloths.splice(0).forEach(k => { seen.unobserve(k.c); k.free(); }); }

/* a product card: picture, name, price and its colours, all changeable without leaving the page */
function card(p) {
  const li = document.createElement('li'), dye = dyeOf(p.id);
  li.className = 'card';
  li.innerHTML = `<a href="#/p/${p.id}/${dye}"><span class="spot"></span><span class="name">${esc(p.name)}</span><span class="price">${kd(p.price)}</span></a><div class="dyes"></div>`;
  const k = cloth(p.id, 'front', dye), a = $('a', li);
  lazy(k, $('.spot', li));
  dots($('.dyes', li), p.colours, dye, d => {
    state.dyes[p.id] = d; recolour(k, d, { at: [.5, .2] }); a.href = `#/p/${p.id}/${d}`; say(inColour(p, d));
  }, p.name);
  return li;
}

/* ---------- men and women ---------- */
function shop(g, cat) {
  const cats = catsOf(g); if (!cats.includes(cat)) cat = null;
  clearPage(); setGender(g);
  $('#shop-title').textContent = G[g];
  $('#tabs').innerHTML = [null, ...cats].map(c => `<a href="#/${g}${c ? '/' + c : ''}" aria-current="${c === cat}">${c ? CATS[c] : t('Everything')}</a>`).join('');
  const box = $('#sections'); box.innerHTML = '';
  let n = 0;
  (cat ? [cat] : cats).forEach(c => {
    const list = itemsOf(g, c); n += list.length;
    const s = document.createElement('section'); s.className = 'group';
    s.innerHTML = `<h2>${CATS[c]}</h2><ul class="grid"></ul>`;
    list.forEach(p => $('ul', s).append(card(p)));
    box.append(s);
  });
  // Arabic counts two, and three to ten, differently from larger numbers
  $('#shop-count').textContent = n === 1 ? t('1 piece') : ar && n === 2 ? 'قطعتان' : ar && n % 100 >= 3 && n % 100 <= 10 ? `${n} قطع` : t('{n} pieces', { n });
  const on = $('#tabs [aria-current=true]'), bar = $('#tabs');
  bar.scrollBy({ left: on.getBoundingClientRect().left + on.offsetWidth / 2 - bar.getBoundingClientRect().left - bar.clientWidth / 2 });
}

/* ---------- outfit: two rails of clothes on one floor ---------- */
const TOPS = ['tees', 'shirts', 'knitwear', 'hoodies', 'sweatshirts', 'halfzips', 'leather', 'jackets', 'overshirts', 'polos', 'longsleeves', 'tanks'];
const BOTTOMS = ['jeans', 'trousers', 'joggers', 'shorts', 'skirts', 'leggings'];
const rails = {};
class Rail {
  constructor(key) { this.key = key; this.el = $(`#rail-${key}`); this.ids = []; this.items = []; this.pos = this.goal = 0; this.v = 0; this.drag(); }
  fill(ids, at) {
    cancelAnimationFrame(this.raf); this.raf = 0; this.items.forEach(k => k.free()); this.el.innerHTML = '';
    this.ids = ids; this.pos = this.goal = at; this.v = 0; this.told = false; state[this.key].i = at;
    this.items = ids.map(id => { const k = cloth(id, 'front', state[this.key].dye || dyeOf(id)); this.el.append(k.c); k.c.draggable = false; k.c.style.visibility = 'hidden'; return k; });
  }
  layout(scale, waist, gap) {
    this.gap = gap; this.scale = scale; this.waist = waist;
    this.items.forEach(k => {
      const m = man[k.id].front, room = 6, drop = .075 * scale;
      let f = 1, y;
      if (this.key === 'top') {            // tops hang from their hem; tall ones slide down a little, then shrink to fit
        const tall = (m.b[3] - m.b[1]) * m.h * scale, hem = waist + .085 * scale, over = tall + room - hem;
        const low = Math.max(0, Math.min(drop, over)); f = Math.min(1, (hem + low - room) / tall);
        y = hem + low - m.b[3] * m.h * scale * f;
      } else {
        const tall = (m.b[3] - m.b[1]) * m.h * scale, space = this.floor - waist - 4;
        f = Math.min(1, space / tall); y = waist - m.b[1] * m.h * scale * f;
      }
      const w = m.w * scale * f, h = m.h * scale * f;
      Object.assign(k.c.style, { width: w + 'px', height: h + 'px' });
      k.x0 = -(m.b[0] + m.b[2]) / 2 * w; k.y0 = y;
      k.draw();
    });
    this.place();
  }
  place() {
    const n = this.items.length; if (!n || !this.gap) return;
    const at = Math.round(this.pos);
    this.items.forEach((k, i) => {
      let d = ((i - this.pos) % n + n) % n; if (d > n / 2) d -= n;
      const see = Math.abs(d) < 1.35;
      k.visible = see; k.c.style.visibility = see ? 'visible' : 'hidden';
      if (see) {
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
  settled() { this.items[state[this.key].i]?.upgrade(); }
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
      if (!moved) { if (e.type === 'pointerup' && Math.abs(e.clientX - box.getBoundingClientRect().left - box.clientWidth / 2) < this.gap * .42) { const p = this.ids[state[this.key].i]; open(p, state[this.key].dye || dyeOf(p)); } return; }
      this.held = false; const flick = -this.vx * 190 / this.gap;
      this.goal = Math.round(this.pos + Math.max(-1, Math.min(1, flick)));
      this.v = -this.vx * 1000 / this.gap; this.run();
    };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  dye(d, opt) { this.items.forEach((k, i) => { if (by(k.id).colours.includes(d)) recolour(k, d, i === state[this.key].i ? opt : { now: !k.visible, ...opt }); }); }
}
function layoutOutfit() {
  const f = $('#floor'), W = f.clientWidth, H = f.clientHeight; if (!W || !H || !rails.top) return;
  const wide = innerWidth >= 900, scale = Math.min(H / 1.775, W / (wide ? 1.12 : .98)), used = 1.775 * scale;
  const waist = (H - used) / 2 + .685 * scale;
  rails.bottom.floor = H;
  for (const k of ['top', 'bottom']) { rails[k].split = waist + .06 * scale; rails[k].fade = wide ? .8 : .45; }
  const gap = Math.max(W * (wide ? .92 : .98), scale * 1.16);
  rails.top.layout(scale, waist, gap); rails.bottom.layout(scale, waist, wide ? gap : W * .8);
  f.style.setProperty('--top-y', waist - .3 * scale + 'px'); f.style.setProperty('--bottom-y', waist + .5 * scale + 'px');
}
const current = k => by(rails[k]?.ids[state[k].i]);
const railDye = k => { const p = current(k); return state[k].dye && p.colours.includes(state[k].dye) ? state[k].dye : dyeOf(p.id); };
let dotsFor = {};
function outfit() {
  if (!rails.top?.items.length || !rails.bottom?.items.length) return;
  let sum = 0;
  for (const k of ['top', 'bottom']) {
    const p = current(k); if (!p) return;
    const a = $(`#${k}-name`), dye = railDye(k); sum += p.price;
    a.innerHTML = `<b>${esc(p.name)}</b> <span>${kd(p.price)}</span>`; a.href = `#/p/${p.id}/${dye}`;
    $(`#${k}-cat`).value = p.cat;
    const key = p.colours.join();
    if (dotsFor[k] !== key) {
      dotsFor[k] = key;
      dots($(`#${k}-dyes`), p.colours, dye, d => { state[k].dye = d; rails[k].dye(d, { at: k === 'top' ? [.5, .3] : [.5, .1] }); outfit(); }, t(k === 'top' ? 'Top' : 'Bottoms'));
    } else mark($(`#${k}-dyes`), dye);
  }
  $('#add-outfit').textContent = t('Add outfit, {price}', { price: kd(sum) });
}
const START = { men: { top: ['tees', 'white'], bottom: ['jeans', 'navy'] }, women: { top: ['knitwear', 'white'], bottom: ['jeans', 'sky'] } };
function outfitPage() {
  const g = state.gender;
  $$('[data-og]').forEach(b => b.setAttribute('aria-pressed', b.dataset.og === g));
  if (!rails.top) { rails.top = new Rail('top'); rails.bottom = new Rail('bottom'); new ResizeObserver(() => layoutOutfit()).observe($('#floor')); }
  if (state.outfit !== g) {
    state.outfit = g; dotsFor = {};
    for (const [k, order] of [['top', TOPS], ['bottom', BOTTOMS]]) {
      const cats = order.filter(c => itemsOf(g, c).length), ids = cats.flatMap(c => itemsOf(g, c).map(p => p.id));
      const [first, dye] = START[g][k];
      state[k].dye = null; state.dyes[itemsOf(g, first)[0]?.id] ??= dye;
      $(`#${k}-cat`).innerHTML = cats.map(c => `<option value="${c}">${CATS[c]}</option>`).join('');
      $(`#${k}-cat`).onchange = e => { const r = rails[k], at = r.ids.findIndex(id => by(id).cat === e.target.value); state[k].dye = null; r.pos = r.goal = at; r.v = 0; r.told = false; r.place(); r.settled(); };
      rails[k].fill(ids, Math.max(0, ids.findIndex(id => by(id).cat === first)));
    }
  }
  requestAnimationFrame(() => { layoutOutfit(); outfit(); rails.top.settled(); rails.bottom.settled(); });
}
$('#outfit-page .seg').onclick = e => { const b = e.target.closest('[data-og]'); if (b) { setGender(b.dataset.og); outfitPage(); } };
$$('.step').forEach(b => b.onclick = () => { state[b.dataset.rail].dye = state[b.dataset.rail].dye; rails[b.dataset.rail].go(+b.dataset.by); });

/* ---------- product ---------- */
const letters = s => ['XS', 'S', 'M', 'L', 'XL', 'XXL'].includes(s);
const kind = p => p.sizes.length === 1 ? 'one' : p.cat === 'socks' ? 'feet' : letters(p.sizes[0]) ? (p.gender === 'women' ? 'w-abc' : 'abc') : (p.gender === 'women' ? 'w-waist' : 'waist');
const stretch = (i, n = 5) => (n > 3 ? [75, 86, 98, 111, 125] : [86, 100, 114])[i] ?? 100;
const sizeOf = p => p.sizes.length === 1 ? p.sizes[0] : p.sizes.includes(state.sizes[kind(p)]) ? state.sizes[kind(p)] : null;
const cm = n => `${Number(n.toFixed(1))} ${t('cm')}`;
let views = [];
const WEAR = {                       // what goes with what
  tees: ['jeans', 'jackets', 'hats'], longsleeves: ['jeans', 'overshirts', 'leather'], tanks: ['joggers', 'leggings', 'hoodies'], polos: ['trousers', 'knitwear', 'socks'],
  shirts: ['trousers', 'jeans', 'knitwear'], sweatshirts: ['joggers', 'jeans', 'hats'], hoodies: ['joggers', 'jeans', 'leather'], halfzips: ['jeans', 'trousers', 'hats'],
  knitwear: ['jeans', 'trousers', 'skirts'], overshirts: ['tees', 'jeans', 'trousers'], leather: ['tees', 'jeans', 'knitwear'], jackets: ['hoodies', 'jeans', 'tees'],
  dresses: ['leather', 'jackets', 'socks'], skirts: ['knitwear', 'tees', 'leather'], jeans: ['tees', 'knitwear', 'leather'], trousers: ['shirts', 'polos', 'knitwear'],
  joggers: ['hoodies', 'tees', 'socks'], leggings: ['sweatshirts', 'tanks', 'socks'], shorts: ['tees', 'polos', 'socks'], underwear: ['tanks', 'joggers', 'socks'],
  socks: ['joggers', 'shorts', 'jeans'], hats: ['jackets', 'hoodies', 'tees'],
};

function product(id, dye) {
  const p = by(id), box = $('#product');
  views.forEach(v => v.free()); views = []; clearPage();
  if (!p.colours.includes(dye)) dye = p.start;
  const g = p.gender === 'unisex' ? state.gender : p.gender;
  state.product = { id, dye, size: sizeOf(p) }; state.dyes[id] = dye;
  document.title = `${inColour(p, dye)}, basics.`;
  const shots = ['front', 'back', 'close'].filter(v => man[id][v]), cut = p.cut, n = p.sizes.length;
  box.innerHTML = `<div class="pdp">
  <div class="look">
    <div class="track" id="track" tabindex="0" aria-label="${t('Pictures')}" dir="ltr">${shots.map(() => '<div class="shot"></div>').join('')}</div>
    <div class="views" role="group" aria-label="${t('View')}">${shots.map((v, i) => `<button type="button" data-v="${i}" aria-pressed="${!i}">${t({ front: 'Front', back: 'Back', close: 'Close up' }[v])}</button>`).join('')}</div>
  </div>
  <div class="info">
    <a class="back" href="#/${g}/${p.cat}">${t('Back to {who} {cat}', { who: ar ? (g === 'men' ? 'الرجال' : 'النساء') : G[g].toLowerCase() + '’s', cat: low(CATS[p.cat]) })}</a>
    <div class="head"><h1>${esc(p.name)}</h1><p class="cost">${kd(p.price)}</p></div>
    <p class="about">${esc(p.about)}</p>
    <div class="field"><p class="lab">${t('Colour')} <b id="dye-name">${DYES[dye].name}</b></p><div class="dyes big wrapdyes" id="p-dyes"></div></div>
    <div class="field"><p class="lab">${t('Size')}</p><div class="sizes" id="p-sizes" role="group" aria-label="${t('Size')}">${p.sizes.map((s, i) =>
      `<button type="button" data-size="${esc(s)}" style="--w:${n > 1 && letters(s) ? stretch(i, n) : 100}%" aria-pressed="false">${esc(t(s))}</button>`).join('')}</div></div>
    <div class="buy"><button type="button" class="solid" id="add"></button></div>
    ${cut ? `<details class="tape" id="tape"><summary>${t('Compare with one you own')}</summary>
      <p>${t('Lay yours flat and measure straight across the {at}. The tape on the picture shows the difference.', { at: low(t(cut.at)) })}</p>
      <label for="mine">${t('Yours measures')} <output id="mine-out"></output></label>
      <input type="range" id="mine" min="${Math.floor(cut.w - 5)}" max="${Math.ceil(cut.w + cut.dw * 4 + 5)}" step="0.5" value="${cut.w + cut.dw}">
      <p id="verdict"></p><button type="button" class="line" id="take"></button></details>
    <details><summary>${t('Measurements')}</summary><table><thead><tr><th scope="col">${t('Size')}</th><th scope="col">${t('{at}, flat', { at: t(cut.at) })}</th><th scope="col">${t('Length')}</th></tr></thead><tbody>${p.sizes.map((s, i) =>
      `<tr><th scope="row">${esc(t(s))}</th><td>${cm(cut.w + cut.dw * i)}</td><td>${cm(cut.l + cut.dl * i)}</td></tr>`).join('')}</tbody></table></details>` : ''}
    <details><summary>${t('Fabric and delivery')}</summary><p>${esc(p.fabric)}. ${t('Pay when it arrives. We call to confirm before it leaves.')}</p></details>
  </div></div>
  <section class="pair" aria-labelledby="pair-t"><h2 id="pair-t">${t('Wear it with')}</h2><ul class="grid" id="pair"></ul></section>`;

  shots.forEach((v, i) => {
    const s = $$('.shot', box)[i]; s.classList.add(v);
    const k = cloth(id, v, dye, { big: true }); s.append(k.c); views.push(k);
    if (v === 'front') k.load(); else setTimeout(() => !k.dead && k.load(), 350);
  });
  const front = views[0].c;
  const fit = () => {                                    // the garment grows and shrinks with the size you pick
    const i = Math.max(0, p.sizes.indexOf(state.product?.size)), r = cut ? (cut.w + cut.dw * (state.product?.size ? i : 1)) / (cut.w + cut.dw * 4) : 1;
    $('.look', box).style.setProperty('--fit', (.35 + .65 * r).toFixed(4)); tape();
  };
  dots($('#p-dyes'), p.colours, dye, d => {
    state.product.dye = state.dyes[id] = d; $('#dye-name').textContent = DYES[d].name;
    views.forEach(k => recolour(k, d, { at: k.view === 'close' ? [.5, .4] : [.5, .35] }));
    history.replaceState(null, '', `#/p/${id}/${d}`); here = location.hash; document.title = `${inColour(p, d)}, basics.`;
  });
  const track = $('#track'), tabs = $$('.views button', box);
  track.addEventListener('scroll', () => { const i = Math.round(track.scrollLeft / track.clientWidth); tabs.forEach((b, j) => b.setAttribute('aria-pressed', i === j)); }, { passive: true });
  tabs.forEach((b, i) => b.onclick = () => track.scrollTo({ left: i * track.clientWidth, behavior: calm.matches ? 'auto' : 'smooth' }));

  const sizes = $('#p-sizes'), add = $('#add');
  const choose = (s, keep = true) => {
    state.product.size = s; $$('button', sizes).forEach(b => b.setAttribute('aria-pressed', b.dataset.size === s));
    if (keep && s) { state.sizes[kind(p)] = s; store.set('sizes', state.sizes); }
    add.textContent = s ? t('Add to bag, {price}', { price: kd(p.price) }) : t('Choose a size'); fit();
  };
  sizes.onclick = e => { const b = e.target.closest('button'); if (b) choose(b.dataset.size); };
  add.onclick = () => {
    const { dye, size } = state.product;
    if (!size) { sizes.classList.remove('nudge'); void sizes.offsetWidth; sizes.classList.add('nudge'); $('button', sizes).focus(); return; }
    put(id, dye, size); add.textContent = t('Added'); add.classList.add('done');
    setTimeout(() => { if (state.product?.id === id) { add.classList.remove('done'); choose(state.product.size, false); } }, 1500);
  };

  function tape() {
    const d = $('#tape'); $('.rule', box)?.remove(); if (!d?.open) return;
    const mine = +$('#mine').value, i = p.sizes.map((_, j) => Math.abs(cut.w + cut.dw * j - mine)).reduce((a, v, j, l) => v < l[a] ? j : a, 0);
    const w = cut.w + cut.dw * i, diff = w - mine;
    $('#mine-out').textContent = cm(mine);
    $('#verdict').textContent = Math.abs(diff) < .3 ? t('Same as our {size}.', { size: p.sizes[i] }) : t(diff > 0 ? 'Closest is {size} at {w}, {d} wider than yours.' : 'Closest is {size} at {w}, {d} narrower than yours.', { size: p.sizes[i], w: cm(w), d: cm(Math.abs(diff)) });
    $('#take').textContent = t('Choose {size}', { size: p.sizes[i] }); $('#take').onclick = () => { choose(p.sizes[i]); say(t('{size} chosen', { size: p.sizes[i] })); };
    const m = man[id].front, shown = p.sizes.indexOf(state.product.size), real = cut.w + cut.dw * (shown < 0 ? 1 : shown);
    const r = document.createElement('i'); r.className = 'rule'; r.dataset.cm = cm(mine);
    r.style.width = p.bw / m.w * mine / real * 100 + '%';
    r.style.left = (m.b[0] + m.b[2]) / 2 * 100 + '%';
    r.style.top = (m.b[1] + p.cy / m.h) * 100 + '%';
    $('.shot .wrap', box).append(r);
  }
  const wrap = document.createElement('div'); wrap.className = 'wrap'; front.replaceWith(wrap); wrap.append(front); wrap.style.aspectRatio = man[id].front.a; wrap.style.setProperty('--a', man[id].front.a);
  if (cut) { $('#mine').oninput = tape; $('#tape').ontoggle = () => { if ($('#tape')?.open) track.scrollTo({ left: 0 }); tape(); }; }

  const mates = WEAR[p.cat].map((c, i) => { const l = itemsOf(g, c); return l[i % Math.max(1, l.length)]; }).filter(Boolean);
  for (const c of catsOf(g)) { if (mates.length >= 3) break; const q = itemsOf(g, c)[0]; if (c !== p.cat && !mates.includes(q)) mates.push(q); }
  mates.slice(0, 3).forEach(q => $('#pair').append(card(q)));
  choose(state.product.size, false);
}

/* ---------- moving between pages ---------- */
let here = null, rackMod = null;
const scrolls = {};
history.scrollRestoration = 'manual';
const open = (id, dye) => { location.hash = `#/p/${id}/${dye}`; };
const PAGES = { home: '#home', shop: '#shop', outfit: '#outfit-page', product: '#product', store: '#store' };
function parse() {
  const s = location.hash.split('/').slice(1);
  if (s[0] === 'p' && by(s[1])) return { page: 'product', id: s[1], dye: s[2] };
  if (by(s[0])) return { page: 'product', id: s[0], dye: s[1] };          // links from the first version of the shop
  if (s[0] === 'men' || s[0] === 'women') return { page: 'shop', g: s[0], cat: s[1] };
  if (s[0] === 'outfit' || s[0] === 'store') return { page: s[0] };
  return { page: 'home' };
}
function route() {
  if (location.hash === here) return;
  if (here !== null) scrolls[here] = scrollY;
  const was = here; here = location.hash;
  const r = parse();
  for (const [k, sel] of Object.entries(PAGES)) $(sel).hidden = k !== r.page;
  document.body.classList.toggle('home-on', r.page === 'home');
  if (r.page !== 'product') { views.forEach(v => v.free()); views = []; $('#product').innerHTML = ''; state.product = null; }
  if (r.page !== 'store') rackMod?.close();
  document.body.classList.toggle('rack-on', r.page === 'store');
  if (r.page !== 'shop') $('#sections').innerHTML = '';
  const nav = r.page === 'shop' ? r.g : r.page === 'product' ? (by(r.id).gender === 'unisex' ? state.gender : by(r.id).gender) : r.page;
  $$('[data-nav]').forEach(a => a.toggleAttribute('aria-current', false));
  $(`[data-nav="${nav}"]`)?.setAttribute('aria-current', 'page');
  document.title = t('basics. Clothing for men and women');
  if (r.page === 'home') clearPage();
  else if (r.page === 'shop') { shop(r.g, r.cat); document.title = `${r.cat && CATS[r.cat] ? CATS[r.cat] + ', ' : ''}${G[r.g]}, basics.`; }
  else if (r.page === 'outfit') { clearPage(); outfitPage(); document.title = `${t('Build an outfit')}, basics.`; }
  else if (r.page === 'product') product(r.id, r.dye || dyeOf(r.id));
  else { clearPage(); document.title = `${t('The rack')}, basics.`; openStore(); }
  // going back returns you to where you were; a new page starts at the top
  const back = was !== null && r.page !== 'product' && scrolls[here] && was.startsWith('#/p/');
  scrollTo(0, back ? scrolls[here] : 0);
}
async function openStore() {
  try {
    rackMod ||= await import('./rack.js?v=3');
    if (parse().page !== 'store') return;
    rackMod.open({ el: $('#store'), by, DYES, CATS, kd, esc, catsOf, itemsOf, look, heather, dyeOf, sizeOf,
      setDye: (id, d) => state.dyes[id] = d, setSize: (p, s) => { state.sizes[kind(p)] = s; store.set('sizes', state.sizes); },
      gender: () => state.gender, setGender, put, dots, say, calm });
  } catch (e) {
    console.error(e);
    $('#store').innerHTML = `<div class="r-fail"><b>basics.</b><p>${t('The rack couldn’t open on this device. The Men and Women pages have everything.')}</p></div>`;
  }
}
addEventListener('hashchange', route);

/* ---------- bag and checkout ---------- */
const count = () => state.bag.reduce((n, l) => n + l.qty, 0), total = () => state.bag.reduce((n, l) => n + l.qty * (by(l.id)?.price || 0), 0);
function save() { store.set('bag', state.bag); const c = $('#bag-count'), n = count(); if (c.textContent !== String(n)) { c.textContent = n; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } }
function put(id, dye, size) {
  const l = state.bag.find(l => l.id === id && l.dye === dye && l.size === size);
  if (l) l.qty = Math.min(20, l.qty + 1); else state.bag.push({ id, dye, size, qty: 1 });
  save(); say(t('{line}, added to bag', { line: `${inColour(by(id), dye)}, ${t(size)}` }));
}
let bagCloths = [];
const form = store.get('details', {});
function bag(step = 'bag', note = '') {
  const b = $('#bag-body'); bagCloths.forEach(k => k.free()); bagCloths = [];
  state.bag = state.bag.filter(l => by(l.id) && DYES[l.dye] && by(l.id).sizes.includes(l.size));
  const top = (title, back) => `<div class="dhead"><h2 id="bag-title">${title}</h2><button type="button" class="link" data-x="${back ? 'back' : 'close'}">${t(back ? 'Back to bag' : 'Close')}</button></div>`;
  if (step === 'done') {
    b.innerHTML = `${top(t('Order placed'))}<div class="done-msg"><p class="num">${esc(note.number)}</p><p>${t('That’s your order number. We’ll call {phone} to confirm, then you pay {total} when it arrives.', { phone: `<bdi dir="ltr">${esc(note.phone)}</bdi>`, total: kd(note.total) })}</p><button type="button" class="solid" data-x="close">${t('Keep looking')}</button></div>`;
  } else if (!state.bag.length) {
    b.innerHTML = `${top(t('Bag'))}<div class="empty"><p>${t('Nothing in here yet. Start with a tee.')}</p><button type="button" class="solid" data-x="tee">${t('See the T-shirts')}</button></div>`;
  } else if (step === 'bag') {
    b.innerHTML = `${top(t('Bag'))}<ul class="lines">${state.bag.map((l, i) => { const p = by(l.id); return `<li data-i="${i}"><a class="thumb" href="#/p/${l.id}/${l.dye}" aria-label="${esc(p.name)}"></a><div><p class="n">${esc(p.name)}</p><p>${p.gender === 'unisex' ? '' : t(p.gender === 'women' ? 'Women’s' : 'Men’s') + (ar ? '، ' : ', ')}${DYES[l.dye].name}${ar ? '، ' : ', '}${esc(t(l.size))}</p><div class="qty"><button type="button" data-q="-1" aria-label="${t(l.qty > 1 ? 'One fewer' : 'Remove')}">−</button><span>${l.qty}</span><button type="button" data-q="1" aria-label="${t('One more')}">+</button></div></div><p class="sum">${kd(p.price * l.qty)}</p></li>`; }).join('')}</ul>
      <div class="end"><p class="tot"><span>${t('Total')}</span><b>${kd(total())}</b></p><button type="button" class="solid" data-x="checkout">${t('Check out')}</button></div>`;
    $$('.thumb', b).forEach((el, i) => { const l = state.bag[i], k = cloth(l.id, 'front', l.dye), m = man[l.id].front; Object.assign(k.c.style, m.a > .8 ? { width: '92%' } : { height: '92%' }); el.append(k.c); k.load(); bagCloths.push(k); });
  } else {
    const f = (n, lab, attrs = '') => `<label>${lab}<input name="${n}" value="${esc(form[n] || '')}" ${attrs}></label>`;
    b.innerHTML = `${top(t('Delivery'), true)}<form id="order" novalidate>
      ${f('customer', t('Name'), 'autocomplete="name" maxlength="80" required')}
      ${f('phone', t('Mobile number'), `type="tel" inputmode="tel" autocomplete="tel-national" placeholder="${t('8 digits')}" maxlength="16" required`)}
      ${f('area', t('Area'), `autocomplete="address-level2" placeholder="${t('Salmiya')}" maxlength="60" required`)}
      ${f('address', t('Block, street and house'), 'autocomplete="street-address" maxlength="200" required')}
      <label>${t('Anything the driver should know (optional)')}<textarea name="notes" rows="2" maxlength="300">${esc(form.notes || '')}</textarea></label>
      <p class="err" role="alert" id="err"></p>
      <div class="end"><p class="tot"><span>${t('Pay on delivery')}</span><b>${kd(total())}</b></p><button class="solid" id="place">${t('Place order')}</button></div></form>`;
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
  const el = e.target, v = Object.fromEntries(new FormData(el)), err = (n, words) => { const m = $('#err'); m.textContent = t(words); if (n) { el[n].after(m); el[n].setAttribute('aria-invalid', 'true'); el[n].focus(); } else $('.end', el).before(m); m.scrollIntoView({ block: 'nearest' }); };
  const ph = v.phone.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '').replace(/^(00)?965(?=\d{8}$)/, '');
  if (v.customer.trim().length < 2) return err('customer', 'Enter your name.');
  if (!/^[24569]\d{7}$/.test(ph)) return err(...WHY.bad_phone);
  if (v.area.trim().length < 2) return err('area', 'Enter your area.');
  if (v.address.trim().length < 3) return err('address', 'Enter your block, street and house number.');
  const go = $('#place'); go.disabled = true; go.textContent = t('Placing order'); $('#err').textContent = '';
  try {
    const r = await fetch(`${API}/rpc/basics_place_order`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_customer: v.customer, p_phone: ph, p_area: v.area, p_address: v.address, p_notes: v.notes, p_items: state.bag.map(l => ({ product: l.id, colour: l.dye, size: l.size, qty: l.qty })) }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const w = WHY[j.message]; throw w ? Object.assign(new Error(), { w }) : new Error(); }
    state.bag = []; save(); bag('done', { ...j, phone: ph });
  } catch (x) {
    go.disabled = false; go.textContent = t('Place order');
    err(...(x.w || [null, 'The order didn’t go through. Check your connection and try again. Your bag is saved.']));
  }
}
const dlg = $('#bag');
$('#open-bag').onclick = () => { bag(); dlg.showModal(); };
$('#bag-body').onclick = e => {
  const x = e.target.closest('[data-x]')?.dataset.x, q = e.target.closest('[data-q]');
  if (x === 'close') dlg.close(); else if (x === 'back') bag(); else if (x === 'checkout') { bag('form'); $('#bag-body input').focus({ preventScroll: true }); } else if (x === 'tee') { dlg.close(); location.hash = `#/${state.gender}/tees`; }
  if (q) { const i = +q.closest('li').dataset.i, l = state.bag[i]; l.qty = Math.min(20, l.qty + +q.dataset.q); if (l.qty < 1) state.bag.splice(i, 1); save(); bag(); $(`#bag-body li[data-i="${i}"] [data-q="${q.dataset.q}"]`)?.focus(); }
  if (e.target.closest('a.thumb')) dlg.close();
};
for (const d of $$('dialog')) d.addEventListener('click', e => { if (e.target === d) d.close(); });

/* sizes for a whole outfit, asked once */
const SIZE_NAME = { abc: 'Size', 'w-abc': 'Size', waist: 'Waist', 'w-waist': 'Waist', feet: 'Feet' };
$('#add-outfit').onclick = () => {
  const ps = ['top', 'bottom'].map(k => [current(k), railDye(k)]);
  const add = () => { ps.forEach(([p, d]) => put(p.id, d, sizeOf(p))); const b = $('#add-outfit'); b.textContent = t('Added'); b.classList.add('done'); setTimeout(() => { b.classList.remove('done'); outfit(); }, 1500); };
  if (ps.every(([p]) => sizeOf(p))) return add();
  const body = $('#sizes-body'), need = ps.map(([p]) => p).filter((p, i, a) => a.findIndex(q => kind(q) === kind(p)) === i);
  const draw = () => {
    body.innerHTML = `<div class="dhead"><h2 id="sizes-title">${t('Your sizes')}</h2><button type="button" class="link" data-x>${t('Close')}</button></div><p class="hint">${t('We’ll remember these on this device.')}</p>${need.map(p =>
      `<div class="field"><p class="lab">${t(SIZE_NAME[kind(p)] || 'Size')}</p><div class="sizes" data-k="${kind(p)}">${p.sizes.map((s, i) => `<button type="button" data-size="${s}" style="--w:${stretch(i)}%" aria-pressed="${state.sizes[kind(p)] === s}">${t(s)}</button>`).join('')}</div></div>`).join('')}<button type="button" class="solid" ${need.every(sizeOf) ? '' : 'disabled'}>${t('Add outfit to bag')}</button>`;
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
$('#lang').textContent = ar ? 'English' : 'العربية';
$('#lang').lang = ar ? 'en' : 'ar';
$('#lang').onclick = () => setLang(ar ? 'en' : 'ar');
save(); route();
document.documentElement.classList.add('ready');

// live names, prices, sizes, colours and what is on sale
fetch(`${API}/basics_products?select=id,name,price,fabric,about,sizes,colours&order=sort`, { headers: { apikey: KEY } })
  .then(r => r.ok ? r.json() : Promise.reject()).then(rows => {
    const live = new Map(rows.map(r => [r.id, r]));
    const next = PRODUCTS.filter(p => man[p.id]?.front && live.has(p.id)).map(p => localise({ ...p, ...live.get(p.id), price: +live.get(p.id).price }));
    if (!next.length) return;
    const sig = l => JSON.stringify(l.map(p => [p.id, p.name, p.price, p.sizes, p.colours]));
    const same = sig(next) === sig(products);
    products = next; index = new Map(next.map(p => [p.id, p]));
    if (same) return;
    state.outfit = null; here = null; route();
  }).catch(() => { /* the built-in list is already on screen */ });
