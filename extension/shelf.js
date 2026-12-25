/* 書架の SDK。tana が作った view/ フォルダを読み、配架図の連を押すとその連の本を開く。
 *
 *   <script type="module" src="shelf.js"></script>
 *   <shelf-map src="view/"></shelf-map>            配架図。連を押すと窓で開く
 *   <shelf-ren src="view/" key="面ID-連"></shelf-ren>   連だけを置く（3D など別の画面から使うとき）
 *
 * 出来事（どちらも bubbles）: shelf-open {key, ren}（preventDefault すると窓を開かない）、shelf-book {key, book}
 */
const cache = new Map();
const get = (url, type) => {
  if (!cache.has(url)) cache.set(url, fetch(url).then(r => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r[type](); }).catch(e => { cache.delete(url); throw e; }));
  return cache.get(url);
};
export const loadIndex = src => get(new URL('index.json', base(src)), 'json').then(j => ({ ...j, src: base(src) }));
const base = src => new URL(src.endsWith('/') ? src : src + '/', document.baseURI).href;
const svgOf = async url => document.importNode(new DOMParser().parseFromString(await get(url, 'text'), 'image/svg+xml').documentElement, true);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

const CSS = `
:host{display:block;color:#21170f;font:16px/1.5 "Noto Sans JP","Hiragino Sans","Yu Gothic",sans-serif}
*{box-sizing:border-box}
[hidden]{display:none!important}
.bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px}
.bar b{flex:1 1 9em;font-size:17px;line-height:1.3}.bar small{display:block;font-weight:400;font-size:13px;color:#6a594b}
button{font:inherit;color:inherit;min-width:44px;min-height:44px;padding:0 12px;border:1px solid #b9ab9b;border-radius:8px;background:#fff;cursor:pointer}
button:hover{background:#f3ebe0}button[aria-pressed=true]{background:#6b3f17;color:#fff}button:disabled{opacity:.4;cursor:default}
:focus-visible{outline:3px solid #0a7cc4;outline-offset:1px}
.stage{overflow:auto;background:var(--stage,#fff);overscroll-behavior:contain}
.stage svg{display:block;height:auto;margin:auto}
.note{padding:8px 12px;min-height:3.4em}.note p{margin:0}.note a{color:#0a5c93}.credit{display:block;padding:0 12px 8px;font-size:13px;color:#6a594b}
.ren:hover,.ren:focus{fill:#c8371b!important}.ren.on{fill:#0a7cc4!important}
.b{cursor:pointer}.b:focus{outline:none}.edge{fill:none;stroke:#00a2ff;stroke-width:3;pointer-events:none}`;

/* 拡大と縮小。画面の中央（か指定した点）を動かさない */
function zoomer(stage, least = 0) {
  let z = 1, svg = null;
  const fit = () => Math.max(stage.clientWidth, least);
  const set = (v, px = stage.clientWidth / 2, py = stage.clientHeight / 2) => {
    if (!svg) return;
    const old = svg.getBoundingClientRect().width || 1, x = stage.scrollLeft + px, y = stage.scrollTop + py;
    z = Math.min(Math.max(v, .2), 12);
    svg.style.width = fit() * z + 'px';
    const k = fit() * z / old;
    stage.scrollLeft = x * k - px; stage.scrollTop = y * k - py;
  };
  stage.addEventListener('wheel', e => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const r = stage.getBoundingClientRect();
    set(z * Math.exp(-e.deltaY / 300), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });
  new ResizeObserver(() => requestAnimationFrame(() => { if (svg) svg.style.width = fit() * z + 'px'; })).observe(stage);
  return {
    show(s) { svg = s; z = 1; s.style.width = fit() + 'px'; stage.replaceChildren(s); stage.scrollTo(0, 0); },
    by: k => set(z * k), wide: () => set(1),
    all() { const [, , w, h] = svg.getAttribute('viewBox').split(/[ ,]+/).map(Number); set(Math.min(1, stage.clientHeight * w / h / fit())); },
  };
}
const button = (text, onclick, label) => { const b = el('button', { type: 'button', textContent: text, onclick }); if (label) b.setAttribute('aria-label', label); return b; };

