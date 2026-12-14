// 把一張 S00.svg 到 S06.svg 的內容放進畫面後，將這個 <svg> 傳入 drawStation。
function drawStation(svg, duration = 820, inkOnly = false) {
  const dark = Array.from(svg.querySelectorAll('g[id="line"] path'));
  const highlight = svg.querySelector('g[id="accent"]');
  if (!dark.length || !highlight) return;
  for (const a of svg.getAnimations({subtree: true})) a.cancel();
  highlight.style.visibility = inkOnly ? 'hidden' : 'visible';
  if (duration <= 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // 先畫大輪廓，接著補細線。每個零件保留自己的起筆點。
  const ordered = dark.slice().sort((a,b) => +b.getAttribute('stroke-width') - +a.getAttribute('stroke-width'));
  ordered.forEach((p,i) => {
    const thick = p.getAttribute('stroke-width') === '6';
    p.setAttribute('pathLength', '1');
    p.animate([
      { strokeDasharray:'1 1', strokeDashoffset:'1', opacity:0 },
      { strokeDasharray:'1 1', strokeDashoffset:'.996', opacity:1, offset:.025 },
      { strokeDasharray:'1 1', strokeDashoffset:'0', opacity:1 }
    ],{
      delay:duration*.59*i/ordered.length,
      duration:duration*(thick?.263:.185),
      easing:'cubic-bezier(.28,.08,.3,1)', fill:'backwards'
    });
  });
  if (!inkOnly) highlight.animate([{opacity:0},{opacity:1}],{
    delay:duration*.805,duration:duration*.195,easing:'ease-out',fill:'backwards'
  });
}
