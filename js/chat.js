/* 食路｜聊聊視窗（全站共用）
   在哪一頁打開都一樣：從右邊滑出來，不用跳回「逛逛食物」。
   資料讀寫 FLData（js/data.js）；狀態一變就發出 fl:state，讓逛逛食物的卡片和計數跟著更新。
   對方的回覆是模擬的。 */
(() => {
  const D = window.FLData; if (!D) return;
  const { S, save, stOf, byId, esc, pad, avC, photoOf, phHTML, gmap } = D;
  const $ = s => document.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const toast = t => (window.FLAuth && FLAuth.toast) ? FLAuth.toast(t) : null;
  const changed = () => dispatchEvent(new CustomEvent('fl:state'));

  /* ───── 視窗本體：頁面上沒有就自己加 ───── */
  if (!$('#chat')) document.body.insertAdjacentHTML('beforeend', `
<div class="scrim" id="scrim" hidden></div>
<aside class="chat" id="chat" role="dialog" aria-modal="true" aria-label="聊聊視窗" aria-hidden="true" tabindex="-1" data-lenis-prevent>
  <header class="chat__head">
    <div class="chat__who"><i class="av" id="chAv">小</i><div><b id="chName"></b><span class="mono" id="chSub">FL-02 ／ 約定好</span></div></div>
    <button type="button" class="x" id="chX" aria-label="關閉聊聊視窗">✕</button>
  </header>
  <div class="chat__item" id="chItem"></div>
  <ol class="steps mono" id="chSteps" aria-label="進度"><li>貼出來</li><li>約定好</li><li>碰個面</li><li>已流動</li></ol>
  <div class="chat__log" id="chLog" aria-live="polite"></div>
  <div class="chat__quick" id="chQuick"></div>
  <form class="chat__form" id="chForm" autocomplete="off">
    <input id="chInput" maxlength="60" placeholder="輸入訊息…" aria-label="訊息">
    <button class="send" type="submit">送出</button>
  </form>
  <div class="chat__act" id="chAct"></div>
  <p class="chat__safe">建議約在公共場所，交接時看一下食物的狀態。</p>
</aside>`);

  const chat = $('#chat'), scrim = $('#scrim'), log = $('#chLog');
  let cur = null, lastFocus = null;
  const STEPS = ['貼出來', '約定好', '碰個面', '已流動'];

  const msgs = id => S.chats[id] || (S.chats[id] = []);
  function pushMsg(id, m){
    msgs(id).push(m); S.at[id] = Date.now();
    if (m.k === 'them' && !(cur && cur.id === id)) S.unread[id] = true;   // 對方回覆時聊天視窗沒開著＝未讀
    save(); if (cur && cur.id === id) addBubble(m);
    dispatchEvent(new CustomEvent('fl:chat', { detail:{ open: !!cur } }));
  }
  window.FLOpenChat = id => (window.FLAuth ? FLAuth.need : (f => f()))(() => {
    document.querySelectorAll('dialog[open]').forEach(d => d.close());       // 例如逛逛食物的詳情視窗
    openChat(id);
  }, 'chat');

  function openChat(id){
    const p = byId(id); if (!p) return;
    cur = p; lastFocus = document.activeElement;
    S.meta[id] = { title:p.title, nick:p.nick, type:p.type, shop:!!p.shop, photo:photoOf(p) || '' };
    delete S.unread[id]; S.at[id] = S.at[id] || Date.now(); save();
    dispatchEvent(new CustomEvent('fl:chat', { detail:{ open:true } }));
    if (!msgs(id).length) { msgs(id).push({ k:'sys', text:`你正在跟 ${p.nick} 聊「${p.title}」。先打個招呼，或直接提出約定。` }); save(); }
    $('#chAv').textContent = [...p.nick][0]; $('#chAv').dataset.c = avC(p.nick);
    $('#chName').textContent = p.nick;
    const src = photoOf(p);
    $('#chItem').innerHTML = `<div class="thumb">${phHTML(p)}${src ? `<img src="${esc(src)}" alt="">` : ''}</div>
      <div class="info"><b>${esc(p.title)}</b><span class="tag tag--${p.type}">${p.type === 'want' ? '我想找' : '我有多的'}</span>${esc(p.qty)}<br>${esc(window.FLData.when(p))}・${esc(p.place)}</div>`;
    log.innerHTML = '';
    msgs(id).forEach(m => addBubble(m, true));
    renderSteps(); renderQuick(); renderAct();
    scrim.hidden = false; chat.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(() => { scrim.classList.add('on'); chat.classList.add('on'); });
    setTimeout(() => $('#chInput').focus({ preventScroll:true }), 380);
    log.scrollTop = log.scrollHeight;
  }
  function closeChat(){
    if (!cur) return;
    chat.classList.remove('on'); scrim.classList.remove('on'); chat.setAttribute('aria-hidden', 'true');
    setTimeout(() => { scrim.hidden = true; }, 320);
    const id = cur.id; cur = null; changed();
    dispatchEvent(new CustomEvent('fl:chat', { detail:{ open:false, id } }));
    if (lastFocus && lastFocus.isConnected && lastFocus.focus) lastFocus.focus({ preventScroll:true });
  }
  window.FLCloseChat = closeChat;
  $('#chX').addEventListener('click', closeChat);
  scrim.addEventListener('click', closeChat);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && cur && !document.querySelector('dialog[open]')) closeChat(); });

  function addBubble(m, instant){
    const d = document.createElement('div');
    if (m.k === 'plan') {
      d.className = 'msg msg--plan' + (m.st === 'agreed' ? ' agreed' : m.st === 'cancel' ? ' cancel' : '');
      d.dataset.plan = '1';
      d.innerHTML = planHTML(m);
    } else {
      d.className = 'msg msg--' + m.k;
      d.textContent = m.text;
    }
    if (instant) d.style.animation = 'none';
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
    return d;
  }
  const planHTML = m => `<h4>約定卡</h4><dl><dt>時間</dt><dd>${esc(m.time)}</dd><dt>地點</dt><dd>${esc(m.place)}</dd></dl>
    <span class="st">${m.st === 'agreed' ? '對方已確認' : m.st === 'cancel' ? '已取消' : '等對方確認…'}</span>${m.st === 'agreed' ? '<span class="stamp">約定好</span>' + gmap(/中間|附近/.test(m.place) && cur ? cur.place : m.place) : ''}`;
  const lastPlan = id => [...msgs(id)].reverse().find(m => m.k === 'plan');
  const refreshPlanCard = m => {
    const el = [...log.querySelectorAll('[data-plan]')].pop(); if (!el) return;
    el.className = 'msg msg--plan' + (m.st === 'agreed' ? ' agreed fresh' : m.st === 'cancel' ? ' cancel' : ''); el.innerHTML = planHTML(m);
  };

  function renderSteps(){
    const st = stOf(cur);
    const now = st === 'done' ? 4 : st === 'agreed' ? 2 : 1;
    [...$('#chSteps').children].forEach((li, i) => { li.className = i < now ? 'done' : i === now ? 'now' : ''; });
    $('#chSub').textContent = st === 'done' ? 'FL-05 ／ 已流動' : st === 'agreed' ? 'FL-04 ／ 碰個面' : 'FL-02 ／ 約定好';
  }

  function renderQuick(){
    const p = cur, st = stOf(p), q = $('#chQuick');
    if (st !== 'open') { q.innerHTML = ''; return; }
    const list = p.type === 'want'
      ? ['還在找嗎？', '我有', `${p.day}${p.time} 前可以嗎？`, '在哪裡交接？']
      : ['還在嗎？', '我想要，可以嗎？', `${p.day}${p.time} 前可以嗎？`, '在哪裡交接？'];
    q.innerHTML = list.map(t => `<button type="button">${esc(t)}</button>`).join('');
  }
  $('#chQuick').addEventListener('click', e => { const b = e.target.closest('button'); if (b) send(b.textContent); });
  $('#chForm').addEventListener('submit', e => { e.preventDefault(); const i = $('#chInput'); const t = i.value.trim(); if (t) { i.value = ''; send(t); } });

  function send(text){
    const p = cur; if (!p) return;
    pushMsg(p.id, { k:'me', text });
    const r = reply(text, p);
    const typing = document.createElement('div'); typing.className = 'msg msg--them msg--typing'; typing.innerHTML = '<i></i><i></i><i></i>';
    setTimeout(() => { if (cur && cur.id === p.id) { log.appendChild(typing); log.scrollTop = log.scrollHeight; } }, 250);
    setTimeout(() => { typing.remove(); pushMsg(p.id, { k:'them', text:r }); }, reduce ? 300 : 1100 + Math.random() * 500);
  }
  function reply(t, p){
    if (/謝/.test(t)) return '不會，食物有去處就好。';
    if (/在哪|哪裡|地點|交接/.test(t)) return `我在${p.place}附近，公共場所比較安心。`;
    if (/幾點|時間|\d{1,2}[:：點]|可以嗎/.test(t)) return `可以。${p.day}${p.time} 前都行，按下面「約時間地點」確認一下吧。`;
    if (/還在/.test(t)) return p.type === 'want' ? '還在找喔！' : '還在喔，你什麼時候方便？';
    if (/我有|剛好有/.test(t)) return '太好了，正需要！我們約個時間吧。';
    if (/想要|我要/.test(t)) return '可以呀，留給你。我們約個時間吧。';
    return '收到。要不要直接約時間地點？';
  }

  /* ───── 可以約的時段 ─────
     從截止時間往前推 90、60、30、0 分鐘。跨過半夜就改寫成前一天，不會再出現「今天 23:00」其實是昨天的情況。
     你自己貼的（真的有時間的）貼文，還會拿掉已經過去、或 10 分鐘內來不及的時段。
     示範貼文的時間只是文字，不跟真實時鐘比，報告在哪個時段都能操作。 */
  const DAYS = ['今天', '明天', '後天'];
  function times(p){
    const d0 = Math.max(0, DAYS.indexOf(p.day)), [h, m] = p.time.split(':').map(Number);
    const end = d0 * 1440 + h * 60 + m;
    if (p.expired) return { list: [], late: true };
    let earliest = 0;
    if (p.mine && p.ts){                                     // 這篇是在 p.ts 那天貼的：換算成「現在」之後還來得及的時間
      const made = new Date(p.ts), now = new Date();
      const dayShift = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(made.getFullYear(), made.getMonth(), made.getDate())) / 864e5);
      earliest = (dayShift - (p.rebased || 0)) * 1440 + now.getHours() * 60 + now.getMinutes() + 10;   // 日期標籤已經挪到以今天為準（data.js 的 rebase）
    }
    const out = [];
    for (const back of [90, 60, 30, 0]){
      const t = end - back;
      if (t < 0 || t < earliest) continue;
      const di = Math.floor(t / 1440), mm = t % 1440;
      out.push(`${DAYS[di] || DAYS[2]} ${pad(Math.floor(mm / 60), 2)}:${pad(mm % 60, 2)}`);
    }
    return { list: out, late: p.mine && end < earliest - 10 };   // late：連截止時間都過了
  }

  function renderAct(){
    const p = cur, st = stOf(p), a = $('#chAct');
    if (st === 'done') { a.innerHTML = '<p class="act__done">這一站完成了。它沒有被丟掉，只是搬了家。</p>'; return; }
    if (st === 'agreed') {
      a.innerHTML = `<div class="act"><div class="act__btns">
          <button class="press" type="button" id="doneBtn">已交接 <i class="tri" aria-hidden="true"></i></button>
          <button class="press press--ghost" type="button" id="cancelBtn">取消約定</button></div></div>`;
      $('#doneBtn').onclick = () => {
        S.status[p.id] = 'done'; save();
        pushMsg(p.id, { k:'sys', text:'已流動。這份食物上路了，謝謝你。' });
        renderSteps(); renderQuick(); renderAct(); changed(); toast('已流動，今天又多一份。');
      };
      // 臨時不能去：先問一次，確定才取消；取消後通知對方，貼文重新開放
      $('#cancelBtn').onclick = () => {
        a.innerHTML = `<div class="act act--warn"><p class="act__q">確定要取消這次約定嗎？我們會通知 ${esc(p.nick)}，這份食物會重新開放給其他人。</p>
          <div class="act__btns"><button class="press" type="button" id="cancelYes">確定取消</button><button class="press press--ghost" type="button" id="cancelNo">先不要</button></div></div>`;
        $('#cancelNo').onclick = () => renderAct();
        $('#cancelYes').onclick = () => {
          const plan = lastPlan(p.id); if (plan) { plan.st = 'cancel'; if (cur && cur.id === p.id) refreshPlanCard(plan); }
          S.status[p.id] = 'open'; save();
          pushMsg(p.id, { k:'sys', text:`你取消了這次約定，已經通知 ${p.nick}。這份食物重新開放了。` });
          renderSteps(); renderQuick(); renderAct(); changed(); toast('已取消約定，通知對方了。');
          setTimeout(() => pushMsg(p.id, { k:'them', text:'沒關係，有空再約！' }), reduce ? 300 : 1400);
        };
        $('#cancelNo').focus();
      };
      return;
    }
    // 還沒約定：提出約定的面板
    const { list, late } = times(p);
    if (late || !list.length) {
      a.innerHTML = `<p class="act__done">${late ? '這則已經過了交接時間，沒辦法再約了。' : '時間有點趕，來不及約了。可以先聊聊，看對方能不能晚一點。'}</p>`;
      return;
    }
    const places = [p.place, '雙方中間的捷運站出口', '附近便利商店門口'];
    a.innerHTML = `<div class="act">
      <div class="act__row">
        <label class="f"><span>時間</span><select id="plTime">${list.map(x => `<option>${esc(x)}</option>`).join('')}</select></label>
        <label class="f"><span>地點</span><select id="plPlace">${places.map(x => `<option>${esc(x)}</option>`).join('')}</select></label>
      </div>
      <div class="act__btns"><button class="press" type="button" id="planBtn">約時間地點 <i class="tri" aria-hidden="true"></i></button></div></div>`;
    $('#planBtn').onclick = () => {
      const plan = { k:'plan', time:$('#plTime').value, place:$('#plPlace').value, st:'wait' };
      pushMsg(p.id, plan);
      $('#planBtn').disabled = true; $('#planBtn').textContent = '等對方確認…';
      setTimeout(() => {
        plan.st = 'agreed'; S.status[p.id] = 'agreed'; save();
        if (cur && cur.id === p.id) refreshPlanCard(plan);
        pushMsg(p.id, { k:'them', text:'好，就這樣。我會準時到。' });
        pushMsg(p.id, { k:'sys', text:'約定好了。碰面、交接完，記得按「已交接」。' });
        if (cur && cur.id === p.id) { renderSteps(); renderQuick(); renderAct(); }
        changed(); toast('約定好了。');
      }, reduce ? 400 : 1500);
    };
  }

  // 網址帶 ?chat=貼文編號：一進來就打開那段對話（從收件匣跳轉時用）
  const q = new URLSearchParams(location.search).get('chat');
  if (q && byId(q)) setTimeout(() => FL.afterSheet(() => window.FLOpenChat(q)), 300);
})();
