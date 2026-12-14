/* 食路｜逛逛食物：卡片牆、篩選、貼一則、聊聊視窗
   沒有後端：貼文、聊天、約定狀態都存在這個瀏覽器的 localStorage。 */
(() => {
  const $ = s => document.querySelector(s);
  const KEY = 'foodloop.state.v2';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ───────── 資料：和全站聊聊共用（js/data.js） ───────── */
  const { M, FOODS, MATCH, CATS, PH_BG, SEED, FRESH, S, save, all, byId, takenOf, leftOf, stOf,
    esc, pad, avC, ago, matchFood, photoOf, phHTML, gmap } = window.FLData;

  /* ───────── 小工具 ───────── */
  let tT;
  function toast(msg){
    const t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(tT); tT = setTimeout(() => t.classList.remove('on'), 2600);
  }

  /* ───────── 卡片牆 ───────── */
  const wall = $('#wall'), empty = $('#empty');
  const view = { type:'all', cat:'全部', q:'', sort:'new', mine:false };
  let newId = null;

  function visible(){
    const q = view.q.trim().toLowerCase();
    const list = all().filter(p =>
      (view.type === 'all' || (view.type === 'shop' ? !!p.shop : !p.shop && p.type === view.type)) &&   // 四個分類互不重疊：商家不算進「我有多的」
      (view.cat === '全部' || p.cat === view.cat) &&
      (!view.mine || p.mine) &&
      (!q || (p.title + p.place + p.note + p.nick + (p.shop ? '商家' : '')).toLowerCase().includes(q)));
    list.sort(view.sort === 'due' ? (a, b) => dueOf(a) - dueOf(b) : view.sort === 'near' ? (a, b) => kmFromMe(a) - kmFromMe(b) : (a, b) => b.ts - a.ts);
    return list;
  }
  const dueOf = p => p.due ?? 9999;

  /* ───────── 距離（示意）：以大安區為「你」的位置 ───────── */
  const DIST = { 大安:[0,0], 中正:[-1.5,.8], 中山:[-.5,2.5], 信義:[2.5,.3], 松山:[2.3,2.2], 內湖:[4.6,3.6], 南港:[5.8,.8], 士林:[0,6], 北投:[-1.5,9],
    萬華:[-3,.4], 大同:[-2.2,2.4], 文山:[1.5,-4], 永和:[-1.4,-3.4], 中和:[-3,-4.6], 板橋:[-6.4,-1.6], 三重:[-4.6,3.4], 新莊:[-9,1.5], 新店:[-.5,-7] };
  const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  function posOf(p){
    const m = String(p.place).match(/(\S{2})區/);
    const d = m && DIST[m[1]];
    const h = hash(p.id + p.place);
    const j = [((h % 100) / 100 - .5) * .8, (((h >> 7) % 100) / 100 - .5) * .8];   // 同區不同點，稍微錯開
    if (d) return [d[0] + j[0], d[1] + j[1]];
    const a = (h % 360) * Math.PI / 180, r = 1.5 + (h % 30) / 10;
    return [Math.cos(a) * r, Math.sin(a) * r];
  }
  const kmBetween = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const kmFmt = k => k < 1 ? Math.round(k * 10) * 100 + ' m' : k.toFixed(1) + ' km';
  const kmFromMe = p => kmBetween([0, 0], posOf(p));

  const tagHTML = (p, cls = '') => p.shop ? `<span class="${cls} tag tag--shop">商家</span>` : `<span class="${cls} tag tag--${p.type}">${p.type === 'want' ? '我想找' : '我有多的'}</span>`;
  const barHTML = p => `<div class="bar" role="img" aria-label="剩 ${leftOf(p)} 份，共 ${p.shop.total} 份"><i style="width:${leftOf(p) / p.shop.total * 100}%"></i></div>`;

  function shopCardHTML(p, i){
    const st = stOf(p), left = leftOf(p), src = photoOf(p), tk = S.tickets[p.id];
    const btn = tk ? `<button class="press press--sm press--ghost" type="button" data-act="detail" data-id="${p.id}">我的取貨單</button>`
      : left ? `<button class="press press--sm" type="button" data-act="detail" data-id="${p.id}">我要一份</button>`
      : `<button class="press press--sm" type="button" disabled>都接走了</button>`;
    return `<article class="card card--have card--shop${p.id === newId ? ' card--new' : ''}" data-id="${p.id}" data-st="${st}" style="--i:${Math.min(i, 12)}">
      <div class="card__img">${phHTML(p)}${src ? `<img src="${esc(src)}" alt="${esc(p.title)}" loading="lazy" decoding="async">` : ''}
        ${tagHTML(p, 'card__tag')}${p.mine ? '<span class="mine">你貼的</span>' : ''}
        <span class="card__qty">剩 ${left}／${p.shop.total} 份</span>${st === 'done' ? '<span class="stamp stamp--done">已流動</span>' : ''}
      </div>
      <div class="card__body">
        <h3>${esc(p.title)}<small>${esc(p.qty)}</small></h3>
        ${barHTML(p)}
        <p class="card__note">${esc(p.note)}</p>
        <dl class="card__meta">
          <div><dt>製作</dt><dd>${esc(p.day)} ${esc(p.shop.made)}</dd></div>
          <div><dt>取貨</dt><dd>${esc(p.shop.from)}–${esc(p.time)}</dd></div>
          <div><dt>地點</dt><dd>${esc(p.place)}<span class="km">${kmFmt(kmFromMe(p))}</span></dd></div>
        </dl>
        <div class="card__foot">
          <span class="who"><i class="av av--shop">店</i><span>${esc(p.nick)}・${ago(p.ts)}</span></span>
          ${btn}
        </div>
      </div></article>`;
  }

  function cardHTML(p, i){
    if (p.shop) return shopCardHTML(p, i);
    const st = stOf(p), want = p.type === 'want';
    const src = photoOf(p);
    let btn;
    if (p.mine) btn = `<button class="press press--sm press--ghost" type="button" data-act="remove" data-id="${p.id}">收回</button>`;
    else if (st === 'done') btn = `<button class="press press--sm" type="button" disabled>已流動</button>`;
    else if (st === 'agreed') btn = `<button class="press press--sm" type="button" data-act="chat" data-id="${p.id}">看約定</button>`;
    else btn = `<button class="press press--sm" type="button" data-act="chat" data-id="${p.id}">${want ? '我有' : '我想要'}</button>`;
    const stamp = st === 'agreed' ? '<span class="stamp">已約定</span>' : st === 'done' ? '<span class="stamp stamp--done">已流動</span>' : '';
    return `<article class="card card--${p.type}${p.id === newId ? ' card--new' : ''}" data-id="${p.id}" data-st="${st}" style="--i:${Math.min(i, 12)}">
      <div class="card__img">${phHTML(p)}${src ? `<img src="${esc(src)}" alt="${esc(p.title)}" loading="lazy" decoding="async">` : ''}
        <span class="card__tag tag tag--${p.type}">${want ? '我想找' : '我有多的'}</span>
        ${p.mine ? '<span class="mine">你貼的</span>' : ''}
        <span class="card__qty">${esc(p.qty)}</span>${stamp}
      </div>
      <div class="card__body">
        <h3>${esc(p.title)}</h3>
        <p class="card__note">${esc(p.note)}</p>
        <dl class="card__meta">
          <div><dt>取貨</dt><dd>${esc(window.FLData.when(p))}</dd></div>
          <div><dt>地點</dt><dd>${esc(p.place)}<span class="km">${kmFmt(kmFromMe(p))}</span></dd></div>
        </dl>
        <div class="card__foot">
          <span class="who"><i class="av" data-c="${avC(p.nick)}">${esc([...p.nick][0] || '?')}</i><span>${esc(p.nick)}・${ago(p.ts)}</span></span>
          ${btn}
        </div>
      </div></article>`;
  }

  let lastHTML = null;
  function render(){
    const list = visible();
    const html = list.map(cardHTML).join('');
    // 內容沒變就不重畫：聊聊每送一句、關閉視窗都會發 fl:state，整面重畫會讓背景一跳一跳
    if (html !== lastHTML){ wall.innerHTML = html; lastHTML = html; }
    empty.hidden = list.length > 0;
    empty.innerHTML = view.mine ? '你還沒有貼文。<br>家裡有多的、或正好缺什麼，都可以貼一則。' : '這一站沒有符合的貼文。<br>換個條件看看，或是自己貼一則。';
    newId = null;
    renderCounts();
  }

  function renderCounts(){
    const a = all();
    // 四個分類互不重疊，所以「我有多的＋我想找＋商家＝全部」
    const n = f => a.filter(f).length;
    $('#nAll').textContent = a.length;
    $('#nHave').textContent = n(p => !p.shop && p.type === 'have');
    $('#nWant').textContent = n(p => !p.shop && p.type === 'want');
    $('#nShop').textContent = n(p => p.shop);
    // 等人接手＋已約定＋已流動（牆上的）＝全部
    $('#stPosts').textContent = pad(n(p => stOf(p) === 'open'), 2);
    $('#stAgreed').textContent = pad(n(p => stOf(p) === 'agreed'), 2);
    // 今天已流動：今天稍早已經流動、不在牆上的（示意基數）＋牆上已流動的個人貼文＋商家已經被拿走的份數
    // （你自己按「預留一份」還沒去拿，算約定中，不算流動）
    const shopTaken = a.filter(p => p.shop).reduce((x, p) => x + (p.taken0 || 0), 0);
    $('#stFlow').textContent = pad(FLOW_BASE + n(p => !p.shop && stOf(p) === 'done') + shopTaken, 4);
  }
  const FLOW_BASE = 119;   // 一開始：119＋1（乾麵條）＋9（三家商家已被拿走的份數）＝0129，和流動指南的計數器一致

  // 圖片載入失敗：拿掉 <img>，留下底下的示意色塊
  wall.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.remove(); }, true);
  document.addEventListener('error', e => { if (e.target.tagName === 'IMG' && e.target.closest('.chat__item')) e.target.remove(); }, true);

  // 我的貼文：只看自己貼的（從頭像選單進來），可以一鍵取消
  function setMine(on){
    view.mine = on;
    let chip = $('#mineChip');
    if (on && !chip) {
      $('#seg').insertAdjacentHTML('afterend', `<button type="button" class="mine-chip" id="mineChip" aria-label="取消只看我的貼文">只看我的貼文 <i aria-hidden="true">✕</i></button>`);
      $('#mineChip').addEventListener('click', () => { setMine(false); history.replaceState(null, '', location.pathname); });
    }
    if (!on && chip) chip.remove();
    render();
  }

  // 類型切換
  const seg = $('#seg');
  seg.addEventListener('click', e => {
    const b = e.target.closest('button[data-v]'); if (!b) return;
    view.type = b.dataset.v; seg.dataset.v = view.type;
    seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', String(x === b)));
    render();
  });
  seg.addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const bs = [...seg.querySelectorAll('button')], i = bs.findIndex(b => b.getAttribute('aria-checked') === 'true');
    const n = bs[(i + (e.key === 'ArrowRight' ? 1 : bs.length - 1)) % bs.length]; n.click(); n.focus();
  });
  // 種類
  const chips = $('#chips');
  chips.innerHTML = ['全部', ...CATS].map(c => `<button type="button" aria-pressed="${c === '全部'}" data-c="${c}">${c}</button>`).join('');
  chips.addEventListener('click', e => {
    const b = e.target.closest('button[data-c]'); if (!b) return;
    view.cat = b.dataset.c;
    chips.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    render();
  });
  $('#q').addEventListener('input', e => { view.q = e.target.value; render(); });
  $('#sort').addEventListener('change', e => { view.sort = e.target.value; render(); });

  wall.addEventListener('click', e => {
    const b = e.target.closest('button[data-act]');
    if (!b) { const c = e.target.closest('.card'); if (c) openDetail(c.dataset.id, c); return; }
    if (b.dataset.act === 'chat') openChat(b.dataset.id);
    if (b.dataset.act === 'detail') openDetail(b.dataset.id, b.closest('.card'));
    if (b.dataset.act === 'remove') {
      S.mine = S.mine.filter(p => p.id !== b.dataset.id);
      delete S.chats[b.dataset.id]; delete S.status[b.dataset.id]; delete S.plans[b.dataset.id];
      save(); render(); toast('已收回這一則。');
    }
  });


  /* ───────── 詳情（彈出視窗） ───────── */
  const det = $('#detDlg');
  let detTrigger = null, detId = null;

  function mapSVG(p){
    // 示意地圖：街道格線、一條捷運線、交接點（橘色圖釘）、你的位置（大安）
    const h = hash(p.id), pos = posOf(p), km = kmBetween([0, 0], pos);
    const W = 560, H = 300, cx = 330, cy = 150;
    const sc = Math.min(30, 150 / Math.max(km, .6));          // 距離越遠，比例越小
    let vx = -pos[0] * sc, vy = pos[1] * sc;                   // 你（往反方向）
    const L = Math.hypot(vx, vy);
    if (L < 120) { const a = L ? Math.atan2(vy, vx) : 2.4; vx = Math.cos(a) * 120; vy = Math.sin(a) * 120; }   // 太近時拉開，避免疊在一起
    let ux = cx + vx, uy = cy + vy;
    ux = Math.max(40, Math.min(W - 40, ux)); uy = Math.max(30, Math.min(H - 56, uy));
    const off = h % 46, ang = (h % 30) - 15;
    let streets = '';
    for (let x = -off; x < W + 60; x += 46) streets += `<line x1="${x}" y1="-40" x2="${x + 30}" y2="${H + 40}"/>`;
    for (let y = -off / 2; y < H + 40; y += 40) streets += `<line x1="-40" y1="${y}" x2="${W + 40}" y2="${y + 12}"/>`;
    const big = (h >> 3) % 2 ? `<path d="M-20 ${60 + h % 60} C 160 ${20 + h % 80}, 300 ${220 - h % 70}, ${W + 20} ${120 + h % 90}" class="m-avenue"/>` : `<path d="M${120 + h % 160} -20 C ${180 + h % 90} 120, ${90 + h % 140} 200, ${160 + h % 160} ${H + 20}" class="m-avenue"/>`;
    const park = `<rect x="${40 + (h >> 5) % 300}" y="${30 + (h >> 9) % 160}" width="${70 + h % 40}" height="${46 + h % 30}" rx="10" class="m-park"/>`;
    const river = `<path d="M-20 ${H - 30 - h % 40} C 140 ${H - 70}, 320 ${H + 10}, ${W + 20} ${H - 50 - (h >> 4) % 40}" class="m-river"/>`;
    const metro = `<path d="M-20 ${cy + 18} L ${cx - 60} ${cy + 18} L ${cx} ${cy - 8} L ${W + 20} ${cy - 8}" class="m-metro"/>
      <circle cx="${cx - 60}" cy="${cy + 18}" r="7" class="m-stn"/><circle cx="${cx + 120}" cy="${cy - 8}" r="7" class="m-stn"/>`;
    const name = String(p.place).split(/[・·]/).pop();
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="交接地點示意地圖：${esc(p.place)}">
      <rect width="${W}" height="${H}" class="m-bg"/>
      <g class="m-street">${streets}</g>${park}${river}${big}${metro}
      <line x1="${ux}" y1="${uy}" x2="${cx}" y2="${cy - 26}" class="m-dash"/>
      <g transform="translate(${ux} ${uy})"><circle r="15" class="m-me-ring"/><circle r="8" class="m-me"/></g>
      <g transform="translate(${ux} ${uy + 30})"><rect x="-17" y="-11" width="34" height="22" rx="6" class="m-tag2"/><text class="m-t2" text-anchor="middle" y="5">你</text></g>
      <g transform="translate(${cx} ${cy})" class="m-pin"><path d="M0 0 C -6 -10 -18 -18 -18 -30 A 18 18 0 1 1 18 -30 C 18 -18 6 -10 0 0 Z"/><circle cy="-30" r="7" class="m-pin-dot"/></g>
      <g transform="translate(${cx + 26} ${cy - 46})"><rect x="0" y="-15" width="${name.length * 17 + 24}" height="30" rx="8" class="m-tag"/><text x="12" y="6" class="m-t">${esc(name)}</text></g>
    </svg>`;
  }

  function nearHTML(p){
    const me = posOf(p);
    const list = all().filter(x => x.id !== p.id && stOf(x) === 'open')
      .map(x => [x, kmBetween(me, posOf(x))]).sort((a, b) => a[1] - b[1]).slice(0, 3);
    if (!list.length) return '<p class="det__none">附近暫時沒有其他貼文。</p>';
    return list.map(([x, k]) => {
      const src = photoOf(x);
      return `<button type="button" class="near" data-near="${x.id}">
        <span class="near__img">${phHTML(x)}${src ? `<img src="${esc(src)}" alt="">` : ''}</span>
        <span class="near__txt">${tagHTML(x)}<b>${esc(x.title)}</b><small>${esc(x.qty)}・相距 ${kmFmt(k)}</small></span>
      </button>`;
    }).join('');
  }

  function openDetail(id, trigger){
    const p = byId(id); if (!p) return;
    if (!det.open) detTrigger = trigger || null;
    detId = id;
    const st = stOf(p), want = p.type === 'want', src = photoOf(p);
    if (p.shop) return openShopDetail(p, src);
    let act;
    if (p.mine) act = `<button class="press press--ghost" type="button" data-det="remove">收回這一則</button>`;
    else if (st === 'done') act = `<button class="press" type="button" disabled>已流動</button>`;
    else if (st === 'agreed') act = `<button class="press" type="button" data-det="chat">看約定 <i class="tri" aria-hidden="true"></i></button>`;
    else act = `<button class="press" type="button" data-det="chat">${want ? '我有' : '我想要'} <i class="tri" aria-hidden="true"></i></button>`;
    const stamp = st === 'agreed' ? '<span class="stamp">已約定</span>' : st === 'done' ? '<span class="stamp stamp--done">已流動</span>' : '';
    $('#detBody').innerHTML = `
      <div class="det__top">
        <div class="det__img card--${p.type}">${phHTML(p)}${src ? `<img src="${esc(src)}" alt="${esc(p.title)}">` : ''}
          <span class="card__tag tag tag--${p.type}">${want ? '我想找' : '我有多的'}</span>${stamp}</div>
        <div class="det__info">
          <p class="mono det__cat">${esc(p.cat)}・${ago(p.ts)}貼出</p>
          <h2 class="det__h" id="detTitle">${esc(p.title)}<span>${esc(p.qty)}</span></h2>
          ${p.note ? `<p class="det__note">${esc(p.note)}</p>` : ''}
          <dl class="det__meta">
            <div><dt>交接時間</dt><dd>${esc(window.FLData.when(p))}</dd></div>
            <div><dt>交接地點</dt><dd>${esc(p.place)}</dd></div>
            <div><dt>離你</dt><dd>約 ${kmFmt(kmFromMe(p))}</dd></div>
          </dl>
          <div class="det__who"><i class="av" data-c="${avC(p.nick)}">${esc([...p.nick][0] || '?')}</i><div><b>${esc(p.nick)}</b><small>${want ? '在找這個' : '有多的想讓它出發'}</small></div></div>
          <div class="det__act">${act}</div>
        </div>
      </div>
      ${bottomHTML(p)}`;
    finishOpen();
  }
  const bottomHTML = p => `<div class="det__bottom">
        <section class="det__map"><h3 class="mono">MAP ／ ${p.shop ? '店家位置' : '交接地點'}</h3>${mapSVG(p)}<p class="det__fine">${p.shop ? '示意圖，實際位置以店家地址為準。' : '示意圖，實際碰面位置請在聊聊視窗確認。'}</p></section>
        <section class="det__near"><h3 class="mono">NEARBY ／ 附近還有</h3><div class="near__list">${nearHTML(p)}</div></section>
      </div>`;
  function finishOpen(){
    if (!det.open) det.showModal();
    $('#detBody').scrollTop = 0;
    const f = det.querySelector('[data-det]'); if (f) f.focus({ preventScroll:true });
  }
  function slots(p){
    const [h1, m1] = p.shop.from.split(':').map(Number), [h2, m2] = p.time.split(':').map(Number);
    const out = []; for (let t = h1 * 60 + m1; t <= h2 * 60 + m2 - 30; t += 30) out.push(pad(Math.floor(t / 60), 2) + ':' + pad(t % 60, 2));
    return out.length ? out : [p.shop.from];
  }
  function shopActHTML(p){
    const tk = S.tickets[p.id], left = leftOf(p);
    if (tk) return `<div class="ticket">
        <div class="ticket__head mono">TICKET ／ 取貨單</div>
        <div class="ticket__body">
          <p class="ticket__code mono">${esc(tk.code)}</p>
          <dl><dt>品項</dt><dd>${esc(p.title)}・${esc(p.qty)}</dd><dt>取貨</dt><dd>${esc(p.day)} ${esc(tk.time)} 左右</dd><dt>店家</dt><dd>${esc(p.nick)}</dd></dl>
          <p class="ticket__tip">到店出示取貨碼就可以拿。臨時不能去，記得取消，讓給下一個人。</p>
          <button type="button" class="link" data-det="cancel">取消預留</button>
        </div></div>`;
    if (!left) return `<button class="press" type="button" disabled>今天都接走了</button>`;
    return `<div class="resv">
        <label class="f"><span>幾點左右去拿</span><select id="resvTime">${slots(p).map(t => `<option>${t}</option>`).join('')}</select></label>
        <button class="press" type="button" data-det="reserve">預留一份 <i class="tri" aria-hidden="true"></i></button>
      </div><p class="resv__tip">一人一份，不用聊天，到店出示取貨碼就好。</p>`;
  }
  function openShopDetail(p, src){
    const left = leftOf(p), st = stOf(p);
    $('#detBody').innerHTML = `
      <div class="det__top">
        <div class="det__img">${phHTML(p)}${src ? `<img src="${esc(src)}" alt="${esc(p.title)}">` : ''}
          ${tagHTML(p, 'card__tag')}${st === 'done' ? '<span class="stamp stamp--done">已流動</span>' : ''}</div>
        <div class="det__info">
          <p class="mono det__cat">${esc(p.cat)}・${ago(p.ts)}貼出</p>
          <h2 class="det__h" id="detTitle">${esc(p.title)}<span>${esc(p.qty)}</span></h2>
          <div class="det__left"><b>剩 ${left}</b> ／ ${p.shop.total} 份 ${barHTML(p)}</div>
          ${p.note ? `<p class="det__note">${esc(p.note)}</p>` : ''}
          <dl class="det__meta">
            <div><dt>製作時間</dt><dd>${esc(p.day)} ${esc(p.shop.made)}</dd></div>
            <div><dt>取貨時段</dt><dd>${esc(p.day)} ${esc(p.shop.from)}–${esc(p.time)}</dd></div>
            <div><dt>店家地址</dt><dd>${esc(p.place)}・約 ${kmFmt(kmFromMe(p))}<br>${gmap(p.place)}</dd></div>
          </dl>
          <div class="det__who"><i class="av av--shop">店</i><div><b>${esc(p.nick)}</b><small>商家・當天賣不完的，讓它出發</small></div></div>
          <div class="det__act det__act--shop" id="shopAct">${shopActHTML(p)}</div>
        </div>
      </div>
      ${bottomHTML(p)}`;
    finishOpen();
  }

  function closeDetail(){
    det.close(); detId = null;
    const c = detTrigger && wall.querySelector(`[data-id="${detTrigger.dataset.id}"]`);
    if (c) c.focus({ preventScroll:true });
  }
  $('#detX').addEventListener('click', closeDetail);
  det.addEventListener('click', e => {
    if (e.target === det) return closeDetail();
    const n = e.target.closest('[data-near]'); if (n) return openDetail(n.dataset.near);
    const a = e.target.closest('[data-det]'); if (!a) return;
    const id = detId;
    if (a.dataset.det === 'chat') openChat(id);
    if (a.dataset.det === 'reserve' && window.FLAuth && !FLAuth.user()) { FLAuth.need(() => det.querySelector('[data-det="reserve"]')?.click(), 'resv'); return; }
    if (a.dataset.det === 'reserve') {
      const p = byId(id); if (!p || !leftOf(p)) return;
      const code = 'FL-' + Math.random().toString(36).slice(2, 5).toUpperCase();
      S.tickets[id] = { code, time: $('#resvTime').value }; S.taken[id] = (S.taken[id] || 0) + 1; save();
      openDetail(id); render(); toast('預留好了，取貨碼 ' + code + '。');
      const t = det.querySelector('.ticket'); if (t) t.classList.add('fresh');
    }
    if (a.dataset.det === 'cancel') {
      delete S.tickets[id]; S.taken[id] = Math.max(0, (S.taken[id] || 0) - 1); save();
      openDetail(id); render(); toast('已取消，讓給下一個人。');
    }
    if (a.dataset.det === 'remove') {
      det.close();
      S.mine = S.mine.filter(p => p.id !== id);
      delete S.chats[id]; delete S.status[id]; delete S.plans[id];
      save(); render(); toast('已收回這一則。');
    }
  });

  /* ───────── 貼一則 ───────── */
  const dlg = $('#postDlg'), form = $('#postForm');
  form.cat.innerHTML = CATS.map(c => `<option>${c}</option>`).join('');
  let pendingPhoto = '', lastFocus = null;

  function setType(){
    const t = form.type.value, want = t === 'want', shop = t === 'shop';
    $('#lbTitle').textContent = shop ? '今天剩下什麼' : want ? '想找什麼食物' : '是什麼食物';
    $('#lbQty').textContent = shop ? '每份大概多少' : '有多少';
    $('#lbTime').textContent = shop ? '取貨到幾點' : '幾點前可以交接';
    $('#lbPlace').textContent = shop ? '店家地址' : '在哪裡交接';
    form.title.placeholder = shop ? '例：今日吐司' : want ? '例：雞蛋' : '例：牛番茄';
    form.qty.placeholder = shop ? '例：每份一條' : '例：3 顆、一小袋';
    form.place.placeholder = shop ? '例：大安區・師大路口' : '例：大安區・捷運站出口';
    $('#shopFields').hidden = !shop; $('#nickF').hidden = shop;
    if (shop && form.time.value <= form.from.value) form.time.value = '21:00';
    form.querySelector('.hint').textContent = shop ? '接手的人會到店裡拿，不用一對一約時間。' : '建議約在人多的公共場所。';
  }
  form.querySelectorAll('input[name="type"]').forEach(r => r.addEventListener('change', setType));

  window.FLOpenPost = () => {
    if (window.FLAuth && !FLAuth.user()) return FLAuth.need(window.FLOpenPost, 'post');
    lastFocus = document.activeElement;
    syncAccount();
    if (!dlg.open) dlg.showModal();
    form.title.focus();
  };
  // 帳號：暱稱帶入；只有商家帳號看得到「我是商家」
  function syncAccount(){
    const u = window.FLAuth && FLAuth.user(), shopR = form.querySelector('input[name="type"][value="shop"]');
    const isShop = !!(u && u.type === 'shop');
    shopR.disabled = !isShop; shopR.closest('label').hidden = !isShop;
    if (!isShop && shopR.checked) { form.querySelector('input[name="type"][value="have"]').checked = true; setType(); }
    if (u) { if (form.nick.value === '我' || !form.nick.value) form.nick.value = u.name.slice(0, 8); if (isShop && !form.shopName.value) form.shopName.value = (u.shop || '').slice(0, 12); }
  }
  if (window.FLAuth) FLAuth.onChange(() => { syncAccount(); render(); });
  document.addEventListener('click', e => {
    if (e.target.closest('[data-open-post]') && !e.target.closest('header.top')) window.FLOpenPost();
  });
  function closeDlg(){ dlg.close(); lastFocus && lastFocus.focus && lastFocus.focus(); }
  $('#dlgX').addEventListener('click', closeDlg);
  $('#dlgCancel').addEventListener('click', closeDlg);
  dlg.addEventListener('click', e => { if (e.target === dlg) closeDlg(); });

  // 照片：縮小後存起來，避免塞爆儲存空間
  $('#photo').addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => {
        const s = Math.min(1, 900 / Math.max(im.width, im.height));
        const c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        pendingPhoto = c.toDataURL('image/jpeg', .8);
        $('#photoPrev').src = pendingPhoto; $('#photoPrev').hidden = false; $('#photoClear').hidden = false;
      };
      im.src = r.result;
    };
    r.readAsDataURL(f);
  });
  function clearPhoto(){ pendingPhoto = ''; $('#photo').value = ''; $('#photoPrev').hidden = true; $('#photoClear').hidden = true; }
  $('#photoClear').addEventListener('click', clearPhoto);

  function setErr(name, msg){
    const el = form.querySelector(`.err[data-for="${name}"]`); if (!el) return;
    el.textContent = msg; el.closest('.f').classList.toggle('bad', !!msg);
  }
  ['title', 'qty', 'place', 'time', 'shopName', 'total', 'made', 'from'].forEach(n => form[n].addEventListener('input', () => setErr(n, '')));

  form.addEventListener('submit', e => {
    e.preventDefault();
    const v = n => form[n].value.trim();
    let ok = true, first = null;
    const bad = (n, m) => { setErr(n, m); ok = false; first = first || form[n]; };
    ['title', 'qty', 'place', 'time', 'shopName', 'total', 'made', 'from'].forEach(n => setErr(n, ''));
    const isShop = form.type.value === 'shop';
    if (isShop) {
      if (!v('shopName')) bad('shopName', '請寫店名。');
      if (!(Number(v('total')) >= 1)) bad('total', '至少 1 份。');
      if (!v('made')) bad('made', '請寫製作或進貨時間。');
      if (!v('from')) bad('from', '請選開始取貨的時間。');
      else if (v('time') && v('from') >= v('time')) bad('from', '要比「取貨到幾點」早。');
    }
    if (!v('title')) bad('title', '請寫是什麼食物。');
    if (!v('qty')) bad('qty', '請寫大概有多少。');
    if (!v('place')) bad('place', '請寫在哪裡交接。');
    if (!v('time')) bad('time', '請選時間。');
    const day = Number(form.day.value), [h, m] = (v('time') || '0:0').split(':').map(Number);
    const nowD = new Date(), mins = h * 60 + m - (nowD.getHours() * 60 + nowD.getMinutes());
    if (v('time') && day === 0 && mins <= 0) bad('time', '這個時間已經過了，改成明天或晚一點。');
    if (!ok) { first.focus(); return; }

    const type = isShop ? 'have' : form.type.value;
    const p = {
      id: 'u' + Date.now(), type, title: v('title'), qty: v('qty'), cat: form.cat.value,
      day: ['今天', '明天', '後天'][day], time: v('time'), due: day * 1440 + mins, place: v('place'),
      nick: isShop ? v('shopName') : (v('nick') || '我'), note: v('note'), ts: Date.now(), mine: true,
      food: matchFood(v('title')), photo: pendingPhoto || '',
    };
    if (isShop) p.shop = { total: Math.min(99, Math.round(Number(v('total')))), made: v('made'), from: v('from') };
    S.mine.unshift(p); save();
    closeDlg(); form.reset(); clearPhoto(); setType();
    // 讓新貼文一定看得到：回到全部、清掉篩選
    view.type = 'all'; view.cat = '全部'; view.q = ''; view.sort = 'new'; newId = p.id;
    $('#q').value = ''; $('#sort').value = 'new'; seg.dataset.v = 'all';
    seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', String(x.dataset.v === 'all')));
    chips.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.c === '全部')));
    render();
    const card = wall.querySelector(`[data-id="${p.id}"]`);
    if (card) setTimeout(() => (window.FL && FL.toEl) ? FL.toEl(card) : card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }), 80);
    toast('已貼出，發車了。');
  });

  /* ───────── 聊聊視窗：搬到 js/chat.js（全站共用） ───────── */
  const openChat = id => window.FLOpenChat(id);
  // 在聊聊裡約好、取消、交接完：卡片和計數跟著更新
  addEventListener('fl:state', () => { render(); renderCounts(); });

  /* ───────── 重設、啟動 ───────── */
  // 重設示範資料：網址後面加 ?reset 就會清空（不放按鈕，避免破壞畫面）
  if (new URLSearchParams(location.search).has('reset')) {
    try { localStorage.removeItem(KEY); } catch(e) {}
    window.FLData.reset(); history.replaceState(null, '', location.pathname);
    setTimeout(() => toast('已重設成示範資料。'), 300);
  }

  // 從首頁帶過來的參數：?type=have|want|shop 先篩好；?post=1&as=want 打開表單時先選好種類
  const qs = new URLSearchParams(location.search);
  if (['have', 'want', 'shop'].includes(qs.get('type'))) seg.querySelector(`button[data-v="${qs.get('type')}"]`)?.click();
  const as = qs.get('as'), asR = as && form.querySelector(`input[name="type"][value="${as}"]`);
  if (asR && !asR.disabled) asR.checked = true;
  setType(); render();
  if (qs.get('post') === '1') setTimeout(() => FL.afterSheet(window.FLOpenPost), 250);
  if (qs.has('mine')) setMine(true);
  // ?see=貼文編號：從首頁公告板點過來，捲到那張卡片並直接打開詳情
  const see = qs.get('see');
  if (see && byId(see)) setTimeout(() => FL.afterSheet(() => {
    const c = wall.querySelector(`.card[data-id="${CSS.escape(see)}"]`);
    if (c && window.FL && FL.toEl) FL.toEl(c, 'center');
    openDetail(see, c);
    history.replaceState(null, '', location.pathname);
  }), 300);
  // ?chat= 由 js/chat.js 處理
})();
