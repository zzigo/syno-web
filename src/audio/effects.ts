export const MIN_DELAY_SECONDS=.001;
export const MAX_DELAY_SECONDS=9;
/** Perceptual cutoff scale: equal steps span equal frequency ratios. */
export const filterHz=(value:number,sampleRate:number)=>Math.min(sampleRate*.45,40*(18000/40)**(value/9));
// A filter value below 20 is the 0..9 perceptual scale; 20 and above is literal Hz.
export const filterFreq=(value:number,sampleRate:number)=>value>=20?Math.min(sampleRate*.45,value):filterHz(value,sampleRate);
// Neutral vowel formants: [F1, F2, F3] in Hz. One small bandpass bank per vowel.
export const VOWEL_FORMANTS:Record<string,[number,number,number]>={
  a:[800,1150,2800], e:[400,1700,2600], i:[320,2300,3000], o:[400,800,2600], u:[320,700,2500]
};
/** Retains the v1 chopper period scale, in seconds. h0 is fastest. */
export const chopPeriod=(value:number)=>.1+value*.8/9;
/** Native looping gate with short fades; no per-voice JavaScript timer. */
export function chopCurve(){
 const points=new Float32Array(256);
 for(let i=0;i<points.length;i++){
  const phase=i/(points.length-1);
  points[i]=phase<.48?1:phase<.5?( .5-phase)/.02:phase<.98?0:(phase-.98)/.02;
 }
 return points;
}

/** Host level of an alternating chopper. Even talea steps are open, odd steps are the partner. */
export function chopPartnerLevel(talea:number[],time:number,fade:number,host:boolean){
 const cycle=talea.reduce((sum,value)=>sum+value,0);
 const t=((time%cycle)+cycle)%cycle;
 let start=0,index=talea.length-1;
 for(let i=0;i<talea.length;i++){if(t<start+talea[i]-1e-12){index=i;break;}start+=talea[i];}
 const here=index%2===0?1:0;
 let level=here;
 if(fade>0){
  let at=0,nearest=fade;
  for(let i=0;i<talea.length;i++){
   const dist=Math.min(Math.abs(t-at),cycle-Math.abs(t-at));
   if(dist<nearest)nearest=dist;
   at+=talea[i];
  }
  if(nearest<fade)level=here*(nearest/fade)+.5*(1-nearest/fade);
 }
 return host?level:1-level;
}

/** One control opens the wet mix and extends its audible decay. */
export const reverbSeconds=(amount:number)=>amount===0?0:.35+.7*amount;
export function reverbMix(amount:number){const angle=amount/9*Math.PI*.4;return {dry:Math.cos(angle),wet:Math.sin(angle)};}

export const echoTail=(seconds:number)=>seconds*8;

/** Timed combs retain their declared T60 tail; legacy d keeps its original eight returns. */
export const delayTail=(seconds:number,combDecay?:number)=>combDecay===undefined?echoTail(seconds):Math.abs(combDecay)+seconds;

/** Budget the slowest Freeverb comb down to -80 dB, plus diffusion.
 * Fixed sample delays, conservatively budgeted at 44.1 kHz for score time. */
export function reverbTail(effect:{roomSize?:number;freeverb?:import('../core/types').FreeverbSpec}, amount:number){
 if(!effect.freeverb)return effect.roomSize??reverbSeconds(amount);
 return .5 + 1641/44100 * Math.log(.0001)/Math.log(.7+.28*effect.freeverb.room);
}

/** SC-style limiter latency is twice its 10 ms lookahead duration. */
export const LIMITER_LATENCY=.02;
