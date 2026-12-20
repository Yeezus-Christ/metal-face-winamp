// Eighteen bands per eye, mirrored above and below the laser. Offline stereo analysis at 40 fps.
const fs=require('node:fs'), {PNG}=require('pngjs');
const N=1024, width=1024;
const rev=new Uint16Array(N),cos=new Float64Array(N/2),sin=new Float64Array(N/2);
const win=Float64Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(N-1)));
for(let i=0;i<N;i++){
  let j=0;for(let b=0;b<10;b++)j=(j<<1)|((i>>b)&1);
  rev[i]=j;
  if(i<N/2){cos[i]=Math.cos(2*Math.PI*i/N);sin[i]=-Math.sin(2*Math.PI*i/N)}
}
function analyze(b){
  const {rate,channels,count,size,off}=require('./bands.cjs').wav(b);
  const edges=[75,130,190,255,330,420,530,675,850,1080,1380,1740,2220,2800,3600,4700,6300,8900,12500].map(f=>Math.max(1,Math.min(N/2,Math.round(f*N/rate))));
  const frames=Math.ceil(count*40/rate);
  const levels=new Float32Array(36*frames);
  const real=new Float64Array(N),imag=new Float64Array(N),step=size*channels;
  const gain=1/2**(size*8-1);
  for(let t=0;t<frames;t++)for(let side=0;side<2;side++){
    const start=Math.round((t+.5)*rate/40)-N/2;
    for(let j=0;j<N;j++){
      const pos=off+(start+j)*step+Math.min(side,channels-1)*size;
      const v=start+j>=0&&start+j<count?b.readIntLE(pos,size)*gain:0;
      real[rev[j]]=v*win[j];imag[rev[j]]=0
    }
    for(let stride=1;stride<N;stride*=2){
      const d=N/(stride*2);
      for(let i=0;i<N;i+=2*stride)for(let j=0;j<stride;j++){
        const a=i+j,k=a+stride,c=cos[j*d],s=sin[j*d];
        const r=real[k]*c-imag[k]*s,u=real[k]*s+imag[k]*c;
        real[k]=real[a]-r;imag[k]=imag[a]-u;real[a]+=r;imag[a]+=u
      }
    }
    for(let j=0;j<18;j++){
      let v=0;
      for(let i=edges[j];i<edges[j+1];i++)v+=real[i]**2+imag[i]**2;
      levels[t*36+j*2+side]=Math.sqrt(v)*3.27/N;
    }
  }
  const norm=[];
  for(let j=0;j<18;j++){
    const a=Float32Array.from({length:2*frames},(_,i)=>levels[(i>>1)*36+2*j+(i&1)]).sort();
    norm.push(Math.max(.018,a[Math.floor(.96*a.length)]))
  }
  const data=Buffer.alloc(Math.ceil(frames/width)*width*18*4,0);
  const env=new Float32Array(36);
  for(let i=0;i<frames;i++)for(let j=0;j<18;j++){
    const offset=4*((Math.floor(i/width)*18+j)*width+i%width);
    for(let s=0;s<2;s++){
      const n=2*j+s;
      const e=levels[i*36+n];
      const v=Math.max(0,(e-.00065)/norm[j]);
      env[n]=Math.max(Math.min(1,Math.pow(v,.8)),env[n]*.74);
      data[offset+s]=Math.round(252*env[n]);
    }
    data[offset+3]=255
  }
  return data;
}
function make(files){
  const pieces=files.map(f=>analyze(fs.readFileSync(f)));
  const data=Buffer.concat(pieces);
  const height=data.length/width/4;
  fs.writeFileSync('spectrum.png',PNG.sync.write({width,height,data}));
  console.log('Spectral frames built for',files.length,'tracks at',width,'x',height)
}
if(require.main===module){
  const path=require('node:path');
  const files=process.argv.slice(2).flatMap(f=>fs.statSync(f).isDirectory()?fs.readdirSync(f).filter(n=>/\.wav$/i.test(n)).sort().map(n=>path.join(f,n)):[f]);
  make(files)
}
module.exports={analyze,make};
