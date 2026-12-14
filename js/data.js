/* 食路｜共用資料：示範貼文、存在這個瀏覽器裡的狀態（貼文、聊天、約定），和幾個小工具。
   逛逛食物、全站的聊聊視窗都讀這一份，所以不管在哪一頁聊，狀態都一致。
   沒有後端：全部存在 localStorage（foodloop.state.v2）。 */
(() => {
  const KEY = 'foodloop.state.v2';
  /* ───────── 資料 ───────── */
  const FOODS = {
    tomato:'01_tomato', orange:'02_orange', eggs:'03_eggs', scallion:'04_scallion', cabbage:'05_cabbage', sweetpotato:'06_sweetpotato',
    toast:'07_toast', banana:'08_banana', rice:'09_rice', noodles:'10_noodles', milk:'11_milk', apple:'12_apple',
  };
  const MATCH = [
    ['tomato',/番茄/], ['orange',/橘|柑|橙/], ['eggs',/蛋/], ['scallion',/蔥/], ['cabbage',/高麗菜/], ['sweetpotato',/地瓜|番薯/],
    ['toast',/吐司|麵包/], ['banana',/香蕉/], ['rice',/白米|糙米|米飯/], ['noodles',/麵/], ['milk',/牛奶|鮮奶/], ['apple',/蘋果/],
  ];
  const CATS = ['蔬菜','水果','蛋奶','主食','烘焙','乾貨罐頭','其他'];
  const PH_BG = { 蔬菜:'#DCEAEF', 水果:'#FAE1D6', 蛋奶:'#F0E2CB', 主食:'#E2E1DC', 烘焙:'#EBDDC4', 乾貨罐頭:'#A9CBD8', 其他:'#E2E1DC' };

  const M = 60000;
  const SEED = [
    { id:'s1',  type:'have', food:'tomato',      title:'牛番茄',   qty:'3 顆',     cat:'蔬菜', day:'今天', time:'20:00', due:90,   place:'大安區・捷運站出口',   nick:'小橘',   note:'買太多，還很新鮮。',       ago:12 },
    { id:'s2',  type:'have', food:'orange',      title:'橘子',     qty:'4 顆',     cat:'水果', day:'今天', time:'19:30', due:60,   place:'中山區・公園入口',     nick:'阿凱',   note:'家裡寄來的，吃不完。',     ago:35 },
    { id:'s3',  type:'want', food:'eggs',        title:'雞蛋',     qty:'6 顆',     cat:'蛋奶', day:'今天', time:'21:00', due:150,  place:'信義區・市政府站',     nick:'小禾',   note:'想煮蛋花湯，剛好缺蛋。',   ago:48 },
    { id:'s4',  type:'have', food:'scallion',    title:'青蔥',     qty:'一大把',   cat:'蔬菜', day:'明天', time:'12:00', due:1080, place:'永和區・頂溪站',       nick:'陳姐',     note:'自己種的，一次長太多。',   ago:70 },
    { id:'s5',  type:'want', food:'cabbage',     title:'高麗菜',   qty:'半顆',     cat:'蔬菜', day:'明天', time:'18:00', due:1440, place:'板橋區・府中站',       nick:'小宇',         note:'',                         ago:95 },
    { id:'s6',  type:'have', food:'sweetpotato', title:'地瓜',     qty:'3 條',     cat:'主食', day:'今天', time:'18:30', due:30,   place:'北投區・捷運站旁',     nick:'老林',         note:'烤來吃很甜。',             ago:130 },
    { id:'s7',  type:'want', food:'toast',       title:'吐司',     qty:'半條',     cat:'烘焙', day:'今天', time:'19:00', due:45,   place:'萬華區・龍山寺站',     nick:'阿雯',         note:'明天早餐用。',             ago:160, st:'agreed' },
    { id:'s8',  type:'have', food:'banana',      title:'香蕉',     qty:'一小串 4 根', cat:'水果', day:'明天', time:'20:00', due:1500, place:'松山區・南京三民站', nick:'Min',          note:'有點熟了，適合做鬆餅。',   ago:190 },
    { id:'s9',  type:'have', food:'rice',        title:'白米',     qty:'1 公斤',   cat:'主食', day:'後天', time:'15:00', due:2700, place:'中和區・景安站',       nick:'阿國',   note:'搬家前清櫃子，包裝完整。', ago:240 },
    { id:'s10', type:'want', food:'milk',        title:'鮮奶',     qty:'一瓶',     cat:'蛋奶', day:'今天', time:'20:30', due:120,  place:'三重區・菜寮站',       nick:'小蓁',         note:'',                         ago:300 },
    { id:'s11', type:'have', food:'noodles',     title:'乾麵條',   qty:'一束',     cat:'主食', day:'後天', time:'18:00', due:2900, place:'新莊區・輔大站',       nick:'小潘',     note:'',                         ago:360, st:'done' },
    { id:'s12', type:'want', food:'apple',       title:'蘋果',     qty:'3 顆',     cat:'水果', day:'明天', time:'19:00', due:1380, place:'中和區・南勢角站',     nick:'阿德',         note:'給小孩帶便當。',           ago:420 },
    { id:'s13', type:'have', food:'milk',        title:'鮮奶',     qty:'一瓶',     cat:'蛋奶', day:'今天', time:'19:00', due:50,   place:'內湖區・港墘站',       nick:'小賴',   note:'後天到期，這兩天喝不完。', ago:480 },
    { id:'s14', type:'want', food:'tomato',      title:'番茄',     qty:'2 顆',     cat:'蔬菜', day:'今天', time:'20:00', due:90,   place:'大安區・公館站',       nick:'小綠',         note:'想煮番茄蛋花湯。',         ago:520 },
    // 商家整批：一次貼很多份，接手的人各自預留一份，不用一對一聊天
    { id:'k1', type:'have', shop:{ total:8, made:'07:30', from:'19:00' }, taken0:3, food:'toast', photo:'assets/food/13_bread.jpg', title:'今日吐司', qty:'每份一條', cat:'烘焙', day:'今天', time:'21:00', due:150, place:'大安區・師大路口', nick:'小麥麵包坊', note:'早上烤的，晚上還很軟。關店前賣不完的都在這。', ago:25 },
    { id:'k2', type:'have', shop:{ total:6, made:'06:00', from:'18:30' }, taken0:2, food:'cabbage', photo:'assets/food/14_cabbage.jpg', title:'高麗菜', qty:'每份半顆', cat:'蔬菜', day:'今天', time:'20:30', due:120, place:'萬華區・南機場夜市口', nick:'阿珠蔬果行', note:'外葉有點碰傷，裡面很漂亮。', ago:50 },
    { id:'k3', type:'have', shop:{ total:5, made:'06:30', from:'18:00' }, taken0:4, food:'milk', photo:'assets/food/15_milk.jpg', title:'鮮奶', qty:'每份一瓶', cat:'蛋奶', day:'今天', time:'20:00', due:60, place:'中山區・赤峰街', nick:'小農鮮奶舖', note:'明天到期，今天喝剛好。', ago:80 },
  ].map(p => ({ ...p, ts: Date.now() - p.ago * M, seed:true }));

  const FRESH = () => ({ mine:[], status:{}, chats:{}, plans:{}, taken:{}, tickets:{}, meta:{}, unread:{}, at:{} });   // meta／unread／at：給全站浮動聊聊的對話列表用
  const S = load();   // 全站共用同一份；要清空請用 FLData.reset()，不要重新指定
  // 自己貼的文存的是「今天／明天／後天」：隔天再打開時，往前挪成對今天來說正確的說法（今天貼的「明天」→「今天」）；
  // 挪過頭（交接時間已經是過去的日子）就標成已過期。rebased 記錄已經挪了幾天，避免重複挪。
  const DAYS = ['今天', '明天', '後天'];
  const calDays = ts => { const a = new Date(ts), b = new Date(); return Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()) - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5); };
  function rebase(){
    let changed = false;
    (S.mine || []).forEach(p => {
      if (!p.ts || p.expired) return;
      const shift = calDays(p.ts) - (p.rebased || 0);
      if (shift <= 0) return;
      const i = DAYS.indexOf(p.day) - shift;
      p.rebased = (p.rebased || 0) + shift; changed = true;
      if (i < 0) { p.expired = true; p.day = '已過期'; } else p.day = DAYS[i];
    });
    if (changed) save();
  }
  rebase();
  function load(){
    try { return Object.assign(FRESH(), JSON.parse(localStorage.getItem(KEY) || '{}')); }
    catch(e){ return FRESH(); }
  }
  function save(){
    try { localStorage.setItem(KEY, JSON.stringify(S)); return true; }
    catch(e){ (window.FLAuth && FLAuth.toast ? FLAuth.toast : alert)('瀏覽器儲存空間不夠，這次的內容不會被保存。'); return false; }
  }
  const all = () => [...S.mine, ...SEED];
  const when = (p, t = p.time) => p.expired ? '已過了交接時間' : `${p.day} ${t} 前`;   // 卡片上的「今天 20:00 前」
  const takenOf = p => (p.taken0 || 0) + (S.taken[p.id] || 0);
  const leftOf = p => p.shop ? Math.max(0, p.shop.total - takenOf(p)) : 0;
  const stOf = p => p.shop ? (leftOf(p) <= 0 ? 'done' : 'open') : (S.status[p.id] || p.st || 'open');
  const byId = id => all().find(p => p.id === id);

  /* ───────── 小工具 ───────── */
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pad = (n, w) => String(n).padStart(w, '0');
  const avC = nick => (String(nick).charCodeAt(0) || 0) % 3;
  function ago(ts){
    const m = Math.max(0, Math.round((Date.now() - ts) / M));
    if (m < 1) return '剛剛';
    if (m < 60) return m + ' 分鐘前';
    const h = Math.round(m / 60);
    return h < 24 ? h + ' 小時前' : Math.round(h / 24) + ' 天前';
  }
  function matchFood(title){ for (const [k, re] of MATCH) if (re.test(title)) return k; return null; }
  const photoOf = p => p.photo || (p.food && FOODS[p.food] ? `assets/food/${FOODS[p.food]}.jpg` : '');
  function phHTML(p){
    const bg = PH_BG[p.cat] || PH_BG.其他;
    const label = '';
    return `<div class="ph" style="--bg:${bg}"><b>${esc([...p.title].slice(0, 3).join(''))}</b>${label}</div>`;
  }

  const gmap = place => `<a class="gmap" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(String(place).replace(/[・·]/g, ' '))}" target="_blank" rel="noopener">在 Google 地圖開啟 <i class="tri" aria-hidden="true"></i></a>`;

  function reset(){ for (const k of Object.keys(S)) delete S[k]; Object.assign(S, FRESH()); save(); }
  // 另一個分頁改了狀態（例如在別頁聊天）：重新讀進來
  addEventListener('storage', e => { if (e.key === KEY){ const n = load(); for (const k of Object.keys(S)) delete S[k]; Object.assign(S, n); dispatchEvent(new CustomEvent('fl:state')); } });

  window.FLData = { when, KEY, M, FOODS, MATCH, CATS, PH_BG, SEED, FRESH, S, save, reset, all, byId, takenOf, leftOf, stOf,
    esc, pad, avC, ago, matchFood, photoOf, phHTML, gmap };
})();
