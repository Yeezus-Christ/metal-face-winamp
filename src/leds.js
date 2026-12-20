// A shared set of independent LED lenses. The native player uses pre-rendered colors.
// In the web build the same paths are rendered with any RGB color.
const colors=['#ff2025','#ff9912','#c8ff16','#00ddff','#aa56ff','#f1f6ff'];
function lenses(c,hex,glow=false){
  const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
  function shade(k,t=0){
    return 'rgb('+rgb.map(n=>Math.round(n*k+(255-n)*t)).join(',')+')'
  }
  function ring(s,w){
    const p=new Path2D(s);
    function line(size,color,blur=0){
      c.shadowColor=hex;c.shadowBlur=blur;c.lineWidth=size;c.strokeStyle=color;c.stroke(p)
    }
    if(!glow){
      line(w+6,'#100c0c');
      line(w+3,shade(.32));
      line(w,hex,5);line(w*.4,shade(1,.26))
    } else {
      line(w+2,hex,24);line(w,hex,13);line(w,hex,6);line(w*.49,shade(1,.65));
    }
  }
  ring('M165 440 C228 435 277 491 275 562 C275 633 228 691 165 690 C101 689 57 631 57 565 C57 501 103 442 165 440Z',5.3);
  ring('M193 698 C217 698 237 718 237 744 C237 771 216 791 193 791 C170 791 150 770 150 744 C150 719 170 698 193 698Z',3.5)
}
function jewel(c){
  const p=new Path2D('M628 420 L660 454 628 489 596 454Z');
  c.strokeStyle='#ff1910';c.lineWidth=5;c.shadowColor='#ff1200';c.shadowBlur=28;
  c.stroke(p);c.stroke(p);
  c.fillStyle='#ff260b9c';c.fill(p);
  c.shadowBlur=8;c.strokeStyle='#ffb98a';c.lineWidth=2;c.stroke(p)
}
// Geometry is shared between the Winamp frame strips and the HTML player.
function paintRay(c,x,y,n,hex){
  if(!n)return;
  c.save();c.translate(x,y);
  for(const d of [-1,1]){
    c.save();c.scale(1,d);
    const g=c.createLinearGradient(0,0,0,n*2+1);
    g.addColorStop(0,hex+'76');g.addColorStop(1,hex+'18');
    c.fillStyle=g;c.fillRect(-2.5,0,5,n*2+1);
    c.fillStyle=hex;
    for(let k=0;k<n;k++)c.fillRect(-1.85,1.75+k*2,3.7,1.25);
    c.fillStyle=n>5?'#fff7e4ea':'#fffaff96';
    c.fillRect(-2,n*2-.5,4,1);
    c.restore()
  }
  c.restore()
}
if(typeof module!=='undefined')module.exports={colors,lenses,jewel,paintRay}
