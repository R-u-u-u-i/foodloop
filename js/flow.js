/* 食路｜流動指南：左邊文字捲到中間時，右邊固定畫面切到那一站並播動作 */
(() => {
  // 卡片捲進畫面時才進場
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ const t = e.target; t.classList.add('in'); io.unobserve(t); setTimeout(() => t.style.setProperty('--d', '0s'), 1300); } }), { rootMargin:'0px 0px -12% 0px' });
  document.querySelectorAll('.rv').forEach(el => io.observe(el));

  const view = document.getElementById('rtView'), steps = [...document.querySelectorAll('.rstep')];
  const st = document.querySelector('.top__station'), cnt = document.getElementById('rtCount');
  const NAMES = ['貼出來', '約定好', '碰個面', '已流動'];
  let cur = 0, cT;
  function set(n){
    if (n === cur) return; cur = n;
    steps.forEach((s, i) => s.classList.toggle('on', i === n - 1));
    // 重新觸發動畫：先拿掉再加回
    view.dataset.s = '0'; void view.offsetWidth; view.dataset.s = String(n);
    if (st) st.textContent = `FL-0${n} ／ ${NAMES[n - 1]}`;
    clearTimeout(cT); cnt.textContent = '0128';
    if (n === 4) cT = setTimeout(() => { cnt.textContent = '0129'; }, 1100);
  }
  function check(){
    const mid = innerHeight * .5; let best = 1, d = 1e9;
    steps.forEach((s, i) => { const r = s.getBoundingClientRect(), c = (r.top + r.bottom) / 2, k = Math.abs(c - mid); if (k < d) { d = k; best = i + 1; } });
    const sec = document.getElementById('route').getBoundingClientRect();
    if (sec.bottom < innerHeight * .3 || sec.top > innerHeight * .45) { if (st && cur) st.textContent = 'GUIDE ／ 流動指南'; cur = 0; return; }
    set(best);
  }
  addEventListener('scroll', () => requestAnimationFrame(check), { passive: true });
  addEventListener('resize', check);
  steps[0].classList.add('on'); cur = 1; check();

  /* 一格一格滑：在四個站這一段，滾一下就用約 1 秒慢慢滑到下一站的正中間，
     到站後再停一下才接受下一次滾動。往上滾一樣一站一站退。 */
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const posOf = s => Math.round(s.getBoundingClientRect().top + scrollY + s.offsetHeight / 2 - innerHeight / 2);
  const GLIDE = 1000, REST = 650;
  let busy = false, until = 0;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function glide(to){
    busy = true;
    const from = scrollY, d = to - from, t0 = performance.now(), dur = reduce ? 0 : Math.min(1400, Math.max(650, GLIDE * Math.min(1.4, Math.abs(d) / innerHeight + .3)));
    (function f(now){
      const t = dur ? Math.min(1, (now - t0) / dur) : 1;
      const y = from + d * ease(t); (window.FL && FL.jump) ? FL.jump(y) : scrollTo({ top: y, behavior: 'instant' });
      if (t < 1) requestAnimationFrame(f); else { busy = false; until = performance.now() + REST; }
    })(t0);
  }
  function route(dy, e){
    const now = performance.now();
    const P = steps.map(posOf), y = scrollY, last = P.length - 1;
    const inZone = y >= P[0] - innerHeight * .85 && y <= P[last] + 2;
    if (busy || now < until){ if (inZone || busy){ e.preventDefault(); return true; } return false; }
    if (dy > 0 && inZone){
      const k = P.findIndex(p => p > y + 3);
      if (k === -1) return false;                       // 已在最後一站：放行
      if (k === 0 && y + dy < P[0] - innerHeight * .5) return false;   // 還沒靠近：正常捲
      e.preventDefault(); glide(P[k]); return true;
    }
    if (dy < 0 && y > P[0] + 3 && y <= P[last] + innerHeight * .5){
      let k = -1; for (let i = last; i >= 0; i--) if (P[i] < y - 3){ k = i; break; }
      if (k === -1) return false;
      e.preventDefault(); glide(P[k]); return true;
    }
    return false;
  }
  addEventListener('wheel', e => {
    const dy = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    if (Math.abs(dy) < 4 && !(busy || performance.now() < until)) return;   // 觸控板的微小抖動不算
    route(dy, e);
  }, { passive: false });
  addEventListener('keydown', e => {
    const k = e.key, dy = (k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !e.shiftKey)) ? 1 : (k === 'ArrowUp' || k === 'PageUp') ? -1 : 0;
    if (dy) route(dy * 100, e);
  });
  let ty = null;
  addEventListener('touchstart', e => { ty = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchmove', e => { if (ty === null) return; const dy = ty - e.touches[0].clientY; if (Math.abs(dy) > 12 && route(dy, e)) ty = null; else if (busy) e.preventDefault(); }, { passive: false });
  addEventListener('touchend', () => { ty = null; }, { passive: true });

  // 站號按鈕：慢慢滑到那一站
  document.querySelector('.rt__dots').addEventListener('click', e => {
    const b = e.target.closest('[data-go]'); if (!b || busy) return;
    glide(posOf(steps[Number(b.dataset.go) - 1]));
  });
})();