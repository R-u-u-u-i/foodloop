/* 食路｜食路新思路：等角思路扭蛋機
   拉下拉桿 → 玻璃球裡的扭蛋被攪動（物理模擬）→ 一顆從球底沉進機身 →
   在左側滑軌窗沿著之字形滑軌滾下、敲響鈴鐺 → 舷窗齒輪跟著轉 → 從出蛋口滾出來 → 點開，紙條展開。
   座標一律用零件畫布 1145×1374。機身兩個側面是斜的，窗內的東西用仿射矩陣貼到面上。 */
(() => {
  const $ = id => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const S = window.IDEA_SERIES, IDEAS = window.IDEAS;
  const byId = id => IDEAS.find(x => x.id === id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const no = id => id === 0 ? 'No.00' : 'No.' + String(id).padStart(2, '0');
  const INK = '#0E1211';

  /* ───── 零件（位置已校正 ChatGPT 零件的 1–2px 偏移） ───── */
  const PARTS = { base:[238,731,661], cap_back:[261,63,617], cap_front:[260,5,615], collar_back:[277,481,586], collar_front:[276,592,586] };
  document.querySelectorAll('.g-part').forEach(img => {
    const [x, y, w] = PARTS[img.dataset.part];
    img.src = `assets/gatcha/iso/${img.dataset.part}.webp`;
    Object.assign(img.style, { left:x + 'px', top:y + 'px', width:w + 'px' });
  });

  /* ───── 收集紀錄 ───── */
  const KEY = 'foodloop.ideas.v1';
  let got = [];
  try { got = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch(e) {}
  if (new URLSearchParams(location.search).has('reset')) { got = []; try { localStorage.removeItem(KEY); } catch(e) {} history.replaceState(null, '', location.pathname); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(got)); } catch(e) {} };

  /* ───── 舞台縮放：機器盡量大，高度吃滿一個畫面 ───── */
  const wrap = $('gwrap'), gm = $('gm'), ia = $('ia');
  const hero = document.querySelector('.ihero'), rail = document.querySelector('.ihero + .prail');
  let s = .6;
  const LIFT_KEEP = 26;     // 機器頂端離站牌上緣留多少
  function fit(){
    const narrow = innerWidth < 1100;
    const above = hero.offsetHeight + rail.offsetHeight - LIFT_KEEP;   // 機器往上站進站牌的距離
    const colB = Math.max(440, Math.min(560, innerWidth * .39));
    const availW = narrow ? innerWidth - 32 : innerWidth - colB - Math.min(72, innerWidth * .035) - Math.min(144, innerWidth * .08);
    const availH = narrow ? Infinity : innerHeight - 66 - LIFT_KEEP - 28;
    s = Math.max(.3, Math.min(.78, availH / 1374, availW / 1030));
    ia.style.setProperty('--s', s.toFixed(4));
    ia.style.setProperty('--lift', narrow ? '0px' : above + 'px');
    const txt = hero.querySelector('.ihero__txt');
    ia.style.setProperty('--sideTop', narrow ? '24px' : (txt.offsetTop + txt.offsetHeight + 30 - LIFT_KEEP) + 'px');
    sizeCanvas();
  }

  /* ───── 扭蛋的畫法（立體：兩色半球＋會翻轉的接縫） ───── */
  // a：滾動角度；e：接縫翻轉（-1～1，0＝正對著看）
  function capPts(R, a, e){
    const pts = [], ca = Math.cos(a), sa = Math.sin(a);
    for (let i = 0; i <= 16; i++){ const t = -Math.PI * i / 16; pts.push([R * Math.cos(t), R * Math.sin(t)]); }
    for (let i = 1; i < 16; i++){ const t = Math.PI - Math.PI * i / 16; pts.push([R * Math.cos(t), e * R * Math.sin(t)]); }
    return pts.map(([x, y]) => [x * ca - y * sa, x * sa + y * ca]);
  }
  function capSVG(R, a, e, se, lw = R * .11){
    const c = S[se], top = capPts(R, a, e).map(p => p.map(v => v.toFixed(2)).join(',')).join(' ');
    const seam = capPts(R, a, e).slice(17).map(p => p.map(v => v.toFixed(2)).join(',')).join(' ');
    return `<circle r="${R}" fill="${c.bot}" class="o-bot"/>
      <g class="o-top"><polygon points="${top}" fill="${c.top}"/><polyline points="${seam}" fill="none" stroke="${INK}" stroke-width="${lw * .8}" stroke-linejoin="round"/></g>
      <circle r="${R}" fill="url(#capShade)" class="o-bot"/>
      <circle r="${R - lw / 2}" fill="none" stroke="${INK}" stroke-width="${lw}" class="o-bot"/>
      <g class="o-hl"><ellipse cx="${-R * .34}" cy="${-R * .4}" rx="${R * .24}" ry="${R * .12}" transform="rotate(-38 ${-R * .34} ${-R * .4})" fill="#fff" opacity=".85"/>
      ${se === 'gold' ? `<circle cx="${R * .3}" cy="${R * .22}" r="${R * .07}" fill="#fff"/>` : ''}</g>`;
  }

  // 出蛋口那顆：上下兩半分開畫，打開時上半像蓋子一樣掀開，下半留著，裡面捲著一張紙條
  function capSplitSVG(R, se){
    const c = S[se], e = .5, lw = 4.6;
    const P = pts => pts.map(p => p.map(v => v.toFixed(2)).join(',')).join(' ');
    const top = capPts(R, 0, e);
    const bot = [];
    for (let i = 0; i <= 16; i++){ const t = Math.PI * i / 16; bot.push([R * Math.cos(t), R * Math.sin(t)]); }
    for (let i = 1; i < 16; i++){ const t = Math.PI - Math.PI * i / 16; bot.push([R * Math.cos(t), e * R * Math.sin(t)]); }
    return `<defs><radialGradient id="oShade" gradientUnits="userSpaceOnUse" cx="${-R * .3}" cy="${-R * .35}" r="${R * 1.45}">
        <stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".26"/></radialGradient>
        <clipPath id="oMouth"><rect x="${-R}" y="-70" width="${2 * R}" height="70"/><ellipse rx="${R - 2.4}" ry="${e * R}"/></clipPath>
        <linearGradient id="oInside" x1="0" y1="${-e * R}" x2="0" y2="${e * R}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#292827" stop-opacity=".55"/><stop offset="1" stop-color="#292827" stop-opacity=".18"/></linearGradient></defs>
      <g class="o-bot">
        <polygon points="${P(bot)}" fill="${c.bot}"/><polygon points="${P(bot)}" fill="url(#oShade)"/>
        <!-- 開口：前緣就是接縫那條線，只補後緣的細線；裡面是殼的內側，往後越暗，不畫任何橫線 -->
        <ellipse rx="${R - 2.4}" ry="${e * R}" fill="${c.bot}"/>
        <ellipse rx="${R - 2.4}" ry="${e * R}" fill="url(#oInside)"/>
        <path d="M${-(R - 2.4)} 0A${R - 2.4} ${e * R} 0 0 1 ${R - 2.4} 0" fill="none" stroke="${INK}" stroke-width="2.4"/>
        <g clip-path="url(#oMouth)"><g class="o-paper"><rect x="-7" y="-26" width="14" height="30" rx="3" fill="#FAF4EA" stroke="${INK}" stroke-width="2.6"/><path d="M-3 -19H3M-3 -13H3" stroke="${INK}" stroke-width="1.6" opacity=".5"/></g></g>
        <polygon points="${P(bot)}" fill="none" stroke="${INK}" stroke-width="${lw}" stroke-linejoin="round"/>
      </g>
      <g class="o-top">
        <polygon points="${P(top)}" fill="${c.top}"/><polygon points="${P(top)}" fill="url(#oShade)"/>
        <polygon points="${P(top)}" fill="none" stroke="${INK}" stroke-width="${lw}" stroke-linejoin="round"/>
        <ellipse cx="${-R * .34}" cy="${-R * .42}" rx="${R * .24}" ry="${R * .12}" transform="rotate(-38 ${-R * .34} ${-R * .42})" fill="#fff" opacity=".85"/>
        ${se === 'gold' ? `<circle cx="${R * .32}" cy="${-R * .3}" r="${R * .07}" fill="#fff"/>` : ''}
      </g>`;
  }

  /* ───── 玻璃球：扭蛋物理（verlet） ───── */
  const cv = $('caps'), ctx = cv.getContext('2d');
  const OX = 239, OY = 71;                 // 畫布左上在舞台上的位置
  const CX = 569.1, CY = 401.3, RIN = 318, R = 40, FLOOR = 668;
  let dpr = 1;
  function sizeCanvas(){
    dpr = Math.min(2, devicePixelRatio || 1);
    const px = Math.round(660 * s * dpr);
    if (cv.width !== px){ cv.width = px; cv.height = px; }
    draw();
  }
  const order = ['cook','keep','think','origin'];
  const caps = [];
  function spawn(se, x, y){ caps.push({ x, y, px:x, py:y, a:Math.random() * 6.28, ph:Math.random() * 6.28, s:se, out:0 }); }
  for (let i = 0; i < 24; i++){ const row = Math.floor(i / 6), col = i % 6; spawn(order[i % 4], 360 + col * 80 + (row % 2) * 30, FLOOR - 50 - row * 78); }
  spawn('gold', CX + 40, 260);
  for (let i = 0; i < 600; i++) step(1 / 120);

  function step(dt){
    const g = 3800 * dt * dt;
    for (const c of caps){
      if (c.out) continue;
      const vx = (c.x - c.px) * .996, vy = (c.y - c.py) * .996;
      c.px = c.x; c.py = c.y; c.x += vx; c.y += vy + g;
    }
    for (let it = 0; it < 6; it++){
      for (let i = 0; i < caps.length; i++){
        const a = caps[i]; if (a.out) continue;
        for (let j = i + 1; j < caps.length; j++){
          const b = caps[j]; if (b.out) continue;
          const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy, m = R * 2;
          if (d2 < m * m && d2 > .0001){
            const d = Math.sqrt(d2), o = (m - d) / 2, nx = dx / d, ny = dy / d;
            a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o;
          }
        }
        const dx = a.x - CX, dy = a.y - CY, d = Math.hypot(dx, dy), lim = RIN - R;
        if (d > lim){
          const nx = dx / d, ny = dy / d;
          a.x = CX + nx * lim; a.y = CY + ny * lim;
          const vx = a.x - a.px, vy = a.y - a.py, vn = vx * nx + vy * ny;
          a.px = a.x - (vx - vn * nx) * .97 + vn * nx * .25;
          a.py = a.y - (vy - vn * ny) * .97 + vn * ny * .25;
        }
        if (a.y > FLOOR - R){                 // 頸圈這一層當作球底
          a.y = FLOOR - R; const vy = a.y - a.py; a.py = a.y + vy * .25; a.px = a.x - (a.x - a.px) * .92;
        }
      }
    }
    for (const c of caps){ if (!c.out){ c.a += (c.x - c.px) / R * .9; c.ph += (c.y - c.py) / R * .7; } }
  }
  const energy = () => { let e = 0; for (const c of caps) if (!c.out) e += Math.abs(c.x - c.px) + Math.abs(c.y - c.py); return e; };

  function drawCap(x, y, a, ph, se){
    const col = S[se], e = Math.cos(ph) * .55 + .35 * Math.sign(Math.cos(ph) || 1);
    const pts = capPts(R, a, e);
    ctx.save(); ctx.translate(x, y);
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fillStyle = col.bot; ctx.fill();
    ctx.beginPath(); pts.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)); ctx.closePath(); ctx.fillStyle = col.top; ctx.fill();
    ctx.beginPath(); pts.slice(17).forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py));
    ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.lineJoin = 'round'; ctx.stroke();
    const g = ctx.createRadialGradient(-R * .36, -R * .4, R * .2, -R * .1, -R * .1, R * 1.25);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.55, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.26)');
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 4.4; ctx.beginPath(); ctx.arc(0, 0, R - 2.2, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath(); ctx.ellipse(-R * .34, -R * .4, R * .24, R * .12, -.66, 0, Math.PI * 2); ctx.fill();
    if (se === 'gold'){ ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(R * .3, R * .22, R * .07, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  function draw(){
    const k = s * dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.setTransform(k, 0, 0, k, -OX * k, -OY * k);
    ctx.save(); ctx.beginPath(); ctx.arc(CX, CY, 322, 0, Math.PI * 2); ctx.clip();
    caps.slice().sort((p, q) => p.y - q.y).forEach(c => drawCap(c.x, c.y, c.a, c.ph, c.s));
    ctx.restore();
  }

  let simUntil = 0, stirUntil = 0, raf = 0;
  function wake(ms = 2500){ simUntil = Math.max(simUntil, performance.now() + ms); if (!raf) raf = requestAnimationFrame(loop); }
  function loop(now){
    raf = 0;
    if (now < stirUntil){
      for (const c of caps){
        if (c.out) continue;
        const dx = c.x - CX, dy = c.y - CY, d = Math.hypot(dx, dy) || 1;
        if (dy > 40){
          const sw = 5 + Math.random() * 5, up = 5 + Math.random() * 9;
          c.px -= (-dy / d) * sw * .6; c.py -= (dx / d) * sw * .6;   // 繞著轉
          c.py += up * .5;                                             // 往上翻
        }
      }
    }
    step(1 / 120); step(1 / 120);
    draw();
    if (now < simUntil || energy() > 1.5) raf = requestAnimationFrame(loop);
  }
  const toStage = e => { const r = gm.getBoundingClientRect(); return [(e.clientX - r.left) / s, (e.clientY - r.top) / s]; };
  gm.addEventListener('pointerdown', e => {
    const [x, y] = toStage(e);
    if (!busy && Math.hypot(x - CX, y - CY) < 320 && y > 300){ stirUntil = performance.now() + 140; wake(2200); }
  });

  /* ───── 滑軌窗（窗內平面座標 109×153） ───── */
  const WIN = [0.9245, 0.3624, 325.2, 838.1];                 // a, b, 原點
  const winToStage = (u, v) => [WIN[2] + u * WIN[0], WIN[3] + u * WIN[1] + v];
  // 窗戶不大，扭蛋要跟真的一樣大，所以只放一段斜坡：從上面掉進來 → 滾下斜坡 → 擦過鈴鐺掉下去
  const RAILS = [[109,58,0,112]];
  const railY = (r, x) => r[1] + (x - r[0]) * (r[3] - r[1]) / (r[2] - r[0]);
  $('rails').innerHTML = RAILS.map(([x1, y1, x2, y2]) => `
      <rect x="101" y="${y1 - 8}" width="8" height="18" class="rail-bk"/>
      <polygon points="${x1},${y1 - 3.6} ${x2},${y2 - 3.6} ${x2},${y2 + 3.6} ${x1},${y1 + 3.6}" class="rail"/>
      <path d="M${x1} ${y1 + 2}L${x2} ${y2 + 2}" stroke="#C99A6A" stroke-width="1.8"/>`).join('');
  $('bell').innerHTML = `<rect x="0" y="112" width="24" height="5" rx="1" class="rail-bk"/><path d="M18 117V123" stroke="${INK}" stroke-width="2"/>
    <path d="M10 137a8 10 0 0 1 16 0v3.5H10z" fill="#E3A93A" stroke="${INK}" stroke-width="2"/><circle cx="18" cy="143" r="2.4" fill="${INK}"/>`;
  $('bell').style.transformOrigin = '18px 117px';   // 窗內平面座標
  const RR = 34;
  const onRail = (r, x) => [x, railY(r, x) - 3.6 - RR];
  const PATH = [
    { to:[66, -44], t:0 },
    { to:onRail(RAILS[0], 66), t:300, e:'in' },
    { to:onRail(RAILS[0], 36), t:560, e:'roll', bell:true },
    { to:[28, 210], t:380, e:'in' },
  ];
  const ease = { in:t => t * t, roll:t => t < .5 ? 1.8 * t * t + t * .1 : 1 - Math.pow(-2 * t + 2, 2) / 2 * .9 - (1 - t) * .1 };
  const winCap = $('winCap');
  function runRails(se, done){
    let i = 1, t0 = performance.now(), a = 0, ph = .6, [x, y] = PATH[0].to, from = PATH[0].to;
    (function f(now){
      const seg = PATH[i], k = Math.min(1, (now - t0) / (reduce ? 1 : seg.t)), e = (ease[seg.e] || (t => t))(k);
      const nx = from[0] + (seg.to[0] - from[0]) * e, ny = from[1] + (seg.to[1] - from[1]) * e;
      a += (nx - x) / RR; x = nx; y = ny;
      const [sx, sy] = winToStage(x, y);
      winCap.innerHTML = `<g transform="translate(${sx.toFixed(1)} ${sy.toFixed(1)})">${capSVG(RR, a, .5, se, 4.2)}</g>`;
      gearKick(.05);
      if (k >= 1){
        if (seg.bell){ const b = $('bell'); b.classList.remove('ring'); void b.getBoundingClientRect(); b.classList.add('ring'); }
        from = seg.to; i++; t0 = now;
        if (i >= PATH.length){ winCap.innerHTML = ''; done(); return; }
      }
      requestAnimationFrame(f);
    })(t0);
  }

  /* ───── 齒輪舷窗（平面座標 113×113，圓心 56.4） ───── */
  function gearPath(n, ro, ri){
    const p = []; for (let i = 0; i < n; i++){
      const a0 = (i / n) * Math.PI * 2, w = Math.PI * 2 / n;
      [[a0, ri],[a0 + w * .18, ro],[a0 + w * .5, ro],[a0 + w * .68, ri]].forEach(([a, r]) => p.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`));
    } return 'M' + p.join('L') + 'Z';
  }
  const GEARS = [
    { x:46, y:66, n:14, ro:32, ri:26, c:'#E85D35', k:1 },
    { x:86, y:36, n:9, ro:20.5, ri:15.5, c:'#FAF4EA', k:-14 / 9 },
    { x:88, y:84, n:7, ro:15, ri:10.5, c:'#A9CBD8', k:-14 / 7 },
  ];
  $('gears').innerHTML = GEARS.map((g, i) => `<g id="gear${i}" transform="translate(${g.x} ${g.y})"><path d="${gearPath(g.n, g.ro, g.ri)}" class="gear" fill="${g.c}"/>
    <circle r="${g.ri * .42}" class="gear-hub"/><circle r="2.6" fill="${INK}"/>${i === 0 ? `<path d="M-16 0H16M0 -16V16" stroke="${INK}" stroke-width="2" opacity=".3"/>` : ''}</g>`).join('');
  let gearA = 0, gearV = 0, gRaf = 0;
  function renderGears(){ GEARS.forEach((g, i) => $('gear' + i).setAttribute('transform', `translate(${g.x} ${g.y}) rotate(${(gearA * g.k).toFixed(2)})`)); }
  function gearKick(v){ gearV = Math.max(gearV, v * 60); if (!gRaf) gRaf = requestAnimationFrame(gearLoop); }
  function gearLoop(){ gRaf = 0; gearA += gearV; gearV *= .93; renderGears(); if (gearV > .05) gRaf = requestAnimationFrame(gearLoop); }

  /* ───── 拉桿：在右側面的平面裡轉（平面→舞台：x=a·u，y=b·u+v） ───── */
  const lever = $('lever'), leverG = $('leverG'), hint = $('hint');
  const PV = [815.2, 929.2], FA = .9245, FB = -.355;
  const L = 116, A0 = 32.7, MAX = 80;                        // 桿長、靜止角（由垂直往順時針）、最多拉幾度
  const knob = $('knob'), rods = ['rodK','rodC','rodH'].map($);
  let angle = 0, busy = false, drag = null, viaKey = false;
  addEventListener('keydown', () => { viaKey = true; }, true);
  addEventListener('pointerdown', () => { viaKey = false; }, true);
  function setLever(a){
    angle = a;
    const t = (A0 + a) * Math.PI / 180, u = L * Math.sin(t), v = -L * Math.cos(t);
    const kx = PV[0] + FA * u, ky = PV[1] + FB * u + v;
    rods.forEach(r => { r.setAttribute('x2', kx.toFixed(1)); r.setAttribute('y2', ky.toFixed(1)); });
    knob.setAttribute('transform', `translate(${kx.toFixed(1)} ${ky.toFixed(1)})`);
  }
  function pointerAngle(e){
    const [x, y] = toStage(e), u = (x - PV[0]) / FA, v = (y - PV[1]) - FB * u;
    let a = Math.atan2(u, -v) * 180 / Math.PI - A0;
    if (a < -120) a += 360;
    return Math.max(0, Math.min(MAX, a));
  }
  leverG.addEventListener('pointerdown', e => {
    if (busy) return;
    e.preventDefault(); e.stopPropagation(); leverG.setPointerCapture(e.pointerId);
    drag = { x:e.clientX, y:e.clientY, moved:0, max:0, off:pointerAngle(e) - angle };
    lever.classList.add('drag'); hint.classList.add('off');
  });
  leverG.addEventListener('pointermove', e => {
    if (!drag) return;
    drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x, e.clientY - drag.y));
    const a = Math.max(0, Math.min(MAX, pointerAngle(e) - Math.min(drag.off, 20)));
    const prev = angle; setLever(a); drag.max = Math.max(drag.max, a);
    gearA += (a - prev) * 1.4; renderGears();
  });
  const endDrag = () => {
    if (!drag) return;
    const d = drag; drag = null; lever.classList.remove('drag');
    if (d.moved < 6) return autoPull();
    if (d.max > MAX * .72){ springBack(); dispense(); } else springBack();
  };
  leverG.addEventListener('pointerup', endDrag);
  leverG.addEventListener('pointercancel', endDrag);
  lever.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); if (!busy) autoPull(); } });
  lever.addEventListener('click', e => { if (e.detail === 0 && !busy) autoPull(); });   // 鍵盤觸發的 click
  function springBack(){
    const from = angle, t0 = performance.now();
    (function f(now){
      const k = Math.min(1, (now - t0) / (reduce ? 1 : 700));
      const v = from * Math.pow(1 - k, 2) + Math.sin(k * Math.PI * 3) * (1 - k) * -7 * (from / MAX);
      setLever(Math.max(-6, v));
      if (k < 1) requestAnimationFrame(f); else setLever(0);
    })(t0);
  }
  function autoPull(){
    if (busy) return;
    busy = true; hint.classList.add('off');
    const t0 = performance.now();
    (function f(now){
      const k = Math.min(1, (now - t0) / (reduce ? 1 : 420)), a = MAX * (1 - Math.pow(1 - k, 3));
      gearA += (a - angle) * 1.4; renderGears(); setLever(a);
      if (k < 1) requestAnimationFrame(f); else { springBack(); busy = false; dispense(); }
    })(t0);
  }

  /* ───── 出蛋口（平面座標 141.8×104） ───── */
  const CH = [0.9245, 0.3554, 314.9, 1051.7];
  const chToStage = (u, v) => [CH[2] + u * CH[0], CH[3] + u * CH[1] + v];
  const REST = (() => { const [x, y] = chToStage(70, 104); return [x, y - 36 - 9]; })();
  const chuteCap = $('chuteCap'), out = $('out');
  out.style.left = REST[0] + 'px'; out.style.top = REST[1] + 'px';
  function rollOut(se){
    return new Promise(res => {
      const [bx, by] = chToStage(78, 46), t0 = performance.now(), D = reduce ? 1 : 760;
      (function f(now){
        const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 2.4);
        const bounce = k > .62 ? Math.sin((k - .62) / .38 * Math.PI) * 9 * (1 - k) * 2.6 : 0;
        const x = bx + (REST[0] - bx) * e, y = by + (REST[1] - by) * e - bounce, sc = .5 + .5 * e;
        const shade = (1 - e) * .55;
        chuteCap.innerHTML = `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${sc.toFixed(3)})">${capSVG(36, -1.6 + e * 1.6, .5, se, 4.4)}<circle r="36" fill="#0B3F52" opacity="${shade.toFixed(2)}"/></g>`;
        if (k < 1) requestAnimationFrame(f); else res();
      })(t0);
    });
  }

  /* ───── 出貨流程 ───── */
  const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  function pick(){
    const left = IDEAS.filter(x => !got.includes(x.id));
    let pool = left.filter(x => x.s !== 'gold');
    const gold = left.find(x => x.s === 'gold');
    if (gold && (got.length >= 6 && Math.random() < .25 || pool.length === 0)) return gold;
    if (!pool.length) pool = IDEAS;
    return pool[Math.floor(Math.random() * pool.length)];
  }
  let current = null;
  async function dispense(){
    busy = true; lever.classList.add('busy'); hint.classList.add('off');
    out.hidden = true; out.classList.remove('open', 'wobble'); chuteCap.innerHTML = '';
    const idea = pick(); current = idea;
    renderPanel('wait');
    gearKick(.5);
    // 1. 攪動
    stirUntil = performance.now() + (reduce ? 0 : 950); wake(3200);
    await wait(1100);
    // 2. 球底最靠近出口的那一顆（同系列）沉進機身
    let cand = caps.filter(c => c.s === idea.s && !c.out);
    if (!cand.length) cand = caps.filter(c => !c.out);
    const c = cand.sort((p, q) => Math.hypot(p.x - CX, p.y - FLOOR) - Math.hypot(q.x - CX, q.y - FLOOR))[0];
    const sx = c.x, sy = c.y, t0 = performance.now();
    c.out = 1;
    await new Promise(res => (function f(now){
      const k = Math.min(1, (now - t0) / (reduce ? 1 : 620));
      const k1 = Math.min(1, k / .45), k2 = Math.max(0, (k - .45) / .55);
      c.x = c.px = sx + (CX - sx) * (1 - Math.pow(1 - k1, 2));
      c.y = c.py = sy + (FLOOR - R - 6 - sy) * (1 - Math.pow(1 - k1, 2)) + 150 * k2 * k2;
      c.a += .08; wake(400);
      if (k < 1) requestAnimationFrame(f); else res();
    })(t0));
    caps.splice(caps.indexOf(c), 1);
    setTimeout(() => { spawn(c.s, CX + (Math.random() - .5) * 80, 120); wake(2600); }, 1700);
    // 3. 滑軌窗
    await wait(160);
    await new Promise(res => runRails(idea.s, res));
    // 4. 從出蛋口滾出來
    await wait(120);
    const flap = $('flap'); flap.classList.remove('swing'); void flap.getBoundingClientRect(); flap.classList.add('swing');
    gearKick(.25);
    await rollOut(idea.s);
    chuteCap.innerHTML = '';
    out.querySelector('svg').innerHTML = capSplitSVG(36, idea.s);
    out.hidden = false; out.classList.add('wobble');
    renderPanel('ready');
    if (viaKey) out.focus({ preventScroll:true });
  }
  out.addEventListener('click', openCap);
  function openCap(){
    if (!current || out.classList.contains('open')) return;
    out.classList.remove('wobble'); out.classList.add('open');     // 上半掀開，紙條冒出來
    const isNew = !got.includes(current.id);
    if (isNew){ got.push(current.id); save(); }
    setTimeout(() => { renderPanel('slip', current, isNew); renderBook(isNew ? current.id : null); }, reduce ? 0 : 650);
    setTimeout(() => { out.classList.add('gone'); }, reduce ? 0 : 1500);
    setTimeout(() => { out.hidden = true; out.classList.remove('open', 'gone'); busy = false; lever.classList.remove('busy'); }, reduce ? 0 : 1900);
  }

  /* ───── 右側面板 ───── */
  const panel = $('panel');
  function slipHTML(x, isNew){
    const se = S[x.s];
    const link = x.link ? `<a class="slip__go" href="${x.link[0]}">${esc(x.link[1])} <i class="tri" aria-hidden="true"></i></a>` : '';
    const foot = x.src
      ? `<p class="slip__src">出處：<a href="${x.src[1]}" target="_blank" rel="noopener">${esc(x.src[0])}</a></p>`
      : `<div class="slip__try"><b>試試看</b><span>${esc(x.try)}</span>${link}</div>`;
    return `<div class="slip${x.s === 'gold' ? ' slip--gold' : ''}" style="--top:${se.top};--bot:${se.bot}">
      ${isNew ? '<span class="slip__new">NEW</span>' : ''}
      <div class="slip__f"><p class="slip__no"><i></i>${no(x.id)}<span>${esc(se.name)}</span><em>${se.en}</em></p><h2 class="slip__t">${esc(x.t)}</h2></div>
      <div class="slip__f"><p class="slip__b">${esc(x.b)}</p></div>
      <div class="slip__f">${foot}</div>
    </div>`;
  }
  function renderPanel(state, x, isNew){
    if (state === 'idle'){
      panel.innerHTML = `<div class="gcard"><p class="eyebrow mono"><b>?</b> HOW TO ／ 怎麼玩</p>
        <h2 class="gp__h display">拉一下拉桿。</h2>
        <p class="gp__p">按住機器右邊的橘色握把往下拉，或直接點一下。<br>扭蛋會沉進機身，滾過滑軌窗，從出蛋口出來。</p>
        <ul class="gp__series">${order.map(k => `<li style="--top:${S[k].top};--bot:${S[k].bot}"><i></i>${S[k].name}<small>${S[k].en}</small></li>`).join('')}</ul></div>`;
    } else if (state === 'wait'){
      panel.innerHTML = `<div class="gcard"><p class="eyebrow mono"><b>…</b> RUNNING ／ 運轉中</p><h2 class="gp__h display">轉呀轉……</h2><p class="gp__p">扭蛋正在機器裡滾，注意聽鈴鐺。</p></div>`;
    } else if (state === 'ready'){
      panel.innerHTML = `<div class="gcard"><p class="eyebrow mono"><b>!</b> READY ／ 出來了</p><h2 class="gp__h display">點一下扭蛋。</h2>
        <p class="gp__wait"><i></i>出蛋口有一顆 ${esc(S[current.s].name)}</p></div>`;
    } else {
      panel.innerHTML = slipHTML(x, isNew) + `<button type="button" class="press gp__again" id="again">再拉一次 <i class="tri" aria-hidden="true"></i></button>`;
      const sl = panel.querySelector('.slip'); if (!reduce) sl.classList.add('unfold');
      $('again').onclick = () => { if (!busy) autoPull(); };
    }
  }

  /* ───── 收集冊 ───── */
  const rows = $('rows');
  function renderBook(fresh){
    $('cntN').textContent = String(got.length).padStart(2, '0');
    rows.innerHTML = ['cook','keep','think','origin','gold'].map(k => {
      const list = IDEAS.filter(x => x.s === k), n = list.filter(x => got.includes(x.id)).length, se = S[k];
      return `<div class="brow${k === 'gold' ? ' brow--gold' : ''}${n === list.length ? ' full' : ''}" style="--top:${se.top};--bot:${se.bot}">
        <div class="brow__name"><b>${esc(se.name)}</b><small>${se.en} ／ ${n}／${list.length}</small></div>
        <div class="brow__slots">${list.map(x => got.includes(x.id)
          ? `<button type="button" class="bslot got${fresh === x.id ? ' fresh' : ''}" data-id="${x.id}" aria-label="${no(x.id)} ${esc(x.t)}">${no(x.id)}</button>`
          : `<span class="bslot" aria-label="尚未收集">${k === 'gold' ? '?' : String(x.id).padStart(2, '0')}</span>`).join('')}</div>
        <span class="brow__stamp">收齊</span></div>`;
    }).join('');
  }
  rows.addEventListener('click', e => {
    const b = e.target.closest('.bslot.got'); if (!b) return;
    const x = byId(+b.dataset.id); current = x;
    renderPanel('slip', x, false);
    (window.FL && FL.toEl) ? FL.toEl(panel) : panel.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block:'center' });
  });

  /* ───── 啟動 ───── */
  addEventListener('resize', fit);
  fit(); setLever(0); renderGears(); renderPanel('idle'); renderBook();
  if (got.length) hint.classList.add('off');
})();
