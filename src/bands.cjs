// Local preparation of 40 Hz lighting envelopes. No audio is included in the skin.
const fs=require('node:fs'),path=require('node:path'), {PNG}=require('pngjs');
const hz=40, width=1024, crossover=145;
function biquad(rate,type,frequency) {
  const w=2*Math.PI*frequency/rate,cos=Math.cos(w),q=Math.SQRT1_2,alpha=Math.sin(w)/(2*q);
  const norm=1/(1+alpha),lo=type==='low';
  const b0=(1+(lo?-cos:cos))*.5*norm,b1=(lo?2:-2)*b0, a1=-2*cos*norm,a2=(1-alpha)*norm;
  let x1=0,x2=0,y1=0,y2=0;
  return x=>{const y=b0*(x+x2)+b1*x1-a1*y1-a2*y2;x2=x1;x1=x;y2=y1;y1=y;return y};
}
function filters(rate){
  const dc=biquad(rate,'high',25),l1=biquad(rate,'low',crossover),l2=biquad(rate,'low',crossover),
        h1=biquad(rate,'high',crossover),h2=biquad(rate,'high',crossover);
  return [x=>l2(l1(dc(x))), x=>h2(h1(x))]
}
function wav(b){
  if(b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WAVE')throw Error('Expected WAVE');
  let rate,count,channels,size,off,fmt;
  for(let n=12;n+8<=b.length;){
    const name=b.toString('ascii',n,n+4),bytes=b.readUInt32LE(n+4);n+=8;
    if(name==='fmt '){
      fmt=b.readUInt16LE(n);channels=b.readUInt16LE(n+2);rate=b.readUInt32LE(n+4);size=b.readUInt16LE(n+14)/8;
    }
    if(name==='data'){off=n;count=Math.floor(bytes/(size*channels));break}
    n+=bytes+(bytes%2)
  }
  if(!count||![1,2].includes(channels)||fmt!==1||![2,3].includes(size)||off+count*size*channels>b.length)throw Error('Use PCM 16/24-bit mono or stereo WAV');
  return {rate,count,channels,size,off}
}
function levels(b){
  const {rate,count,channels,size,off}=wav(b), a=filters(rate),d=filters(rate),blocks=[];
  const factor=1/2**(size*8-1);
  for(let i=0,j=0;i<count;j++){
    const end=Math.min(count,Math.round(rate*(j+1)/hz)),n=end-i;
    let bass=0,le=0,ri=0;
    for(;i<end;i++){
      const pos=off+i*size*channels,L=b.readIntLE(pos,size)*factor,R=channels===1?L:b.readIntLE(pos+size,size)*factor;
      const bl=a[0](L),br=d[0](R),hl=a[1](L),hr=d[1](R);
      bass+=.5*(bl*bl+br*br);le+=hl*hl;ri+=hr*hr
    }
    blocks.push([Math.sqrt(bass/n),Math.sqrt(le/n),Math.sqrt(ri/n)])
  }
  return blocks
}
const percent=(data,k)=>data.slice().sort((a,b)=>a-b)[Math.floor((data.length-1)*k)];
function normalize(raw){
  const low=raw.map(a=>a[0]),mids=raw.flatMap(a=>a.slice(1));
  const bm=Math.max(.075,percent(low,.971)),rm=Math.max(.060,percent(mids,.98));
  const clip=x=>Math.min(1,Math.max(0,x)),prev=[0,0,0],bed=[0,0,0];
  return raw.map(row=>row.map((r,i)=>{
    const v=clip((r-.002)/(i?rm:bm));
    const onset=clip((v-bed[i])*(i?1.25:1.60));
    bed[i]=bed[i]*.88+v*.12;
    const peak=clip((i?.62:.55)*v**1.32+(i?.51:.65)*onset);
    prev[i]=Math.max(peak,prev[i]*(i?.73:.82));
    return Math.round(255*prev[i])
  }))
}
function check(){
  for(const f of [60,1000]){
    const a=filters(44100);let l=0,r=0;
    for(let i=0;i<44100;i++){
      const v=Math.sin(2*Math.PI*f*i/44100),b=a[0](v),h=a[1](v);
      if(i>5000){l+=b*b;r+=h*h}
    }
    const separation=10*Math.log10(f===60?l/r:r/l);
    if(separation<28)throw Error('Frequency separation failed');
    console.log(f+' Hz separation '+separation.toFixed(1)+' dB')
  }
}
function main(){
  check();
  const paths=process.argv.slice(2);if(!paths.length)return;
  let files=paths.flatMap(s=>fs.statSync(s).isDirectory()?fs.readdirSync(s).filter(n=>/\.wav$/i.test(n)).sort().map(n=>path.join(s,n)):[s]);
  let rows=0,all=[],lines=['// Derived from WAV filenames only. No user paths or music samples.','identifyTrack() {','  String song = strlower(removePath(getPlayItemString()));','  trackRow = -1; trackFrames = 0;'];
  for(let file of files){
    let name=path.basename(file).toLowerCase();
    if(!/^[\x20-\x7e]+$/.test(name)||name.includes('"')) throw Error('Use ASCII filenames for the MAKI matcher');
    const raw=levels(fs.readFileSync(file)),v=normalize(raw);
    const data=Buffer.alloc(Math.ceil(v.length/width)*width*4);
    v.forEach((p,i)=>{data[i*4]=p[0];data[i*4+1]=p[1];data[i*4+2]=p[2];data[i*4+3]=255});
    all.push(data);
    lines.push(`  if (song == "${name}") { trackRow = ${rows}; trackFrames = ${v.length}; return; }`);
    rows+=data.length/width/4;
    const stats=[0,1,2].map(c=>[.1,.5,.95].map(k=>percent(v.map(r=>r[c]),k)).join('/'));
    console.log(name.slice(-26),v.length,stats.join(' '));
  }
  lines.push('}');
  fs.writeFileSync('tracks.mi',lines.join('\r\n')+'\r\n');
  fs.writeFileSync('bands.png',PNG.sync.write({width,height:rows,data:Buffer.concat(all)}));
}
if(require.main===module)main();
module.exports={check,levels,normalize,wav};
