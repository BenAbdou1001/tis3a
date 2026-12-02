// Shared Tis3a geometry — same mark as ../tis3a-brandkit.html
const R=Math.PI/180,pt=(cx,cy,r,a)=>[cx+r*Math.sin(a*R),cy-r*Math.cos(a*R)];
function arc(cx,cy,r,a0,a1,col,w){const s=pt(cx,cy,r,a0),e=pt(cx,cy,r,a1);return `<path d="M${s} A${r} ${r} 0 ${a1-a0>180?1:0} 1 ${e}" fill="none" stroke="${col}" stroke-width="${w}"/>`}
function nine(cx,cy,r,w,on,off,fill=9,gap=6){let s='';for(let i=0;i<9;i++){const a=i*40+gap/2;s+=arc(cx,cy,r,a,a+40-gap,i<fill?on:off,w)}return s}
function mark(ink,dot='#2F45E0'){const cx=44,cy=38,r=24,w=11;
 return nine(cx,cy,r,w,ink,ink,9,5)+`<line x1="${cx+r}" y1="${cy+4}" x2="${cx+r}" y2="86" stroke="${ink}" stroke-width="${w}" stroke-linecap="round"/>`+`<circle cx="${cx}" cy="${cy}" r="6.5" fill="${dot}"/>`}
function paintMarks(){document.querySelectorAll('svg.mark').forEach(el=>{el.setAttribute('viewBox','0 0 100 100');el.innerHTML=mark(el.dataset.ink||'#0E0E10',el.dataset.dot)})}
// svg.ring[data-fill][data-on][data-off] — a rank/progress ring
function paintRings(){document.querySelectorAll('svg.ring').forEach(el=>{const w=+el.getAttribute('width'),d=el.dataset;
 el.innerHTML=nine(w/2,w/2,w/2-(+d.w||6)/2-1,+d.w||6,d.on||'#0E0E10',d.off||'#DAD7CF',+d.fill||9,+d.gap||8)})}
// halftone dot field: f(u,v) in 0..1 → dot radius
function halftone(el,step,col,f){const {width:W,height:H}=el.getBoundingClientRect();let s='';
 for(let y=step/2;y<H;y+=step)for(let x=step/2;x<W;x+=step){const r=f(x/W,y/H)*step*.5;if(r>.3)s+=`<circle cx="${x}" cy="${y}" r="${r.toFixed(2)}" fill="${col}"/>`}
 el.innerHTML=s}
window.addEventListener('DOMContentLoaded',()=>{paintMarks();paintRings();window.onReady&&onReady()});
