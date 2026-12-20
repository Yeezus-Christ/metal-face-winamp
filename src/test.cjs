// Run after build.cjs with a local Chrome installation and Playwright.
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright'),Zip=require('jszip'),assert=require('node:assert/strict'),{xml2js}=require('xml-js');
const out=path.resolve(process.argv[2]||'dist');
const {colors}=require('./leds.js');
// The facets vary in brightness and add white reflections. The difference
// between the mid channel and the darkest one identifies the underlying hue.
function checkGem(data,hex){
 const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
 const [lo,mid,hi]=[0,1,2].sort((a,b)=>rgb[a]-rgb[b]);
 let match=0,wrong=0;
 for(let i=0;i<data.length;i+=4){
   if(data[i+3]<60)continue;
   const d=data[i+hi]-data[i+lo];
   if(rgb[hi]-rgb[lo]<18){
     if(Math.max(...data.slice(i,i+3))-Math.min(...data.slice(i,i+3))>22)wrong++;
     else if(data[i+hi]>48)match++;
   }else if(d>35){
     const ratio=(data[i+mid]-data[i+lo])/d;
     if(Math.abs(ratio-(rgb[mid]-rgb[lo])/(rgb[hi]-rgb[lo]))<.09)match++;
     else wrong++;
   }else if(d< -35)wrong++;
 }
 assert(match>80&&wrong<match*.03,'Gem '+hex+' matched '+match+' mismatched '+wrong)
}
function checkDeck(controls){
 const center=id=>controls[id].x+controls[id].w/2;
 const baseline=id=>controls[id].y+controls[id].h/2;
 const row=['open','prev','stop','play','cycle','next','queue'];
 for(const [i,id] of row.entries()){
   assert.equal(center(id)+center(row[6-i]),627,id+' mirrored');
   assert.equal(baseline(id),baseline('play'));
   if(i)assert.equal(controls[id].x-controls[row[i-1]].x-controls[row[i-1]].w,2)
 }
 assert.equal(center('vol'),center('play'));
 assert.equal(center('mute'),center('open'));
 assert.equal(center('eq'),center('queue'));
 for(const id of ['mute','eq'])assert.equal(baseline(id),baseline('vol'));
 assert(controls.vol.x-controls.mute.x-controls.mute.w>=5);
 assert(controls.eq.x-controls.vol.x-controls.vol.w>=5)
}
async function archive(){
 const get=n=>fs.readFileSync(path.join(out,n));
 const zip=await Zip.loadAsync(get('Metal Face.wal'),{checkCRC32:true});
 const source=await zip.file('skin.xml').async('string');
 const tree=xml2js(source,{compact:true}).WinampAbstractionLayer;
 assert.equal(tree._attributes.version,'1.36');
 const dims={};
 for(const node of [...tree.elements.bitmap,tree.elements.bitmapfont]){
  const {id,file}=node._attributes;
  assert(zip.file(file),file);
  const img=await zip.file(file).async('nodebuffer');
  assert(img.subarray(1,4).toString()==='PNG');
  assert(!(id in dims));dims[id]=[img.readUInt32BE(16),img.readUInt32BE(20)]
 }
 assert.deepEqual(dims.shell,[627,627]);assert.deepEqual(dims.rack,[350,203]);
 const layout=tree.container[0].layout;
 const deck={};
 for(const {_attributes:a} of [...layout.button,...layout.togglebutton,...layout.slider,layout.images]){
   const id=a.id.replace(/^key\./,'').replace('mute.switch','mute');
   deck[id]={x:+a.x,y:+a.y,w:+a.w,h:+a.h};
   if(id==='vol.track'){
     assert.equal(+a.x*2 + +a.w,627);
     assert.deepEqual(dims.volstrip,[+a.w,51*4])
   }
 }
 checkDeck(deck);
 console.log('PASS: mirrored transport buttons, centered volume track and native click targets');
 assert(!source.includes('iris'));assert.deepEqual(dims['mf.rays'],[6,36*54]);
 const maps=['mf.envelopes','mf.spectrum'];
 const {PNG}=require('pngjs');
 for(const part of ['base','light']){
   const id='gem.'+part;
   const layers=tree.container[0].layout.layer.map(l=>l._attributes);
   const tile=layers.find(l=>l.id===id);
   assert.equal(tile.image,id+'.0');
   assert.equal(tile.alpha??'255',part==='base'?'255':'0');
   for(const [i,hex] of colors.entries()){
     const name=id+'.'+i;
     assert.deepEqual(dims[name],[72,68]);
     const layer=PNG.sync.read(await zip.file('art/'+name+'.png').async('nodebuffer'));
     if(part==='base')assert.equal(layer.data[(34*72+36)*4+3],255);
     checkGem(layer.data,hex)
   }
 }
 console.log('PASS: all six native jewel faces and matching pulse colors');
 const sheet=PNG.sync.read(await zip.file('art/mf.rays.png').async('nodebuffer'));
 for(let frame=0;frame<54;frame++){
   const n=frame%9, rows=[];
   for(let y=0;y<36;y++){
     if(sheet.data[4*((frame*36+y)*6+3)+3]>60)rows.push(y)
   }
   if(!n)assert.equal(rows.length,0);
   else assert.deepEqual([rows[0],rows.at(-1)],[17-2*n,18+2*n])
 }
 console.log('PASS: native bars mirror vertically around the laser at every height in all six palettes');
 const [beat,fft]=await Promise.all(maps.map(async id=>PNG.sync.read(await zip.file('art/'+id+'.png').async('nodebuffer'))));
 assert.equal(fft.width,1024);assert.equal(beat.width,1024);assert.equal(fft.height,beat.height*18);
 let next=0,songs=0;
 for(const [,row,length] of fs.readFileSync('tracks.mi','utf8').matchAll(/trackRow = (\d+); trackFrames = (\d+);/g)){
   assert.equal(+row,next);next+=Math.ceil(length/1024);songs++;
   let crest=0,peak=0;
   for(let k=0;k<+length;k++){
     const x=k%1024,y=+row+Math.floor(k/1024),off=4*(y*1024+x);
     crest=Math.max(crest,beat.data[off]);assert.equal(beat.data[off+3],255);
     for(let j=0;j<18;j++){
       const idx=4*((18*y+j)*1024+x);assert.equal(fft.data[idx+3],255);
       peak=Math.max(peak,fft.data[idx])
     }
   }
   assert(peak>150&&crest>150,'Missing bass or frequency data for track '+songs)
 }
 assert.equal(next,beat.height);
 console.log('PASS: every 25 ms frame and all 18 bands for '+songs+' tracks');
 assert(zip.file(tree.skininfo.screenshot._text));
 const refs=[];
 for(const container of tree.container){
  const {layout}=container;const [width,height]=dims[layout._attributes.background];
  for(const [tag,group] of Object.entries(layout)){
   if(tag[0]==='_')continue;
   for(const {_attributes:a} of [group].flat()){
    refs.push(a.id);
    for(const attr of ['image','hoverImage','downImage','activeImage','thumb','downThumb','hoverThumb','middle','images']){
     if(!a[attr])continue;
     for(const k of (a.nstates?[a[attr]+'0',a[attr]+'1']:[a[attr]]))assert(dims[k],k)
    }
    const [w,h]=dims[a.image]||[0,0];
    assert((+a.x||0)+(+a.w||w)<=width && (+a.y||0)+(+a.h||h)<=height,a.id+' exceeds bounds');
    if(tag==='script')assert((await zip.file(a.file).async('nodebuffer')).equals(fs.readFileSync('pulse.maki')))
   }
  }
 }
 for(let [,name] of fs.readFileSync('pulse.m','utf8').matchAll(/findObject\("([^"]+)"\)/g))assert(refs.includes(name),name);
 for(let j=0;j<36;j++)assert(refs.includes('ray'+j));
 for(const {_attributes:a} of tree.container[0].layout.animatedlayer){
   assert.equal(+a.frameheight*54,dims[a.image][1]);assert.equal(+a.end,53)
 }
 for(let name of ['lamp.l.','lamp.r.','glow.l.','glow.r.'])for(let i=0;i<6;i++)assert.deepEqual(dims[name+i],[142,205]);
 console.log('WAL OK: paths, CRCs, geometry, XML, '+Object.keys(dims).length+' image/font references, MAKI bindings')
}
function tone(){
 const sr=44100,n=sr*5,buf=Buffer.alloc(44+n*4);
 buf.write('RIFF');buf.writeUInt32LE(buf.length-8,4);buf.write('WAVEfmt ',8);
 buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(2,22);
 buf.writeUInt32LE(sr,24);buf.writeUInt32LE(sr*4,28);buf.writeUInt16LE(4,32);buf.writeUInt16LE(16,34);
 buf.write('data',36);buf.writeUInt32LE(n*4,40);
 for(let i=0;i<sr*4;i++){
   const t=i/sr, bass=t>=2.6, y=Math.round(20500*Math.sin(2*Math.PI*t*(bass?60:1000)));
   if(t<1.3||bass)buf.writeInt16LE(y,44+i*4);
   if(t>=1.3)buf.writeInt16LE(y,46+i*4)
 }
 return buf
}
async function test(){
 await archive();
 const analysis=require('./bands.cjs'),bars=require('./spectrum.cjs').analyze(tone());
 analysis.check();
 const sampleByte=(t,j,c)=>bars[4*(1024*j+t)+c];
 assert(sampleByte(15,8,0)>200&&sampleByte(15,8,1)<10);
 assert(sampleByte(68,8,0)<10&&sampleByte(68,8,1)>200);
 assert(sampleByte(194,8,0)<10&&sampleByte(194,8,1)<10);
 console.log('PASS: Winamp map stereo bands, silence');
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
 try{
 const p=await b.newPage({viewport:{width:1360,height:860},reducedMotion:'no-preference'});
 const errors=[],external=[];p.setDefaultTimeout(5500);
 p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())});
 await p.goto(pathToFileURL(path.join(out,'Metal Face.html')).href);
 const click=id=>p.click('#'+id),v=fn=>p.evaluate(fn);
 await p.waitForFunction(()=>audio.duration>40);
 const webDeck=await v(()=>Object.fromEntries(['open','prev','stop','play','cycle','next','queue','mute','vol','eq'].map(id=>{
   const el=$(id);return [id,{x:el.offsetLeft,y:el.offsetTop,w:el.offsetWidth,h:el.offsetHeight}]
 })));
 checkDeck(webDeck);
 console.log('PASS: browser playback controls share the centerline and volume baseline');
 assert(await v(()=>audio.paused && shade==='#ff2025' && items.length===2 && eyeMode===3));
 await click('eyeNext');await click('eyeNext');await click('eyeNext');
 await click('play');await p.waitForFunction(()=>audio.currentTime>.1&&envelope[0]>.19);
 for(let i=1;i<=5;i++){
   await click('eyeNext');
   const result=await v(()=>[eyeMode,eyes.getImageData(0,0,670,114).data.some((v,j)=>j%4===3&&v>0),shade]);
   assert.deepEqual(result,[i,i!==5,'#ff2025']);
 }
 await click('eyeBack');assert(await v(()=>eyeMode===4));
 await p.keyboard.press('v');await p.keyboard.press('v');assert(await v(()=>eyeMode===0));
 console.log('PASS: spectrum, waveform, dotted wave, laser spectrum, twin beams, dark, reverse and keyboard cycling');
 await click('eyeBack');await click('eyeBack');await click('eyeBack');
 assert(await v(()=>eyeMode===3&&energy[0].some(x=>x>.1)));
 assert.deepEqual(await v(()=>{
   const old=energy[0].slice(),out=[];
   for(let i=0;i<=8;i++){
     energy[0].fill(0);energy[0][8]=i/8;drawEyes();
     const strip=eyes.getImageData(142,8,1,72).data;
     const activeRows=Array.from({length:72},(_,k)=>k).filter(k=>strip[k*4+3]>190);
     out.push([35-Math.min(...activeRows),Math.max(...activeRows)-36])
   }
   energy[0].set(old);drawEyes();
   return out.slice(4).map(([a,b])=>[a===b,a>0])
 }),Array.from({length:5},()=>[true,true]));
 console.log('PASS: live bars grow equally above and below the laser');
 await click('ruby');assert(await v(()=>!reactive&&+$('bloomL').style.opacity===0&&+$('gem').style.opacity===0));
 async function checkWebGem(hex){
   const layers=await v(()=>['gemBase','gem'].map(id=>{
     const c=$(id).getContext('2d');
     return Array.from(c.getImageData(36,30,72,76).data)
   }));
   assert.equal(layers[0][(38*72+36)*4+3],255);
   for(const data of layers)checkGem(data,hex)
 }
 await click('leftColor');await checkWebGem(colors[5]);
 await click('rightColor');await checkWebGem(colors[0]);
 await click('pulse');await click('rightColor');assert(await v(()=>shade===colors[1]));
 await click('leftColor');assert(await v(()=>shade===colors[0]));
 for(let i=0;i<6;i++) {await click('swatch'+i);assert.equal(await v(()=>shade),colors[i]);await checkWebGem(colors[i])}
 await v(()=>{$('custom').value='#21d5b4';$('custom').dispatchEvent(new Event('input'))});
 assert(await v(()=>shade==='#21d5b4'&&$('wheel').classList.contains('chosen')));
 assert(await v(()=>$('play').dataset.face==='pause'&&$('play').title==='Pause'));
 await click('play');assert(await v(()=>audio.paused&&!active&&+$('gem').style.opacity===0&&$('play').dataset.face==='play'));
 const pausedAt=await v(()=>audio.currentTime);
 await click('play');await p.waitForFunction(t=>active&&audio.currentTime>t,pausedAt);
 assert(await v(()=>audio.currentTime)<pausedAt+1);
 await click('play');
 await checkWebGem('#21d5b4');
 await click('seek');assert(await v(()=>Math.abs(audio.currentTime/audio.duration-.5)<.07));
 await click('vol');assert(await v(()=>Math.abs(gain.gain.value-.33)<.16||$('vol').valueAsNumber===50));
 await click('mute');assert(await v(()=>silent));await click('mute');
 await click('next');await p.waitForFunction(()=>index===1&&audio.currentTime>.08);
 await click('prev');await p.waitForFunction(()=>index===0&&audio.currentTime>.08);
 await click('stop');assert(await v(()=>audio.paused&&audio.currentTime===0&&$('play').title==='Play'));
 await click('repeat');await click('shuffle');assert(await v(()=>shuffle&&repeat===1));await click('shuffle');await click('repeat');await click('repeat');
 for(const state of [[true,0,'mix'],[false,1,'loopAll'],[false,-1,'loopOne'],[false,0,'cycle']]){
   await click('cycle');assert.deepEqual(await v(()=>[shuffle,repeat,$('cycle').dataset.face]),state);
   if(state[1]===1){
     await click('next');await p.waitForFunction(()=>index===1&&active);
     await v(()=>{audio.currentTime=audio.duration-.15});
     await p.waitForFunction(()=>index===0&&active&&audio.currentTime>.1);
   }
   if(state[1]===-1){
     await v(()=>{audio.currentTime=audio.duration-.15});
     await p.waitForFunction(()=>index===0&&active&&audio.currentTime>.1&&audio.currentTime<1);
     await click('next');await p.waitForFunction(()=>index===1&&active);
   }
 }
 await click('stop');
 console.log('PASS: play/pause/resume, all four order modes, playlist wrap, single-track replay and manual skip');
 await click('queue');await click('song1');assert(await v(()=>index===1&&$('playlist').hidden));
 await click('eq');await click('presets');await click('presetLowend');
 assert(await v(()=>eqOn&&eq[1]===5));await p.dblclick('#fader1');assert(await v(()=>eq[1]===0));
 await click('on');assert(await v(()=>!eqOn));await click('hide');
 await click('min');assert(await v(()=>$('stage').hidden));await click('restore');await click('close');assert(await v(()=>audio.paused));await click('restore');
 await p.reload();await p.waitForFunction(()=>audio.duration>40);assert(await v(()=>shade==='#21d5b4'&&reactive));
 await checkWebGem('#21d5b4');
 console.log('PASS: browser jewel colors, steady mode, custom RGB, pause and reload');
 console.log('PASS: demos, transport, seek, gain, EQ, controls and LED persistence');
 const input={name:'Left and Right.wav',mimeType:'audio/wav',buffer:tone()};
 await p.setInputFiles('#files',[input,{...input,name:'Second.wav'}]);
 await p.waitForFunction(()=>active&&audio.currentTime>.3);
 let sample=()=>v(()=>[audio.currentTime,...envelope,bassPower,+$('gem').style.opacity]);
 const left=await sample();
 assert(await v(()=>eyeMode===3&&rayHeight(0,8)>2&&rayHeight(1,8)===0));
 await p.waitForFunction(()=>audio.currentTime>2.18);
 const right=await sample();
 assert(await v(()=>rayHeight(1,8)>2&&rayHeight(0,8)===0));
 await p.waitForFunction(()=>audio.currentTime>3.48);
 const bass=await sample();
 assert(await v(()=>rayHeight(0,8)<2&&rayHeight(1,8)<2));
 await p.waitForFunction(()=>audio.currentTime>4.82);
 const zero=await sample();
 console.log('Signal test [seconds, L mids, R mids, bass eyes, gem]',[left,right,bass,zero].map(arr=>arr.map(n=>+n.toFixed(3))));
 assert(left[1]>.68&&left[2]<.05&&left[3]<.05);
 assert(right[1]<.05&&right[2]>.68&&right[3]<.05);
 assert(bass[1]<.08&&bass[2]<.08&&bass[3]>.68&&bass[4]>.45);
 assert(zero.slice(1).every(x=>x<.02));
 await p.waitForFunction(()=>index===1&&audio.currentTime>0);
 await click('list');await click('delete0');assert(await v(()=>items.length===1&&index===0));
 await click('delete0');assert(await v(()=>items[0].side===0&&audio.paused));
 await p.keyboard.press('Escape');
 for(const [width,height] of [[1360,860],[1280,720],[768,1024],[390,844],[320,568],[852,393]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(90);
  const fails=await v(()=>[...document.querySelectorAll('button:not([hidden]),input[type=range]')].filter(el=>{
     const r=el.getBoundingClientRect();if(!r.width)return false;
     const target=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
     return !el.contains(target)||r.top<0||r.bottom>innerHeight||r.left<0||r.right>innerWidth
  }).map(el=>el.id));
  assert.deepEqual(fails,[],width+'x'+height+' '+fails);
 }
 assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
 console.log('PASS: local imports, auto-advance, queue removal, isolated channels and silence, 6 viewports, no external requests or page errors')
 } finally {await b.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
