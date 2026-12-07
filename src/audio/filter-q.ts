// SPDX-License-Identifier: 0BSD
/** Web Audio low/high-pass Q is expressed in dB; written Q is the ordinary resonance factor.
 * Omitted values retain the original instrument response, including its historical .707 setting. */
export function nativeFilterQ(type:BiquadFilterType|undefined,value?:number):number{
 if(value===undefined)return type==='bandpass'?2:.707;
 return type==='bandpass'?value:20*Math.log10(value);
}
