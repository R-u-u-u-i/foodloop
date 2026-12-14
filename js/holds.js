/* 食路 機械版｜停靠點
   每一幕的最後一個畫面是「停靠點」：往下捲到這裡時，頁面會停一下，
   等這一幕的動畫播完再停留一下才放行。往上捲不受影響。
   滾輪、觸控、鍵盤會先被攔下；平滑捲動或慣性如果還是衝過頭，會被拉回停靠點。往上捲隨時放開。 */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const $ = id => document.getElementById(id);
  const FL = (window.FL ||= {});
  const reelPos = (id, f) => { const r = $(id); return r.offsetTop + (r.offsetHeight - innerHeight) * f; };

  const HOLDS = [
    { name: 'FL-02 同一棟樓', at: () => reelPos('apt', .84), ready: () => FL.apt >= 5, min: 1400, after: 1000 },
    { name: 'FL-03 上路',     at: () => reelPos('route', .9), ready: () => FL.routeDone, min: 2000, max: 15000, after: 1800 },
    { name: 'FL-04 月台',     at: () => $('platform').offsetTop, ready: () => true, min: 1600 },
    { name: 'FL-05 抵達',     at: () => reelPos('arr', .78), ready: () => FL.arr >= 4, min: 1800, after: 1400 },
  ];
  HOLDS.forEach(h => h.armed = true);

  let lock = null;           // { h, since }
  const MIN = 900, MAX = 8000;   // 一般最多停 8 秒；03 要等車廂一站一站開到終點，最多 15 秒

  function release() { lock = null; document.documentElement.classList.remove('holding'); }
  let lastY = scrollY;
  function check() {
    if (!lock) return;
    const now = performance.now(), t = now - lock.since;
    // 動畫播完後，再讓畫面停留一下（after）才放行
    if (lock.h.ready()) lock.readyAt ||= now; else lock.readyAt = 0;
    const settled = lock.readyAt && now - lock.readyAt > (lock.h.after ?? 700);
    if ((t > (lock.h.min || MIN) && settled) || t > (lock.h.max || MAX)) release();
    else requestAnimationFrame(check);
  }
  function engage(h, y) {
    h.armed = false;
    (FL.jump ? FL.jump(y) : scrollTo({ top: y, behavior: 'instant' }));
    lock = { h, y, since: performance.now() };
    lastY = y;
    document.documentElement.classList.add('holding');
    requestAnimationFrame(check);
  }
  // 往下捲動 dy 時，如果會越過還沒停過的停靠點，就先停在那裡
  function intercept(dy, e) {
    if (FL.skipHolds) return false;
    if (lock) {
      if (dy < -4) { release(); return false; }   // 明確往上捲才放開
      e.preventDefault(); return true;            // 往下、0、微小抖動：都擋住
    }
    if (dy <= 0) return false;
    const y0 = FL.sy ? FL.sy() : scrollY, y1 = y0 + dy;   // 平滑捲動時，用「最後會停在哪」來判斷
    for (const h of HOLDS) {
      const y = Math.round(h.at());
      if (h.armed && y0 < y - 2 && y1 >= y - 2) { e.preventDefault(); engage(h, y); return true; }
    }
    return false;
  }
  // 往回捲到停靠點上方，下次往下才會再停
  // 換站（點建築直接跳過去）：先放開停靠點，跳的這一下不攔
  FL.holdSkip = on => { FL.skipHolds = on; if (on) release(); lastY = scrollY; };
  addEventListener('scroll', () => {
    const y = scrollY;
    if (FL.skipHolds) { lastY = y; HOLDS.forEach(h => { if (!h.armed && y < h.at() - innerHeight * .6) h.armed = true; }); return; }
    if (lock) {
      if (y > lock.y + 2) (FL.jump ? FL.jump(lock.y) : scrollTo({ top: lock.y, behavior: 'instant' }));   // 被慣性／平滑捲動推過頭：拉回來
      else if (y < lock.y - innerHeight * .3) release();                    // 使用者往回拉：放開
    } else if (y > lastY && y - lastY < innerHeight * 1.2) {   // 只處理衝過頭；重新整理或跳轉這種大跳躍不攔
      for (const h of HOLDS) {
        const at = Math.round(h.at());
        if (h.armed && lastY < at - 2 && y >= at - 2) { engage(h, at); return; }
      }
    }
    HOLDS.forEach(h => { if (!h.armed && y < h.at() - innerHeight * .6) h.armed = true; });
    lastY = scrollY;
  }, { passive: true });

  addEventListener('wheel', e => {
    const dy = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    intercept(dy, e);
  }, { passive: false });

  let ty = null;
  addEventListener('touchstart', e => { ty = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchmove', e => {
    if (ty === null) return;
    const dy = ty - e.touches[0].clientY;
    if (intercept(dy, e)) ty = e.touches[0].clientY;
  }, { passive: false });

  addEventListener('keydown', e => {
    const k = e.key, page = innerHeight * .9;
    const dy = k === 'ArrowDown' ? 40 : (k === 'PageDown' || (k === ' ' && !e.shiftKey)) ? page : k === 'End' ? 1e6 : 0;
    if (dy && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) intercept(dy, e);
  });
})();
