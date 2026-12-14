/* 食路｜報告控制台（只給報告的人用）
   在任何一頁按鍵盤左上角的 ` 鍵（Esc 下面、1 左邊）打開或關上。
   ・重設示範資料：貼文、聊天、約定、扭蛋收藏回到一開始的樣子（帳號不刪）
   ・登出
   ・首頁 01～05 站：直接跳到那一站（在別頁按也會先回首頁再跳）
   打開時也可以直接按數字鍵 0～5：0 重設、1～5 跳站。 */
(() => {
  const STATIONS = [['reel', '01', '裝載口'], ['apt', '02', '同一棟樓'], ['route', '03', '上路'], ['platform', '04', '月台'], ['arr', '05', '抵達']];
  const PAGES = [['index.html', '首頁'], ['market.html', '逛逛食物'], ['flow.html', '流動指南'], ['idea.html', '新思路'], ['recipes.html', '好味道'], ['about.html', '關於我們']];
  const home = document.body.dataset.page === 'home';
  let el = null;

  function toast(t){
    if (window.FLAuth && FLAuth.toast) return FLAuth.toast(t);
  }
  function resetData(){
    try { ['foodloop.state.v2', 'foodloop.ideas.v1'].forEach(k => localStorage.removeItem(k)); } catch(e) {}
    if (window.FLData) FLData.reset();
    dispatchEvent(new Event('fl:state'));
    toast('已重設成示範資料。');
    // 有用到這些資料的頁面重新整理一次，畫面才會全部回到初始
    if (/^(market|idea)$/.test(document.body.dataset.page)) setTimeout(() => location.reload(), 500);
  }
  function hop(id){
    close();
    if (home && window.FL && FL.hopTo) FL.hopTo(id);
    else location.href = `index.html#hop-${id}`;
  }
  function render(){
    const u = window.FLAuth && FLAuth.user && FLAuth.user();
    el.innerHTML = `<p class="demo__h mono">報告控制台<small>只有你看得到・按 \` 關上</small></p>
      <div class="demo__row"><button type="button" data-d="reset"><b class="mono">0</b>重設示範資料</button>
        <button type="button" data-d="out"${u ? '' : ' disabled'}>${u ? `登出（${u.name}）` : '目前未登入'}</button></div>
      <p class="demo__sub mono">HOME ／ 首頁跳站</p>
      <div class="demo__st">${STATIONS.map(([id, n, t]) => `<button type="button" data-hop="${id}"><b class="mono">${n}</b>${t}</button>`).join('')}</div>
      <p class="demo__sub mono">PAGES ／ 頁面</p>
      <div class="demo__pg">${PAGES.map(([h, t]) => `<a href="${h}">${t}</a>`).join('')}</div>`;
  }
  function open(){
    el = document.createElement('div');
    el.className = 'demo'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '報告控制台');
    if (typeof el.showPopover === 'function') el.popover = 'manual';
    document.body.appendChild(el);
    if (el.popover) el.showPopover();
    render();
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.d === 'reset') resetData();
      if (b.dataset.d === 'out' && window.FLAuth) { FLAuth.logout(); toast('已登出。'); render(); }
      if (b.dataset.hop) hop(b.dataset.hop);
    });
  }
  function close(){ if (el) { el.remove(); el = null; } }

  addEventListener('keydown', e => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
    if (e.code === 'Backquote' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); el ? close() : open(); return; }
    if (!el || typing) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    const m = e.code.match(/^(?:Digit|Numpad)([0-5])$/);
    if (m) { e.preventDefault(); const n = +m[1]; if (n === 0) resetData(); else hop(STATIONS[n - 1][0]); }
  });
})();
