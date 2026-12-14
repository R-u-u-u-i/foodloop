/* 食路 機械版｜第 3 幕：路線全景圖
   ・車廂跟著捲動沿軌道前進（往回捲就倒退），經過的站亮燈、小卡浮現。
   ・滑過建築會浮起，對應的小卡變色；點一下捲到那一幕。
   ・滑鼠移動時，地面／建築／標籤三層各自微微移動，做出縱深。 */
(() => {
  const $ = id => document.getElementById(id);
  const reel = $('route'), stage = $('routeStage'), track = $('track'), trail = $('trail');
  const cartEl = $('rcart'), lyLabel = $('lyLabel');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const inOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  /* ---- 公寓：用拆解圖的樓層，擠在一起當成外觀 ---- */
  const M = {"apt_roof":{"x":218,"y":29,"w":818},"apt_5f":{"x":218,"y":352,"w":810},"apt_4f":{"x":218,"y":659,"w":811},"apt_3f":{"x":217,"y":959,"w":813},"apt_2f":{"x":218,"y":1266,"w":815},"apt_1f":{"x":218,"y":1578,"w":815}};
  const K = .64, SC = .3, top0 = 29 + (29 - 1578) * (K - 1);
  const apt = document.querySelector('.bld--apt');
  ['apt_1f', 'apt_2f', 'apt_3f', 'apt_4f', 'apt_5f', 'apt_roof'].forEach((id, i) => {
    const m = M[id], y = m.y + (m.y - 1578) * (K - 1) - top0;
    apt.insertAdjacentHTML('beforeend', `<img src="assets/building/${id}.webp" alt="" style="left:${((m.x - 218) * SC).toFixed(1)}px;top:${(y * SC).toFixed(1)}px;width:${(m.w * SC).toFixed(1)}px;z-index:${i}">`);
  });
  apt.style.height = ((2022 - top0) * SC) + 'px';

  /* ---- 站點 ---- */
  const STATIONS = [
    { n: '01', step: '貼出來', fl: 'FL-01 裝載口', desc: '寫下是什麼、有多少', at: [470, 560], card: [250, 640] },
    { n: '02', step: '約定好', fl: 'FL-02 同一棟樓', desc: '私訊說好時間地點', at: [1040, 812], card: [830, 900] },
    { n: '03', step: '碰個面', fl: 'FL-04 月台', desc: '當面交接，看看狀態', at: [1470, 852], card: [1330, 262] },
    { n: '04', step: '已流動', fl: 'FL-05 抵達', desc: '按下「已流動」', at: [1760, 1060], card: [1960, 1120] },
  ];
  const total = track.getTotalLength();
  // 找每個站在軌道上的位置（取軌道上離站點最近的點）
  STATIONS.forEach(s => {
    let best = 0, bd = 1e9;
    for (let l = 0; l <= total; l += 4) { const p = track.getPointAtLength(l), d = Math.hypot(p.x - s.at[0], p.y - s.at[1]); if (d < bd) { bd = d; best = l; } }
    s.len = best; const p = track.getPointAtLength(best);
    lyLabel.insertAdjacentHTML('beforeend', `<span class="sdot" style="left:${p.x}px;top:${p.y}px">${s.n}</span>
      <div class="scard" style="left:${s.card[0]}px;top:${s.card[1]}px"><span class="mono">${s.fl}</span><b>${s.step}</b><span>${s.desc}</span></div>`);
  });
  const dots = [...lyLabel.querySelectorAll('.sdot')], cards = [...lyLabel.querySelectorAll('.scard')];

  /* ---- 建築：滑過、點擊 ---- */
  document.querySelectorAll('.bld').forEach(b => {
    const i = +b.dataset.st;
    b.insertAdjacentHTML('beforeend', `<span class="go mono">${b.getAttribute('aria-label').split(' ')[0]}<i class="tri" aria-hidden="true"></i></span>`);
    b.addEventListener('mouseenter', () => cards[i].classList.add('hot'));
    b.addEventListener('mouseleave', () => cards[i].classList.remove('hot'));
    b.addEventListener('focus', () => cards[i].classList.add('hot'));
    b.addEventListener('blur', () => cards[i].classList.remove('hot'));
    b.addEventListener('click', () => hop(b));
  });

  /* ---- 換站：點建築直接到那一站的開頭 ----
     不用平滑捲動一路滑過去（會讓沿途的動畫倒播、或被停靠點一站一站擋住），
     改成畫面先淡出、亮一下站牌，跳到那一站，再淡入；到站後那一幕從頭往前播。 */
  const hopEl = document.createElement('div');
  hopEl.className = 'hop'; hopEl.setAttribute('aria-hidden', 'true');
  hopEl.innerHTML = '<div class="hop__sign mono"><b></b><span></span></div>';
  document.body.appendChild(hopEl);
  let hopping = false;
  const hop = b => hopTo(b.dataset.go, b.getAttribute('aria-label'));
  const LABELS = { reel: 'FL-01 裝載口', apt: 'FL-02 同一棟樓', route: 'FL-03 上路', platform: 'FL-04 月台', arr: 'FL-05 抵達' };
  function hopTo(goId, label = LABELS[goId] || '') {
    if (hopping) return;
    const t = document.getElementById(goId); if (!t) return;
    // 落點：01 停在番茄到漏斗上方（裝載口出現）；05 停在車廂即將開進來；其他站在開頭往下一點
    const AT = { reel: .29, arr: .12 };
    const target = () => t.offsetTop + (t.id in AT ? (t.offsetHeight - innerHeight) * AT[t.id] : t.classList.contains('reel') ? innerHeight * .3 : 0);
    const [code = '', ...rest] = label.split(' ');
    const go = () => {
      FL.holdSkip && FL.holdSkip(true);
      FL.jump ? FL.jump(target()) : scrollTo({ top: target(), behavior: 'instant' });
      dispatchEvent(new Event('fl:snap'));
      requestAnimationFrame(() => requestAnimationFrame(() => { FL.holdSkip && FL.holdSkip(false); }));
    };
    if (reduce) { go(); return; }
    hopping = true;
    hopEl.querySelector('b').textContent = code;
    hopEl.querySelector('span').textContent = rest.join(' ');
    hopEl.classList.remove('out'); hopEl.classList.add('on');
    setTimeout(() => {
      go();
      setTimeout(() => { hopEl.classList.add('out'); hopEl.classList.remove('on'); }, 260);
      setTimeout(() => { hopEl.classList.remove('out'); hopping = false; }, 260 + 420);
    }, 240);
  }

  // 給報告控制台用：FL.hopTo('arr', 'FL-05 抵達')；從別頁帶 #hop-arr 過來也會直接到站
  (window.FL ||= {}).hopTo = hopTo;
  addEventListener('load', () => {
    const m = location.hash.match(/^#hop-(\w+)$/);
    if (m) { history.replaceState(null, '', location.pathname); setTimeout(() => hopTo(m[1]), 200); }
  });

  /* ---- 版面 ---- */
  let s = 1, ox = 0, oy = 0, vw = 0, vh = 0, top = 0, span = 1;
  function layout() {
    vw = innerWidth; vh = innerHeight;
    const mobile = vw <= 820;
    const area = mobile ? { x: 4, y: vh * .32, w: vw - 8, h: vh * .64 } : { x: vw * .3, y: 70, w: vw * .69, h: vh - 90 };
    const box = { x: 100, y: 120, w: 2240, h: 1180 };
    s = Math.min(area.w / box.w, area.h / box.h);
    ox = area.x + (area.w - box.w * s) / 2 - box.x * s;
    oy = area.y + (area.h - box.h * s) / 2 - box.y * s;
    stage.style.transform = `translate(${ox}px,${oy}px) scale(${s})`;
    top = reel.getBoundingClientRect().top + scrollY; span = reel.offsetHeight - vh;
  }

  /* ---- 捲動：車廂一站一站走 ----
     捲過每個站的位置，車廂就開往下一站；到站後停一下（最後一站停久一點）才會再往前，
     就算一次捲很多，也會一站一站停。往回捲就一站一站倒退。 */
  const GATES = [0, .22, .46, .7];            // 捲到這些位置，目標站就往前一站
  const DWELL = [700, 900, 900, 1800];         // 到站後停留（毫秒）
  const V = 420;                                // 行駛速度（舞台單位／秒）
  let cur = 0, prevT = 0, mx = 0, my = 0, px = 0, py = 0, dtNow = 0;
  let at = 0, cartL = 0, dwellUntil = 0, moving = false;
  const stLen = i => STATIONS[i].len;
  const scrollStation = () => GATES.filter(g => cur >= g).length - 1;

  function step(now) {
    const want = scrollStation();
    if (!moving && want !== at && now >= dwellUntil) {     // 停夠了才開往下一站
      at += Math.sign(want - at); moving = true;
    }
    if (moving) {
      const target = stLen(at), d = target - cartL;
      const v = Math.min(V, Math.max(90, Math.abs(d) * 3));  // 進站前減速
      cartL += Math.sign(d) * Math.min(Math.abs(d), v * dtNow);
      if (Math.abs(target - cartL) < .5) {
        cartL = target; moving = false; dwellUntil = now + DWELL[at];
        const dot = dots[at]; dot.classList.remove('arrive'); void dot.offsetWidth; dot.classList.add('arrive');
        cartEl.classList.remove('arrive'); void cartEl.offsetWidth; cartEl.classList.add('arrive');
      }
    }
    (window.FL ||= {}).routeDone = !moving && at === STATIONS.length - 1;
    return moving || want !== at;
  }

  function render() {
    const L = cartL, p = track.getPointAtLength(L), q = track.getPointAtLength(Math.min(total, L + 6));
    const flip = q.x < p.x ? -1 : 1;
    cartEl.style.transform = `translate(${p.x - 75}px,${p.y - 118}px) scaleX(${flip})`;
    trail.setAttribute('stroke-dasharray', `${L} 99999`);
    STATIONS.forEach((st, i) => { const lit = L >= st.len - 2; dots[i].classList.toggle('lit', lit); cards[i].classList.toggle('lit', lit); });
    // 滑鼠視差
    px += (mx - px) * .08; py += (my - py) * .08;
    document.querySelectorAll('#routeStage .layer').forEach(l => { const d = +l.dataset.depth; l.style.transform = `translate(${(px * d).toFixed(2)}px,${(py * d).toFixed(2)}px)`; });
    const stEl = $('station'), r = reel.getBoundingClientRect();
    if (r.top < vh * .5 && r.bottom > vh * .5 && stEl.textContent !== 'FL-03 ／ 上路') stEl.textContent = 'FL-03 ／ 上路';
  }
  let raf = 0;
  function tick(now) {
    raf = 0;
    const dt = Math.min(.05, (now - (prevT || now)) / 1000); prevT = now; dtNow = dt;
    const tp = clamp((scrollY - top) / span), d = tp - cur;
    cur = Math.abs(d) < .0003 ? tp : cur + d * (1 - Math.pow(.003, dt));
    const busy = reduce ? false : step(now);
    render();
    if (busy || cur !== tp || Math.abs(mx - px) > .01 || Math.abs(my - py) > .01) raf = requestAnimationFrame(tick); else prevT = 0;
  }
  const req = () => { if (!raf) raf = requestAnimationFrame(tick); };
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', () => { layout(); req(); });
  reel.addEventListener('pointermove', e => { if (reduce || e.pointerType !== 'mouse') return; mx = (e.clientX / vw - .5) * -2; my = (e.clientY / vh - .5) * -2; req(); });
  reel.addEventListener('pointerleave', () => { mx = my = 0; req(); });
  layout();
  addEventListener('fl:snap', () => {   // 換站：車廂直接停在該在的站，不一站一站開
    cur = clamp((scrollY - top) / span);
    at = reduce ? STATIONS.length - 1 : Math.max(0, scrollStation()); cartL = stLen(at); moving = false; dwellUntil = 0;
    render();
  });
  cur = clamp((scrollY - top) / span);
  at = reduce ? STATIONS.length - 1 : Math.max(0, scrollStation()); cartL = stLen(at);
  render(); req();
})();
