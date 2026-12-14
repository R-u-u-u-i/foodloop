/* 食路 機械版｜第 2 幕：同一棟樓
   ・捲到節點 1：原本擠在一起的公寓，一層一層拆開（每層各自彈開）。
   ・捲到節點 2：每一戶的標籤浮現；「想找」的食物變成虛線框裡的淡影，表示缺。
   舞台座標：2000 × 2260（ChatGPT 零件的 1254 × 2048 畫布往右移 OX、往下移 OY） */
(() => {
  const $ = id => document.getElementById(id);
  const reel = $('apt'), stage = $('aptStage'), lines = $('aptLines'), sub = $('s2p');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const OX = 373, OY = 200, BASE = 1578;
  const M = {"apt_roof":{"x":218,"y":29,"w":818,"h":426},"apt_5f":{"x":218,"y":352,"w":810,"h":424},"apt_4f":{"x":218,"y":659,"w":811,"h":420},"apt_3f":{"x":217,"y":959,"w":813,"h":421},"apt_2f":{"x":218,"y":1266,"w":815,"h":426},"apt_1f":{"x":218,"y":1578,"w":815,"h":444},"food_scallion":{"x":440,"y":478,"w":344,"h":201},"food_eggs":{"x":485,"y":813,"w":246,"h":178},"food_oranges":{"x":476,"y":1077,"w":279,"h":228},"food_soup":{"x":457,"y":1380,"w":323,"h":215},"food_tomato":{"x":530,"y":1626,"w":170,"h":188}};

  // 由下而上：1F … 5F、屋頂；每層可以帶一樣食物
  const FLOORS = [
    { id: 'apt_1f',   food: 'food_tomato',   kind: 'want', fl: '1F', text: '想找一顆番茄', dest: true },
    { id: 'apt_2f', food: 'food_soup',     kind: 'have', fl: '2F', text: '多煮了一鍋湯' },
    { id: 'apt_3f', food: 'food_oranges',  kind: 'have', fl: '3F', text: '多了一袋橘子' },
    { id: 'apt_4f', food: 'food_eggs',     kind: 'want', fl: '4F', text: '想找兩顆蛋' },
    { id: 'apt_5f', food: 'food_scallion', kind: 'want', fl: '5F', text: '想找一把青蔥' },
    { id: 'apt_roof' },
  ];
  const K0 = .74, K1 = 1.12;          // 擠在一起 → 拆開
  const img = (id, cls = '') => { const m = M[id]; return `<img class="${cls}" src="${id === 'food_tomato' ? 'assets/tomato.svg' : `assets/building/${id}.webp`}" alt="" style="left:${m.x + OX}px;top:${m.y + OY}px;width:${m.w}px">`; };

  FLOORS.forEach((f, i) => {
    const g = document.createElement('div');
    g.className = 'floor'; g.style.zIndex = i + 1;
    let html = img(f.id);
    if (f.food) {
      html += img(f.food, 'food');
      if (f.kind === 'want') { const m = M[f.food]; html += `<span class="want-ring" style="left:${m.x + OX - 34}px;top:${m.y + OY - 30}px;width:${m.w + 68}px;height:${m.h + 60}px"></span>`; }
    }
    g.innerHTML = html;
    stage.appendChild(g);
    f.el = g; f.foodEl = g.querySelector('.food'); f.ring = g.querySelector('.want-ring');
    if (f.food) {
      const m = M[f.food];
      f.fc = [m.x + OX + m.w / 2, m.y + OY + m.h / 2];
      const lab = document.createElement('div');
      lab.className = 'label'; lab.style.zIndex = 20;
      lab.innerHTML = `<span class="mono"><span>${f.fl} ／ ${f.kind === 'have' ? 'HAVE' : 'WANT'}</span><span class="tag tag--${f.kind}">${f.kind === 'have' ? '我有多的' : '我想找'}</span></span><b>${f.text}</b>`;
      stage.appendChild(lab); f.label = lab;
      lines.insertAdjacentHTML('beforeend', `<polyline/><circle r="12"/>`);
      f.line = lines.lastElementChild.previousElementSibling; f.dot = lines.lastElementChild;
    }
  });
  // 樓層的位移：以 1F 為基準，k 越大樓層間距越大
  const dy = (f, k) => (M[f.id].y - BASE) * (k - 1);

  /* ---- 工具 ---- */
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const outBack = t => { const c = 1.4; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const inOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  /* ---- 版面 ---- */
  let s = 1, ox = 0, oy = 0, vw = 0, vh = 0, top = 0, span = 1;
  function layout() {
    vw = innerWidth; vh = innerHeight;
    const mobile = vw <= 820;
    const area = mobile ? { x: 8, y: vh * .30, w: vw - 16, h: vh * .68 } : { x: vw * .33, y: 78, w: vw * .65, h: vh - 100 };
    const box = { x: 0, y: 30, w: 2000, h: 2210 };
    s = Math.min(area.w / box.w, area.h / box.h);
    ox = area.x + (area.w - box.w * s) / 2 - box.x * s;
    oy = area.y + (area.h - box.h * s) / 2 - box.y * s;
    top = reel.getBoundingClientRect().top + scrollY; span = reel.offsetHeight - vh;
  }

  /* ---- 節點：捲到就觸發，照固定速度播 ---- */
  const GATES = [.1, .26, .42, .58, .74], DUR = [1.3, 1.0, 1.0, 1.0, 1.1];
  const targetBeat = p => GATES.filter(g => p >= g).length;
  let beat = 0, cur = 0, prevT = 0;

  // 焦點位置（拆開後兩組食物的中心高度）
  const yAt = f => f.fc[1] + dy(f, K1);
  const HAVE_Y = (yAt(FLOORS[1]) + yAt(FLOORS[2])) / 2, WANT_Y = (yAt(FLOORS[3]) + yAt(FLOORS[4])) / 2, ONE_Y = yAt(FLOORS[0]) - 60;
  const smooth = t => t * t * (3 - 2 * t);
  const CAPS = ['', '<b>2F、3F</b>｜多出來的，貼出來讓人帶走。', '<b>4F、5F</b>｜缺的也可以貼，等人接上。', '不是誰給誰，剛好接上而已。', '<b>1F</b>｜那顆番茄要去的地方，就在這裡。'];
  let capNow = -1;

  function render() {
    const b = beat;
    (window.FL ||= {}).apt = b;
    // 1) 拆開：每層錯開一點時間彈開（上面的樓層先動）
    FLOORS.forEach((f, i) => {
      const delay = (FLOORS.length - 1 - i) * .07;
      const t = clamp((Math.min(b, 1) - delay) / (1 - .35));
      f.k = K0 + (K1 - K0) * (b >= 1 ? 1 : outBack(t));
    });
    // 2) 焦點：先看「我有多的」兩戶，再看「我想找」兩戶，最後整棟
    const aHave = smooth(clamp(b - 1)) * (1 - smooth(clamp(b - 2)));
    const aWant = smooth(clamp(b - 2)) * (1 - smooth(clamp(b - 3)));
    const aOne = smooth(clamp(b - 4));                       // 最後：鏡頭停在 1F，番茄的目的地
    const a = aHave + aWant + aOne;
    const fy = a > 0 ? (aHave * HAVE_Y + aWant * WANT_Y + aOne * ONE_Y) / a : 1100;
    const z = 1 + .26 * (aHave + aWant) + .34 * aOne;
    const tx = ox + 1000 * s - 1000 * s * z, ty = lerp(oy, vh * .52 - fy * s * z, Math.min(1, a));
    stage.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${(s * z).toFixed(4)})`;
    const group = f => f.dest ? 'one' : f.kind || 'none';
    const dimOf = f => { const g = group(f); return (g === 'have' ? 0 : aHave) + (g === 'want' ? 0 : aWant) + (g === 'one' ? 0 : aOne); };
    FLOORS.forEach(f => {
      f.el.style.transform = `translate3d(0,${dy(f, f.k).toFixed(1)}px,0)`;
      f.el.style.opacity = (1 - .62 * Math.min(1, dimOf(f))).toFixed(3);
    });
    // 3) 標籤、虛線框、淡影
    FLOORS.filter(f => f.food).forEach(f => {
      const on = f.dest ? b > 4.3 : f.kind === 'have' ? b > 1.3 : b > 2.3;
      const dim = Math.min(1, dimOf(f));
      f.label.classList.toggle('on', on);
      f.label.style.filter = dim > .05 ? `opacity(${Math.max(0, 1 - 1.15 * dim).toFixed(2)})` : '';   // 鏡頭推到 1F 時，上面幾層的標籤完全淡出，不跟標題重疊
      if (f.ring) f.ring.classList.toggle('on', on);
      if (f.kind === 'want') f.foodEl.classList.toggle('ghost', on);
      if (f.dest) { f.foodEl.classList.toggle('dest-hidden', !on); f.foodEl.classList.toggle('dest', on); }
      const fy2 = yAt(f), lx = f.kind === 'have' ? 0 : 1440, ly = fy2 - 100;
      f.label.style.left = lx + 'px'; f.label.style.top = ly + 'px';
      const cy = f.fc[1] + dy(f, f.k);
      const ax = f.kind === 'have' ? lx + 560 : lx, ay = ly + 100;
      const px = f.fc[0] + (f.kind === 'have' ? -90 : 90);
      f.line.setAttribute('points', `${ax},${ay} ${(ax + px) / 2},${ay} ${px},${cy}`);
      f.dot.setAttribute('cx', px); f.dot.setAttribute('cy', cy);
      f.line.style.opacity = f.dot.style.opacity = on ? Math.max(0, 1 - 1.15 * dim).toFixed(2) : 0;   // 引線跟標籤一起淡出
    });
    // 4) 左欄說明跟著焦點換
    const ci = b < 1.3 ? 0 : b < 2.3 ? 1 : b < 3.3 ? 2 : b < 4.3 ? 3 : 4;
    if (ci !== capNow) {
      capNow = ci;
      sub.classList.remove('on');
      setTimeout(() => { if (capNow === ci) { sub.innerHTML = CAPS[ci]; sub.classList.toggle('on', ci > 0); } }, 220);
    }
    const st = $('station'), rr = reel.getBoundingClientRect(), inView = rr.top < vh * .5 && rr.bottom > vh * .5;
    if (inView && st.textContent !== 'FL-02 ／ 同一棟樓') st.textContent = 'FL-02 ／ 同一棟樓';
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
  addEventListener('fl:snap', () => { if (reduce) return; cur = clamp((scrollY - top) / span); beat = targetBeat(cur); render(); });   // 換站：直接到位，不倒播
  cur = clamp((scrollY - top) / span);
  beat = reduce ? 5 : targetBeat(cur);
  render();
})();
