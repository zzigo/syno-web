// SPDX-License-Identifier: 0BSD
// syNo comb resonators (jc[…]): each mode is a delay of one period with damped feedback,
// a string in the Karplus–Strong sense. Per-sample feedback, so any pitch up to Nyquist.
class SynoComb extends AudioWorkletProcessor{
 constructor(options){
  super();const {modes,stopFrame}=options.processorOptions;this.stop=stopFrame;
  this.combs=modes.map(m=>{const delay=Math.max(1,sampleRate/m.freq-.5),size=Math.ceil(delay)+4;/* the averaging filter adds half a sample */return {buffer:new Float32Array(size),size,write:0,delay,g:Math.pow(.001,1/(m.freq*m.ring)),amp:m.amp,lp:0};});
  this.norm=3/Math.sqrt(Math.max(1,modes.length));
  this.port.onmessage=({data})=>{if(Number.isFinite(data.stopFrame))this.stop=Math.min(this.stop,data.stopFrame);};
 }
 process(inputs,outputs){
  const input=inputs[0]?.[0],output=outputs[0][0],n=output.length;output.fill(0);
  for(const c of this.combs){
   for(let i=0;i<n;i++){
    let r=c.write-c.delay;while(r<0)r+=c.size;const k=Math.floor(r),f=r-k,a=c.buffer[k%c.size],b=c.buffer[(k+1)%c.size],y=a+(b-a)*f;
    c.lp=.5*(y+c.lp);// one-zero damping: the high partials die first, as on a string
    const x=input?input[i]:0;c.buffer[c.write]=x*c.amp+c.g*c.lp;c.write=(c.write+1)%c.size;output[i]+=y*this.norm;
   }
  }
  if(currentFrame+n>=this.stop)return false;
  return true;
 }
}
registerProcessor('syno-comb',SynoComb);
