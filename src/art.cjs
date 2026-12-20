// Hardware and LCD artwork. Coordinates are logical pixels, with a 2x web master.
const {createCanvas,Path2D} = require('@napi-rs/canvas');
const signal='#ff4c44', ice='#f4f6e8', dark='#171911';
function art(w,h,fn) {
  const canvas=createCanvas(w*2,h*2), c=canvas.getContext('2d');
  c.scale(2,2);
  function gradient(y,h,...stops){
    const g=c.createLinearGradient(0,y,0,y+h);
    stops.forEach((v,i)=>Array.isArray(v)?g.addColorStop(v[0],v[1]):g.addColorStop(i/(stops.length-1),v));
    return g;
  }
  function rect(x,y,w,h,fill,r=0){
    c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  }
  function path(s,fill,width=0){
    const p=new Path2D(s);if(width){c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.strokeStyle=fill;c.stroke(p)}
    else {c.fillStyle=fill;c.fill(p)}
  }
  function label(text,x,y,size,color=ice,align='left',font='Arial',bold='bold'){
    c.fillStyle=color;c.font=bold+' '+size+'px "'+font+'"';c.textAlign=align;c.textBaseline='middle';c.fillText(text,x,y);
  }
  function icon(name,x,y,scale,color) {
    c.save();c.translate(x,y);c.scale(scale,scale);
    if(name==='prev'||name==='next'){
      if(name==='prev')c.scale(-1,1);
      path('M-9 -6.7 L1 0 -9 6.7 Z M-1 -6.7 L8 0 -1 6.7Z',color);
      rect(6.4,-6.7,2.7,13.4,color,.35)
    }
    if(name==='play')path('M-6 -10 L10 0 -6 10Z',color);
    if(name==='pause'){rect(-7.1,-8.4,5.1,16.8,color,.7);rect(2,-8.4,5.1,16.8,color,.7)}
    if(name==='stop')rect(-6.2,-6.2,12.4,12.4,color,1);
    if(name==='open')path('M-8 -7H-1L1 -5H8V-3.6H-6.6L-8 4Z M-6 -2.3H10L7 6.5H-8Z',color);
    if(name==='queue')for(let i=-1;i<=1;i++){rect(-8,i*5-1.1,2.4,2.2,color,.3);rect(-3.6,i*5-1.1,12,2.2,color,.3)}
    if(name==='min')rect(-5,3,10,2,color,.4)
    if(name==='close')path('M-4 -4L4 4M4 -4L-4 4',color,2);
    if(name==='shuffle'){
      path('M-8 -4H-5 Q-3 -4 -1.8 -2 M1.7 2Q3 4 5 4H8 M-8 4H-5C0 4 0 -4 5 -4H8M5.5 -6.5L8 -4 5.5 -1.5 M5.5 1.5L8 4 5.5 6.5',color,1.85)
    }
    if(name==='repeat')path('M-7 .5V-1Q-7 -4  -4 -4H6L3.5 -6.5M6 -4L3.5 -1.5M7 -.5V1Q7 4 4 4H-6L-3.5 6.5M-6 4L-3.5 1.5',color,1.85);
    if(name==='loopOne'||name==='loopAll'){
      path('M-8 1V-2.5Q-8 -5 -5 -5H6L3 -8M6 -5L3 -2M8 -1V2.5Q8 5 5 5H-6L-3 8M-6 5L-3 2',color,1.85);
      if(name==='loopOne')path('M-1.6 -1L.25 -2.5V2.5M-1.4 2.5H1.6',color,1.4);
    }
    if(name==='volume'){path('M-8 -3H-5L0 -7V7L-5 3H-8Z',color);path('M2.7 -3Q5.8 0 2.7 3M5 -5.5Q10 0 5 5.5',color,1.7)}
    if(name==='bolt')path('M0 -8H7L1 -1H6L-6 9L-1 1H-6Z',color);
    c.restore()
  }
  fn({c,gradient,rect,path,label,icon,w,h});
  return canvas.toBuffer('image/png')
}
// Mirror the seven keys around the 313.5 px axis of the mask. The bottom
// row borrows the two outer columns for mute and EQ, with equal rail gaps.
const baseKeys=['open','prev','stop','play','cycle','next','queue'];
const keyWidth=40, playWidth=49, gap=2;
const outer=(627-6*(keyWidth+gap)-playWidth)/2;
const keys=baseKeys.map((name,i)=>[
  name,outer+(keyWidth+gap)*i+(i>3?playWidth-keyWidth:0),410,
  name==='play'?playWidth:keyWidth,35
]);
const railX=outer+keyWidth+6;
const rail={x:railX,w:627-2*railX,y:456};
const mute={x:outer,w:keyWidth};
const knobX=ratio=>Math.round(rail.x+ratio*(rail.w-14));
keys.push(['eq',627-outer-keyWidth,rail.y-9,keyWidth,18],['shuffle',345,124,26,21],['repeat',372,124,26,21],['min',405,124,24,21],['close',431,124,24,21]);
function screen(){
  return art(627,627,({c,rect,path,gradient,icon,label})=>{
    rect(161,123,305,70,gradient(123,70,'#0d0909','#181010','#050303'),8);
    for(let i=0;i<32;i++)rect(164,125+2*i,298,.4,'#fa453510');
    icon('bolt',178,135,.98,'#ffb323');
    label('W I N A M P',189,135.5,11,'#e6e9db','left','Arial','italic bold');
    for(let i=0;i<19;i++)path('M'+(267+i*4)+' 138l3 -6',i<3?'#ac5a4f':'#433633',1.7)
    rect(400,129,1,11,'#504440');
    rect(171,179,285,4,'#3b312d',2);rect(171,179,285,1,'#4e433e');
    for(let i=0;i<=56;i++)rect(173+i*5,185,1,i%7?1.5:3,i%7?'#524944':'#948c7a');
    const {x,y,w}=rail;
    icon('volume',mute.x+9,y,.86,'#eae8df');
    label('VOL',mute.x+29,y,9.5,'#eae8df','center');
    rect(x,y-2,w,6,'#747267',3);rect(x,y-3,w,6,'#060704',3);
    rect(x+2,y-1,w-4,2,'#666958',1);
    for(let i=-10;i<=10;i++)rect(x+(w-1)/2+Math.round((w-14)*i/20),y-7,1,i%5?1.5:2.5,i%5?'#79796b':'#c7c4b8');
  });
}
const eqKeys=[['on',16,34,47,21],['presets',70,34,70,21],['hide',315,5,25,21]];
function key(name,w,h,state){
  return art(w,h,({c,rect,gradient,path,label,icon})=>{
    let lit=state==='lit',hot=state==='hover',down=state==='down';
    if(name==='hide')name='close';
    if(['close','min','shuffle','repeat'].includes(name)){
      let color=lit||hot||down?name==='close'?'#ff5e40':signal:name==='min'||name==='close'?'#e0ddd8':'#bab3ae';
      if(hot||lit||down)rect(1,2,w-2,h-4,'#ff402b1c',3);
      icon(name,w/2,h/2,.95,color);return;
    }
    const accented=name==='play'||name==='pause'||lit||hot||down;
    const utility=['eq','on','presets'].includes(name);
    const r=utility?4:6;
    rect(0,1,w,h-1,gradient(1,h-1,'#000','#070805','#605e53'),r);
    rect(.5,0,w-1,h-1,gradient(0,h,'#0b0a09','#020300','#010100'),r);
    rect(1.8,1.6,w-3.6,h-4.2,gradient(1,h-4,...(accented?['#ffcbc3','#e13720','#ff7c59','#912100','#720501']:['#faf7e6','#878376','#f0eadf','#534f49','#88867e'])),r-1.2);
    c.save();
    if(down)c.translate(0,1);
    const material=accented?['#ffc7b1','#ff553a','#ed2b14','#be1608','#ff4c30']:
      utility?['#66655e','#474641','#393931','#242421','#33342f']:['#fffef8','#e1dfd5','#bab8af','#9d9d95','#d6d2c6'];
    rect(2.8,2.3,w-5.6,h-6.8,gradient(0,h,...material),r-2);
    if(!utility)for(let j=0;j<46;j++)rect(4,3+j*.55,w-8,.36,j%3?'#0000000b':'#ffffff33');
    rect(5,2.4,w-10,.9,'#ffffffb9');
    const cy=h/2-.65;
    if(utility)label(name.toUpperCase(),w/2,name==='eq'?cy:cy+1,10.5,ice,'center','Arial');
    else {
      const s=name==='play'?1.01:name==='open'||name==='queue'?.9:.96;
      const modeOn=['mix','loopAll','loopOne'].includes(name);
      const glyph=name==='cycle'||name==='mix'?'shuffle':name;
      const zoom=modeOn||name==='cycle'?1.08:s;
      icon(glyph,w/2,cy+1,zoom,accented?'#6f0d08':'#ffffffad');
      icon(glyph,w/2,cy,zoom,accented?'#fff9ed':modeOn?'#9b180c':'#14150f');
      if(modeOn)rect(w/2-3,cy+10.6,6,1.6,accented?'#fff8c3':'#ff2215',.8)
    }
    c.restore();
  })
}
function thumb(type,lit=false){
  if (type==='fader')return art(20,12,({rect,gradient})=>{
    rect(0,0,20,12,'#050505',3);rect(1,1,18,10,gradient(1,10,'#fbf8e6','#7a796c','#38382f','#a6a598'),2);
    rect(1,4,18,4,'#090b08');rect(2,5,16,2,lit?'white':signal)
  })
  return art(14,16,({rect,gradient})=>{
    rect(.5,1,13,14,'#070900',3);
    rect(1.5,2,11,12,gradient(2,12,...(type==='volume'&&!lit?['white','#a7a59a','#e1e1d1']:['#ffffe1',lit?'#fff':signal,'#af1703'])),2);
    rect(5,4,1.2,7.5,'#73251b');rect(8,4,1.2,7.5,'#73251b');
  });
}
function numbers(){
  return art(16*11,3*19,({c,rect,path})=>{
    const digits=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg','','','colon','','','g'];
    digits.forEach((str,i)=>{
      if(!str)return;
      c.save();c.translate(i*11,19);
      if(str==='colon'){rect(4,5,2.5,2.5,signal);rect(4,12,2.5,2.5,signal)}
      else {
        for(let [ch,x,y,rot] of [['a',5.5,1,0],['b',9.5,5.2,1],['c',9.5,13.8,1],['d',5.5,18,0],['e',1.5,13.8,1],['f',1.5,5.2,1],['g',5.5,9.5,0]]){
          c.save();c.translate(x,y);if(rot)c.rotate(Math.PI/2);
          path('M-3.9 0L-2.75 -1H2.75L3.9 0L2.75 1H-2.75Z',str.includes(ch)?signal:'#321412');c.restore()
        }
      }
      c.restore()
    })
  })
}
const bands=['PRE','60','170','310','600','1K','3K','6K','12K','14K','16K'];
const bandX=bands.map((_,i)=>i?34+i*27:13);
function equalizer(){
  return art(350,203,({c,rect,label,gradient,icon,path})=>{
    rect(0,0,350,203,'#0a0a09',13);rect(1,1,348,201,gradient(1,201,'#f3efdc','#69655d','#d3cec3','#48443c','#c1bbae'),12);
    rect(4,4,342,195,gradient(4,194,'#131512','#373633','#191a17','#2c2b27'),10);
    for(let i=5;i<198;i++)rect(12,i,326,.5,i%3?'#ffffff08':'#00000022');
    icon('bolt',21,17,.9,'#ffb323');label('M E T A L   F A C E',34,17,11,ice);
    label('/   E Q U A L I Z E R',159,17,11,signal);
    rect(14,29,322,1,'#5c5a52');
    label('10 BAND    /    ±12 dB',327,46,11,'#ceccc0','right','Consolas');
    rect(11,61,328,130,'#6a685d',5);rect(11,60,328,130,'#090c08',5);
    bandX.forEach((x,i)=>{
      x+=10;
      for(let j=0;j<=12;j++)rect(x-9,72+j*8,18,1,j===6?'#fd6f59':j%3?'#242821':'#55584b')
      rect(x-3,67,6,106,'#393a2d',3);rect(x-2,67,4,105,'#060604',2);
      label(bands[i],x,181,10.5,i?ice:signal,'center','Consolas')
    });
    for(let j=0;j<3;j++)label(['+','0','−'][j],45,73+47*j,12,'#8b9380','center');
  })
}
module.exports={art,screen,keys,eqKeys,key,thumb,numbers,equalizer,bandX,rail,mute,knobX};
