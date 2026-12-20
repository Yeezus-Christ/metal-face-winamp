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
// Draw the cut stone and its bass bloom on separate 144 x 136 surfaces.
// Only the bloom fades. The opaque facets cover the fixed ruby in the shell.
function jewel(c,hex,glow=false){
  c.save();
  c.translate(72,68);
  const rim=new Path2D('M0 -35 L33 0 0 36 -33 0Z');
  const table=new Path2D('M0 -18 L17 0 0 19 -17 0Z');
  const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
  function tone(t){
    return 'rgb('+rgb.map(n=>Math.round(t<=1?n*t:n+(255-n)*(t-1))).join(',')+')'
  }
  function edge(path,t,w){
    c.strokeStyle=tone(t);c.lineWidth=w;c.stroke(path)
  }
  if(glow){
    c.shadowColor=hex;c.shadowBlur=23;
    edge(rim,1,5);edge(rim,1,5);
    c.fillStyle=hex+'61';c.fill(rim);
    c.shadowBlur=7;edge(rim,1.58,2);edge(table,1.28,1.4);
  }else{
    // Keep the setting dark and the bevel bright even in the silver palette.
    c.fillStyle='#08090b';c.fill(rim);c.strokeStyle='#08090b';c.lineWidth=6;c.stroke(rim);
    c.fillStyle=tone(.46);c.fill(rim);
    function facet(points,x,y,u,v,...stops){
      const g=c.createLinearGradient(x,y,u,v);
      stops.forEach((t,i)=>g.addColorStop(i/(stops.length-1),tone(t)));
      c.fillStyle=g;c.fill(new Path2D(points))
    }
    facet('M-33 0 L0 -35 0 -18 -17 0Z',-30,0,0,-28,.52,1.16,1.92,1.02,.48);
    facet('M0 -35 L33 0 17 0 0 -18Z',1,-30,27,-2,1.06,.43,.94,.6);
    facet('M33 0 L0 36 0 19 17 0Z',25,0,0,29,.32,.8,1.22,.37);
    facet('M0 36 L-33 0 -17 0 0 19Z',-29,0,0,29,.74,.24,.64,.97);
    facet('M0 -18 L17 0 0 19 -17 0Z',0,-16,4,17,.49,.16,.31,.86);
    facet('M-17 0 L0 19 -5 7Z',-17,0,0,19,.22,.95,.34);
    facet('M17 0 L0 19 4 9Z',15,0,0,19,.21,.45,1.34);
    edge(rim,.86,1.6);edge(table,1.09,1.4);
    edge(new Path2D('M0 -34V-18M-32 0H-17M17 0H32M0 19V34'),1.48,1.1);
    edge(new Path2D('M-25 -3L-6 -23M-17 0L-5 -13M12 23L4 31'),1.87,1.55);
    edge(new Path2D('M-13 -9L-10 -20 -9 -10 -4 -11 -11 -7 -12 -3Z'),1.75,1);
  }
  c.restore()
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
