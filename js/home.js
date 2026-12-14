/* 食路 機械版｜第 0～1 幕
   混合節奏：
   ・大的移動（番茄飛到漏斗上方、裝載機浮現、文字）跟著捲動，可以倒退。
   ・機械動作（掉進漏斗、拉桿、輸送帶、掉進車廂、車廂開走）捲到節點就觸發，
     照固定的速度自己播完；往回捲就倒著播。
   舞台座標：1360 × 1400（和 ChatGPT 零件的 1254 畫布同一套座標，車廂另外往右下移 110,170） */
(() => {
  const $ = id => document.getElementById(id);
  const reel = $('reel'), stage = $('stage'), tomato = $('tomato'), clip = $('clip');
  const lever = $('lever'), cart = $('cart'), slats = $('slats'), pass = $('pass'), body = $('body');
  const leader = $('leader'), line = $('leaderLine'), dot = $('leaderDot');
  const s0 = $('s0'), s1 = $('s1'), s1b = $('s1b'), station = $('station');
  const W = 1360, H = 1400;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mach = ['body', 'belt', 'lever'].map($);

  /* ---- 標題逐字浮現 ---- */
  const h = $('s0h');
  h.innerHTML = [...h.textContent].map((c, i) => `<span class="ch" style="animation-delay:${.25 + i * .07}s">${c}</span>`).join('');

  /* ---- 工具 ---- */
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const lerp = (a, b, t) => a + (b - a) * t;
  const inOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const easeIn = t => t * t * t;
  const outBack = t => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const last = new Map();
  const set = (el, prop, val) => { const k = el.id + prop; if (last.get(k) !== val) { last.set(k, val); el.style[prop] = val; } };

  /* ---- 輸送帶板條 ---- */
  const FL = [435, 760], BL = [575, 700], FR = [920, 995];
  const len = Math.hypot(FR[0] - FL[0], FR[1] - FL[1]);
  const u = [(FR[0] - FL[0]) / len, (FR[1] - FL[1]) / len], v = [BL[0] - FL[0], BL[1] - FL[1]];
  const GAP = 46, NS = Math.ceil(len / GAP) + 3;
  for (let i = 0; i < NS; i++) slats.insertAdjacentHTML('beforeend', '<line/>');
  const slatEls = [...slats.children];
  let lastOff = null;
  function drawSlats(off) {
    if (lastOff !== null && Math.abs(off - lastOff) < .3) return; lastOff = off;
    slatEls.forEach((el, i) => {
      const d = ((i * GAP + off) % (NS * GAP) + NS * GAP) % (NS * GAP) - GAP;
      const x = FL[0] + u[0] * d, y = FL[1] + u[1] * d;
      el.setAttribute('x1', x); el.setAttribute('y1', y);
      el.setAttribute('x2', x + v[0]); el.setAttribute('y2', y + v[1]);
    });
  }

  /* ---- 遮罩：番茄在機器、車廂裡面時被前方擋住 ---- */
  const poly = pts => `polygon(${pts.map(([x, y]) => `${(x / W * 100).toFixed(2)}% ${(y / H * 100).toFixed(2)}%`).join(',')})`;
  const CLIP_HOPPER = poly([[0, -600], [W, -600], [W, 161], [526, 161], [379, 236], [231, 161], [0, 161]]);
  const CLIP_TUNNEL = poly([[437, 690], [585, 632], [600, 645], [600, 712], [W + 3000, -170], [W + 3000, H + 2000], [437, H + 2000]]);
  const CART_DX = 110, CART_DY = 170;
  const cartClip = (dx, dy) => poly([[-600, -600], [W + 3000, -600], [W + 3000, 900 + dy], [1140 + dx, 900 + dy], [1000 + dx, 960 + dy], [803 + dx, 857 + dy], [-600, 857 + dy]]);

  /* ---- 版面 ---- */
  const TOM_RATIO = 1242 / 1126, TOM_BASE = 900;
  let s = 1, ox = 0, oy = 0, vw = 0, vh = 0;
  function layout() {
    vw = innerWidth; vh = innerHeight;
    const mobile = vw <= 820;
    const area = mobile
      ? { x: 12, y: vh * .40, w: vw - 24, h: vh * .58 }
      : { x: vw * .36, y: 76, w: vw * .61, h: vh - 110 };
    const box = { x: 40, y: -20, w: 1270, h: 1400 };
    s = Math.min(area.w / box.w, area.h / box.h);
    ox = area.x + (area.w - box.w * s) / 2 - box.x * s;
    oy = area.y + (area.h - box.h * s) / 2 - box.y * s;
    last.delete('stagetransform');
  }
  function placeTomato(cx, cy, w, rot = 0) {
    const hgt = w * TOM_RATIO;
    set(tomato, 'transform', `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg) translate(${(-w / 2).toFixed(1)}px,${(-hgt / 2).toFixed(1)}px) scale(${(w / TOM_BASE).toFixed(4)})`);
  }
  // 輸送帶的速度：短暫加速 → 等速 → 短暫減速（像真的機器，不是滑行）
  const cruise = (t, a = .14) => {
    const vm = 1 / (1 - a);
    if (t < a) return .5 * vm * t * t / a;
    if (t > 1 - a) return 1 - .5 * vm * (1 - t) * (1 - t) / a;
    return .5 * vm * a + vm * (t - a);
  };
  const shadow = $('shadow');
  const beltPt = t => [505 + 455 * t, 730 + 220 * t];

  /* ---- 捲動位置（加慣性） ---- */
  let reelTop = 0, reelSpan = 1, passH = 0;
  function measure() {
    reelTop = reel.getBoundingClientRect().top + scrollY;
    reelSpan = reel.offsetHeight - vh;
    passH = pass.offsetHeight;
  }
  const scrollP = () => clamp((scrollY - reelTop) / reelSpan);

  /* ---- 機械節點：捲過這些位置就觸發下一段 ----
     節點 1 = 番茄停在漏斗上方（由捲動帶到這裡）
     1→2 掉進漏斗｜2→3 拉桿｜3→4 輸送帶｜4→5 掉進車廂｜5→6 車廂開走 */
  const GATES = [.32, .42, .52, .72, .86];        // 進到第 2～6 節點的捲動位置
  const DUR = [.75, .9, 2.3, .85, 1.5];           // 每一段自己播放的秒數
  const targetBeat = p => 1 + GATES.filter(g => p >= g).length;

  let cur = 0, beat = 1, prevT = 0;

  function render() {
    const p = cur, b = beat;

    // 文字（跟著捲動）
    set(s0, 'opacity', String(1 - seg(p, .05, .13)));
    set(s1, 'opacity', String((seg(p, .22, .3) * (1 - seg(b, 5.4, 5.8))).toFixed(3)));
    set(s1b, 'opacity', String(seg(b, 5.5, 5.95).toFixed(3)));
    const stTxt = p < .12 ? 'FL-00 ／ 出發前' : 'FL-01 ／ 裝載口';
    if (station.textContent !== stTxt && document.getElementById('apt').getBoundingClientRect().top > vh * .5) station.textContent = stTxt;
    $('pct').textContent = String(Math.round(p * 100)).padStart(2, '0');
    set($('bar'), 'transform', `scaleX(${p.toFixed(3)})`);

    // 裝載機浮現（跟著捲動）
    const st = inOut(seg(p, .1, .24));
    mach.forEach(el => set(el, 'opacity', st.toFixed(3)));
    // 拉桿扳下時機身輕輕一震
    const shake = b > 2 && b < 3 ? Math.sin((b - 2) * Math.PI * 6) * (1 - (b - 2)) * 3 : 0;
    set(stage, 'transform', `translate(${(ox + shake * s).toFixed(1)}px,${(oy + (1 - st) * 60).toFixed(1)}px) scale(${s})`);

    // 番茄
    let cx, cy, w = 190, rot = 0, sh = null, clipPath = 'none', cdx = 0, cdy = 0, cartBump = 0, fade = 1;
    if (b <= 1) {                                       // 由捲動帶到漏斗上方
      const t = inOut(seg(p, .1, .28));
      const bigW = Math.min(vw * (vw <= 820 ? .6 : .3), vh * .34) / s;
      const big = [(vw / 2 - ox) / s, (vh * .5 - oy) / s];
      cx = lerp(big[0], 379, t); cy = lerp(big[1], -10, t); w = lerp(bigW, 190, t);
      // 停在漏斗上方時輕輕漂浮
      if (t >= 1) cy += Math.sin(performance.now() / 600) * 6;
    } else if (b < 2) {                                 // 掉進漏斗
      const t = easeIn(b - 1);
      cx = 379; cy = lerp(-10, 420, t); clipPath = CLIP_HOPPER;
    } else if (b < 3) {                                 // 拉桿：番茄在機器裡
      cx = 379; cy = 420; clipPath = CLIP_HOPPER;
    } else if (b < 4) {                                 // 從隧道出來，沿輸送帶走
      const t = lerp(-.45, 1, cruise(b - 3));
      const [bx, by] = beltPt(t); cx = bx; cy = by - 88;
      // 還在隧道裡才遮；一出隧道就整顆顯示（在機器前面）
      clipPath = t < .04 ? CLIP_TUNNEL : 'none';
      const dist = t * len;
      rot = Math.sin(dist / GAP * Math.PI * 2) * 2.2;        // 壓過每一條板條時輕輕晃
      cy += Math.abs(Math.sin(dist / GAP * Math.PI)) * -2.5;
      sh = [bx, by];
    } else if (b < 5) {                                 // 掉進車廂，落地輕輕回彈
      const t = b - 4, [ex, ey] = beltPt(1);
      cx = lerp(ex, 1080, inOut(t));
      cy = lerp(ey - 92, 1005, easeIn(Math.min(1, t * 1.25))) - Math.sin(Math.min(1, t * 1.25) * Math.PI) * 50;
      if (t > .8) { const k = (t - .8) / .2; cy -= Math.sin(k * Math.PI) * 14; cartBump = Math.sin(k * Math.PI) * 8; }
      clipPath = cartClip(CART_DX, CART_DY);
    } else {                                            // 車廂開走（慢慢加速）
      const t = b - 5;
      const e = t * t;
      cdx = e * 820; cdy = e * 397;
      cx = 1080 + cdx; cy = 1005 + cdy;
      clipPath = cartClip(CART_DX + cdx, CART_DY + cdy);
      fade = 1 - seg(t, .75, 1);
    }
    placeTomato(cx, cy, w, rot);
    if (sh) { set(shadow, 'opacity', '1'); set(shadow, 'transform', `translate(${sh[0].toFixed(1)}px,${sh[1].toFixed(1)}px) rotate(25.8deg) scale(1,.42)`); }
    else set(shadow, 'opacity', '0');
    set(clip, 'clipPath', clipPath);
    set(clip, 'opacity', String(fade));
    set(cart, 'transform', `translate3d(${cdx.toFixed(1)}px,${(cdy + cartBump).toFixed(1)}px,0)`);
    set(cart, 'opacity', String(Math.min(fade, st).toFixed(3)));

    // 拉桿：扳下去，停一下，彈回來
    let lv = 0;
    if (b > 2 && b < 3) { const t = b - 2; lv = t < .35 ? outBack(t / .35) : t < .6 ? 1 : 1 - inOut((t - .6) / .4); }
    set(lever, 'transform', `rotate(${(lv * 38).toFixed(2)}deg)`);
    stage.classList.toggle('lamp-on', b > 1.9 && b < 5.2);

    // 輸送帶：只有番茄在上面時轉動
    drawSlats(lerp(-.45, 1, cruise(clamp(b - 3))) * len);

    // 運輸標籤與引線
    const onPass = b > 3.25 && b < 4.6;
    pass.classList.toggle('on', onPass);
    leader.classList.toggle('on', onPass);
    if (onPass) {
      const ax = 720 + 40, ay = 300 + passH;
      const tx = cx - 20, ty = cy - 30;
      line.setAttribute('points', `${ax},${ay} ${ax},${ay + 40} ${tx},${ty}`);
      dot.setAttribute('cx', tx); dot.setAttribute('cy', ty);
    }
  }

  /* ---- 動畫迴圈 ---- */
  let raf = 0;
  function tick(now) {
    raf = 0;
    const dt = Math.min(.05, (now - (prevT || now)) / 1000); prevT = now;

    // 捲動位置：帶慣性地追上
    const tp = scrollP(), d = tp - cur;
    cur = Math.abs(d) < .0003 ? tp : cur + d * (1 - Math.pow(.0009, dt));   // 約 0.1 秒追上一半

    // 機械節點：照固定速度播到目標；落後越多播越快，倒退時也快一點
    const tb = targetBeat(cur);
    if (beat !== tb) {
      const dir = Math.sign(tb - beat);
      const i = clamp(Math.floor(dir > 0 ? beat : beat - 1e-6), 1, 5) - 1;
      const behind = Math.abs(tb - beat);
      const speed = (1 + Math.max(0, behind - 1) * 1.2) * (dir < 0 ? 1.8 : 1);
      beat += dir * dt * speed / DUR[i];
      if ((dir > 0 && beat > tb) || (dir < 0 && beat < tb)) beat = tb;
    }

    render();
    const floating = beat === 1 && seg(cur, .1, .28) >= 1;
    if (cur !== tp || beat !== tb || floating) raf = requestAnimationFrame(tick);
    else prevT = 0;
  }
  const req = () => { if (!raf) raf = requestAnimationFrame(tick); };

  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', () => { layout(); measure(); req(); });
  layout(); measure();
  addEventListener('fl:snap', () => { if (reduce) return; cur = scrollP(); beat = targetBeat(cur); render(); });   // 換站：直接到位，不倒播
  cur = reduce ? .845 : scrollP();
  beat = reduce ? 5 : targetBeat(cur);      // 重新整理時直接回到該在的狀態
  render(); req();
  stage.classList.add('ready');             // 位置擺好了才讓舞台出現
  if (reduce) removeEventListener('scroll', req);
})();
