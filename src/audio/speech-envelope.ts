// SPDX-License-Identifier: 0BSD
/** RMS envelope of a rendered phrase at 100 frames a second, normalised to its own peak and gently
    compressed (√), so quiet syllables still move a jaw or a head. */
export function speechEnvelope(samples:Float32Array,sampleRate:number,rate=100){
 const hop=Math.max(1,Math.round(sampleRate/rate)),frames=Math.max(1,Math.ceil(samples.length/hop)),out=new Float32Array(frames);let peak=0;
 for(let f=0;f<frames;f++){let sum=0;const end=Math.min(samples.length,(f+1)*hop);for(let i=f*hop;i<end;i++)sum+=samples[i]*samples[i];out[f]=Math.sqrt(sum/Math.max(1,end-f*hop));if(out[f]>peak)peak=out[f];}
 if(peak>0)for(let f=0;f<frames;f++)out[f]=Math.sqrt(out[f]/peak);
 return out;
}
