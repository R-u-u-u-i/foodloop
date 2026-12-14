/* 食路｜帳號（示範）＋登入視窗＋頁首頭像選單＋全站浮動「聊聊」
   ・這是前端示範：帳號資料只存在這台瀏覽器（localStorage），密碼從頭到尾不會被儲存或傳送。
   ・貼一則、我想要、我有、預留一份 這幾個動作要先登入：呼叫 FLAuth.need(() => 要做的事)。
   ・聊聊的對話存在逛逛食物的資料裡（foodloop.state.v2），這裡只讀出來列成清單。 */
(() => {
  const UKEY = 'foodloop.user.v1', AKEY = 'foodloop.accounts.v1', MKEY = 'foodloop.state.v2';
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch(e){ return d; } };
  const write = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch(e){} };
  const page = document.body.dataset.page || '';

  let user = read(UKEY, null);
  const listeners = [];
  const emit = () => { renderHead(); renderFab(); listeners.forEach(f => f(user)); };

  /* ───── 對外介面 ───── */
  let pending = null;
  window.FLAuth = {
    user: () => user,
    isShop: () => !!(user && user.type === 'shop'),
    onChange: f => listeners.push(f),
    // 已登入就直接做；沒登入先開登入視窗，登入成功後接著做
    need(fn, why){ if (user) { fn && fn(); return; } pending = fn || null; openLogin(why); },
    // 註冊頁用：建立帳號後直接登入
    register(profile){
      const acc = read(AKEY, {}); acc[profile.email] = profile; write(AKEY, acc);
      user = profile; write(UKEY, user); emit();
    },
    logout(){ user = null; write(UKEY, null); emit(); },
  };

  /* ───── 登入視窗（像一張登車票） ───── */
  const dlg = document.createElement('dialog');
  dlg.className = 'acc-dlg'; dlg.id = 'accDlg'; dlg.setAttribute('aria-labelledby', 'accH');
  dlg.innerHTML = `
    <div class="acc-stub" aria-hidden="true"><span class="mono">BOARDING PASS</span><i></i><b class="mono">FL</b></div>
    <form class="acc-form" novalidate>
      <div class="acc-head">
        <div><p class="eyebrow mono"><b>ID</b> LOG IN ／ 登入</p><h2 class="acc-h" id="accH">先登入，再上車。</h2><p class="acc-why" id="accWhy"></p></div>
        <button type="button" class="acc-x" aria-label="關閉">✕</button>
      </div>
      <label class="acc-f"><span>Email</span><input type="email" name="email" autocomplete="username" placeholder="例：tomato@foodloop.tw" required></label>
      <label class="acc-f"><span>密碼</span><input type="password" name="pw" autocomplete="current-password" placeholder="至少 6 個字" required></label>
      <p class="acc-note"><i class="acc-note__i" aria-hidden="true">!</i>這是示範網站：密碼不會被儲存或傳送，請不要輸入你真正在用的密碼。</p>
      <p class="acc-err" role="alert"></p>
      <div class="acc-foot"><a class="acc-link" id="accReg" href="register.html">還沒有帳號？註冊</a><button class="press" type="submit">登入 <i class="tri" aria-hidden="true"></i></button></div>
    </form>`;
  document.body.appendChild(dlg);
  const form = dlg.querySelector('form'), err = dlg.querySelector('.acc-err');
  let lastFocus = null;
  const WHY = { post:'登入後就能貼一則，讓多的食物上路。', chat:'登入後才能和對方聊聊、約時間地點。', resv:'登入後才能預留一份，拿到取貨碼。' };
  function openLogin(why){
    lastFocus = document.activeElement;
    $('#accWhy').textContent = WHY[why] || '登入後就能貼文、聊聊和預留。';
    $('#accReg').href = 'register.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search);
    err.textContent = ''; form.reset();
    if (!dlg.open) dlg.showModal();
    setTimeout(() => form.email.focus(), 60);
  }
  function closeLogin(){ pending = null; dlg.close(); }
  dlg.querySelector('.acc-x').addEventListener('click', closeLogin);
  dlg.addEventListener('click', e => { if (e.target === dlg) closeLogin(); });
  dlg.addEventListener('close', () => { if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll:true }); });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const email = form.email.value.trim().toLowerCase(), pw = form.pw.value;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.textContent = 'Email 格式看起來不太對。'; form.email.focus(); return; }
    if (pw.length < 6) { err.textContent = '密碼至少 6 個字（示範用，不會被儲存）。'; form.pw.focus(); return; }
    form.pw.value = '';                                  // 立刻清掉，不留在畫面或記憶體裡
    const acc = read(AKEY, {});
    user = acc[email] || { email, name: email.split('@')[0].slice(0, 10), type:'person' };
    if (!acc[email]) { acc[email] = user; write(AKEY, acc); }
    write(UKEY, user);
    const go = pending; pending = null;
    dlg.close(); emit(); toast(`歡迎上車，${user.name}。`);
    if (go) setTimeout(go, 120);
  });

  /* ───── 頁首：登入鈕／頭像選單 ───── */
  const head = document.querySelector('header.top');
  const slot = document.createElement('div'); slot.className = 'acc-slot';
  if (head) head.querySelector('.burger') ? head.querySelector('.burger').before(slot) : head.appendChild(slot);
  const initial = u => [...(u.type === 'shop' && u.shop ? u.shop : u.name)][0] || '我';
  function renderHead(){
    if (!user) {
      slot.innerHTML = `<button class="press press--sm press--ghost acc-in" type="button">登入</button>`;
      slot.querySelector('.acc-in').onclick = () => FLAuth.need(null);
      return;
    }
    const shop = user.type === 'shop';
    slot.innerHTML = `
      <button class="acc-me" type="button" aria-haspopup="menu" aria-expanded="false" aria-controls="accMenu" aria-label="我的帳號：${esc(user.name)}">
        <i class="acc-av${shop ? ' acc-av--shop' : ''}">${esc(initial(user))}</i></button>
      <div class="acc-menu" id="accMenu" role="menu" hidden>
        <div class="acc-menu__who"><i class="acc-av${shop ? ' acc-av--shop' : ''}">${esc(initial(user))}</i>
          <p><b>${esc(shop && user.shop ? user.shop : user.name)}</b><span class="mono">${shop ? 'SHOP ／ 商家' : 'MEMBER ／ 個人'}</span></p></div>
        <a role="menuitem" href="market.html?mine=1">我的貼文 <i class="tri" aria-hidden="true"></i></a>
        <button role="menuitem" type="button" data-acc="inbox">聊聊 <i class="tri" aria-hidden="true"></i></button>
        <button role="menuitem" type="button" data-acc="out" class="acc-menu__out">登出</button>
      </div>`;
    const me = slot.querySelector('.acc-me'), menu = slot.querySelector('.acc-menu');
    const set = on => { menu.hidden = !on; me.setAttribute('aria-expanded', String(on)); if (on) menu.querySelector('[role="menuitem"]').focus(); };
    me.onclick = () => set(menu.hidden);
    menu.addEventListener('click', e => {
      const b = e.target.closest('[data-acc]'); if (!b) return;
      set(false);
      if (b.dataset.acc === 'out') { FLAuth.logout(); toast('已登出。'); }
      if (b.dataset.acc === 'inbox') openInbox();
    });
    menu.addEventListener('keydown', e => {
      const items = [...menu.querySelectorAll('[role="menuitem"]')], i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown'){ e.preventDefault(); items[(i + 1) % items.length].focus(); }
      if (e.key === 'ArrowUp'){ e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
      if (e.key === 'Escape'){ set(false); me.focus(); }
    });
    document.addEventListener('click', e => { if (!slot.contains(e.target)) set(false); });
  }

  /* ───── 全站浮動「聊聊」 ───── */
  const fab = document.createElement('button');
  fab.className = 'acc-fab'; fab.type = 'button';
  fab.innerHTML = `<svg viewBox="0 0 40 36" aria-hidden="true"><path d="M6 3h28a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4H17l-8 7v-7H6a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4z" fill="#FAF4EA" stroke="#292827" stroke-width="3" stroke-linejoin="round"/><circle cx="13" cy="15" r="2.4" fill="#292827"/><circle cx="20" cy="15" r="2.4" fill="#292827"/><circle cx="27" cy="15" r="2.4" fill="#292827"/></svg><span>聊聊</span><b class="acc-fab__n" hidden></b>`;
  document.body.appendChild(fab);
  const box = document.createElement('aside');
  box.className = 'acc-inbox'; box.id = 'accInbox'; box.setAttribute('aria-label', '聊聊對話列表'); box.hidden = true;
  document.body.appendChild(box);
  fab.setAttribute('aria-controls', 'accInbox'); fab.setAttribute('aria-expanded', 'false');

  const state = () => read(MKEY, {});
  const threads = () => {
    const S = state(), meta = S.meta || {}, chats = S.chats || {}, at = S.at || {}, un = S.unread || {};
    return Object.keys(chats).filter(id => meta[id] && chats[id].some(m => m.k === 'me' || m.k === 'them' || m.k === 'plan'))
      .map(id => {
        const list = chats[id], last = [...list].reverse().find(m => m.k !== 'sys') || list[list.length - 1];
        const lastText = last.k === 'plan' ? `約定卡：${last.time}・${last.place}` : (last.k === 'me' ? '你：' : '') + last.text;
        return { id, ...meta[id], last: lastText, at: at[id] || 0, unread: !!un[id], agreed: (S.status || {})[id] === 'agreed' };
      }).sort((a, b) => b.at - a.at);
  };
  const ago = t => { if (!t) return ''; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? '剛剛' : m < 60 ? `${m} 分鐘前` : m < 1440 ? `${Math.round(m / 60)} 小時前` : `${Math.round(m / 1440)} 天前`; };
  function renderFab(){
    fab.hidden = !user || page === 'home';
    if (!user) { closeInbox(); return; }
    const n = threads().filter(t => t.unread).length, badge = fab.querySelector('.acc-fab__n');
    badge.hidden = !n; badge.textContent = n;
    fab.setAttribute('aria-label', n ? `聊聊，${n} 則未讀` : '聊聊');
  }
  function renderInbox(){
    const list = threads();
    box.innerHTML = `
      <header class="acc-inbox__head"><div><p class="eyebrow mono"><b>✉</b> INBOX ／ 聊聊</p><h2 class="acc-inbox__h">你的對話</h2></div>
        <button type="button" class="acc-x" aria-label="關閉對話列表">✕</button></header>
      ${list.length ? `<ul class="acc-threads">${list.map(t => `
        <li><button type="button" class="acc-thread${t.unread ? ' is-new' : ''}" data-id="${esc(t.id)}">
          <span class="acc-thread__ph">${t.photo ? `<img src="${esc(t.photo)}" alt="">` : ''}</span>
          <span class="acc-thread__txt"><b>${esc(t.title)} <em class="tag tag--${t.shop ? 'shop' : t.type}">${t.shop ? '商家' : t.type === 'want' ? '我想找' : '我有多的'}</em></b>
            <small>${esc(t.nick)}${t.agreed ? '・<span class="acc-ok">已約定</span>' : ''}・${ago(t.at)}</small>
            <span class="acc-thread__last">${esc(t.last)}</span></span>
          ${t.unread ? '<i class="acc-dot" aria-label="未讀"></i>' : ''}</button></li>`).join('')}</ul>`
        : `<div class="acc-empty"><p><b>還沒有對話。</b>在逛逛食物看到想要的、或手上剛好有的，按「我想要」或「我有」就能開始聊。</p><a class="press press--sm" href="market.html">去逛逛食物 <i class="tri" aria-hidden="true"></i></a></div>`}`;
    box.querySelector('.acc-x').onclick = () => { closeInbox(); fab.focus(); };
  }
  function openInbox(){
    if (!user) return FLAuth.need(openInbox, 'chat');
    renderInbox(); box.hidden = false; fab.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => box.classList.add('on'));
    const f = box.querySelector('.acc-thread, .press'); if (f) f.focus({ preventScroll:true });
  }
  function closeInbox(){ box.classList.remove('on'); fab.setAttribute('aria-expanded', 'false'); setTimeout(() => { if (!box.classList.contains('on')) box.hidden = true; }, 220); }
  fab.addEventListener('click', () => box.hidden ? openInbox() : closeInbox());
  box.addEventListener('click', e => {
    const t = e.target.closest('.acc-thread'); if (!t) return;
    closeInbox();
    if (window.FLOpenChat) window.FLOpenChat(t.dataset.id);
    else location.href = 'market.html?chat=' + encodeURIComponent(t.dataset.id);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) { closeInbox(); fab.focus(); } });
  document.addEventListener('click', e => { if (!box.hidden && !box.contains(e.target) && !fab.contains(e.target) && !e.target.closest('.acc-menu')) closeInbox(); });
  // 逛逛食物的聊天視窗開著時，浮動鈕先讓開
  window.addEventListener('fl:chat', e => { fab.classList.toggle('away', !!(e.detail && e.detail.open)); renderFab(); if (!box.hidden) renderInbox(); });
  addEventListener('storage', e => { if (e.key === MKEY) { renderFab(); if (!box.hidden) renderInbox(); } if (e.key === UKEY) { user = read(UKEY, null); emit(); } });

  /* ───── 需要登入的入口 ───── */
  // 頁首／選單的「貼一則」（首頁是連結，其他頁是按鈕）
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href*="post=1"], header.top [data-open-post], .menu__post');
    if (!a || user) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const href = a.getAttribute('href');
    FLAuth.need(() => { if (href) location.href = href; else if (window.FLOpenPost) window.FLOpenPost(); else location.href = 'market.html?post=1'; }, 'post');
  }, true);

  /* ───── 小提示 ───── */
  function toast(t){
    let el = document.querySelector('.acc-toast');
    if (!el) { el = document.createElement('p'); el.className = 'acc-toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = t; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2400);
  }
  window.FLAuth.toast = toast;

  emit();
})();
