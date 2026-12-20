const $=id=>document.getElementById(id), audio=$('audio'), face=$('face'), root=document.documentElement;
const {web,names,keys,eqKeys,bandX}=media;
$('badge').src=web.badge;
const url=b=>'url("'+b+'")';
function cssAsset(prop,img){root.style.setProperty('--'+prop,url(web[img]))}
for(let name of ['clock','scrub','volume'])cssAsset(name,name);
cssAsset('sky','city');
$('shell').src=web.shell;$('rackArt').src=web.rack;
function makeButton(parent,id,title,fn){
  const b=document.createElement('button');b.id=id;b.title=title;b.setAttribute('aria-label',title);b.onclick=fn;
  parent.append(b);return b
}
function sprite(k,parent){
  const [id,x,y,w,h]=k,b=makeButton(parent,id,names[id],()=>actions[id]());
  b.className='key';b.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
  setFace(id,id,names[id])
}
function setFace(id,face,hint){
  const b=$(id);b.title=hint;b.setAttribute('aria-label',hint);
  if(b.dataset.face===face)return;
  b.dataset.face=face;
  for(let s of ['base','lit','down','hover'])b.style.setProperty('--'+s,url(web['btn.'+face+'.'+s]));
}
keys.forEach(k=>sprite(k,face));eqKeys.forEach(k=>sprite(k,$('rack')));
for(const [id,slot] of [['mute',media.mute],['vol',media.rail]]){
  Object.assign($(id).style,{left:slot.x+'px',width:slot.w+'px',top:(media.rail.y-10)+'px'})
}
const setPressed=(id,on)=>$(id).setAttribute('aria-pressed',String(on));
const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(v,lo));
function size(){
  const {width,height}=document.querySelector('main').getBoundingClientRect();
  const d=Math.floor(Math.min(820,width*.995,height*.95));
  $('stage').style.width=$('stage').style.height=d+'px';face.style.transform='scale('+d/627+')';
  $('rack').style.transform='scale('+Math.min(1,innerWidth*.96/350,(innerHeight-70)/208)+')'
}
size();addEventListener('resize',size);
let flashTimer;
function flash(s,delay=1700){clearTimeout(flashTimer);$('message').textContent=s;flashTimer=setTimeout(()=>$('message').textContent='',delay)}
function saved(k,def){try{return localStorage.getItem('mf.v1.'+k)??def}catch{return def}}
function remember(k,v){try{localStorage.setItem('mf.v1.'+k,v)}catch{}}
const colorNames=['Ruby','Amber','Acid','Ice','Violet','Silver'];
let shade=saved('color',colors[0]),reactive=saved('pulse',matchMedia('(prefers-reduced-motion: reduce)').matches?'0':'1')==='1';
let active=false,raf=0,envelope=[0,0],bassPower=0,bed=[0,0,0],lastFrame=0;
const eyes=$('eyes').getContext('2d');
const eyeStyles=['Spectrum','Waveform','Dot wave','Laser spectrum','Twin beams','Dark'];
let eyeMode=clamp(Math.floor(+saved('eyes14','3')||0),0,eyeStyles.length-1);
const edges=[75,130,190,255,330,420,530,675,850,1080,1380,1740,2220,2800,3600,4700,6300,8900,12500];
const energy=[new Float32Array(18),new Float32Array(18)];
function rayHeight(side,j){return active?Math.round(8*energy[side][j]):0}
function changeEyes(delta,notify=true){
  eyeMode=(eyeMode+delta+eyeStyles.length)%eyeStyles.length;remember('eyes14',eyeMode);
  const name=eyeStyles[eyeMode];
  $('eyeBack').title=name+' • Previous eye effect';
  $('eyeNext').title=name+' • Next eye effect';
  $('eyes').setAttribute('aria-label',name);
  if(notify)flash(name,1000);
  drawEyes()
}
$('eyeBack').onclick=()=>changeEyes(-1);
$('eyeNext').onclick=()=>changeEyes(1);
let levels=[new Float32Array(24),new Float32Array(24)];
const swatches=colors.map((h,i)=>{
  const b=makeButton($('swatches'),'swatch'+i,colorNames[i]+' LEDs',()=>paint(h));
  b.className='swatch';b.style.setProperty('--c',h);return b
});
function paint(h){
  if(!/^#[0-9a-f]{6}$/i.test(h))h=colors[0];
  shade=h.toLowerCase();root.style.setProperty('--accent',shade);
  swatches.forEach((b,i)=>setPressed(b.id,colors[i]===shade));$('custom').value=shade;
  $('wheel').classList.toggle('chosen',!colors.includes(shade));
  for(const id of ['lampL','lampR','bloomL','bloomR']){
    const c=$(id).getContext('2d');c.resetTransform();c.clearRect(0,0,284,410);
    c.setTransform(1,0,0,1,-24,-408);lenses(c,shade,id.startsWith('bloom'))
  }
  for(const id of ['gemBase','gem']){
    const c=$(id).getContext('2d');c.clearRect(0,0,c.canvas.width,c.canvas.height);
    jewel(c,shade,id==='gem')
  }
  drawEyes();remember('color',shade)
}
function cycle(dir){let i=colors.indexOf(shade);i=i===-1?0:(i+dir+6)%6;paint(colors[i]);flash(colorNames[i]+' LEDs',900)}
function glow(l,r,b=0){$('bloomL').style.opacity=l;$('bloomR').style.opacity=r;$('gem').style.opacity=b*b}
function mode(on){
  reactive=on;setPressed('ruby',on);setPressed('pulse',on);
  $('ruby').title=$('pulse').title=on?'Pulse on • Click for steady lights':'Pulse off • Click for reactive lights';
  if(!on)glow(0,0)
}
$('ruby').onclick=$('pulse').onclick=()=>{mode(!reactive);remember('pulse',reactive?'1':'0');flash(reactive?'Reactive lights':'Steady lights')};
$('leftColor').onclick=()=>cycle(-1);$('rightColor').onclick=()=>cycle(1);
$('custom').oninput=e=>paint(e.target.value);
function drawEyes(){
  eyes.clearRect(0,0,670,114);
  if(eyeMode===5)return;
  for(let side=0;side<2;side++){
    eyes.save();if(side){eyes.translate(670,0);eyes.scale(-1,1)}
    eyes.beginPath();eyes.moveTo(22,8);eyes.lineTo(290,12);eyes.lineTo(271,55);eyes.quadraticCurveTo(212,116,145,112);eyes.quadraticCurveTo(78,98,32,71);eyes.closePath();eyes.clip();
    if(eyeMode===1||eyeMode===2){
      eyes.fillStyle=shade;eyes.lineWidth=2.5;eyes.strokeStyle=shade;
      eyes.shadowBlur=7;eyes.shadowColor=shade;
      const dots=eyeMode===2;
      const data=active?waves[side]:null;
      eyes.beginPath();
      for(let x=0;x<=232;x+=dots?5:2){
        const sample=data?data[x*3]:0;
        const y=49-42*clamp(sample*1.55,-1,1);
        if(dots)eyes.fillRect(37+x,y-1.5,3.4,3.4);
        else{eyes.moveTo(38+x,49);eyes.lineTo(38+x,y+(y<49?-1:1))}
      }
      if(!dots)eyes.stroke();
      eyes.restore();continue
    }
    if(eyeMode===3||eyeMode===4){
      const strength=active?bassPower:0;
      eyes.translate(148,44);
      if(eyeMode===3){
        eyes.save();eyes.scale(2,2);
        for(let j=0;j<18;j++)paintRay(eyes,-51+j*6,0,rayHeight(side,j),shade);
        eyes.restore()
      }
      eyes.save();eyes.globalAlpha=.295+.705*strength;
      eyes.scale(1,.32);
      const halo=eyes.createRadialGradient(0,0,0,0,0,115);
      halo.addColorStop(0,'#fff9ea');halo.addColorStop(.23,shade);
      halo.addColorStop(.68,shade+'6d');halo.addColorStop(1,shade+'00');
      eyes.fillStyle=halo;eyes.fillRect(-115,-115,230,230);
      eyes.shadowColor=shade;eyes.shadowBlur=12;
      eyes.fillStyle=shade;eyes.fillRect(-102,-8,204,16);
      eyes.fillStyle='#fffbed';eyes.fillRect(-73,-3,146,6);
      eyes.restore();
      eyes.restore();continue
    }
    const g=eyes.createLinearGradient(0,90,0,5);g.addColorStop(0,shade+'66');g.addColorStop(.50,shade);g.addColorStop(1,'#fff0cf');
    for(let j=0;j<24;j++){
      const x=34+j*10, count=active?Math.ceil(levels[side][j]*12):Math.round(3+1.65*Math.cos(j*.72)+1.5*Math.sin(j*1.65)+3.7*Math.sin(j*.29)**2);
      const y=71+Math.round(19*Math.sin(Math.PI*j/23))-Math.max(0,j-18)*5;
      for(let n=0;n<12;n++){
        eyes.fillStyle=n>=count?shade+'14':g;
        eyes.fillRect(x,y-6*n,7.5,4.2);
      }
      if(count>0){eyes.fillStyle=active?'#ffe5ce':shade;eyes.fillRect(x,y-count*6,7.5,2)}
    }
    eyes.restore();
  }
}
function lightLevel(rms,i){
  const v=clamp((rms-.003)/(i===2?.205:.14));
  const onset=clamp((v-bed[i])*1.6);
  bed[i]=bed[i]*.89+v*.11;
  return clamp(.72*v**1.32+.62*onset)
}
function meanSquare(analyser){
  analyser.getFloatTimeDomainData(bandData);
  let e=0;
  for(const x of bandData)e+=x*x;
  return e/bandData.length
}
function clearLevels(){
  bassPower=0;envelope=[0,0];bed=[0,0,0];glow(0,0);
  energy.forEach(a=>a.fill(0))
}
function frame(t){
  if(!active)return;
  if(t-lastFrame>=26){
    lastFrame=t;
    let lowEnergy=0;
    for(let s=0;s<2;s++){
      const a=meters[s],data=spectrum[s],samples=waves[s];
      a.getByteFrequencyData(data);a.getFloatTimeDomainData(samples);
      lowEnergy+=meanSquare(lowMeters[s]);
      const rms=Math.sqrt(meanSquare(restMeters[s]));
      envelope[s]=Math.max(lightLevel(rms,s),envelope[s]*.69);
      for(let j=0;j<18;j++){
        const lo=Math.round(edges[j]*a.fftSize/ac.sampleRate);
        const hi=Math.min(data.length,Math.round(edges[j+1]*a.fftSize/ac.sampleRate));
        let peak=0;
        for(let k=lo;k<hi;k++)peak=Math.max(peak,data[k]);
        energy[s][j]=Math.max(energy[s][j]*.72,clamp((peak-85+j*1.9)/165)**1.4)
      }
      for(let i=0;i<24;i++){
        const i0=Math.floor(2*Math.pow(150,i/24)),i1=Math.ceil(2*Math.pow(150,(i+1)/24));
        let f=0;for(let j=i0;j<i1;j++)f=Math.max(f,data[j]);
        levels[s][i]=Math.max(levels[s][i]*.80,clamp((f-39)/215))
      }
    }
    bassPower=Math.max(lightLevel(Math.sqrt(lowEnergy*.5),2),bassPower*.79);
    if(reactive)glow(...envelope,bassPower);
    drawEyes();updateTime()
  }
  raf=requestAnimationFrame(frame)
}
paint(shade);mode(reactive);changeEyes(0,false);
const freqs=[60,170,310,600,1000,3000,6000,12000,14000,16000];
let ac,pre,gain,source,limiter,filters=[],meters=[],spectrum=[],waves=[];
const lowMeters=[],restMeters=[],bandData=new Float32Array(1024);
// Fourth-order analysis branches never connect to the audio output.
function meterBranch(split,side,type) {
  let current=split;
  for(let j=0;j<2;j++){
    const f=ac.createBiquadFilter();f.type=type;f.frequency.value=145;
    f.Q.value=-3.0103;
    current.connect(f,j===0?side:0);current=f
  }
  const a=ac.createAnalyser();a.fftSize=bandData.length;current.connect(a);return a
}
let eqOn=false,eq=new Array(11).fill(0);
function configure(){
  if(ac)return;
  ac=new AudioContext();
  source=ac.createMediaElementSource(audio);
  pre=ac.createGain();source.connect(pre);
  let previous=pre;
  for(let f of freqs){
    const filter=ac.createBiquadFilter();filter.type='peaking';filter.frequency.value=Math.min(f,ac.sampleRate*.48);filter.Q.value=1.25;
    previous.connect(filter);previous=filter;filters.push(filter)
  }
  limiter=ac.createDynamicsCompressor();limiter.threshold.value=-3;limiter.knee.value=4;limiter.ratio.value=12;limiter.attack.value=.004;limiter.release.value=.16;
  limiter.channelCountMode='explicit';limiter.channelCount=2;
  previous.connect(limiter);
  const split=ac.createChannelSplitter(2);limiter.connect(split);
  for(let n=0;n<2;n++){
    lowMeters.push(meterBranch(split,n,'lowpass'));
    restMeters.push(meterBranch(split,n,'highpass'));
    const a=ac.createAnalyser();a.fftSize=2048;a.smoothingTimeConstant=.56;a.minDecibels=-92;a.maxDecibels=-15;
    split.connect(a,n);meters.push(a);spectrum.push(new Uint8Array(a.frequencyBinCount));waves.push(new Float32Array(a.fftSize))
  }
  gain=ac.createGain();gain.gain.value=0;limiter.connect(gain).connect(ac.destination);applyEQ();volume()
}
let silent=false;
function volume(){
  const n=+$('vol').value;
  $('vol').style.setProperty('--fill',n+'%');$('vol').title='Volume '+n+'%';setPressed('mute',silent||n===0);
  $('mute').title=(silent||!n)?'Unmute':'Mute';
  if(gain)gain.gain.setTargetAtTime(silent?0:(n/100)**1.6,ac.currentTime,.014)
}
$('vol').oninput=()=>{silent=false;volume()};
$('mute').onclick=()=>{if(!$('vol').valueAsNumber){silent=false;$('vol').value=60}else silent=!silent;volume()};volume();
function applyEQ(){
  setPressed('on',eqOn);if(!ac)return;
  pre.gain.setTargetAtTime(eqOn?10**(eq[0]/20):1,ac.currentTime,.015);
  filters.forEach((f,i)=>f.gain.setTargetAtTime(eqOn?eq[i+1]:0,ac.currentTime,.015))
}
const faders=bandX.map((x,i)=>{
  const f=document.createElement('input');f.type='range';f.min=-12;f.max=12;f.step=.5;f.value=0;
  f.className='fader';f.id='fader'+i;f.style.left=x+10-54+'px';f.style.top='109px';
  const title=i?freqs[i-1]+' Hz':'Preamp';f.setAttribute('aria-label',title);f.title=title;
  f.oninput=()=>{eq[i]=+f.value;eqOn=true;applyEQ();flash(title+'   '+(eq[i]>0?'+':'')+eq[i]+' dB',700)};
  f.ondblclick=()=>{f.value=0;f.oninput()};$('rack').append(f);return f
});
const presets={Flat:[0,0,0,0,0,0,0,0,0,0,0],'Low end':[-3,5,3,1,0,0,0,1,0,0,0],'Dusty vinyl':[-2,2,1,0,2,3,0,-2,-4,-5,-7],Clarity:[-3,-1,0,-1,-1,1,3,3,2,1,0]};
for(let [k,curve] of Object.entries(presets)){
  makeButton($('presetList'),'preset'+k.replaceAll(' ',''),k,()=>{
    eq=curve.slice();eqOn=true;faders.forEach((f,i)=>f.value=eq[i]);applyEQ();$('presetList').hidden=true;flash(k)
  }).textContent=k
}
const faderImage=new Image();faderImage.onload=()=>{
  const tmp=document.createElement('canvas');tmp.width=24;tmp.height=40;const c=tmp.getContext('2d');
  c.translate(24,0);c.rotate(Math.PI/2);c.drawImage(faderImage,0,0);root.style.setProperty('--fader',url(tmp.toDataURL()))
};faderImage.src=web.fader;applyEQ();
let openPanel='';
function panel(id){
  openPanel=openPanel===id?'':id;
  for(const name of ['guide','playlist','rack'])$(name).hidden=name!==openPanel;
  for(const [k,v] of Object.entries({queue:'playlist',list:'playlist',eq:'rack',help:'guide'}))setPressed(k,openPanel===v);
  $('presetList').hidden=true
}
document.querySelectorAll('.dismiss').forEach(b=>b.onclick=()=>panel(''));
$('help').onclick=()=>panel('guide');$('list').onclick=()=>panel('playlist');panel('');
const demos=()=>['Midnight Relay','Tin Roof Radio'].map((title,i)=>({title,side:i}));
let items=demos(),index=0,shuffle=false,repeat=0,currentSource='',lastDigits='';
function syncOrder(notify=true){
  const [face,label,nextLabel]=repeat===-1?['loopOne','Repeat one','normal order']:
    repeat===1?['loopAll','Repeat playlist','repeat one']:
    shuffle?['mix','Shuffle','repeat playlist']:['cycle','Normal order','shuffle'];
  setPressed('shuffle',shuffle);setPressed('repeat',repeat!==0);
  const title=shuffle&&repeat?label+' + shuffle':label;
  setFace('cycle',face,title+' • Click for '+nextLabel);
  setFace('repeat','repeat',repeat===1?'Repeat one':repeat===-1?'Disable repeat':'Repeat playlist');
  if(notify)flash(title,1000)
}
function cycleOrder(){
  if(!shuffle&&repeat===0)shuffle=true;
  else {shuffle=false;repeat=repeat===0?1:repeat===1?-1:0}
  syncOrder()
}
function fmt(n){n=Math.max(0,Math.floor(n||0));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
function updateTime(){
  let t=audio.currentTime,dt=audio.duration,d=fmt(t);
  if(d!==lastDigits){
    $('clock').replaceChildren(...Array.from(d,c=>{const i=document.createElement('i');i.style.backgroundPosition=(-(c===':'?12:+c)*11)+'px -19px';return i}));
    $('clock').setAttribute('aria-label',d);lastDigits=d
  }
  let r=dt?clamp(t/dt):0;
  $('seek').value=r*1000;$('seek').style.setProperty('--fill',r*100+'%');
  $('seek').setAttribute('aria-valuetext',d+' of '+fmt(dt));$('seek').title=d+' / '+fmt(dt)
}
$('seek').oninput=()=>{if(Number.isFinite(audio.duration)){audio.currentTime=+$('seek').value/1000*audio.duration;updateTime()}};
function label(i){return String(i+1).padStart(2,'0')+'. '+items[i].title}
function playlist(){
  $('count').textContent=String(items.length).padStart(2,'0');
  $('songs').replaceChildren(...items.map((song,i)=>{
    const row=document.createElement('div');row.className='row'+(i===index?' active':'');
    const name=label(i);makeButton(row,'song'+i,name,()=>{load(i,true);panel('')}).textContent=name;
    if(!Number.isInteger(song.side))makeButton(row,'delete'+i,'Remove '+song.title,()=>remove(i)).textContent='×';
    return row
  }));
  const s=document.querySelector('#ticker span');s.textContent=label(index);
  $('ticker').title=items[index].title+(items[index].side!=null?' • Original demo':'');s.classList.remove('moving');
  const dist=s.offsetWidth-205;
  if(dist>0){s.style.setProperty('--travel',-dist+'px');s.style.setProperty('--drift',Math.max(4,dist/35)+'s');s.classList.add('moving')}
}
function load(i,go){
  audio.pause();index=i;let track=items[i];
  if(!track.url)track.url=URL.createObjectURL(demoWave(track.side));
  audio.src=currentSource=track.url;audio.load();playlist();updateTime();
  if(go)play()
}
async function play(){
  try{
    configure();if(ac.state==='suspended')await ac.resume();
    if(audio.ended)audio.currentTime=0;
    await audio.play()
  }catch(e){if(e.name!=='AbortError')flash('Unable to play this track. Try another audio file.',3200)}
}
function pausePlayback(){audio.pause();playState(false)}
function stop(){audio.pause();if(audio.readyState)audio.currentTime=0;playState(false)}
function next(step=1,auto=false){
  if(auto&&repeat===-1){audio.currentTime=0;play();return}
  let i=index+step;
  if(shuffle&&items.length>1)i=(index+1+Math.floor(Math.random()*(items.length-1)))%items.length;
  else if(auto&&i>=items.length&&!repeat){stop();return}
  load((i+items.length)%items.length,true)
}
function playState(on){
  active=on;setFace('play',on?'pause':'play',on?'Pause':audio.currentTime>0?'Resume':'Play');
  cancelAnimationFrame(raf);
  if(on)raf=requestAnimationFrame(frame);
  else {clearLevels();levels.forEach(l=>l.fill(0));drawEyes();updateTime()}
}
audio.onplaying=()=>playState(true);audio.onpause=()=>playState(false);
audio.onseeking=clearLevels;
audio.onended=()=>next(1,true);
audio.onloadedmetadata=audio.ontimeupdate=audio.onseeked=updateTime;
audio.onerror=()=>{playState(false);flash('This format could not be decoded. Choose another track.',3100)};
function clean(){for(const it of items)if(it.url)URL.revokeObjectURL(it.url)}
function remove(i){
  const isCurrent=i===index,go=!audio.paused;
  URL.revokeObjectURL(items[i].url);items.splice(i,1);
  if(!items.length){items=demos();load(0,false)}
  else if(isCurrent)load(Math.min(index,items.length-1),go);
  else {if(i<index)index--;playlist()}
}
function add(files){
  const songs=Array.from(files).filter(f=>f.type.startsWith('audio/')||/\.(mp3|aac|wav|flac|ogg|opus|m4a|webm|aif|aiff)$/i.test(f.name));
  if(!songs.length){flash('Choose an audio file.');return}
  const start=items[0].side!=null;
  if(start){clean();items=[]}
  for(const f of songs)items.push({title:f.name.replace(/\.[^.]+$/,''),url:URL.createObjectURL(f)});
  if(start)load(0,true);else {playlist();flash(songs.length+' added to queue')}
  if($('stage').hidden)restore()
}
$('reset').onclick=()=>{clean();items=demos();load(0,false);flash('Original demos loaded')};
$('files').onchange=e=>{if(e.target.files.length)add(e.target.files);e.target.value=''};
$('append').onclick=$('add').onclick=()=>$('files').click();
document.addEventListener('dragover',e=>{e.preventDefault();$('drop').hidden=false});
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)$('drop').hidden=true});
document.addEventListener('drop',e=>{e.preventDefault();$('drop').hidden=true;add(e.dataTransfer.files)});
function restore(){$('stage').hidden=false;$('restore').hidden=true;playlist()}
function shrink(close){if(close)stop();panel('');$('stage').hidden=true;$('restore').hidden=false;$('restore').textContent=close?'Reopen player':'Restore • '+items[index].title}
$('restore').onclick=restore;
const actions={
  open:()=>$('files').click(),play:()=>audio.paused?play():pausePlayback(),cycle:cycleOrder,stop,prev:()=>next(-1),next:()=>next(),
  min:()=>shrink(false),close:()=>shrink(true),queue:()=>panel('playlist'),eq:()=>panel('rack'),hide:()=>panel(''),
  shuffle:()=>{shuffle=!shuffle;syncOrder()},repeat:()=>{repeat=repeat===0?1:repeat===1?-1:0;syncOrder()},
  on:()=>{eqOn=!eqOn;applyEQ()},presets:()=>{$('presetList').hidden=!$('presetList').hidden}
};
syncOrder(false);playState(false);
document.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey)return;
  const k=e.key.toLowerCase();
  if(k==='escape'){if(openPanel)panel('');else if($('stage').hidden)restore();return}
  if(e.target.type==='range'&&k.startsWith('arrow'))return;
  if(k===' '&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible')&&e.target.dataset.keyboard==='yes')return;
  if(k===' '){e.preventDefault();audio.paused?play():pausePlayback()}
  else if(k==='arrowleft'||k==='arrowright'){e.preventDefault();if(audio.duration)audio.currentTime=clamp(audio.currentTime+(k==='arrowleft'?-5:5),0,audio.duration)}
  else if(k==='arrowup'||k==='arrowdown'){e.preventDefault();$('vol').value=+$('vol').value+(k==='arrowup'?5:-5);$('vol').oninput()}
  else if(k==='m')$('mute').click();
  else if(k==='l')cycle(1);
  else if(k==='v')changeEyes(1);
  else if(k==='p')$('pulse').click();
  else if(k==='q')panel('playlist');
  else if(k==='e')panel('rack');
  else if(k==='?')panel('guide')
});
let tabbed=false;document.addEventListener('keydown',e=>{if(e.key==='Tab')tabbed=true});
document.addEventListener('pointerdown',()=>tabbed=false);
document.addEventListener('focusin',e=>e.target.dataset.keyboard=tabbed?'yes':'no');
document.addEventListener('pointerdown',e=>{if(openPanel&&!e.target.closest('.panel,nav,.key'))panel('')});
load(0,false);
