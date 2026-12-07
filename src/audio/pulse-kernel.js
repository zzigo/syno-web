// SPDX-License-Identifier: 0BSD
/** PolyBLEP corrects both moving pulse edges. Output removes the duty-dependent DC term. */
export function pulseSample(phase,duty,increment){
 const d=Math.max(0,Math.min(1,duty)),dt=Math.max(1e-9,Math.min(.49,Math.abs(increment)));
 if(d===0||d===1)return 0;
 const blep=t=>t<dt?(t/=dt,t+t-t*t-1):t>1-dt?(t=(t-1)/dt,t*t+t+t+1):0;
 return (phase<d?1:-1)+blep(phase)-blep(phase>=d?phase-d:phase-d+1)-(2*d-1);
}
