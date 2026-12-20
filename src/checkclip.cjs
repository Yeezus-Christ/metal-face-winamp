const fs=require('node:fs'),{pathToFileURL}=require('node:url'),path=require('node:path'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
 try{
 const p=await b.newPage();await p.goto(pathToFileURL(path.resolve('dist/Metal Face.html')).href);
 await p.evaluate(()=>{const t=document.createElement('input');t.type='file';t.id='preview';document.body.appendChild(t)});
 await p.setInputFiles('#preview','dist/Metal Face.mp4');
 const res=await p.evaluate(async()=>{
   const v=document.createElement('video');v.src=URL.createObjectURL($('preview').files[0]);document.body.appendChild(v);
   await new Promise((r,j)=>{v.onloadeddata=r;v.onerror=()=>j(v.error.message)});
   const c=document.createElement('canvas');c.width=1280;c.height=800;
   const ctx=c.getContext('2d');let urls=[];
   for(let t of [1.52,5.20,8.8,10.52]){
     v.currentTime=t;await new Promise(r=>v.onseeked=r);ctx.drawImage(v,0,0);
     urls.push(c.toDataURL('image/jpeg',.92))
   }
   const ac=new AudioContext();await ac.resume();
   const a=ac.createMediaElementSource(v),n=ac.createAnalyser();a.connect(n).connect(ac.destination);
   v.currentTime=1;await v.play();await new Promise(r=>setTimeout(r,600));
   const wave=new Float32Array(2048);n.getFloatTimeDomainData(wave);v.pause();
   return {duration:v.duration,dimensions:[v.videoWidth,v.videoHeight],peak:Math.max(...wave),urls}
 });
 const {urls,...other}=res;console.log(other);
 urls.forEach((s,i)=>fs.writeFileSync('dist/clip'+i+'.jpg',Buffer.from(s.split(',')[1],'base64')));
 }finally{await b.close()}
})()
