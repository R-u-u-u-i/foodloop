/* 食路｜換頁轉場：一張「這一站的施工圖」，像藍圖捲軸一樣放下來、再捲回去
   點站內連結時，圖紙從畫面上方往下放開（下緣有一根捲筒），圖框、站號、頁名、規格表依序出現，
   中間的線稿一筆一筆畫完，停一下再換頁；新頁一開始還是同一張圖，圖紙往上捲回去，露出頁面，大標接著打字。
   ・線稿：js/sheets-data.js（ChatGPT 繪製，原始檔在 assets/sheet/），頁面載入後空檔時才讀，不影響開頁速度。
   ・另開分頁、按住 Ctrl／⌘／Shift、同一頁內的錨點、下載連結都不會觸發；系統「減少動態效果」時完全不播。 */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const KEY = 'fl.sheet';
  const PAGES = {
    'index.html':    { s: 'S00', no: '00', name: '首頁',       en: 'HOME',     desc: '一顆番茄，從這裡出發',       part: '番茄' },
    'market.html':   { s: 'S01', no: '01', name: '逛逛食物',   en: 'PLATFORM', desc: '多的、缺的，都貼在這裡',     part: '站牌' },
    'flow.html':     { s: 'S02', no: '02', name: '流動指南',   en: 'GUIDE',    desc: '一份食物，四個站',           part: '扳道手把' },
    'idea.html':     { s: 'S03', no: '03', name: '食路新思路', en: 'IDEAS',    desc: '拉一下，換個想法',           part: '扭蛋' },
    'recipes.html':  { s: 'S04', no: '04', name: '食在好味道', en: 'RECIPES',  desc: '一大袋食物，怎麼吃完',       part: '警示燈' },
    'about.html':    { s: 'S05', no: '05', name: '關於我們',   en: 'ABOUT',    desc: '如果食物，也有下一站',       part: '時鐘' },
    'register.html': { s: 'S06', no: '06', name: '註冊',       en: 'TICKET',   desc: '辦一張上車票',               part: '上車票' },
  };
  const pageOf = url => { const f = url.pathname.split('/').pop() || 'index.html'; return PAGES[f] ? f : null; };

  // 線稿資料：頁面閒下來時再載入
  let dataP = null;
  const loadData = () => dataP ||= new Promise(res => {
    if (window.FLSheets) return res(window.FLSheets);
    const s = document.createElement('script'); s.src = 'js/sheets-data.js';
    s.onload = () => res(window.FLSheets || null); s.onerror = () => res(null);
    document.head.appendChild(s);
  });

  const pad = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`; };

  // 一張完整的施工圖
  const copyHTML = (p, art) => `
      <div class="sheet__in">
      <svg class="sheet__frame"><rect class="f1" pathLength="1"/><rect class="f2" pathLength="1"/><path class="lead" pathLength="1"/></svg>
      <p class="sheet__side mono">FOODLOOP ／ ROUTE DRAWING</p>
      <div class="sheet__l">
        <p class="sheet__k mono k1">STATION</p>
        <p class="sheet__no k2">No.${p.no}</p>
        <i class="sheet__bar k3"></i>
        <p class="sheet__name k4">${p.name}</p>
        <p class="sheet__desc mono k5">${p.en} — ${p.desc}</p>
        <p class="sheet__dim mono k6"><span>(0.2) ${p.en.length * 40 + 200}</span></p>
      </div>
      <div class="sheet__fig"><svg viewBox="0 0 1600 1600" fill="none" stroke-linecap="round" stroke-linejoin="round">${art || ''}</svg></div>
      <p class="sheet__tag mono">(0.1) ${p.part}</p>
      <div class="sheet__tb mono">
        <div><small>SHEET</small><b>${p.no} / 06</b></div><div><small>SCALE</small><b>1 : 1</b></div>
        <div><small>TITLE</small><b class="zh">${p.name}</b></div><div><small>DATE</small><b>${today()}</b></div>
      </div></div>`;

  function build(p, art){
    const el = document.createElement('div');
    el.className = 'sheet'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = copyHTML(p, art) + '<i class="sheet__roll"></i>';
    document.body.appendChild(el);
    layout(el);
    return el;
  }

  // 圖框、引線、標籤的位置依視窗大小算
  function layout(el){
    const W = innerWidth, H = innerHeight, m = Math.min(40, W * .028);
    const first = el.querySelector('.sheet__in'), o = first.getBoundingClientRect();
    const acc = first.querySelector('.sheet__fig .sa'), fig = first.querySelector('.sheet__fig');
    let d = '', tagL = 0, tagT = 0, show = !!acc;
    if (acc) {
      const a = acc.getBoundingClientRect(), f = fig.getBoundingClientRect();
      const ax = a.left - o.left + a.width / 2, ay = a.top - o.top + a.height / 2;
      const ky = Math.max(m + 60, ay - Math.min(120, f.height * .16)), kx = Math.min(W - m - 150, f.right - o.left - f.width * .06);
      d = `M${ax.toFixed(1)} ${ay.toFixed(1)} L${(kx - 28).toFixed(1)} ${ky.toFixed(1)} L${(kx + 2).toFixed(1)} ${ky.toFixed(1)}`;
      tagL = kx + 8; tagT = ky - 9;
    }
    el.querySelectorAll('.sheet__in').forEach(cp => {
      const fr = cp.querySelector('.sheet__frame');
      fr.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const set = (r, k) => { r.setAttribute('x', m + k); r.setAttribute('y', m + k); r.setAttribute('width', W - 2 * (m + k)); r.setAttribute('height', H - 2 * (m + k)); };
      set(fr.querySelector('.f1'), 0); set(fr.querySelector('.f2'), 12);
      fr.querySelector('.lead').setAttribute('d', d);
      const tag = cp.querySelector('.sheet__tag');
      tag.style.left = tagL + 'px'; tag.style.top = tagT + 'px'; tag.style.opacity = show ? '' : 0;
    });
  }

  // 線稿一筆一筆畫：先畫粗的外輪廓，再補細線，最後亮橘色重點
  function drawArt(svg, delay, dur){
    const lines = [...svg.querySelectorAll('.sl path')], acc = svg.querySelector('.sa');
    if (!lines.length) return;
    const ordered = lines.sort((a, b) => +b.getAttribute('stroke-width') - +a.getAttribute('stroke-width'));
    ordered.forEach((p, i) => {
      p.setAttribute('pathLength', '1');
      const thick = p.getAttribute('stroke-width') === '6';
      p.animate([{ strokeDasharray: '1 1', strokeDashoffset: 1, opacity: 0 }, { strokeDasharray: '1 1', strokeDashoffset: .996, opacity: 1, offset: .03 }, { strokeDasharray: '1 1', strokeDashoffset: 0, opacity: 1 }],
        { delay: delay + dur * .6 * i / ordered.length, duration: dur * (thick ? .28 : .2), easing: 'cubic-bezier(.28,.08,.3,1)', fill: 'backwards' });
    });
    if (acc) acc.animate([{ opacity: 0 }, { opacity: 1 }], { delay: delay + dur * .82, duration: dur * .18, easing: 'ease-out', fill: 'backwards' });
  }

  // 節奏（毫秒）：圖紙放下來（約 0.5 秒）→ 字和圖框 → 畫線稿 → 停一下讓人看清楚 → 換頁
  const T = { art: 600, dur: 800, hold: 320 };
  let busy = false;
  async function leave(href, file){
    busy = true;
    // 先收掉開著的視窗（登入、貼文、聊聊、選單），不然它們會蓋在圖紙上面
    document.querySelectorAll('dialog[open]').forEach(d => { try { d.close(); } catch(e) {} });
    if (window.FLCloseChat) try { FLCloseChat(); } catch(e) {}
    document.querySelectorAll('.fls, .flt, .demo').forEach(x => x.remove());
    const data = await Promise.race([loadData(), new Promise(r => setTimeout(() => r(null), 400))]);
    const p = PAGES[file], el = build(p, data && data[p.s]);
    el.style.setProperty('--lead', ((T.art + T.dur * .86) / 1000) + 's');
    void el.offsetWidth;
    el.classList.add('in');
    drawArt(el.querySelector('.sheet__fig svg'), T.art, T.dur);
    try { sessionStorage.setItem(KEY, JSON.stringify({ f: file, t: Date.now() })); } catch(e) {}
    setTimeout(() => {
      try { sessionStorage.setItem('fl.sheetHTML', el.innerHTML); } catch(e) {}   // 新頁面一開始就原樣擺回這張圖
      location.href = href;
    }, T.art + T.dur + T.hold);
  }

  // 新頁面：先擺好完成的圖，再往上捲回去
  async function arrive(){
    let rec = null;
    try { rec = JSON.parse(sessionStorage.getItem(KEY) || 'null'); sessionStorage.removeItem(KEY); sessionStorage.removeItem('fl.sheetHTML'); } catch(e) {}
    const here = pageOf(location), pre = document.querySelector('.sheet--pre');
    const done = () => { if (pre) pre.remove(); root.classList.remove('sheet-in'); dispatchEvent(new Event('fl:sheetdone')); };
    if (!rec || Date.now() - rec.t > 8000 || rec.f !== here) return done();
    let el = pre;
    if (el) { el.classList.remove('sheet--pre'); layout(el); }       // 頁首的小程式已經把圖擺好了
    else {
      const data = await Promise.race([loadData(), new Promise(r => setTimeout(() => r(null), 600))]);
      const p = PAGES[here]; el = build(p, data && data[p.s]);
    }
    root.classList.remove('sheet-in');
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => { el.remove(); dispatchEvent(new Event('fl:sheetdone')); }, 660);
    }, 120);
  }

  if (reduce) { root.classList.remove('sheet-in'); return; }
  arrive();

  document.addEventListener('click', e => {
    if (busy || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    const file = pageOf(url); if (!file) return;
    const samePage = url.pathname === location.pathname && url.search === location.search;
    if (samePage && url.hash) return;                         // 同一頁內的錨點
    e.preventDefault();
    if (samePage) {                                           // 點的就是現在這一頁：不換頁，捲回最上面就好
      window.FL && FL.glide ? FL.glide(0) : scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    // 轉場途中萬一出錯，直接換頁，連結不會卡住
    leave(url.href, file).catch(() => { busy = false; location.href = url.href; });
  });
  // 按上一頁回來（瀏覽器直接還原頁面）時，收掉還留著的圖紙
  addEventListener('pageshow', e => { if (e.persisted) {
    document.querySelectorAll('.sheet').forEach(s => s.remove()); busy = false; root.classList.remove('sheet-in');
    try { sessionStorage.removeItem(KEY); sessionStorage.removeItem('fl.sheetHTML'); } catch(err) {}   // 換頁前按了上一頁：轉場紀錄一起清掉
  } });
  addEventListener('resize', () => document.querySelectorAll('.sheet').forEach(layout));
  (window.requestIdleCallback || (f => setTimeout(f, 1200)))(() => loadData(), { timeout: 2500 });
})();
