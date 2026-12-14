/* 食路 機械版｜第 5 幕：抵達
   節點 1 車廂開進來｜節點 2 艙門打開｜節點 3 番茄跳上輸送帶、送進艙內｜節點 4 關門、蓋上「已流動」
   舞台座標：1700 × 1254（ChatGPT 收件艙 1254 畫布往右移 450） */
(() => {
  const $ = id => document.getElementById(id);
  const reel = $('arr'), stage = $('arrStage'), tomato = $('arrTomato'), clip = $('arrClip');
  const cart = $('arrCart'), dOpen = $('doorOpen'), dClosed = $('doorClosed'), stamp = $('stamp');
  const s5 = $('s5'), cnt = $('cnt');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const W = 1700, H = 1254;

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const inOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const outCubic = t => 1 - Math.pow(1 - t, 3);
  const outBack = t => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const poly = pts => `polygon(${pts.map(([x, y]) => `${(x / W * 100).toFixed(2)}% ${(y / H * 100).toFixed(2)}%`).join(',')})`;
  const last = new Map();
  const set = (el, prop, val) => { const k = el.id + prop; if (last.get(k) !== val) { last.set(k, val); el.style[prop] = val; } };

  // 車廂（沿用裝載機的車廂，縮小到 330px）
  const CS = 400 / 439, CART_STOP = [205, 800], CART_RUN = 860, DIR = [.9, .436];   // 沿車輪方向（等角斜線）開進來
  const cartClip = (x, y) => poly([[-3000, -3000], [W + 3000, -3000], [W + 3000, y + 138 * CS], [x + 385 * CS, y + 138 * CS], [x + 245 * CS, y + 198 * CS], [x + 48 * CS, y + 95 * CS], [-3000, y + 95 * CS]]);
  // 收件艙：開口左邊都在機器前面；開口裡面看得到；其他被機身擋住
  const CLIP_MACHINE = poly([[-3000, -3000], [955, -3000], [955, 525], [1350, 525], [1350, 900], [955, 900], [955, H + 3000], [-3000, H + 3000]]);
  const TOM_W = 140, TOM_RATIO = 1242 / 1126, TOM_BASE = 900;
  const CONV_A = [600, 905], CONV_MID = [700, 860], TRAY = [1175, 665];

  function place(cx, cy, rot = 0) {
    const h = TOM_W * TOM_RATIO;
    set(tomato, 'transform', `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0) rotate(${rot.toFixed(1)}deg) translate(${-TOM_W / 2}px,${(-h / 2).toFixed(1)}px) scale(${(TOM_W / TOM_BASE).toFixed(4)})`);
  }

  /* ---- 湯的拆解圖：一開始疊在碗上，出現時往上下拆開 ---- */
  const soup = $('soup'), soupImgs = [...soup.querySelectorAll('.soup img')];
  const setSoup = on => soupImgs.forEach((im, i) => {
    const cy = +im.dataset.cy;
    im.style.transform = on ? 'none' : `translateY(${((.8 - cy) * 100).toFixed(1)}%)`;
    im.style.transitionDelay = on ? `${(soupImgs.length - 1 - i) * .06 + .15}s` : '0s';
  });
  setSoup(false);

  /* ---- 版面 ---- */
  let s = 1, ox = 0, oy = 0, vw = 0, vh = 0, top = 0, span = 1, baseArea = null, mobileNow = false;
  // 蓋完章後鏡頭往左讓位，給湯的圖卡空間
  function fit(m) {
    const a = baseArea, shrink = mobileNow ? 0 : m * 340;
    const area = { x: a.x - m * vw * .04, y: a.y, w: a.w - shrink, h: a.h };
    const box = { x: 60, y: 140, w: 1640, h: 1080 };
    s = Math.min(area.w / box.w, area.h / box.h);
    ox = area.x + (area.w - box.w * s) / 2 - box.x * s;
    oy = area.y + (area.h - box.h * s) / 2 - box.y * s;
    set(stage, 'transform', `translate(${ox.toFixed(1)}px,${oy.toFixed(1)}px) scale(${s.toFixed(4)})`);
  }
  function layout() {
    vw = innerWidth; vh = innerHeight;
    const mobile = vw <= 820;
    const area = mobile ? { x: 8, y: vh * .36, w: vw - 16, h: vh * .6 } : { x: vw * .34, y: 80, w: vw * .64, h: vh - 110 };
    baseArea = area; mobileNow = mobile;
    fit(0);
    top = reel.getBoundingClientRect().top + scrollY; span = reel.offsetHeight - vh;
  }

  /* ---- 節點 ---- */
  const GATES = [.10, .28, .40, .62], DUR = [1.4, .8, 2.1, 1.1];
  const targetBeat = p => GATES.filter(g => p >= g).length;
  let beat = 0, cur = 0, prevT = 0;

  function door(open) {          // open：0 關、1 開；中間用以鉸鏈為軸的壓扁模擬轉動
    if (open < .5) { const k = 1 - open * 2; set(dClosed, 'transform', `scaleX(${Math.max(.04, k).toFixed(3)})`); set(dClosed, 'opacity', '1'); set(dOpen, 'opacity', '0'); }
    else { const k = (open - .5) * 2; set(dOpen, 'transform', `scaleX(${Math.max(.04, k).toFixed(3)})`); set(dOpen, 'opacity', '1'); set(dClosed, 'opacity', '0'); }
  }

  function render() {
    const b = beat;
    (window.FL ||= {}).arr = b;
    // 車廂開進來，慢慢停下
    // 起點放在畫面左邊外面：一開始看不到車廂，捲進來時才從左邊開進來（不會停在標題上）
    const run = Math.max(CART_RUN, (CART_STOP[0] + 440 + ox / s + 40) / DIR[0]);
    const ct = outCubic(clamp(b)), rem = (1 - ct) * run;
    const bump = b > 0 && b < 1 ? Math.abs(Math.sin(rem / 38 * Math.PI)) * 3 * (1 - ct) : 0;   // 輪子壓過軌道的小顛簸
    const cx = CART_STOP[0] - DIR[0] * rem, cy = CART_STOP[1] - DIR[1] * rem - bump;
    set(cart, 'transform', `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0) scale(${CS})`);
    set(cart, 'transformOrigin', '0 0');

    // 艙門：節點 2 打開，節點 4 關上
    let open = 0;
    if (b > 1 && b <= 3) open = inOut(clamp(b - 1));
    if (b > 3) open = 1 - inOut(clamp((b - 3) / .45));
    door(open);

    // 番茄
    let tx, ty, rot = 0, cp = 'none', vis = 1;
    const inCart = [cx + 220 * CS, cy + 80 * CS];
    if (b <= 2) { [tx, ty] = inCart; cp = cartClip(cx, cy); }
    else if (b < 3) {
      const t = b - 2;
      if (t < .25) {                                  // 跳上輸送帶
        const k = inOut(t / .25);
        tx = lerp(inCart[0], CONV_A[0], k); ty = lerp(inCart[1], CONV_A[1] - 62, k) - Math.sin(k * Math.PI) * 120; rot = k * 18;
        if (k < .3) cp = cartClip(cx, cy);
      } else if (t < .5) {                            // 在輸送帶上走一小段
        const k = (t - .25) / .25;
        tx = lerp(CONV_A[0], CONV_MID[0], k); ty = lerp(CONV_A[1], CONV_MID[1], k) - 62; rot = 18 + Math.sin(k * 9) * 3;
      } else {                                        // 從門前一躍，直接跳進艙口落在托盤上
        const k = inOut((t - .5) / .5);
        tx = lerp(CONV_MID[0], TRAY[0], k); ty = lerp(CONV_MID[1] - 62, TRAY[1], k) - Math.sin(Math.PI * Math.sqrt(k)) * 140; rot = 18 * (1 - k) - Math.sin(k * Math.PI) * 10;   // 拋物線頂點在門前，進艙口時已經在下降
        cp = CLIP_MACHINE;
      }
    } else { [tx, ty] = TRAY; cp = CLIP_MACHINE; }
    place(tx, ty, rot);
    set(clip, 'clipPath', cp);
    set(clip, 'opacity', String(vis));

    // 印章
    const st = clamp((b - 3.45) / .55);
    set(stamp, 'opacity', st > 0 ? '1' : '0');
    set(stamp, 'transform', `rotate(-12deg) scale(${st > 0 ? (2.2 - 1.2 * outBack(st)).toFixed(3) : 2.2})`);
    const done = b >= 3.7;
    fit(inOut(clamp((b - 3.55) / .45)));
    if (soup.classList.contains('on') !== done) { soup.classList.toggle('on', done); setSoup(done); }
    s5.classList.toggle('done', done);
    const c = done ? '0129' : '0128';
    if (cnt.textContent !== c) cnt.textContent = c;

    const stEl = $('station'), r = reel.getBoundingClientRect();
    if (r.top < vh * .5 && r.bottom > vh * .5 && stEl.textContent !== 'FL-05 ／ 抵達') stEl.textContent = 'FL-05 ／ 抵達';
  }

  let raf = 0;
  function tick(now) {
    raf = 0;
    const dt = Math.min(.05, (now - (prevT || now)) / 1000); prevT = now;
    const tp = clamp((scrollY - top) / span), d = tp - cur;
    cur = Math.abs(d) < .0003 ? tp : cur + d * (1 - Math.pow(.0009, dt));
    const tb = targetBeat(cur);
    if (beat !== tb) {
      const dir = Math.sign(tb - beat);
      const i = Math.min(DUR.length - 1, Math.floor(dir > 0 ? beat : beat - 1e-6));
      beat += dir * dt * (dir < 0 ? 1.8 : 1) * (1 + Math.max(0, Math.abs(tb - beat) - 1)) / DUR[i];
      if ((dir > 0 && beat > tb) || (dir < 0 && beat < tb)) beat = tb;
    }
    render();
    if (cur !== tp || beat !== tb) raf = requestAnimationFrame(tick); else prevT = 0;
  }
  const req = () => { if (!raf) raf = requestAnimationFrame(tick); };
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', () => { layout(); req(); });
  layout();
  addEventListener('fl:snap', () => { if (reduce) return; cur = clamp((scrollY - top) / span); beat = Math.max(0, targetBeat(cur) - 1); render(); req(); });   // 換站：直接到位，不倒播；到站後最後一段往前播（車廂開進來）
  cur = clamp((scrollY - top) / span);
  beat = reduce ? 4 : targetBeat(cur);
  render();

  // 頁尾放直式 LOGO
  if (window.FLLogo) $('footLogo').innerHTML = window.FLLogo.v;
})();
