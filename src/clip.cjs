// Capture the original demo audio, shared LED canvases, live clock and seek position in Chrome.
const fs=require('node:fs'), {pathToFileURL}=require('node:url'), path=require('node:path'), {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
 try{
  const page=await b.newPage({viewport:{width:1280,height:800}});
  page.on('pageerror',e=>console.error(e.message));
  await page.goto(pathToFileURL(path.resolve('dist/Metal Face.html')).href);
  await page.waitForFunction(()=>audio.duration>30);
  // Leave static UI untouched and composite the live reactive layers in the recording surface.
  await page.addStyleTag({content:'#clock,#seek,#eyes,#lampL,#lampR,#bloomL,#bloomR,#gemBase,#gem{visibility:hidden!important}.swatch[aria-pressed=true]{box-shadow:inset 0 0 0 1px #fff4,0 0 0 2px #0008}#pulse svg{color:#fff!important;filter:none!important}'});
  // The clock is running throughout the preview, so capture the Pause face.
  await page.evaluate(()=>setFace('play','pause','Pause'));
  const bg=await page.screenshot();
  const result=await page.evaluate(async bg=>{
    const image=async src=>{let im=new Image();im.src=src;await im.decode();return im};
    const [base,clock,seek]=await Promise.all([image('data:image/png;base64,'+bg),image(web.clock),image(web.scrub)]);
    const surface=document.createElement('canvas');surface.width=1280;surface.height=800;
    const c=surface.getContext('2d',{alpha:false});const bounds=face.getBoundingClientRect();
    let lastChoice=0;let frames=0;
    function compose(){
      const t=audio.currentTime,choice=0;
      const effect=3;
      if(eyeMode!==effect)changeEyes(effect-eyeMode,false);
      if(choice!==lastChoice){paint(colors[choice]);lastChoice=choice}
      c.drawImage(base,0,0);
      const ring=$('swatch'+choice).getBoundingClientRect();
      c.save();c.shadowColor=shade;c.shadowBlur=10;c.strokeStyle='#fff';c.lineWidth=1.25;
      c.beginPath();c.arc(ring.x+8,ring.y+8,10.7,0,2*Math.PI);c.stroke();
      const icon=document.querySelector('#pulse svg').getBoundingClientRect();
      c.translate(icon.x,icon.y);c.scale(20/24,20/24);c.strokeStyle=shade;c.lineJoin='round';c.lineCap='round';c.lineWidth=2.45;
      c.stroke(new Path2D('M1 10h5l3-8 5 16 3-8h6'));c.restore();
      c.save();c.translate(bounds.left,bounds.top);c.scale(bounds.width/627,bounds.width/627);
      c.drawImage($('eyes'),146,285,335,57);
      for(const side of ['L','R']){
        c.save();if(side==='R'){c.translate(627,0);c.scale(-1,1)}
        c.drawImage($('lamp'+side),12,204,142,205);
        c.globalAlpha=Number($('bloom'+side).style.opacity);c.drawImage($('bloom'+side),12,204,142,205);c.restore()
      }
      c.drawImage($('gemBase'),278,193,72,68);
      c.save();c.globalAlpha=Number($('gem').style.opacity);c.drawImage($('gem'),278,193,72,68);c.restore();
      const d=fmt(t);
      for(let i=0;i<5;i++)c.drawImage(clock,(d[i]===':'?12:+d[i])*22,38,22,38,396+12*i,149,11,19);
      const ratio=t/audio.duration;
      c.fillStyle='#ff4937';c.fillRect(171,179,ratio*285,4);c.drawImage(seek,171+ratio*271,173,14,16);c.restore();
      frames++;
    }
    await $('play').click();await new Promise(r=>setTimeout(r,80));
    configure();await ac.resume();
    audio.pause();audio.currentTime=0;
    const sound=ac.createMediaStreamDestination(),mix=ac.createGain();mix.gain.value=0;
    limiter.connect(mix);mix.connect(sound);compose();
    const str=surface.captureStream(30);str.addTrack(sound.stream.getAudioTracks()[0]);
    const mimeType='video/mp4;codecs=avc1.42E01E,mp4a.40.2';
    const rec=new MediaRecorder(str,{mimeType,videoBitsPerSecond:5300000,audioBitsPerSecond:192000});
    const pieces=[];rec.ondataavailable=e=>{if(e.data.size)pieces.push(e.data)};
    const stopped=new Promise((res,rej)=>{rec.onstop=res;rec.onerror=e=>rej(e.error)});
    rec.start();mix.gain.linearRampToValueAtTime(.84,ac.currentTime+.04);
    const seconds=18*60/86;
    mix.gain.setValueAtTime(.84,ac.currentTime+seconds-1.2);mix.gain.linearRampToValueAtTime(0,ac.currentTime+seconds-.05);
    await play();
    await new Promise(resolve=>{
      let now=0;
      function loop(ts){if(ts-now>28){compose();now=ts}
        if(audio.currentTime<seconds)requestAnimationFrame(loop);else resolve()}
      requestAnimationFrame(loop)
    });
    rec.stop();await stopped;audio.pause();
    const blob=new Blob(pieces,{type:'video/mp4'});
    window.clipBytes=new Uint8Array(await blob.arrayBuffer());
    return [blob.size,frames]
  },bg.toString('base64'));
  console.log('Preview bytes, frames',result);
  const chunks=[];
  for(let n=0;n<result[0];n+=180000){
    let s=await page.evaluate(i=>{
      let a=clipBytes.slice(i,i+180000),s='';for(let j=0;j<a.length;j+=12000)s+=String.fromCharCode(...a.slice(j,j+12000));return btoa(s)
    },n);chunks.push(Buffer.from(s,'base64'))
  }
  fs.writeFileSync('dist/Metal Face.mp4',Buffer.concat(chunks))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
