// SPDX-License-Identifier: 0BSD
// syNo microsound: every grain of a cloud is rendered here, sample-accurately, in one node.
// A grain row (STRIDE floats): onset frame, length, f0, f1, curve (0 lin, 1 exp), amplitude,
// pan0, pan1, wave (0 s,1 t,2 a,3 q,4 n1,5 n2,6 n3), window (0 G,1 H,2 X,3 R,4 ADSR,5 flat),
// attack, sustain, release (fractions, ADSR only), modulator Hz, FM index, modulator wave, seed.
const STRIDE=17;
class SynoCloud extends AudioWorkletProcessor{
 constructor(options){
  super();const spec=options.processorOptions;
  this.grains=spec.grains;this.count=spec.count;this.start=spec.startFrame;this.stop=spec.stopFrame;this.next=0;this.active=[];
  this.port.onmessage=({data})=>{if(Number.isFinite(data.stopFrame))this.stop=Math.min(this.stop,data.stopFrame);};
 }
 window(code,x,a,s,r){
  if(code===5){if(x<0||x>=1)return 0;return a>0?Math.min(1,x/a,(1-x)/a):1;}
  if(x<=0||x>=1)return 0;
  if(code===0)return Math.exp(-.5*((x-.5)/.15)**2);
  if(code===1)return .5-.5*Math.cos(2*Math.PI*x);
  if(code===2)return Math.exp(-6.9*x)*(1-x**8)*Math.min(1,x*400);
  if(code===3)return Math.exp(-6.9*(1-x))*(1-(1-x)**8);
  if(code===4){if(x<a)return x/a;if(x>1-r)return s*(1-x)/r;return 1-(1-s)*Math.min(1,(x-a)/Math.max(1e-6,1-a-r));}
  return 1;
 }
 osc(wave,phase,g){
  if(wave===0)return Math.sin(2*Math.PI*phase);
  if(wave===1)return 1-4*Math.abs(phase-.5);
  if(wave===2)return 2*phase-1;
  if(wave===3)return phase<.5?1:-1;
  g.rand=(g.rand*1664525+1013904223)>>>0;const white=g.rand/2147483648-1;
  if(wave===4)return white;
  if(wave===5){g.pink=.98*g.pink+.12*white;return g.pink;}
  g.brown=(g.brown+.02*white)/1.02;return g.brown*3.5;
 }
 process(_inputs,outputs){
  const [left,right]=outputs[0];const n=left.length;left.fill(0);right.fill(0);
  const blockEnd=currentFrame+n,rows=this.grains;
  while(this.next<this.count&&this.start+rows[this.next*STRIDE]<blockEnd){
   const o=this.next*STRIDE;this.active.push({o,phase:0,mod:0,pos:Math.round(this.start+rows[o])-currentFrame,i:0,rand:rows[o+16]>>>0,pink:0,brown:0});this.next++;
  }
  for(let k=this.active.length-1;k>=0;k--){
   const g=this.active[k],o=g.o,len=rows[o+1],f0=rows[o+2],f1=rows[o+3],exp=rows[o+4]===1,amp=rows[o+5],p0=rows[o+6],p1=rows[o+7];
   const wave=rows[o+8],win=rows[o+9],a=rows[o+10],s=rows[o+11],r=rows[o+12],mf=rows[o+13],index=rows[o+14],mw=rows[o+15];
   let j=Math.max(0,g.pos);
   for(;j<n&&g.i<len;j++,g.i++){
    const frame=currentFrame+j;if(frame>=this.stop){g.i=len;break;}
    const x=g.i/len,f=exp&&f0>0&&f1>0?f0*Math.pow(f1/f0,x):f0+(f1-f0)*x;
    let inst=f;if(index>0&&mf>0){inst+=index*mf*this.osc(mw,g.mod,g);g.mod+=mf/sampleRate;g.mod-=Math.floor(g.mod);}
    const y=this.osc(wave,g.phase,g)*this.window(win,x,a,s,r)*amp;g.phase+=inst/sampleRate;g.phase-=Math.floor(g.phase);
    const pan=p0+(p1-p0)*x,angle=(pan+1)*Math.PI/4;left[j]+=y*Math.cos(angle);right[j]+=y*Math.sin(angle);
   }
   g.pos=0;if(g.i>=len)this.active.splice(k,1);
  }
  if(blockEnd>=this.stop||(this.next>=this.count&&!this.active.length&&blockEnd>this.start)){this.port.postMessage({ended:true});return false;}
  return true;
 }
}
registerProcessor('syno-cloud',SynoCloud);
