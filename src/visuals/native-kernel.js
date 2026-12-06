// SPDX-License-Identifier: 0BSD
// The CPU reference and AudioWorklet use this same source, with no frequency remapping.
export function fieldWave(phase, kind, seed) {
 if (!kind) return Math.sin(phase);
 const x=Math.floor(phase),u=phase-x,s=u*u*(3-2*u);
 const a=Math.sin(x*127.1+seed*19.19)*43758.5453,b=Math.sin((x+1)*127.1+seed*19.19)*43758.5453;
 return ((a-Math.floor(a))*(1-s)+(b-Math.floor(b))*s)*2-1;
}
export function fieldValue(coordinate, frequency, modFrequency, index, wave=0, modWave=0, seed=0, phase=0, modPhase=0) {
 return fieldWave(2*Math.PI*frequency*coordinate+phase+index*fieldWave(2*Math.PI*modFrequency*coordinate+modPhase,modWave,seed),wave,seed);
}