/* 1つの連 */
export class ShelfRen extends HTMLElement {
  static observedAttributes = ['src', 'key'];
  #root = this.attachShadow({ mode: 'open' });
  #title = el('b'); #note = el('div', { className: 'note' }); #stage = el('div', { className: 'stage' });
  #prev = button('前の連', () => this.step(-1)); #next = button('次の連', () => this.step(1));
  #zoom = zoomer(this.#stage, 700); #turn = 0; #index = null; #waiting = []; #loading = 0; #seen = null; #edge = null;
  constructor() {
    super();
    this.#note.setAttribute('aria-live', 'polite');
    this.#root.append(el('style', { textContent: CSS + ':host{--stage:#5a3417;display:flex;flex-direction:column}.stage{flex:1 1 auto;min-height:200px}' }),
      el('div', { className: 'bar' }, this.#title, this.#prev, this.#next, button('−', () => this.#zoom.by(1 / 1.4), '縮小'), button('全体', () => this.#zoom.all()),
        button('幅いっぱい', () => this.#zoom.wide()), button('＋', () => this.#zoom.by(1.4), '拡大'), el('slot')), this.#stage, this.#note);
    this.#stage.addEventListener('click', e => { const b = e.target.closest?.('.b'); if (b) this.#pick(b); });
    this.#stage.addEventListener('keydown', e => {
      const all = [...this.#stage.querySelectorAll('.b')], i = all.indexOf(e.target.closest?.('.b'));
      if (i < 0) return;
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: all.length - 1, Enter: i, ' ': i }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      if (all[to]) { all[to].focus(); this.#pick(all[to]); }
    });
  }
  attributeChangedCallback() { if (this.getAttribute('src') && this.getAttribute('key')) this.#show(); }
  async step(n) {
    const i = this.#index?.rens.findIndex(r => r.key === this.getAttribute('key'));
    const r = this.#index?.rens[i + n];
    if (r) this.setAttribute('key', r.key);
  }
  async #show() {
    const turn = ++this.#turn, key = this.getAttribute('key');
    try {
      const index = this.#index = await loadIndex(this.getAttribute('src')), i = index.rens.findIndex(r => r.key === key), r = index.rens[i];
      if (!r) throw new Error(`連 ${key} が見つからない`);
      const svg = await svgOf(`${index.src}ren/${r.key}.svg`);
      if (turn !== this.#turn) return; // 読んでいるあいだに別の連へ移った
      this.#title.replaceChildren(r.label, el('small', { textContent: `${r.from} から ${r.to} まで、${r.count}冊` }));
      this.#prev.disabled = i === 0; this.#next.disabled = i === index.rens.length - 1;
      this.#edge = document.createElementNS(svg.namespaceURI, 'rect');
      this.#edge.setAttribute('class', 'edge'); // 選んだ本の枠。隣の本に隠れないよう、いちばん上に1つだけ置く
      svg.append(this.#edge);
      this.#zoom.show(svg);
      this.#note.replaceChildren(el('p', { textContent: '本を選ぶと、書名と請求記号が出ます。' }));
      // 実物の背表紙は、見えている本の分だけ、同時に4枚まで取りに行く
      this.#seen?.disconnect(); this.#waiting = []; this.#loading = 0;
      this.#seen = new IntersectionObserver(l => {
        for (const x of l) {
          if (x.isIntersecting) this.#waiting.push(x.target);
          else this.#waiting = this.#waiting.filter(b => b !== x.target);
        }
        this.#cover(turn);
      }, { root: this.#stage });
      for (const b of svg.querySelectorAll('.b[data-cover]')) this.#seen.observe(b);
    } catch (e) {
      if (turn === this.#turn) { this.#stage.replaceChildren(); this.#title.textContent = ''; this.#note.textContent = `開けませんでした。${e.message}`; }
    }
  }
  #cover(turn) {
    if (turn !== this.#turn || this.#loading >= 4) return;
    const b = this.#waiting.shift();
    if (!b) return;
    this.#seen.unobserve(b); this.#loading++;
    const im = new Image(), next = () => { if (turn === this.#turn) { this.#loading--; this.#cover(turn); } };
    im.onerror = next; // 読めなければ、描いた背のまま
    im.onload = () => {
      const i = document.createElementNS(b.namespaceURI, 'image');
      for (const [k, v] of Object.entries({ href: im.src, width: b.dataset.w - .6, height: b.dataset.h, preserveAspectRatio: 'none' })) i.setAttribute(k, v);
      b.append(i); next();
    };
    im.src = b.dataset.cover;
    this.#cover(turn);
  }
  #pick(b) {
    for (const x of this.#stage.querySelectorAll('.b[tabindex="0"]')) x.setAttribute('tabindex', -1);
    b.setAttribute('tabindex', 0);
    for (const [k, v] of Object.entries({ width: b.dataset.w, height: b.dataset.h, transform: b.getAttribute('transform') })) this.#edge.setAttribute(k, v);
    const { title, by, call, size, link } = b.dataset, info = el('p');
    if (/^https?:/.test(link)) info.append(el('a', { href: link, target: '_blank', rel: 'noopener', textContent: '目録で開く' }));
    this.#note.replaceChildren(el('p', {}, el('strong', { textContent: title })), el('p', { textContent: [by, call, size].filter(Boolean).join('　') }), info);
    this.dispatchEvent(new CustomEvent('shelf-book', { bubbles: true, composed: true, detail: { key: this.getAttribute('key'), book: { title, by, call, size, link } } }));
  }
}

/* 配架図 */
export class ShelfMap extends HTMLElement {
  static observedAttributes = ['src'];
  #root = this.attachShadow({ mode: 'open' });
  #floors = el('div', { className: 'bar' }); #stage = el('div', { className: 'stage' }); #note = el('div', { className: 'note' }); #credit = el('small', { className: 'credit' });
  #zoom = zoomer(this.#stage, 900); #index = null; #turn = 0;
  #ren = document.createElement('shelf-ren');
  #dialog = el('dialog', {}, this.#ren);
  constructor() {
    super();
    this.#ren.append(button('閉じる', () => this.#dialog.close()));
    this.#root.append(el('style', { textContent: CSS + `.stage{max-height:75vh;border:solid #d9d0c6;border-width:1px 0}
dialog{padding:0;border:0;border-radius:12px;width:min(1100px,96vw);height:min(900px,94dvh);max-width:none;max-height:none;overflow:hidden;box-shadow:0 20px 60px #0008}dialog::backdrop{background:#0008}
shelf-ren{height:100%}` }), this.#floors, this.#stage, this.#note, this.#credit, this.#dialog);
    this.#dialog.addEventListener('click', e => { if (e.target === this.#dialog) this.#dialog.close(); });
    this.#dialog.addEventListener('close', () => { const on = this.#mark(this.#ren.getAttribute('key')); on?.focus({ preventScroll: true }); });
    const tell = e => { const p = e.target.closest?.('.ren'); if (p) this.#note.textContent = p.getAttribute('aria-label'); };
    this.#stage.addEventListener('pointerover', tell); this.#stage.addEventListener('focusin', tell);
    this.#stage.addEventListener('click', e => { const p = this.#at(e); if (p) this.open(p.dataset.ren); });
    this.#stage.addEventListener('keydown', e => { const p = e.target.closest?.('.ren'); if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); this.open(p.dataset.ren); } });
  }
  attributeChangedCallback() { this.#load(); }
  /** 連を開く。key は index.json の rens にある。 */
  open(key) {
    const ren = this.#index?.rens.find(r => r.key === key);
    if (!ren) return false;
    this.#mark(key);
    if (!this.dispatchEvent(new CustomEvent('shelf-open', { bubbles: true, composed: true, cancelable: true, detail: { key, ren } }))) return true;
    if (!this.#dialog.open) this.#dialog.showModal();
    this.#ren.setAttribute('src', this.#index.src); this.#ren.setAttribute('key', key);
    return true;
  }
  #at(e) { // 指では連が小さいので、押した所から 22px までなら近い連を選ぶ
    const hit = e.target.closest?.('.ren');
    if (hit) return hit;
    let best = null, least = 22;
    for (const p of this.#stage.querySelectorAll('.ren')) {
      const r = p.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom));
      if (d < least) { least = d; best = p; }
    }
    return best;
  }
  #mark(key) { let on = null; for (const p of this.#stage.querySelectorAll('.ren')) { const hit = p.dataset.ren === key; p.classList.toggle('on', hit); if (hit) on = p; } return on; }
  async #load() {
    try {
      const index = this.#index = await loadIndex(this.getAttribute('src'));
      const tabs = index.floors.map((f, i) => button(f.name, () => this.#floor(i)));
      this.#floors.replaceChildren(el('b', { textContent: index.name }), ...(tabs.length > 1 ? tabs : []), button('−', () => this.#zoom.by(1 / 1.4), '縮小'), button('全体', () => this.#zoom.all()), button('＋', () => this.#zoom.by(1.4), '拡大'));
      this.#credit.textContent = index.credit;
      this.tabs = tabs;
      await this.#floor(0);
    } catch (e) { this.#note.textContent = `配架図を読めませんでした。${e.message}`; }
  }
  async #floor(i) {
    const turn = ++this.#turn, svg = await svgOf(this.#index.src + this.#index.floors[i].map);
    if (turn !== this.#turn) return;
    this.#zoom.show(svg);
    if (this.#stage.clientWidth >= 700) this.#zoom.all();
    this.tabs.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    this.#note.textContent = svg.querySelector('.ren') ? '色の付いた連を押すと、並んでいる本が開きます。' : 'この階には、本のデータがある連がありません。';
  }
}
customElements.define('shelf-ren', ShelfRen);
customElements.define('shelf-map', ShelfMap);
