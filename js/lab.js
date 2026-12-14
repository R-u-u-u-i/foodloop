/* 食路｜對照實驗：同一顆番茄（食路新思路頁的 B 單元）
   兩個觀察槽、同一顆多出來的番茄。拖時間軸（或按「開始觀察」）從第 1 天看到第 7 天：
   A 組沒有人知道，番茄一天天變老、最後被丟掉；B 組貼上食路，第 3 天被接手煮成湯，第 7 天留下一張「已流動」的票根。
   不存任何資料，只是一段可以來回拉的觀察。 */
(() => {
  const $ = id => document.getElementById(id);
  const sec = $('lab'); if (!sec) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const range = $('labRange'), play = $('labPlay'), end = $('labEnd'), digits = [...$('labDigits').children];
  const A = $('grpA'), B = $('grpB');
  const ticks = [...sec.querySelectorAll('.lab__ticks li')];

  // 每天的觀察紀錄（平平地記，不責備、也不歌頌）
  const LOG_A = ['放在冰箱角落。', '忘記了。', '有點軟了。', '被別的東西擋住了。', '還要嗎？', '算了吧。', '消失了。'];
  const LOG_B = ['貼出來：牛番茄 1 顆。', '樓下的人說他剛好缺。', '今晚的湯。', '熱熱的，喝掉一半。', '吃完了。', '碗洗好了。', '它有了下一站。'];
  // A 組：第幾天用第幾個番茄狀態（0 = 已經不在了）
  const STATE_A = [1, 1, 2, 2, 3, 4, 0];

  // 圖：ChatGPT 畫的四個狀態（assets/lab/）到了就用；還沒到先用首頁的番茄，以濾鏡模擬變老
  const tomA = [...A.querySelectorAll('.sp--t')], tomB = B.querySelector('.sp--t');
  tomA.forEach(img => {
    const s = img.dataset.s;
    img.onerror = () => { img.onerror = null; img.src = 'assets/tomato.svg'; img.classList.add('fb'); };
    img.src = `assets/lab/EX_tomato_${s}.png`;
  });
  tomB.onerror = () => { tomB.onerror = null; tomB.src = 'assets/tomato.svg'; tomB.classList.add('fb'); };
  tomB.src = 'assets/lab/EX_tomato_1.png';
  B.querySelectorAll('.sp--soup').forEach(img => {
    const k = img.dataset.k;
    img.onerror = () => { img.onerror = null; img.src = `assets/lab/soup_${k === 'full' ? 'full' : 'empty'}.webp`; img.classList.add('fb'); };
    img.src = `assets/lab/EX_soup_${k}.png`;            // clean＝洗好的碗：由 GPT 的空碗去掉湯痕和湯匙
  });

  const on = (el, v) => el.classList.toggle('on', !!v);
  const RIDE = 2800;   // 小車廂載走番茄的動畫長度（毫秒），和 css/idea.css 的 cartRide 一致
  let day = 0;

  function setDigits(d){
    const s = String(d).padStart(2, '0');
    digits.forEach((c, i) => { if (c.textContent !== s[i]) { c.textContent = s[i]; if (!reduce) { c.classList.remove('tick'); void c.offsetWidth; c.classList.add('tick'); } } });
  }
  function setLog(grp, d, text){
    const b = grp.querySelector('[data-log]'), s = grp.querySelector('[data-log-day]');
    s.textContent = `DAY ${String(d).padStart(2, '0')}`;
    if (b.textContent !== text) { b.textContent = text; if (!reduce) { b.classList.remove('swap'); void b.offsetWidth; b.classList.add('swap'); } }
  }

  function render(d){
    const prev = day; day = d;
    range.value = d; range.setAttribute('aria-valuetext', `第 ${d} 天`);
    ticks.forEach((t, i) => on(t, i + 1 === d));
    setDigits(d);
    // A 組
    const st = STATE_A[d - 1];
    tomA.forEach(img => on(img, +img.dataset.s === st));
    on(A.querySelector('.sp--gone'), d === 7);
    setLog(A, d, LOG_A[d - 1]);
    // B 組：第 2 天往第 3 天時，小車廂開進來把番茄載走
    const riding = !reduce && prev === 2 && d === 3;
    if (riding) { B.classList.remove('ride'); void B.offsetWidth; B.classList.add('ride'); clearTimeout(render.t); render.t = setTimeout(() => B.classList.remove('ride'), RIDE + 200); }
    else B.classList.remove('ride');
    on(tomB, d <= 2);
    on(B.querySelector('.sp--post'), d === 1);
    on(B.querySelector('.sp--bubble'), d === 2);
    on(B.querySelector('.sp--soup[data-k="full"]'), d === 3 || d === 4);
    on(B.querySelector('.sp--soup[data-k="empty"]'), d === 5);
    on(B.querySelector('.sp--soup[data-k="clean"]'), d === 6);
    on(B.querySelector('.sp--shine'), d === 6);
    on(B.querySelector('.sp--ticket'), d === 7);
    setLog(B, d, LOG_B[d - 1]);
    // 結論
    on(end, d === 7);
  }

  // 播放：一天約 1.8 秒，讓人看得到每天的變化；第 2→3 天等車廂開完再往下
  let timer = null;
  function stop(){ clearTimeout(timer); timer = null; play.classList.remove('on'); play.querySelector('span').textContent = day === 7 ? '再看一次' : '繼續觀察'; }
  function step(){
    if (day >= 7) return stop();
    render(day + 1);
    timer = setTimeout(step, day === 3 ? RIDE + 900 : 1800);
  }
  play.addEventListener('click', () => {
    if (timer) return stop();
    play.classList.add('on'); play.querySelector('span').textContent = '暫停';
    if (day >= 7) { render(1); timer = setTimeout(step, 1400); }
    else step();
  });
  range.addEventListener('input', () => { if (timer) stop(); render(+range.value); });

  render(1);
})();
