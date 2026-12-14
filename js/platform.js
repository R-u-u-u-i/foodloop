/* 食路 機械版｜第 4 幕：月台
   切換「我有多的／我想找」，公告板一格一格翻到新內容。資料和逛逛食物共用。 */
(() => {
  const $ = id => document.getElementById(id);
  // 公告板直接讀「逛逛食物」的貼文（js/data.js），兩邊的品名、數量、地點、時間一致；你自己貼的也會上板
  const DAYS = ['今天', '明天', '後天'];
  function board(kind){
    const D = window.FLData;
    if (!D) return [];
    return D.all()
      .filter(p => !p.shop && !p.expired && p.type === kind && D.stOf(p) === 'open')
      .map(p => ({ p, k: Math.max(0, DAYS.indexOf(p.day)) * 1440 + (([h, m]) => h * 60 + m)(p.time.split(':').map(Number)) }))
      .sort((a, b) => a.k - b.k)
      .map(({ p }) => [p.time, [...p.title].slice(0, 3).join(''), p.qty, (String(p.place).match(/(\S{2})區/) || [, [...String(p.place)].slice(0, 2).join('')])[1], p.day, p.id, p.title]);
  }
  const POOL = '食路番茄蔥蛋菜湯麵米豆瓜果葉橘蕉蘿蔔吐司香檸檬高麗一二三半把顆條盒';
  const rows = $('rows'), toggle = $('toggle'), title = $('boardTitle'), en = $('boardEn');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NAMELEN = 3;

  // 建立 5 列；品名用翻牌格子
  rows.innerHTML = Array.from({ length: 5 }, () =>
    `<li><span class="t">--:--</span><span class="flap">${'<i>&nbsp;</i>'.repeat(NAMELEN)}</span><span class="qty"></span><span class="from"></span><span class="status"></span><a class="board__go" hidden></a></li>`).join('');
  const lis = [...rows.children];

  function flipTo(cell, ch, delay) {
    if (reduce) { cell.textContent = ch; return; }
    let n = 6 + Math.floor(Math.random() * 5);
    setTimeout(function step() {
      cell.classList.remove('tick'); void cell.offsetWidth; cell.classList.add('tick');
      cell.textContent = --n > 0 ? POOL[Math.floor(Math.random() * POOL.length)] : ch;
      if (n > 0) setTimeout(step, 55);
    }, delay);
  }

  // 超過五筆時，公告板每隔一段時間往上捲一列（像車站的時刻表），把後面的貼文輪流翻上來
  let kindNow = 'have', off = 0;
  function show(kind, keep) {
    if (!keep) off = 0;
    kindNow = kind;
    const all = board(kind), n = all.length;
    const list = n <= 5 ? all : Array.from({ length: 5 }, (_, r) => all[(off + r) % n]);
    title.textContent = kind === 'have' ? '即將發車' : '等待接駁';
    en.textContent = kind === 'have' ? 'DEPARTURES ／ 我有多的' : 'WAITING ／ 我想找';
    lis.forEach((li, r) => {
      const [t, name, qty, from, day, id, full] = list[r] || ['--:--', '', '', '', '', '', ''];   // 不足五筆：空列
      const go = li.querySelector('.board__go');   // 點一列：直接打開那則貼文
      go.hidden = !id; if (id) { go.href = `market.html?see=${encodeURIComponent(id)}`; go.setAttribute('aria-label', `${full}，${qty}，${from}站，${day} ${t} 前，打開這則貼文`); }
      const base = r * 120;
      setTimeout(() => {
        li.querySelector('.t').textContent = t;
        li.querySelector('.qty').textContent = qty;
        li.querySelector('.from').textContent = from ? from + '站' : '';
        const st = li.querySelector('.status');
        st.className = name ? 'status status--' + kind : 'status';
        st.textContent = !name ? '' : day && day !== '今天' ? day : kind === 'have' ? '候車中' : '徵求中';
      }, reduce ? 0 : base + 200);
      const chars = [...name.padEnd(NAMELEN, '　')];
      [...li.querySelectorAll('.flap i')].forEach((c, i) => {
        const ch = chars[i] === '　' ? ' ' : chars[i];
        if (keep && c.textContent === ch) return;     // 輪播時只翻有變的格子，像真的翻牌機
        flipTo(c, ch, base + i * 60);
      });
    });
  }

  const board_ = $('board');
  let hover = false, seen = false;
  board_.addEventListener('mouseenter', () => { hover = true; });
  board_.addEventListener('mouseleave', () => { hover = false; });
  board_.addEventListener('focusin', () => { hover = true; });
  board_.addEventListener('focusout', () => { hover = false; });
  new IntersectionObserver(es => { seen = es.some(e => e.isIntersecting); }, { threshold: .35 }).observe(board_);
  if (!reduce) setInterval(() => {
    if (!seen || hover || document.hidden) return;          // 看不到、滑鼠在上面時先停
    if (board(kindNow).length <= 5) return;
    off++; show(kindNow, true);
  }, 9000);
  addEventListener('fl:state', () => { if (seen) show(kindNow, true); });   // 別的分頁貼了新的、或約好了：跟著更新

  toggle.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || toggle.dataset.v === b.dataset.v) return;
    toggle.dataset.v = b.dataset.v;
    toggle.querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', x === b));
    show(b.dataset.v);
    // 底下兩顆按鈕跟著開關走：貼一則開對應的表單，逛逛食物直接篩好那一種
    $('ctaPost').href = `market.html?post=1&as=${b.dataset.v}`;
    $('ctaBrowse').href = `market.html?type=${b.dataset.v}`;
    // 到位時圓鈕輕輕「壓扁再彈回」：有回彈感，但只在原地變形，不會超出外框
    const knob = toggle.querySelector('.toggle__knob');
    knob.classList.remove('settle');
    setTimeout(() => { void knob.offsetWidth; knob.classList.add('settle'); }, 330);
  });

  // 時鐘與本日流動計數
  const clock = $('clock');
  const tickClock = () => { const d = new Date(); clock.textContent = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  tickClock(); setInterval(tickClock, 15000);
  $('today').innerHTML = '0128'.split('').map(c => `<i>${c}</i>`).join('');

  // 捲到這一幕時才第一次翻牌
  let shown = false;
  new IntersectionObserver((es, io) => {
    if (es.some(e => e.isIntersecting) && !shown) { shown = true; show('have'); io.disconnect(); }
  }, { threshold: .35 }).observe($('board'));

  // 站名
  const st = $('station'), sec = $('platform');
  addEventListener('scroll', () => {
    const r = sec.getBoundingClientRect();
    if (r.top < innerHeight * .5 && r.bottom > innerHeight * .5 && st.textContent !== 'FL-04 ／ 月台') st.textContent = 'FL-04 ／ 月台';
  }, { passive: true });
})();
