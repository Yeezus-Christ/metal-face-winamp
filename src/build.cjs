const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp'),Zip=require('jszip');
const {xml2js}=require('xml-js'),{Path2D}=require('@napi-rs/canvas');
const {art,screen,key,keys,eqKeys,thumb,numbers,equalizer,bandX,rail,mute,knobX}=require('./art.cjs');
global.Path2D=Path2D;
const {lenses,jewel,colors,paintRay}=require('./leds.js');
const out=path.resolve(process.argv[2]||'dist');
const skin=new Zip(),assets={},web={};
const read=f=>fs.readFileSync(path.join(__dirname,f));
const file=(f,b)=>fs.writeFileSync(path.join(out,f),b);
const data=(b,m='png')=>'data:image/'+m+';base64,'+b.toString('base64');
const actions={open:'EJECT',prev:'PREV',stop:'STOP',next:'NEXT',min:'MINIMIZE',close:'CLOSE',queue:'TOGGLE',eq:'TOGGLE',hide:'TOGGLE',on:'EQ_TOGGLE',presets:'MENU'};
const names={open:'Open music',prev:'Previous track',play:'Play',cycle:'Cycle playback order',stop:'Stop',next:'Next track',min:'Minimize',close:'Close',shuffle:'Shuffle',repeat:'Repeat playlist',queue:'Playlist',eq:'Equalizer',on:'Enable equalizer',presets:'Presets',hide:'Hide equalizer'};
const cfg='{45F3F7C1-A6F3-4EE6-A15E-125E92FC3F8D}';
const dim=(x,y,w,h)=>`x="${x}" y="${y}" w="${w}" h="${h}"`;
const cursor='rectrgn="1" cursor="IDC_HAND"';
const join=arr=>arr.join('\n      ');
const strip=(id,image,x,y,w,h)=>`<animatedlayer id="${id}" image="${image}" ${dim(x,y,w,h)} frameheight="${h}" start="0" end="53" autoplay="0" autoreplay="0" ghost="1"/>`;
function control([id,x,y,w,h]){
  let extra=actions[id]?`action="${actions[id]}"`:'';
  if(id==='shuffle')extra=`cfgattrib="${cfg};Shuffle"`;
  if(id==='repeat')extra=`cfgattrib="${cfg};Repeat" cfgvals="0;1;-1"`;
  if(id==='queue')extra+=' param="guid:pl"';
  if(id==='eq'||id==='hide')extra+=' param="Equalizer"';
  if(id==='presets')extra+=' param="presets"';
  const toggle=['queue','eq','shuffle','repeat'].includes(id);
  const type=id==='on'?'NStatesButton':toggle?'togglebutton':'button';
  if(toggle)extra+=` activeImage="btn.${id}.lit"`;
  if(id==='on')extra+=' nstates="2"';
  return `<${type} id="key.${id}" ${dim(x,y,w,h)} ${extra} image="btn.${id}.base" hoverImage="btn.${id}.hover" downImage="btn.${id}.down" ${cursor} tooltip="${names[id]}"/>`
}
function vis(x,id){
  let c=Array.from({length:16},(_,n)=>`colorband${n+1}="${155+Math.min(100,n*12)},${18+n*5},${11+n*3}"`).join(' ');
  return `<vis id="eye.${id}" ${dim(x,292,108,29)} ${c} colorbandpeak="255,217,184" colorosc1="255,254,244" colorosc2="255,177,145" colorosc3="255,87,66" colorosc4="255,55,42" colorosc5="255,32,29"/>`
}
function slider(id,action,img,x,y,w,h,vertical=false){
  return `<slider id="${id}" action="${action}" ${dim(x,y,w,h)} thumb="${img}" downThumb="${img}.hot" hoverThumb="${img}.hot" orientation="${vertical?'vertical':'horizontal'}" ${cursor}/>`
}
function skinXml(){
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<WinampAbstractionLayer version="1.36">
  <skininfo>
    <version>1.4.3</version><name>MF DOOM - Metal Face</name>
    <comment>Click speakers for colors, eyes for effects, gem for pulse, lightning for zoom.</comment>
    <author>Metal Face fan project</author><screenshot>skinshot.png</screenshot>
  </skininfo>
  <elements>
    ${Object.keys(assets).map(id=>`<bitmap id="${id}" file="art/${id}.png"/>`).join('\n    ')}
    <bitmapfont id="digits" file="art/clock.png" charwidth="11" charheight="19" hspacing="1" vspacing="0"/>
  </elements>
  <container id="main" name="Main Window" default_x="35" default_y="18" default_visible="1">
    <layout id="normal" background="shell" alphabackground="shell" droptarget="pldr">
      <layer id="grip" image="handle" x="220" y="62" w="188" h="48" move="1" cursor="IDC_SIZEALL" rectrgn="1"/>
      <layer id="lensL" image="lamp.l.0" x="12" y="204" ghost="1"/>
      <layer id="lensR" image="lamp.r.0" x="473" y="204" ghost="1"/>
      <layer id="bloomL" image="glow.l.0" x="12" y="204" alpha="0" ghost="1"/>
      <layer id="bloomR" image="glow.r.0" x="473" y="204" alpha="0" ghost="1"/>
      <layer id="gem.base" image="gem.base.0" x="278" y="193" ghost="1"/>
      <layer id="gem.light" image="gem.light.0" x="278" y="193" alpha="0" ghost="1"/>
      <layer id="bands.badge" image="badge" x="269" y="127" alpha="0" ghost="1"/>
      <button id="palette.back" x="28" y="222" w="109" h="123" ${cursor} tooltip="Previous LED color"/>
      <button id="palette.next" x="490" y="222" w="109" h="123" ${cursor} tooltip="Next LED color"/>
      <button id="pulse.switch" x="295" y="207" w="38" h="41" ${cursor} tooltip="Toggle reactive lights"/>
      ${vis(166,'l')}
      ${vis(353,'r')}
      ${join(Array.from({length:36},(_,i)=>strip('ray'+i,'mf.rays',(i<18?166:353)+i%18*6,289,6,36)))}
      <layer id="laserL" image="beam.0" x="166" y="291" ghost="1" alpha="92"/>
      <layer id="laserR" image="beam.0" x="353" y="291" ghost="1" alpha="92"/>
      <button id="eyes.back" x="164" y="289" w="112" h="34" ${cursor} tooltip="Previous eye effect"/>
      <button id="eyes.next" x="351" y="289" w="112" h="34" ${cursor} tooltip="Next eye effect"/>
      <button id="size.switch" x="169" y="123" w="86" h="22" ${cursor} tooltip="Cycle player size"/>
      <text id="SongTicker" display="songname" ticker="1" showlen="0" font="Consolas" fontsize="15" bold="1" color="255,242,222" x="171" y="149" w="203" h="22" dblclickaction="trackinfo"/>
      <text id="Timer" display="time" timeroffstyle="1" x="377" y="149" w="78" h="19" font="digits" align="right" timecolonwidth="11"/>
      <ProgressGrid id="elapsed" x="172" y="179" w="283" h="4" orientation="right" middle="line" interval="125" ghost="1"/>
      ${slider('seek','SEEK','scrub',171,173,285,16)}
      <images id="vol.track" source="volume" images="volstrip" imagesspacing="4" ${dim(rail.x+1,rail.y-2,rail.w-2,4)} ghost="1"/>
      ${slider('vol','VOLUME','volume',rail.x,rail.y-8,rail.w,16)}
      <layer id="mute.line" x="${mute.x-2}" y="${rail.y-10}" image="strike" ghost="1" alpha="0"/>
      <button id="mute.switch" ${dim(mute.x,rail.y-10,mute.w,20)} ${cursor} tooltip="Mute"/>
      ${join(keys.map(control))}
      <script id="metal.pulse" file="pulse.maki"/>
    </layout>
  </container>
  <container id="Equalizer" name="Equalizer" default_visible="0" default_x="670" default_y="183">
    <layout id="normal" background="rack" alphabackground="rack">
      <layer id="eq.grip" image="handle" x="14" y="5" w="297" h="23" rectrgn="1" move="1" cursor="IDC_SIZEALL"/>
      ${join(eqKeys.map(control))}
      ${join(bandX.map((x,i)=>slider('band'+i,i?'EQ_BAND" param="'+i:'EQ_PREAMP','fader',x,66,20,108,true)))}
    </layout>
  </container>
</WinampAbstractionLayer>
`
}
async function build(){
  fs.mkdirSync(out,{recursive:true});
  const face=await sharp(read('mask.png')).composite([{input:screen()}]).png().toBuffer();
  const half=async b=>sharp(b).resize(b.readUInt32BE(16)/2).png().toBuffer();
  const put=async(id,b,online=true)=>{
    assets[id]=await half(b); if(online)web[id]=data(b);
  };
  await put('shell',face,false);
  web.shell=data(await sharp(face).webp({quality:95,alphaQuality:100}).toBuffer(),'webp');
  web.city=data(await sharp(read('city.png')).webp({quality:90}).toBuffer(),'webp');
  await put('rack',equalizer());
  assets['mf.envelopes']=read('bands.png');
  assets['mf.spectrum']=read('spectrum.png');
  await put('mf.rays',art(6,36*54,({c})=>{
    for(let frame=0;frame<54;frame++){
      c.save();c.beginPath();c.rect(0,36*frame,6,36);c.clip();
      paintRay(c,3,36*frame+18,frame%9,colors[Math.floor(frame/9)]);
      c.restore()
    }
  }),false);
  await put('badge',art(70,15,({rect,label})=>{
    rect(0,0,70,15,'#120d0c');
    for(let i=0;i<4;i++)rect(4+i*3,10-i*2,2,2+i*2,'#ff4532');
    label('B A S S',20,8,10.5,'#ff7562','left','Consolas');
  }));
  await put('line',art(4,4,({rect})=>rect(0,0,4,4,'#ff4133')),false);
  await put('handle',art(2,2,({rect})=>rect(0,0,2,2,'#00000002')),false);
  await put('strike',art(23,20,({path})=>{path('M4 18L20 2','#180701',4);path('M4 18L20 2','#ff4937',2)}),false);
  await put('volstrip',art(rail.w-2,4*51,({rect,w})=>{for(let i=0;i<=50;i++)rect(0,i*4,w*i/50,4,'#ec3c29')}),false);
  const altKeys=['pause','mix','loopAll','loopOne'].map(id=>[id,...keys.find(k=>k[0]===(id==='pause'?'play':'cycle')).slice(1)]);
  for(const [id,,,w,h] of [...keys,...eqKeys,...altKeys]){
    for(const s of ['base','hover','down','lit']){
      const name=`btn.${id}.${s}`;
      let b=key(id,w,h,s);web[name]=data(b);
      if(id==='on'&&s!=='lit'){
        await put(name+'0',b,false);
        await put(name+'1',key(id,w,h,s==='base'?'lit':s),false);
      }else if(id!=='on' && (s!=='lit'||['shuffle','repeat','eq','queue'].includes(id)))await put(name,b,false)
    }
  }
  for(const id of ['scrub','volume','fader']){
    await put(id,thumb(id));await put(id+'.hot',thumb(id,true))
  }
  let clock=numbers();web.clock=data(clock);skin.file('art/clock.png',await half(clock));
  for(let i=0;i<colors.length;i++){
    await put('beam.'+i,art(108,32,({c,rect})=>{
      c.translate(54,16);c.scale(1,.30);
      const fill=c.createRadialGradient(0,0,0,0,0,54);
      fill.addColorStop(0,'#fff9e5');fill.addColorStop(.23,colors[i]);
      fill.addColorStop(.68,colors[i]+'6d');fill.addColorStop(1,colors[i]+'00');
      rect(-54,-54,108,108,fill);
      c.shadowColor=colors[i];c.shadowBlur=6;
      rect(-49,-4,98,8,colors[i],3);rect(-37,-1.9,74,3.8,'#ffffed',1);
    }),false);
    for(const glow of [false,true]){
      await put((glow?'gem.light.':'gem.base.')+i,art(72,68,({c})=>{
        c.resetTransform();jewel(c,colors[i],glow)
      }),false);
      const lamp=art(142,205,({c})=>{c.setTransform(1,0,0,1,-24,-408);lenses(c,colors[i],glow)});
      const id=glow?'glow':'lamp';
      await put(`${id}.l.${i}`,lamp,false);
      await put(`${id}.r.${i}`,await sharp(lamp).flop().png().toBuffer(),false);
    }
  }
  const xml=skinXml();xml2js(xml);
  for(const [k,b] of Object.entries(assets))skin.file('art/'+k+'.png',b);
  skin.file('skin.xml',xml);skin.file('pulse.maki',read('pulse.maki'));
  const screenLayers=[['lamp.l.0',12,204],['lamp.r.0',473,204],...keys.map(([k,x,y])=>['btn.'+(k==='play'?'pause':k)+'.base',x,y]),['volume',knobX(.68),rail.y-8],['scrub',219,173]].map(([id,left,top])=>({input:assets[id],left,top}));
  screenLayers.push({input:await half(art(627,627,({rect,label})=>{
    label('01. METAL FACE',172,159,16,'#fff5e2','left','Consolas');label('00:16',453,159,21,'#ff4e40','right','Consolas');
    rect(172,179,48,4,'#ff3124');rect(rail.x+2,rail.y-1,knobX(.68)-rail.x+5,2,'#ff3124');
  })),top:0,left:0});
  for(const left of [166,353]){
    const heights=[3,5,8,4,6,7,4,5,3,6,5,8,4,2,5,4,3,1];
    for(let j=0;j<18;j++){
      const top=36*heights[left===166?j:17-j];
      const input=await sharp(assets['mf.rays']).extract({left:0,top,width:6,height:36}).png().toBuffer();
      screenLayers.push({input,left:left+6*j,top:289})
    }
    screenLayers.push({input:assets['beam.0'],left,top:291});
  }
  screenLayers.push({input:assets['gem.base.0'],left:278,top:193},{input:assets.badge,left:269,top:127});
  const shot=await sharp(assets.shell).composite(screenLayers).png().toBuffer();
  skin.file('skinshot.png',shot);
  file('Metal Face.wal',await skin.generateAsync({type:'nodebuffer',compression:'DEFLATE'}));
  file('skinshot.png',shot);
  if(fs.existsSync('index.html')){
    const page=read('index.html').toString().replace('/*STYLE*/',()=>read('player.css').toString())
    .replace('/*ASSETS*/',()=>`const media=${JSON.stringify({web,names,keys,eqKeys,bandX,rail,mute})};`)
    .replace('/*JS*/',()=>['leds.js','demo.js','player.js'].map(f=>read(f).toString()).join('\n'));
    file('Metal Face.html',page);
  }
  console.log(Object.keys(assets).length+' native images | '+out)
}
build().catch(e=>{console.error(e);process.exitCode=1})
