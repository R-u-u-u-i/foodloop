/* 食路｜食在好味道：食譜販賣機
   滑過書背 → 書轉過來露出封面；點書或按鍵 → 螺旋轉、書掉進取書口 → 書在畫面中央翻開。 */
(() => {
  const $ = id => document.getElementById(id);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));

  const BOOKS = [
    { title:'太多了', en:'TOO MUCH', color:'org', desc:'一次收到一大袋？這本教你一口氣用掉很多的做法。', recipes:[
      { name:'番茄蛋花湯', img:'r01_tomato_egg_soup', time:'15 分鐘', tip:'番茄先炒過再加水，湯色和味道都會更濃。', ing:['番茄 3 顆','雞蛋 2 顆','青蔥 1 根','鹽 少許'], steps:['番茄切塊，下鍋用少許油炒到軟爛出汁。','加入約 600ml 水，煮滾後轉小火 5 分鐘。','蛋打散，繞圈淋入，加鹽、撒蔥花就完成。'] },
      { name:'涼拌小黃瓜', img:'r02_cucumber', time:'40 分鐘（含冷藏）', tip:'做好放冷藏可以吃兩三天，越放越入味。', ing:['小黃瓜 3 條','蒜頭 2 瓣','醬油 1 大匙','醋 1 大匙','糖 1 小匙'], steps:['小黃瓜拍裂切段，撒一點鹽靜置 10 分鐘。','倒掉出水，加入蒜末和所有調味料拌勻。','放冷藏 30 分鐘入味。'] },
    ] },
    { title:'太熟了', en:'OVERRIPE', color:'blue', desc:'軟掉、出斑點的蔬果，其實正是最甜的時候。', recipes:[
      { name:'香蕉燕麥鬆餅', img:'r03_banana_pancake', time:'15 分鐘', tip:'香蕉越熟越甜，完全不用加糖。', ing:['過熟香蕉 2 根','雞蛋 2 顆','燕麥片 4 大匙'], steps:['香蕉用叉子壓成泥。','加入雞蛋和燕麥片拌勻。','平底鍋抹薄油，小火煎到兩面金黃。'] },
      { name:'萬用番茄醬汁', img:'r04_tomato_sauce', time:'30 分鐘', tip:'放涼後分裝冷凍，煮麵、燉飯都能直接用。', ing:['偏軟的番茄 5 顆','洋蔥 半顆','蒜頭 2 瓣','橄欖油、鹽 適量'], steps:['洋蔥、蒜切末，用橄欖油炒香。','番茄切塊下鍋，邊煮邊壓碎。','小火煮 20 分鐘到濃稠，加鹽調味。'] },
    ] },
    { title:'快壞了', en:'HURRY UP', color:'ink', desc:'冰箱裡快撐不住的那些，今天就讓它們變成一餐。', recipes:[
      { name:'冰箱清空炒飯', img:'r05_fried_rice', time:'15 分鐘', tip:'隔夜飯比較乾，炒起來反而粒粒分明。', ing:['隔夜白飯 1 碗','剩下的蔬菜 一把','雞蛋 1 顆','醬油 1 小匙'], steps:['蔬菜切小丁，蛋打散。','先炒蛋到半熟盛起，再炒蔬菜。','加入白飯炒散，倒回蛋、淋醬油拌勻。'] },
      { name:'菜梗蔬菜高湯', img:'r06_veg_stock', time:'50 分鐘', tip:'平常把洗乾淨的菜梗、洋蔥皮存在冷凍，滿一袋就煮。', ing:['菜梗、洋蔥皮、紅蘿蔔頭 一袋','水 1.5 公升'], steps:['所有材料洗淨，放入鍋中加水。','煮滾後轉小火 40 分鐘。','過濾後放涼，分裝冷凍。'] },
    ] },
    { title:'只剩一點點', en:'A LITTLE', color:'cream', desc:'一顆蛋、一小把蔥、瓶底的醬，也能是一道菜。', recipes:[
      { name:'一顆蛋的蔥花蛋', img:'r07_scallion_egg', time:'5 分鐘', tip:'蛋液裡加一點點水，煎起來更蓬鬆。', ing:['雞蛋 1 顆','蔥 1 小把','鹽 一小撮'], steps:['蔥切花，和蛋、鹽、1 小匙水打勻。','熱鍋下油，倒入蛋液。','邊緣凝固後對折，煎到兩面金黃。'] },
      { name:'瓶底醬料拌麵', img:'r08_sauce_noodles', time:'10 分鐘', tip:'快用完的醬料瓶，直接把熱麵倒進瓶裡搖一搖，一滴不浪費。', ing:['乾麵 1 份','快見底的醬料（芝麻醬、辣油、醬油膏都可以）','燙青菜 少許'], steps:['麵煮熟，留一點煮麵水。','麵和一匙煮麵水放進醬料瓶，蓋緊搖勻。','倒出來，配上燙青菜。'] },
    ] },
    { title:'隔夜的', en:'LEFTOVER', color:'bluel', desc:'昨天的麵包和飯，換個做法就是今天的早餐。', recipes:[
      { name:'隔夜吐司法式吐司', img:'r09_french_toast', time:'15 分鐘', tip:'有點乾的吐司更能吸飽蛋液。', ing:['隔夜吐司 2 片','雞蛋 1 顆','牛奶 50ml','奶油 少許'], steps:['蛋和牛奶打勻。','吐司兩面浸入蛋液。','奶油熱鍋，小火煎到兩面金黃。'] },
      { name:'隔夜飯煎餅', img:'r10_rice_pancake', time:'15 分鐘', tip:'壓得越扁越酥脆。', ing:['隔夜白飯 1 碗','雞蛋 1 顆','蔥花、鹽 少許'], steps:['所有材料拌勻。','舀到平底鍋，用鍋鏟壓成薄餅。','兩面煎到金黃酥脆。'] },
    ] },
    { title:'果皮菜梗', en:'PEELS & STEMS', color:'orgl', desc:'平常切掉丟掉的那些，其實是另一道菜。', recipes:[
      { name:'清炒花椰菜梗', img:'r11_broccoli_stem', time:'10 分鐘', tip:'外皮比較硬，削掉後口感像筍子。', ing:['花椰菜梗 2 根','蒜頭 2 瓣','鹽 少許'], steps:['菜梗削去外層硬皮，切薄片。','蒜末爆香，下菜梗大火快炒。','加一點水燜 1 分鐘，加鹽起鍋。'] },
      { name:'涼拌西瓜皮', img:'r12_watermelon_rind', time:'40 分鐘（含醃漬）', tip:'用的是綠皮和紅肉之間的白色部分。', ing:['西瓜皮白肉 一碗','鹽 1 小匙','蒜末、糖、醋 適量'], steps:['削去綠色外皮，白肉切條。','撒鹽抓勻，靜置 20 分鐘後擠乾水分。','加蒜末、糖、醋拌勻，冷藏入味。'] },
    ] },
  ];
  // 書背：每本寬度、高度、排版都不一樣；A5 斜靠著
  const SPINE = [
    { w:50, h:226, v:'band' },
    { w:38, h:198, v:'en' },
    { w:46, h:238, v:'label' },
    { w:30, h:172, v:'thin' },
    { w:42, h:210, v:'band', lean:true },
    { w:54, h:204, v:'big', en:'PEELS' },
  ];
  const CW = 124;   // 轉成正面時的封面寬度
  const code = i => 'A' + (i + 1);
  const imgOf = r => `assets/recipes/${r.img}.jpg`;
  // 照片還沒到：用色塊加品名代替
  const photo = (r, cls = '') => `<span class="ph2 ${cls}"><b>${esc([...r.name].slice(0, 4).join(''))}</b><img src="${imgOf(r)}" alt="${esc(r.name)}" onerror="this.remove()"></span>`;

  /* ───── 書架與按鍵 ───── */
  const shelf = $('shelf'), keys = $('keys'), screen = $('screen'), info = $('info');
  shelf.innerHTML = BOOKS.map((b, i) => { const sp = SPINE[i]; return `
    <div class="slot${sp.lean ? ' lean' : ''}" data-i="${i}" style="--w:${sp.w}px;--h:${sp.h}px;--cw:${CW}px">
      <button class="bk bk--${b.color} sv--${sp.v}" type="button" data-i="${i}" aria-label="${code(i)}：${esc(b.title)}，${esc(b.desc)}">
        <span class="bk__box">
          <span class="bk__spine"><em class="mono">${code(i)}</em><b class="display">${esc(b.title)}</b><small class="mono">${esc(sp.en || b.en)}</small><i></i></span>
          <span class="bk__cover"><em class="mono">${code(i)} ／ ${esc(b.en)}</em><b class="display" style="font-size:${Math.min(21, Math.floor(96 / [...b.title].length))}px">${esc(b.title)}</b>${photo(b.recipes[0], 'bk__ph')}<small>${b.recipes.map(r => esc(r.name)).join('<br>')}</small></span>
          <span class="bk__pages"></span>
        </span>
      </button>
      <i class="tag mono" aria-hidden="true">${code(i)}</i>
    </div>`; }).join('');
  keys.innerHTML = BOOKS.map((b, i) => `<button type="button" class="key" data-i="${i}" aria-label="${code(i)} ${esc(b.title)}"><i></i><b class="mono">${code(i)}</b></button>`).join('');
  const slots = [...shelf.children], bks = [...shelf.querySelectorAll('.bk')], keyEls = [...keys.children];
  const needle = $('needle');

  let hot = -1, busy = false;
  function focusBook(i){
    if (busy) return;
    hot = i;
    slots.forEach((b, k) => b.classList.toggle('hot', k === i));
    keyEls.forEach((b, k) => b.classList.toggle('hot', k === i));
    if (i < 0){ screen.textContent = 'SELECT ▸'; renderInfo(null); return; }
    screen.textContent = `${code(i)} ▸ ${BOOKS[i].title}`;
    renderInfo(i);
  }
  function renderInfo(i){
    if (i === null){
      info.innerHTML = `<p class="eyebrow mono"><b>?</b> HOW TO ／ 怎麼用</p>
        <h2 class="vminfo__h display">挑一本，按下去。</h2>
        <p class="vminfo__p">滑鼠移到書背上，書會轉過來給你看封面。<br>點書或右邊的按鍵，它會掉進下面的取書口；<br>再點一下取書口裡的書，就能翻開。</p>
        <p class="vminfo__free mono">這台機器不收錢 ／ 跟食路一樣</p>`;
      return;
    }
    const b = BOOKS[i];
    info.innerHTML = `<p class="eyebrow mono"><b>${code(i)}</b> ${esc(b.en)}</p>
      <h2 class="vminfo__h display">${esc(b.title)}</h2>
      <p class="vminfo__p">${esc(b.desc)}</p>
      <ul class="vminfo__list">${b.recipes.map(r => `<li><b>${esc(r.name)}</b><span class="mono">${esc(r.time)}</span></li>`).join('')}</ul>
      <button type="button" class="press" data-take="${i}">取這本 <i class="tri" aria-hidden="true"></i></button>`;
  }
  shelf.addEventListener('pointerover', e => { const b = e.target.closest('.bk'); if (b) focusBook(+b.dataset.i); });
  keys.addEventListener('pointerover', e => { const b = e.target.closest('.key'); if (b) focusBook(+b.dataset.i); });
  shelf.addEventListener('focusin', e => { const b = e.target.closest('.bk'); if (b) focusBook(+b.dataset.i); });
  keys.addEventListener('focusin', e => { const b = e.target.closest('.key'); if (b) focusBook(+b.dataset.i); });
  $('vm').addEventListener('pointerleave', () => focusBook(-1));
  shelf.addEventListener('click', e => { const b = e.target.closest('.bk'); if (b) dispense(+b.dataset.i); });
  keys.addEventListener('click', e => { const b = e.target.closest('.key'); if (b) dispense(+b.dataset.i); });
  info.addEventListener('click', e => { const b = e.target.closest('[data-take]'); if (b) dispense(+b.dataset.take); });

  /* ───── 出貨：螺旋轉 → 書往前推 → 掉進取書口 → 翻開 ───── */
  const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  const tray = $('tray'), got = $('got'), bay = tray.closest('.vm__bay'), bayLabel = bay.querySelector('.vm__bayLabel');
  let ready = null;      // 掉進取書口、等人拿的那本：{ i, ri }
  let wantRi = null;     // 從首頁連過來指定的那一道：{ i, ri }
  async function dispense(i, ri){
    if (busy){ if (ready) poke(); return; }
    if (ri === undefined) ri = (wantRi && wantRi.i === i) ? wantRi.ri : 0;
    wantRi = null;
    focusBook(i); busy = true;
    const slot = slots[i], key = keyEls[i];
    key.classList.add('down'); setTimeout(() => key.classList.remove('down'), 160);
    screen.textContent = `${code(i)} ▸ 出貨中…`;
    needle.classList.add('kick');
    slot.classList.remove('hot');
    await wait(260);
    slot.classList.add('tilt');                    // 書往前傾
    await wait(420);
    slot.classList.add('drop');                    // 掉下去，旁邊的書補位
    await wait(480);
    const bk = slot.querySelector('.bk'), cs = getComputedStyle(bk);
    tray.style.setProperty('--tc', cs.getPropertyValue('--c'));
    tray.style.setProperty('--tt', getComputedStyle(bk.querySelector('.bk__spine b')).color);
    $('gotT').innerHTML = `<em class="mono">${code(i)}</em>${esc(BOOKS[i].title)}`;
    got.setAttribute('aria-label', `取出 ${code(i)}《${esc(BOOKS[i].title)}》，翻開來看`);
    $('flap').classList.add('bump'); tray.classList.add('got');
    screen.textContent = '▾ 請取書';
    await wait(560);
    needle.classList.remove('kick');
    $('flap').classList.remove('bump');
    // 不自動翻開：書停在取書口，等人自己點
    ready = { i, ri };
    got.disabled = false; bay.classList.add('ready');
    bayLabel.textContent = '▾ 點一下，把書拿出來';
    got.focus({ preventScroll:true });
  }
  function poke(){
    bay.classList.remove('poke'); void bay.offsetWidth; bay.classList.add('poke');
  }
  got.addEventListener('click', () => {
    if (!ready) return;
    const { i, ri } = ready; ready = null;
    got.disabled = true; bay.classList.remove('ready', 'poke');
    bayLabel.textContent = '取書口 ▸ TAKE';
    openReader(i, ri);
  });
  function restock(i){
    const slot = slots[i]; if (!slot) return;
    slot.classList.remove('tilt', 'drop'); slot.classList.add('back');
    setTimeout(() => slot.classList.remove('back'), 900);
  }

  /* ───── 翻開的書 ───── */
  const reader = $('reader');
  let rb = 0, rr = 0;
  function renderPages(){
    const b = BOOKS[rb], r = b.recipes[rr];
    $('book2').className = `book2 book2--${b.color}`;
    $('pgL').innerHTML = `<p class="mono pg__run">${code(rb)} ／ ${esc(b.title)} ／ ${rr + 1}</p>
      ${photo(r, 'pg__ph')}
      <h2 class="pg__h" id="rdTitle">${esc(r.name)}</h2>
      <p class="pg__time mono">約 ${esc(r.time)}</p>
      <p class="pg__tip"><b>小撇步</b>${esc(r.tip)}</p>`;
    $('pgR').innerHTML = `<h3 class="pg__sub mono">INGREDIENTS ／ 食材</h3>
      <ul class="pg__ing">${r.ing.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      <h3 class="pg__sub mono">STEPS ／ 步驟</h3>
      <ol class="pg__steps">${r.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
      <a class="pg__go" href="market.html">去月台找食材 <i class="tri" aria-hidden="true"></i></a>`;
    $('pgNo').textContent = `${rr + 1} ／ ${b.recipes.length}`;
    $('pgPrev').disabled = rr === 0; $('pgNext').disabled = rr === b.recipes.length - 1;
  }
  function openReader(i, ri = 0){
    rb = i; rr = ri; renderPages();
    document.documentElement.style.overflow = 'hidden';   // 鎖住背後的網頁，畫面上只留書的那條捲軸
    reader.showModal(); reader.scrollTop = 0;
    $('book2').classList.remove('opening'); void $('book2').offsetWidth; $('book2').classList.add('opening');
    $('rdClose').focus({ preventScroll:true });
  }
  let flipping = false;
  function turn(d){
    const n = rr + d; if (flipping || n < 0 || n >= BOOKS[rb].recipes.length) return;
    if (reduce){ rr = n; renderPages(); return; }
    flipping = true;
    const book = $('book2'), L = $('pgL'), R = $('pgR');
    const oldL = L.innerHTML, oldR = R.innerHTML;
    rr = n; renderPages();
    const newL = L.innerHTML, newR = R.innerHTML;
    const leaf = document.createElement('div');
    leaf.className = 'leaf ' + (d > 0 ? 'leaf--next' : 'leaf--prev');
    if (d > 0){
      // 往後翻：右頁翻到左邊。底下先換好新的右頁，左頁暫時維持舊的
      leaf.innerHTML = `<div class="leaf__f book2__page book2__page--r">${oldR}</div><div class="leaf__b book2__page book2__page--l">${newL}</div>`;
      L.innerHTML = oldL;
    } else {
      leaf.innerHTML = `<div class="leaf__f book2__page book2__page--l">${oldL}</div><div class="leaf__b book2__page book2__page--r">${newR}</div>`;
      R.innerHTML = oldR;
    }
    book.appendChild(leaf);
    leaf.addEventListener('animationend', () => {
      if (d > 0) L.innerHTML = newL; else R.innerHTML = newR;
      leaf.remove(); flipping = false;
    }, { once:true });
  }
  $('pgPrev').onclick = () => turn(-1);
  $('pgNext').onclick = () => turn(1);
  function closeReader(){ reader.close(); }
  $('rdClose').onclick = closeReader;
  reader.addEventListener('click', e => { if (e.target === reader) closeReader(); });
  reader.addEventListener('close', () => {
    document.documentElement.style.overflow = '';
    busy = false; tray.classList.remove('got'); restock(rb); focusBook(-1);
    const b = bks[rb]; if (b) setTimeout(() => b.focus({ preventScroll:true }), 500);
  });
  reader.addEventListener('keydown', e => { if (e.key === 'ArrowRight') turn(1); if (e.key === 'ArrowLeft') turn(-1); });

  /* ───── 全部書目 ───── */
  $('idx').innerHTML = BOOKS.map((b, i) => `
    <article class="ib ib--${b.color}">
      <header><b class="mono">${code(i)}</b><h3 class="display">${esc(b.title)}</h3></header>
      <p>${esc(b.desc)}</p>
      <ul>${b.recipes.map((r, k) => `<li><button type="button" data-b="${i}" data-r="${k}">${photo(r, 'ib__ph')}<span><b>${esc(r.name)}</b><small class="mono">${esc(r.time)}</small></span></button></li>`).join('')}</ul>
    </article>`).join('');
  $('idx').addEventListener('click', e => {
    const b = e.target.closest('[data-b]'); if (!b) return;
    (window.FL && FL.toEl) ? FL.toEl($('vm')) : $('vm').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block:'center' });
    setTimeout(() => dispense(+b.dataset.b, +b.dataset.r), reduce ? 0 : 650);
  });

  renderInfo(null);
  // 從首頁「番茄蛋花湯怎麼煮」過來：recipes.html#A1-1
  const m = location.hash.match(/^#A([1-6])-([12])$/);
  // 只幫忙對準那一本、記住是哪一道；要不要按，讓人自己決定
  if (m){
    const i = m[1] - 1;
    wantRi = { i, ri: m[2] - 1 };
    history.replaceState(null, '', location.pathname + location.search);   // 重新整理不會再觸發
    setTimeout(() => { (window.FL && FL.toEl) ? FL.toEl($('vm')) : $('vm').scrollIntoView({ block:'center' }); focusBook(i); }, 400);
  }
})();
