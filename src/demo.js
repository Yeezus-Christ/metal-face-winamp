// Two original study loops, no sampled music. Stereo 32 kHz PCM generated locally.
function demoWave(side=0){
  const sr=32000, beat=60/(side?94:86), bars=16, len=Math.floor(sr*beat*4*bars);
  const data=[new Float32Array(len),new Float32Array(len)];
  const tau=Math.PI*2, sin=Math.sin,exp=Math.exp;
  let seed=4189+side;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  function hz(note){return 440*2**((note-69)/12)}
  function add(at,seconds,pan,level,synth){
    const start=Math.round(sr*at*beat),l=level*Math.sqrt(1-pan),r=level*Math.sqrt(1+pan);
    const end=Math.min(len-start,Math.floor(sr*seconds));
    for(let j=0;j<end;j++){
      const v=synth(j/sr,j)*Math.min(1,(end-j)/180,j/22);
      data[0][j+start]+=l*v;data[1][j+start]+=r*v
    }
  }
  const changes=side?[[38,53,57,60,64],[35,50,54,57,62],[33,48,52,55,59],[32,48,51,54,58]]:
    [[34,53,56,60,61],[30,49,53,56,60],[39,54,58,61,65],[29,51,57,60,68]];
  for(let b=0;b<bars;b++){
    const t=b*4, chord=changes[b%4], root=chord[0];
    const thin=(b===7||b===15);
    for(let [k,v] of [[0,1],[1.56,.83],[2.06,1],[3.76,.7],[2.8,.66]]){
      if((k===3.76&&b%2)||(k===2.8&&!(b%2))||(thin&&k>2))continue;
      add(t+k,.39,0,.65*v,u=>exp(-u*11)*sin(tau*(48*u+2.05*(1-exp(-u*61))))+(random()-.5)*exp(-u*325)*.65)
    }
    for(let k of [1.024,3.022,2.78]){
      if(k===2.78&&b%2===0)continue;
      let n=0;
      add(t+k,.27,.065,k===2.78?.1:.38,u=>{
        const f=random()*2-1;n=.64*n+.36*f;
        return .61*sin(tau*(184*u+.19*(1-exp(-u*54))))*exp(-29*u)+(f-n*.8)*exp(-18*u)+n*1.4*exp(-13*u)
      })
    }
    for(let k=0;k<8;k++){
      const open=k===7&&b%2, start=t+.5*k+(k%2?.058:0);
      let p=0;
      add(start,open?.31:.12,k%2?.3:-.28,(k%2?.07:.043)*(.87+.25*random()),u=>{
        const x=random()-.5,y=x-p;p=x;
        return (y+.11*sin(u*49100))*exp(-u*(open?13:50))
      })
    }
    for(const [k,n,d] of [[0,root,1.28],[1.58,root+12,.42],[2.07,root,.58],[2.78,root+7,.58],[3.54,changes[(b+1)%4][0]-1,.36]]){
      if(thin&&k>2)continue;
      const f=tau*hz(n);
      add(t+k,d*beat,0,.28,u=>(sin(f*u)+.26*sin(2*f*u)+.09*sin(3*f*u))*exp(-u*1.9)*Math.min(1,u*116))
    }
    for(const k of [0,1.55,3.05]){
      if(k===3.05&&(thin||b%2))continue;
      for(let m=1;m<5;m++){
        const f=hz(chord[m])*tau;
        add(t+k+.012*m,k===0?1.34:.61,(m-2.5)*.24,k===0?.084:.048,u=>{
          const phase=f*u+.007*sin(u*29)+.0028*f*sin(u*3.1)*.17;
          return (sin(phase+.99*exp(-8*u)*sin(phase*2))+.24*sin(phase*2.002))*(.88+.12*sin(u*27))*exp(-2.8*u)*Math.min(1,u*80)
        })
      }
    }
    const phrase=(b+side)%2?[[.56,3],[1.04,2],[2.05,1],[3.54,3]]:[[0,4],[.82,3],[1.58,1],[2.78,2],[3.03,3]];
    if(b%8!==4)for(const [k,n] of phrase){
      const f=tau*hz(chord[n]+(side?12:((b%8)>3?12:0)));
      add(t+k,1.23,-.11,.091,u=>(sin(f*u)+.23*exp(-8*u)*sin(3.991*f*u)+.11*sin(1.006*f*u))*exp(-4.8*u)*Math.min(1,u*245))
    }
  }
  const raw=new ArrayBuffer(44+4*len),dv=new DataView(raw);
  const str=(o,s)=>{for(let j=0;j<s.length;j++)dv.setUint8(o+j,s.charCodeAt(j))};
  const u32=(o,n)=>dv.setUint32(o,n,true),u16=(o,n)=>dv.setUint16(o,n,true);
  str(0,'RIFF');u32(4,36+len*4);str(8,'WAVEfmt ');u32(16,16);u16(20,1);u16(22,2);u32(24,sr);u32(28,sr*4);u16(32,4);u16(34,16);str(36,'data');u32(40,len*4);
  const delay=Math.round(beat*.75*sr);
  for(let i=0;i<len;i++)for(let ch=0;ch<2;ch++){
    if(i>=delay)data[ch][i]+=data[1-ch][i-delay]*.089;
    const x=data[ch][i]+(random()-.5)*.003;
    dv.setInt16(44+i*4+2*ch,29600*Math.tanh(x*1.5)*Math.min(1,(len-i)/(sr*.21)),true)
  }
  return new Blob([raw],{type:'audio/wav'})
}
if(typeof module!=='undefined')module.exports=demoWave
