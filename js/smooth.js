/* 食路｜平滑捲動（Lenis）
   每一頁最後載入。讓滾輪捲動帶一點慣性、慢慢停下來；所有跟著捲動的動畫也會一起變順。
   - 頁面裡自己會捲的區塊（聊聊、書、下拉選單、對話框…）照原本的方式捲，不接管
   - 網頁被鎖住（例如打開食譜書）時自動暫停
   - 各頁自己攔下的滾輪（停靠點、流動指南一站一站滑）會被尊重，不會兩邊搶
   - 系統開了「減少動態」就不啟用
   其他程式要捲動時請用 FL.jump / FL.glide / FL.toEl，才不會和平滑捲動打架 */
(() => {
  const FL = (window.FL ||= {});
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const easeOut = t => 1 - Math.pow(1 - t, 4);

  FL.sy = () => FL.lenis ? FL.lenis.targetScroll : scrollY;                       // 捲動最後會停在哪
  FL.jump = y => FL.lenis ? FL.lenis.scrollTo(y, { immediate:true, force:true }) : scrollTo({ top:y, behavior:'instant' });
  FL.glide = (y, duration) => {
    y = Math.max(0, y);
    if (FL.lenis) FL.lenis.scrollTo(y, { duration: duration ?? Math.min(1.6, .7 + Math.abs(y - scrollY) / innerHeight * .25), easing:easeOut, force:true });
    else scrollTo({ top:y, behavior: reduce ? 'auto' : 'smooth' });
  };
  FL.toEl = (el, block = 'center', duration) => {
    if (!el) return;
    const r = el.getBoundingClientRect();
    FL.glide(scrollY + r.top - (block === 'center' ? (innerHeight - r.height) / 2 : 96), duration);
  };

  if (reduce || !window.Lenis) return;
  const lenis = new Lenis({
    lerp:.09,
    allowNestedScroll:true,                 // 裡面自己能捲的區塊照原本的方式捲
    autoToggle:true,                        // 網頁被鎖住（overflow:hidden）時自動暫停
    stopInertiaOnNavigate:true,
    virtualScroll:d => !d.event.defaultPrevented,   // 被頁面自己攔下的滾輪不處理
  });
  FL.lenis = lenis;

  // 頁內連結（#…）：交給平滑捲動慢慢滑過去，停在頁首下方
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented) return;
    const id = decodeURIComponent(a.getAttribute('href').slice(1)); const t = id && document.getElementById(id);
    if (!t) return;
    e.preventDefault();
    const go = () => scrollY + t.getBoundingClientRect().top - 96;
    lenis.scrollTo(go(), { duration:1.4, easing:easeOut, force:true,
      onComplete:() => { const y = go(); if (Math.abs(y - scrollY) > 4) lenis.scrollTo(y, { duration:.5, easing:easeOut, force:true }); } });
    history.replaceState(null, '', '#' + id);
  });

  if (window.gsap){
    if (window.ScrollTrigger){ gsap.registerPlugin(ScrollTrigger); lenis.on('scroll', ScrollTrigger.update); }
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  } else {
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
})();
