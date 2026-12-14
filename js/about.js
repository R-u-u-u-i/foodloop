/* 關於我們
   開場：釘住畫面，往下捲＝鏡頭從月台前的番茄車拉遠成整座環狀線
   路線：番茄車沿著左邊的軌道往下，每到一站停一下，站牌亮起
   STOP 01 圖跟著段落換；STOP 02 三張卡落下；STOP 03 兩台車跟著捲動對開；STOP 04 蓋章
   終點：三張車票都蓋章才能發車，鏡頭跟著番茄繞城一圈、送進抵達艙 */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const $ = id => document.getElementById(id);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = k => -(Math.cos(Math.PI * k) - 1) / 2;
  const el = (tag, attrs = {}, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; };

  /* ───── 環狀線（座標和母圖 2400×1600 相同，見 assets/loopline/loopline_layers.json）
     用 canvas 畫：底圖＋軌道先合成一張，之後每一幀只做「縮放、位移、貼上車廂」，很輕 ───── */
  const C = { x:1200, y:800 }, TR = { rx:930 }, BED = [885, 975], RAILS = [907, 953];
  const CLOCK = { x:1177, y:556, ax:[40, 10], ay:[0, 53] };
  const OCC = { x:1112, y:303, w:258, h:167 };
  const CAR = { s:150 / 600, gx:300, gy:538 };
  const TOM = { w:300, h:300 * 1242 / 1126, bottom:285 };
  const FULL = { cx:1200, cy:860, w:2260, h:1340 };             // 整座平台（含底下的腳和影子）

  const N = 2400, TAB = new Float64Array(N + 1);
  const pt = (t, r = TR.rx) => [C.x + r * Math.cos(t), C.y + r / 2 * Math.sin(t)];
  for (let i = 1, p = pt(0); i <= N; i++){ const q = pt(i / N * Math.PI * 2); TAB[i] = TAB[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; }
  const LEN = TAB[N];
  const sAt = t => { t = ((t % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); const f = t / (2 * Math.PI) * N, i = Math.floor(f); return TAB[i] + (TAB[Math.min(i + 1, N)] - TAB[i]) * (f - i); };
  const tAt = s => {
    const k = Math.floor(s / LEN); s -= k * LEN;
    let lo = 0, hi = N; while (hi - lo > 1){ const m = (lo + hi) >> 1; if (TAB[m] < s) lo = m; else hi = m; }
    return (lo + (s - TAB[lo]) / ((TAB[hi] - TAB[lo]) || 1)) / N * Math.PI * 2 + k * Math.PI * 2;
  };
  const STOP_T = Math.PI / 2, sStop = sAt(STOP_T);               // 月台前的停車點 (1200, 1265)

  const load = src => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  const IMG = Promise.all(['assets/loopline/loopline_base.webp', 'assets/loopline/loopline_car.webp', 'assets/tomato.svg', 'assets/loopline/loopline_clocktop.webp'].map(load));
  // 底圖＋軌道合成一次
  const BAKED = IMG.then(([base]) => {
    const cv = document.createElement('canvas'); cv.width = 2400; cv.height = 1600;
    const g = cv.getContext('2d');
    if (base) g.drawImage(base, 0, 0);
    const ellP = (path, r) => path.ellipse(C.x, C.y, r, r / 2, 0, 0, Math.PI * 2);
    const bed = new Path2D(); ellP(bed, BED[1]); bed.moveTo(C.x + BED[0], C.y); ellP(bed, BED[0]);
    g.fillStyle = '#F1E6D4'; g.fill(bed, 'evenodd');
    g.lineWidth = 3.5; g.strokeStyle = '#292827'; g.stroke(bed);
    g.fillStyle = '#E2D5BF'; g.strokeStyle = 'rgba(41,40,39,.55)'; g.lineWidth = 2; g.lineJoin = 'round';
    for (let s = 0; s < LEN; s += 46){
      const t = tAt(s), dt = 7 / (LEN / (2 * Math.PI));
      const a = pt(t - dt, 895), b = pt(t + dt, 895), c = pt(t + dt, 965), d = pt(t - dt, 965);
      g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...c); g.lineTo(...d); g.closePath(); g.fill(); g.stroke();
    }
    for (const [w, col] of [[11, '#292827'], [4, '#DCEAEF']]) for (const r of RAILS){ g.beginPath(); ellP(g, r); g.lineWidth = w; g.strokeStyle = col; g.stroke(); }
    return cv;
  });

  function Scene(canvas){
    const ctx = canvas.getContext('2d');
    const S = { s:sStop, bob:0, carAlpha:1, tomato:true, tomScale:1, free:null, cam:{ cx:1200, cy:1150, w:1000 }, W:0, H:0, dpr:1, on:true };
    let baked = null, car = null, tom = null, occ = null;
    Promise.all([BAKED, IMG]).then(([b, im]) => { baked = b; car = im[1]; tom = im[2]; occ = im[3]; S.dirty = true; });
    S.resize = () => {
      const r = canvas.getBoundingClientRect(); S.W = r.width; S.H = r.height; S.dpr = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.round(S.W * S.dpr); canvas.height = Math.round(S.H * S.dpr); S.dirty = true;
    };
    S.carPos = () => { const [x, y] = pt(tAt(S.s)); return [x, y + S.bob]; };
    S.draw = () => {
      if (!baked || !S.W) return;
      const { W, H, dpr, cam } = S, k = W / cam.w;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (W / 2 - cam.cx * k), dpr * (H / 2 - cam.cy * k));
      ctx.imageSmoothingQuality = 'high';
      if (S.shadow){ ctx.beginPath(); ctx.ellipse(1200, 1488, 1010, 92, 0, 0, Math.PI * 2); ctx.fillStyle = S.shadow; ctx.fill(); }   // 平台在地上的影子（平塗）
      ctx.drawImage(baked, 0, 0);
      // 鐘：照現在的時間走
      const d = new Date(), mi = d.getMinutes() + d.getSeconds() / 60, hr = (d.getHours() % 12) + mi / 60;
      const hand = (f, len, w) => { const a = f * Math.PI * 2; ctx.beginPath(); ctx.moveTo(CLOCK.x, CLOCK.y);
        ctx.lineTo(CLOCK.x + (Math.sin(a) * CLOCK.ax[0] - Math.cos(a) * CLOCK.ay[0]) * len, CLOCK.y + (Math.sin(a) * CLOCK.ax[1] - Math.cos(a) * CLOCK.ay[1]) * len);
        ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.strokeStyle = '#292827'; ctx.stroke(); };
      hand(hr / 12, .5, 9); hand(mi / 60, .78, 6);
      ctx.beginPath(); ctx.arc(CLOCK.x, CLOCK.y, 7, 0, Math.PI * 2); ctx.fillStyle = '#E85D35'; ctx.fill(); ctx.lineWidth = 2; ctx.stroke();
      // 車廂
      const [x, y] = S.carPos();
      ctx.save(); ctx.globalAlpha = S.carAlpha;
      ctx.beginPath(); ctx.ellipse(x, y - 2, 64, 16, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(41,40,39,.18)'; ctx.fill();
      ctx.translate(x - CAR.gx * CAR.s, y - CAR.gy * CAR.s); ctx.scale(CAR.s, CAR.s);
      if (car) ctx.drawImage(car, 0, 0, 600, 600);
      if (S.tomato && tom && S.tomScale > 0){
        ctx.beginPath(); ctx.ellipse(300, 180, 240, 83, 0, 0, Math.PI * 2); ctx.rect(-300, -600, 1200, 780); ctx.clip();
        ctx.translate(300, TOM.bottom); ctx.scale(S.tomScale, S.tomScale);
        ctx.drawImage(tom, -TOM.w / 2, -TOM.h, TOM.w, TOM.h);
      }
      ctx.restore();
      // 下車的那顆番茄
      const f = S.free;
      if (f && tom && f.o > 0){
        const w = TOM.w * CAR.s * f.sc, h = TOM.h * CAR.s * f.sc * f.sq;
        ctx.save(); ctx.globalAlpha = f.o; ctx.translate(f.x, f.y - h / 2); ctx.rotate((f.rot || 0) * Math.PI / 180);
        ctx.drawImage(tom, -w / 2, -h / 2, w, h); ctx.restore();
      }
      if (occ) ctx.drawImage(occ, OCC.x, OCC.y, OCC.w, OCC.h);    // 鐘塔頂：擋住從後面經過的車
    };
    return S;
  }

  const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  const tween = (ms, fn) => new Promise(res => {
    if (reduce || ms <= 0){ fn(1); return res(); }
    const t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / ms); fn(k); if (k < 1) requestAnimationFrame(step); else res(); };
    requestAnimationFrame(step);
  });

  /* ───── 開場：深藍底上一座浮著的平台，番茄車一直在繞；往下捲，鏡頭拉近到月台 ───── */
  const hero = $('hero'), heroCv = $('llOpen'), heroTxt = hero.querySelector('.ahero__txt'), cap = $('heroCap'), hint = $('heroHint');
  const H = Scene(heroCv);
  let hp = -1, captured = null, lastT = performance.now();
  H.s = sAt(Math.PI * .78);
  function heroFrame(now){
    const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
    const r = hero.getBoundingClientRect();
    if (r.bottom < 0){ return; }
    const span = hero.offsetHeight - innerHeight;
    const p = reduce ? 0 : clamp(-r.top / Math.max(1, span));
    const W = H.W, Hh = H.H; if (!W) return;
    // 鏡頭：全景（平台放在標題下方的空間）→ 月台前特寫
    const top = heroTxt.offsetTop + heroTxt.offsetHeight + 24;                  // 標題區的下緣（不受淡出位移影響）
    const kWide = Math.min(W * .9 / FULL.w, (Hh - top - 40) * .96 / FULL.h);
    const wide = { cx:FULL.cx, cy:FULL.cy - ((top + (Hh - top) / 2) - Hh / 2) / kWide, w:W / kWide };
    const close = { cx:1200, cy:1150, w:1000 * Math.sqrt(W / 1440) };
    const e = ease(clamp(p / .8));
    const t = now / 1000;
    H.cam.w = wide.w * Math.pow(close.w / wide.w, e);
    H.cam.cx = lerp(wide.cx, close.cx, e);
    H.cam.cy = lerp(wide.cy, close.cy, e) + Math.sin(t * 1.1) * 7 * (1 - e);     // 平台輕輕上下浮動
    // 車：還沒捲之前一直繞；開始捲之後，剛好在鏡頭拉近時停進月台
    if (reduce){ H.s = sStop; }
    else if (p < .004){ captured = null; H.s += dt * (LEN / 46); }       // 慢慢繞，約 46 秒一圈
    else {
      if (!captured){ const ahead = Math.ceil((H.s - sStop) / LEN); captured = { from:H.s, to:sStop + ahead * LEN }; }   // 開到前方最近的一次進站
      const u = clamp(p / .78);
      H.s = lerp(captured.from, captured.to, u < .7 ? u / .7 * .82 : .82 + (1 - Math.pow(1 - (u - .7) / .3, 2)) * .18);   // 跟著捲動等速前進，最後一段才減速進站
    }
    const moving = p < .004 || p < .78;
    H.bob = moving ? -Math.abs(Math.sin(H.s / 21)) * 3 : 0;
    H.carAlpha = 1 - clamp((innerHeight - r.bottom) / 220);   // 開場捲走時：番茄車離開月台，換成下面路線上的那台
    H.draw();
    if (Math.abs(p - hp) > .0005){
      heroTxt.style.opacity = String(1 - clamp(p / .22));
      heroTxt.style.transform = `translateY(${(-clamp(p / .22) * 40).toFixed(1)}px)`;
      cap.style.setProperty('--cap', clamp((p - .84) / .1).toFixed(3));
      hint.style.setProperty('--hint', (1 - clamp(p / .04)).toFixed(3));
      hp = p;
    }
  }

  /* ───── 路線：番茄車一站一站往下 ───── */
  const route = $('route'), rcar = $('rcar'), done = $('trackDone');
  const stns = [...route.querySelectorAll('.stn')];
  let S = [], routeTop = 0, carY = 0, carH = 0, lastY = -1;
  function layout(){
    routeTop = route.getBoundingClientRect().top + scrollY;
    carH = rcar.offsetHeight;
    S = [carH + 40, ...stns.map(s => { const i = s.querySelector('.sign i').getBoundingClientRect(); return i.top + i.height / 2 + scrollY - routeTop; })];
    route.style.setProperty('--trackEnd', `${route.offsetHeight - S[S.length - 1]}px`);
    carH = rcar.offsetHeight;
  }
  function carTarget(){
    const c = scrollY + innerHeight * .6 - routeTop, L = innerHeight * .26;
    if (c <= S[0]) return S[0];
    for (let i = 0; i < S.length - 1; i++){
      if (c < S[i + 1]){
        if (c < S[i] + L) return S[i];                               // 停在站上：讓人讀一下
        return lerp(S[i], S[i + 1], clamp((c - S[i] - L) / (S[i + 1] - S[i] - L)));
      }
    }
    return S[S.length - 1];
  }
  function routeFrame(){
    const t = carTarget();
    carY = reduce ? t : (Math.abs(t - carY) < .5 ? t : lerp(carY, t, .16));
    const moving = Math.abs(t - carY) > 1;
    const bob = moving ? -Math.abs(Math.sin(carY / 16)) * 2.5 : 0;
    if (carY !== lastY){
      rcar.style.transform = `translateY(${(carY - carH * .97 + bob).toFixed(1)}px)`;
      done.style.setProperty('--done', `${carY.toFixed(0)}px`);
      lastY = carY;
    }
    stns.forEach((s, i) => { if (!s.classList.contains('lit') && carY >= S[i + 1] - 3) arrive(s, i); });
    rcar.style.opacity = carY >= S[S.length - 1] - 3 ? '0' : '1';   // 到終點：開進環狀線，換成下面畫面裡的那台
  }
  function arrive(s, i){
    s.classList.add('lit');
    if (s.classList.contains('stn--b') && window.gsap && !reduce)      // 名字：食、＋、路、＝、LOOP 一個一個落下
      gsap.to(s.querySelectorAll('.eq > *'), { y:0, rotation:0, opacity:1, duration:.9, ease:'back.out(1.7)', stagger:.16, overwrite:true });
    if (i === stns.length - 1) endReady();
  }

  /* ───── STOP 01：圖跟著段落換；手機那張先拉近看訊息，再拉遠看走廊 ───── */
  const fig = $('saFig'), beats = [...document.querySelectorAll('.sa__beat')], caps = [...fig.querySelectorAll('[data-cap]')];
  const nowSvg = fig.querySelector('.sa__img--now');
  // 在插畫裡的斜面上排字：四角（左上、右上、右下、左下）→ 仿射矩陣
  function quad(g, corners, lines, size, cls = ''){
    const [c0, c1, , c3] = corners, ux = c1[0] - c0[0], uy = c1[1] - c0[1], vx = c3[0] - c0[0], vy = c3[1] - c0[1];
    const w = Math.hypot(ux, uy), h = Math.hypot(vx, vy);
    g.setAttribute('transform', `matrix(${ux / w} ${uy / w} ${vx / h} ${vy / h} ${c0[0]} ${c0[1]})`);
    const t = el('text', { x:w / 2, y:h / 2, 'text-anchor':'middle', 'font-size':size, class:cls }, g);
    const lh = size * 1.3, y0 = h / 2 - (lines.length - 1) * lh / 2 + size * .36;
    return lines.map((s, k) => { const sp = el('tspan', { x:w / 2, y:y0 + k * lh }, t); sp.textContent = s; return sp; });
  }
  const BUB = [
    [quad($('bubTop'), [[118.3, 514.3], [341.4, 503.4], [354.1, 599.9], [130.2, 610.8]], ['', ''], 27), ['多買了一箱水果，', '有人要嗎？']],
    [quad($('bubBot'), [[142, 711.8], [366.8, 701.8], [378.7, 798.3], [153.8, 808.3]], ['', ''], 27), ['附近有誰剛好', '多兩顆蛋？']],
  ];
  quad($('signB2'), [[172, 225], [476, 86], [476, 206], [172, 345]], ['下一站'], 62);
  quad($('signD3'), [[286, 267], [453, 190], [453, 263], [286, 340]], ['50 m'], 38, 'mono');
  quad($('signD4'), [[961, 467], [1088, 489], [1088, 539], [961, 517]], ['麵包店'], 30);

  const VB = (x, y, w, h) => nowSvg.setAttribute('viewBox', `${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
  const PHONE = [-120, 380, 760, 543], WIDE = [0, 0, 1400, 1000];
  let scene = 'then', play = 0;
  async function phone(){
    const me = ++play;
    BUB.forEach(([sp]) => sp.forEach(s => s.textContent = ''));
    VB(...PHONE);
    await wait(700);
    for (const [sp, txt] of BUB){
      for (let k = 0; k < txt.length; k++){
        for (let c = 1; c <= txt[k].length; c++){ if (me !== play) return; sp[k].textContent = txt[k].slice(0, c); await wait(55); }
      }
      await wait(380);
    }
    await wait(700); if (me !== play) return;
    await tween(1600, k => { if (me !== play) return; const e = ease(k); VB(...PHONE.map((v, i) => lerp(v, WIDE[i], e))); });
  }
  VB(...WIDE);
  function storyFrame(){
    let s = 'then';
    for (const b of beats) if (b.getBoundingClientRect().top < innerHeight * .55) s = b.dataset.scene;
    if (s === scene) return;
    scene = s; fig.dataset.s = s;
    caps.forEach(c => c.classList.toggle('on', c.dataset.cap === s));
    if (s === 'now') phone(); else { play++; VB(...WIDE); }
  }

  /* ───── STOP 03：兩台車跟著捲動對開（GPT 分好的三層：背景、雞蛋車、橘子車；座標是裁切後的 1479×454） ───── */
  const xfig = $('scFig'), xO = $('xOrange'), xE = $('xEgg'), xpin = $('scPin');
  const XW = 1479, XH = 454;
  const O = { y:182, w:344, x0:231, x1:815 };      // 橘子車：前面那條軌道，從左邊的房子開到右邊
  const E = { y:37,  w:352, x0:865, x1:347 };      // 雞蛋車：後面那條軌道，從右邊開到左邊
  for (const [el, c] of [[xO, O], [xE, E]]){ el.style.top = `${c.y / XH * 100}%`; el.style.width = `${c.w / XW * 100}%`; }
  let xq = -1, xgo = 0;
  function xchFrame(){
    const pr = xpin.getBoundingClientRect(); if (pr.bottom < 0 || pr.top > innerHeight) return;
    const r = xfig.getBoundingClientRect();
    // 釘住的這段：從畫面一半進來開始開，捲到 75% 時兩台車剛好到對面，剩下的距離讓人看一下
    const q = reduce ? 0 : ease(clamp((innerHeight * .5 - pr.top) / ((pr.height - innerHeight * .5) * .75)));
    const v = xq < 0 ? 0 : Math.abs(q - xq); xq = q;
    xgo = lerp(xgo, clamp(v * 90), .12);                     // 開得快，速度線才出來；停下來就淡掉
    const ox = lerp(O.x0, O.x1, q), ex = lerp(E.x0, E.x1, q), wpx = r.width / XW;
    const bob = x => (xgo > .05 ? -Math.abs(Math.sin(x / 11)) * 1.5 : 0).toFixed(1);
    xO.style.transform = `translate(${(ox * wpx).toFixed(1)}px, ${bob(ox)}px)`;
    xE.style.transform = `translate(${(ex * wpx).toFixed(1)}px, ${bob(ex)}px)`;
    xfig.style.setProperty('--go', xgo.toFixed(3));
  }

  /* ───── STOP 04：蓋章 ───── */
  const stampSVG = n => `<svg viewBox="-160 -160 320 320" aria-hidden="true"><g class="st">
      <circle r="146" fill="rgba(250,244,234,.55)" stroke="#E85D35" stroke-width="12"/><circle r="120" fill="none" stroke="#E85D35" stroke-width="4"/>
      <text text-anchor="middle" y="26" font-family="Noto Sans TC" font-weight="900" font-size="76" fill="#E85D35">已確認</text>
      <text text-anchor="middle" y="-60" font-family="JetBrains Mono" font-size="24" letter-spacing="4" fill="#E85D35">TICKET 0${n}</text>
      <text text-anchor="middle" y="84" font-family="JetBrains Mono" font-size="24" letter-spacing="4" fill="#E85D35">FOODLOOP</text></g></svg>`;
  let stamped = 0;
  const countEl = $('stampCount'), hintEl = countEl.parentElement;
  document.querySelectorAll('.tix__stamp').forEach(btn => btn.addEventListener('click', () => {
    if (btn.getAttribute('aria-pressed') === 'true') return;
    const t = btn.closest('.tix__t'), n = +t.dataset.tix + 1;
    btn.setAttribute('aria-pressed', 'true');
    btn.insertAdjacentHTML('beforeend', stampSVG(n));
    const st = btn.querySelector('.st'), rot = -14 + Math.random() * 10;
    tween(380, k => { const o = k < 1 ? 1 + 1.3 * Math.pow(1 - k, 2) : 1; st.setAttribute('transform', `rotate(${rot}) scale(${o.toFixed(3)})`); st.setAttribute('opacity', String(Math.min(1, k * 3))); })
      .then(() => { t.classList.remove('thud'); void t.offsetWidth; t.classList.add('thud'); });
    stamped++;
    countEl.textContent = `${stamped} ／ 3`;
    if (stamped === 3){
      hintEl.classList.add('ok');
      hintEl.firstChild.textContent = '三張都蓋好了，終點的車可以發車了。';
      unlock();
    }
  }));

  /* ───── 終點：鏡頭跟著番茄 ───── */
  const endCv = $('llEnd'), badge = $('endBadge'), btn = $('depart'), note = $('departNote');
  const E2 = Scene(endCv);
  const DROP = Math.acos(250 / TR.rx);
  const A = [1432, 1082], B = [1538, 1049], T = [1592, 1014];
  let delivered = false, busy = false;
  const camT = { cx:1200, cy:1140, w:1050 };
  E2.cam = { ...camT };
  let camK = .1;
  function endFrame(){
    const r = endCv.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    const k = reduce ? 1 : camK;
    const dx = camT.cx - E2.cam.cx, dy = camT.cy - E2.cam.cy, dw = camT.w - E2.cam.w;
    const settled = Math.abs(dx) < .3 && Math.abs(dy) < .3 && Math.abs(dw) < .3;
    E2.cam.cx += dx * k; E2.cam.cy += dy * k; E2.cam.w += dw * k;
    const now = performance.now();
    if (settled && !busy && !E2.dirty && now - endDrawn < 1000) return;   // 畫面沒在動就不重畫（鐘每秒更新一次）
    E2.draw(); E2.dirty = false; endDrawn = now;
  }
  let endDrawn = 0;
  const look = (cx, cy, w, k = .1) => { camT.cx = cx; camT.cy = cy; camT.w = w; camK = k; };
  function endReady(){}
  function unlock(){
    btn.disabled = false; btn.classList.add('ready');
    note.textContent = '三張車票都蓋好了，按一下就出發。';
  }
  const putFree = (x, y, sc = 1, rot = 0, sq = 1, o = 1) => { E2.free = { x, y, sc, rot, sq, o }; };
  const hop = (p, q, ms, hgt, s0, s1) => tween(ms, k => {
    const e = ease(k);
    putFree(lerp(p[0], q[0], e), lerp(p[1], q[1], e) - Math.sin(Math.PI * k) * hgt, lerp(s0, s1, e), k < 1 ? Math.sin(k * Math.PI) * -14 : 0);
  });
  const drive = (from, to, ms, follow = true) => tween(ms, k => {
    E2.s = lerp(from, to, ease(k)); E2.bob = k > 0 && k < 1 ? -Math.abs(Math.sin(E2.s / 21)) * 3 : 0;
    if (follow){ const [x, y] = E2.carPos(); look(x, y - 70, 1150, .12); }
  });

  btn.addEventListener('click', async () => {
    if (busy || btn.disabled) return; busy = true;
    btn.disabled = true; btn.classList.remove('ready'); btn.firstChild.textContent = '行駛中 ';
    note.classList.remove('done');
    if (delivered){                                            // 再發一班：鏡頭回到月台，艙裡那顆收起來，車上補一顆
      look(1200, 1140, 1050, .07); badge.textContent = '月台 ／ 等待發車';
      await tween(300, k => { E2.free.o = 1 - k; });
      E2.free = null; E2.tomato = true;
      await tween(460, k => { E2.tomScale = Math.max(0, 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2)); });
      E2.tomScale = 1;
      await wait(300);
      delivered = false;
    }
    badge.textContent = '行駛中 ／ 繞城一圈';
    note.textContent = '車廂出發了，繞城一圈……';
    const sDrop = sStop + LEN - (sStop - sAt(DROP));
    await drive(sStop, sDrop, 8200);

    badge.textContent = 'FL-05 ／ 抵達艙';
    look((T[0] + 1450) / 2 + 20, 1110, 860, .06);
    await wait(500);
    const [cx, cy] = E2.carPos();
    const start = [cx, cy - (CAR.gy - TOM.bottom) * CAR.s];
    E2.tomato = false; putFree(...start);
    await hop(start, A, 640, 120, 1, .92);
    await tween(860, k => { const e = ease(k); putFree(lerp(A[0], B[0], e), lerp(A[1], B[1], e), .92 - .04 * e, Math.sin(k * Math.PI * 3) * 6); });
    await hop(B, T, 480, 46, .88, .84);
    await tween(260, k => putFree(T[0], T[1], .84, 0, 1 - Math.sin(Math.PI * k) * .16));
    delivered = true;
    note.textContent = '那顆番茄，找到下一站了。'; note.classList.add('done');
    await wait(900);

    // 最後一個鏡頭：拉遠，空車開回月台
    badge.textContent = '環狀線 ／ 全景';
    look(FULL.cx, FULL.cy, Math.max(FULL.w, FULL.h * E2.W / E2.H) * 1.02, .035);
    await drive(E2.s, sStop + LEN, 2200, false);
    E2.s = sStop; E2.bob = 0;
    btn.disabled = false; btn.firstChild.textContent = '再發一班 '; busy = false;
  });

  /* ───── 進場：內容捲進畫面時，慢慢浮上來 ───── */
  if (window.gsap && window.ScrollTrigger && !reduce){
    gsap.set('.stn--b .eq > *', { y:-70, rotation:-4, opacity:0 });
    const rise = (els, opt = {}) => gsap.utils.toArray(els).forEach(el => gsap.from(el, {
      y:56, opacity:0, duration:1.2, ease:'power3.out', ...opt,
      scrollTrigger:{ trigger:el, start:'top 88%', once:true },
    }));
    rise('.stn .sign', { y:24, duration:.9 });
    rise('.stn__h');
    rise('.sd__hint, .sc__txt > p, .sc__keys, .sc__fig, .shopline, .end__frame, .end__ctl');
    ScrollTrigger.batch('.tix__t', { start:'top 88%', once:true,
      onEnter:b => gsap.from(b, { y:72, opacity:0, duration:1.2, ease:'power3.out', stagger:.14 }) });
  }

  /* ───── 主迴圈 ───── */
  const sizeAll = () => { H.resize(); E2.resize(); layout(); window.ScrollTrigger && ScrollTrigger.refresh(); };
  sizeAll();
  carY = carTarget();
  addEventListener('resize', sizeAll);
  addEventListener('load', layout);
  document.querySelectorAll('.ab img').forEach(im => { if (!im.complete) im.addEventListener('load', layout, { once:true }); });
  new ResizeObserver(layout).observe(route);
  const loop = now => { heroFrame(now); routeFrame(); storyFrame(); xchFrame(); endFrame(); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
})();
