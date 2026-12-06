// SPDX-License-Identifier: 0BSD
/** Classic PCM (fmt=16), for older importers that reject WAVE_FORMAT_EXTENSIBLE. */
export function encodeMonoWav(samples:Float32Array,rate=48000){
 if(!Number.isInteger(rate)||rate<1||samples.length*3>0xffffffff-36)throw Error('Invalid mono WAV size or sample rate.');
 const bytes=samples.length*3,buffer=new ArrayBuffer(44+bytes+bytes%2),v=new DataView(buffer);
 const text=(at:number,s:string)=>[...s].forEach((c,i)=>v.setUint8(at+i,c.charCodeAt(0)));
 text(0,'RIFF');v.setUint32(4,buffer.byteLength-8,true);text(8,'WAVE');text(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*3,true);v.setUint16(32,3,true);v.setUint16(34,24,true);text(36,'data');v.setUint32(40,bytes,true);
 let at=44;for(const sample of samples){if(!Number.isFinite(sample)||Math.abs(sample)>1)throw Error('Invalid mono PCM sample; apply linked peak protection first.');const n=Math.round(sample*8388607);v.setUint8(at++,n&255);v.setUint8(at++,(n>>8)&255);v.setUint8(at++,(n>>16)&255);}
 return new Blob([buffer],{type:'audio/wav'});
}
