/* 食路｜註冊（示範）：選個人或商家，建立帳號後直接登入，回到原本要去的頁面。密碼只檢查長度，不會被儲存。 */
(() => {
  const form = document.getElementById('rgForm');
  const AREAS = ['大安','中正','中山','信義','松山','內湖','南港','士林','北投','萬華','大同','文山','永和','中和','板橋','三重','新莊','新店'];
  form.area.innerHTML = AREAS.map(a => `<option value="${a}區">${a}區</option>`).join('');
  const next = new URLSearchParams(location.search).get('next');
  const safeNext = next && /^[\w-]+\.html(\?[\w=&%-]*)?$/.test(next) ? next : 'market.html';   // 只接受站內頁面

  // 已經登入就不用再註冊
  if (window.FLAuth && FLAuth.user()) {
    form.querySelector('.rg__fields').insertAdjacentHTML('afterbegin',
      `<p class="rg__already">你已經以「${FLAuth.user().name}」登入了。<a class="acc-link" href="${safeNext}">回到剛才的頁面</a></p>`);
  }

  const isShop = () => form.type.value === 'shop';
  function setType(){
    form.querySelector('[data-for="person"]').hidden = isShop();
    form.querySelector('[data-for="shop"]').hidden = !isShop();
  }
  form.querySelectorAll('input[name="type"]').forEach(r => r.addEventListener('change', setType));
  setType();

  const err = (n, t) => { const e = form.querySelector(`[data-err="${n}"]`); if (e) e.textContent = t || ''; };
  ['name', 'shop', 'email', 'pw'].forEach(n => form[n].addEventListener('input', () => err(n)));

  form.querySelector('.rg__login').addEventListener('click', () => FLAuth.need(() => location.href = safeNext));

  form.addEventListener('submit', e => {
    e.preventDefault();
    let first = null; const bad = (n, t) => { err(n, t); if (!first) first = form[n]; };
    const email = form.email.value.trim().toLowerCase();
    if (isShop()) { if (!form.shop.value.trim()) bad('shop', '請寫店名。'); }
    else if (!form.name.value.trim()) bad('name', '請寫一個暱稱。');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) bad('email', 'Email 格式看起來不太對。');
    if (form.pw.value.length < 6) bad('pw', '密碼至少 6 個字（示範用，不會被儲存）。');
    if (first) { first.focus(); return; }
    form.pw.value = '';                                    // 密碼立刻清掉，不保存
    const shop = isShop();
    FLAuth.register(shop
      ? { email, type:'shop', name: form.shop.value.trim(), shop: form.shop.value.trim(), area: form.area.value }
      : { email, type:'person', name: form.name.value.trim() });
    FLAuth.toast('註冊完成，歡迎上車。');
    setTimeout(() => { location.href = safeNext; }, 700);
  });
})();
