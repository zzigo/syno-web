// SPDX-License-Identifier: 0BSD
/** Undamped, noninterpolating feedback return. Positive/negative T60 selects feedback polarity.
 * y[n] = g * (x[n-D] + y[n-D]); there is no dry feed-through. */
export function createTimedCombKernel(sampleRate,maxDelay){
 const size=Math.max(2,Math.ceil(maxDelay*sampleRate)+2),states=[];
 let lastDelay=NaN,lastDecay=NaN,offset=1,gain=0;
 return (channel,input,delay,decay)=>{
  const time=Math.max(1/sampleRate,Math.min(maxDelay,delay));
  if(time!==lastDelay||decay!==lastDecay){lastDelay=time;lastDecay=decay;offset=Math.max(1,Math.min(size-1,Math.floor(time*sampleRate+.5)));gain=decay===0?0:Math.sign(decay)*Math.exp(Math.log(.001)*time/Math.abs(decay));}
  const state=states[channel]??(states[channel]={buffer:new Float64Array(size),write:0});
  const read=(state.write-offset+size)%size,out=gain*state.buffer[read];
  state.buffer[state.write]=input+out;state.write=(state.write+1)%size;return out;
 };
}
