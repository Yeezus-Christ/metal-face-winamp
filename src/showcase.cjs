// Use the skin's real artwork, browser eye renderer and 25 ms map for the synthesized demo.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas'),{PNG}=require('pngjs');
global.Path2D=Path2D;
const {art,screen,keys,key,thumb,numbers,rail,knobX}=require('./art.cjs');
const {colors,lenses,jewel,paintRay}=require('./leds.js');
const ff=process.env.FFMPEG||'ffmpeg';
const dir=path.resolve('dist/showcase');fs.mkdirSync(dir,{recursive:true});
const out=path.join(dir,'metal-face.gif');
const W=800,H=800,X=47,Y=20,K=706/627,rate=20;
const canvas=(w,h,fn)=>{const s=createCanvas(w,h);if(fn)fn(s.getContext('2d'));return s};
const base=canvas(W,H),ctx=base.getContext('2d'),movie=canvas(W,H),c=movie.getContext('2d');
const draw=(g,img,x,y)=>g.drawImage(img,x,y,img.width/2,img.height/2);
const circle=(g,x,y,r,fill)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=fill;g.fill()};
const keyframes=[[0,0,3],[46,1,0],[86,2,1],[126,3,2],[166,4,4],[204,5,3],[242,0,5],[262,0,3]];
const count=280;
const modes=['SPECTRUM','WAVEFORM','DOT WAVE','LASER SPECTRUM','TWIN BEAMS','DARK'];
const env=PNG.sync.read(fs.readFileSync('bands.png')),fft=PNG.sync.read(fs.readFileSync('spectrum.png'));
const row=+fs.readFileSync('tracks.mi','utf8').match(/midnight relay\.wav"\) \{ trackRow = (\d+)/)[1];
const eye=canvas(670,114),ui={eyes:eye.getContext('2d'),paintRay,active:true,clamp:(n,a=0,b=1)=>Math.min(b,Math.max(a,n)),waves:[new Float32Array(2048),new Float32Array(2048)],levels:[new Float32Array(24),new Float32Array(24)]};
const player=fs.readFileSync('player.js','utf8');
vm.runInNewContext(player.slice(player.indexOf('function drawEyes()'),player.indexOf('function lightLevel(')),ui);
async function render(){
 const demo=Buffer.from(await require('./demo.js')(0).arrayBuffer()),info=require('./bands.cjs').wav(demo);
 const city=await loadImage(await require('sharp')('city.png').png().toBuffer()),mask=await loadImage(fs.readFileSync('mask.png'));
 ctx.imageSmoothingQuality='high';
 ctx.drawImage(city,-100,0,W+200,H);ctx.fillStyle='#09090b37';ctx.fillRect(0,0,W,H);
 ctx.save();ctx.translate(X,Y);ctx.scale(K,K);
 ctx.save();ctx.shadowColor='#000000ff';ctx.shadowBlur=21;ctx.shadowOffsetY=15;draw(ctx,mask,0,0);ctx.restore();
 draw(ctx,await loadImage(screen()),0,0);
 for(const [name,x,y,w,h] of keys)draw(ctx,await loadImage(key(name==='play'?'pause':name,w,h,'base')),x,y);
 const badge=art(70,15,({rect,label})=>{
   rect(0,0,70,15,'#120d0c');for(let i=0;i<4;i++)rect(4+i*3,10-i*2,2,2+i*2,'#ff4532');
   label('B A S S',20,8,10.5,'#ff7562','left','Consolas');
 });
 draw(ctx,await loadImage(badge),269,127);
 ctx.font='bold 17px Consolas';ctx.textBaseline='middle';ctx.fillStyle='#fff1dc';ctx.fillText('Midnight Relay',172,159);
 ctx.fillStyle=colors[0];ctx.fillRect(rail.x+2,rail.y-1,knobX(.62)-rail.x+5,2);draw(ctx,await loadImage(thumb('volume')),knobX(.62),rail.y-8);
 ctx.restore();
 const scrub=await loadImage(thumb('scrub')),digits=await loadImage(numbers());
 const led=(shade,glow)=>canvas(284,410,g=>{g.translate(-24,-408);lenses(g,shade,glow)});
 const lamps=colors.map(h=>[led(h,false),led(h,true)]);
 const gems=colors.map(h=>[false,true].map(glow=>canvas(144,136,g=>jewel(g,h,glow))));
 function speaker(g,right,img){g.save();if(right){g.translate(627,0);g.scale(-1,1)}draw(g,img,12,204);g.restore()}
 function footer(color,mode){
   const g=c.createLinearGradient(0,735,0,782);g.addColorStop(0,'#27272a');g.addColorStop(1,'#101012');
   c.save();c.beginPath();c.roundRect(218.5,733.5,363,46,9);c.fillStyle=g;c.fill();c.strokeStyle='#555457';c.stroke();
   for(let i=0;i<6;i++){
     const x=244+i*27;
     if(i===color){c.shadowBlur=12;c.shadowColor=colors[i];circle(c,x,756.5,11.3,'#fff9ef');c.shadowBlur=0;circle(c,x,756.5,9.8,'#100f10')}
     circle(c,x,756.5,7.3,colors[i]);
   }
   c.fillStyle='#555458';c.fillRect(403,745,1,23);
   c.font='bold 17px Consolas';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff7ea';c.fillText(modes[mode],493,757);
   c.restore()
 }
 function frame(i){
   const [,color,mode]=keyframes.filter(k=>k[0]<=i).at(-1);
   const f=i*2,t=f/40,col=f%1024,off=row+Math.floor(f/1024),b=(off*1024+col)*4;
   const low=env.data[b]/255,L=env.data[b+1]/255,R=env.data[b+2]/255;
   const band=(s,j)=>fft.data[4*((off*18+j)*1024+col)+s]/255;
   ui.shade=colors[color];ui.eyeMode=mode;ui.bassPower=low;ui.rayHeight=(s,j)=>Math.round(band(s,j)*8);
   for(let side=0;side<2;side++){
     for(let j=0;j<24;j++)ui.levels[side][j]=band(side,Math.floor(j*18/24));
     for(let j=0;j<2048;j++)ui.waves[side][j]=demo.readInt16LE(info.off+4*(Math.floor(t*info.rate)+j)+2*side)/32768;
   }
   ui.drawEyes();
   c.drawImage(base,0,0);c.save();c.translate(X,Y);c.scale(K,K);c.imageSmoothingQuality='high';
   for(const s of [0,1]){
     speaker(c,s,lamps[color][0]);c.globalAlpha=s?R:L;speaker(c,s,lamps[color][1]);c.globalAlpha=1
   }
   draw(c,gems[color][0],278,193);
   c.globalAlpha=low*low;draw(c,gems[color][1],278,193);c.globalAlpha=1;draw(c,eye,146,285);
   const clock='00:'+String(Math.floor(t)).padStart(2,'0');
   for(let z=0;z<5;z++)c.drawImage(digits,(clock[z]===':'?12:+clock[z])*22,38,22,38,396+12*z,149,11,19);
   const fraction=t*info.rate/info.count;c.fillStyle='#ff4937';c.fillRect(171,179,fraction*285,4);draw(c,scrub,171+fraction*271,173);
   c.restore();footer(color,mode)
 }
 const samples=[0,57,108,144,184,224,245,267];
 const m=canvas(1200,600),mc=m.getContext('2d');
 for(let i=0;i<samples.length;i++){frame(samples[i]);mc.drawImage(movie,i%4*300,Math.floor(i/4)*300,300,300)}
 fs.writeFileSync(path.join(dir,'grid.png'),m.toBuffer('image/png'));
 if(!process.argv.includes('--encode'))return;
 const args=['-v','error','-nostdin','-y','-f','rawvideo','-pixel_format','rgba','-video_size',W+'x'+H,'-framerate',String(rate),'-i','pipe:0',
 '-filter_complex','[0:v]split=3[a][b][movie];[a]palettegen=stats_mode=full:reserve_transparent=1[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle[gif]',
 '-map','[gif]','-loop','0','-gifflags','+offsetting+transdiff',out,
 '-map','[movie]','-c:v','libx264','-preset','fast','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',path.join(dir,'metal-face.mp4')];
 const child=spawn(ff,args,{windowsHide:true,stdio:['pipe','ignore','inherit']});
 const done=once(child,'close');child.stdin.on('error',e=>console.error(e.message));
 for(let i=0;i<count;i++){frame(i);if(!child.stdin.write(Buffer.from(movie.data())))await once(child.stdin,'drain')}
 child.stdin.end();const [exit]=await done;if(exit)throw Error('GIF encoding failed');
 console.log('Wrote',fs.statSync(out).size,'bytes and',count,'frames')
}
render().catch(e=>{console.error(e);process.exitCode=1});
