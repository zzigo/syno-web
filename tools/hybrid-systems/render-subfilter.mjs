// SPDX-License-Identifier: 0BSD
// Render a .syn through the production offline engine to a 16-bit stereo WAV (for SC comparison).
// usage: node tools/hybrid-systems/render-subfilter.mjs <in.syn> <out.wav> [seed]
import {readFileSync,writeFileSync} from 'node:fs';
import {withBrowser} from '../fulldome/browser.mjs';
const [input,output,seed='3181']=process.argv.slice(2);
const source=readFileSync(input,'utf8');
await withBrowser(async({evaluate,errors})=>{
  const meta=await evaluate(`(async()=>{
    const {compile}=await import('/src/core/parser.ts');const {AudioEngine}=await import('/src/audio/engine.ts');
    const score=compile(${JSON.stringify(source)},${Number(seed)});
    if(score.diagnostics.length)throw Error(JSON.stringify(score.diagnostics));
    const {buffer}=await new AudioEngine().render(score,false);
    const n=buffer.length,pcm=new Int16Array(n*2),l=buffer.getChannelData(0),r=buffer.getChannelData(1);
    for(let i=0;i<n;i++){pcm[2*i]=Math.max(-1,Math.min(1,l[i]))*32767;pcm[2*i+1]=Math.max(-1,Math.min(1,r[i]))*32767;}
    let s='';const u=new Uint8Array(pcm.buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));
    window.__wav=btoa(s);return {rate:buffer.sampleRate,frames:n,length:window.__wav.length};
  })()`);
  const chunks=[];for(let at=0;at<meta.length;at+=1048576)chunks.push(await evaluate(`window.__wav.slice(${at},${at+1048576})`));
  const data=Buffer.from(chunks.join(''),'base64'),head=Buffer.alloc(44);
  head.write('RIFF',0);head.writeUInt32LE(36+data.length,4);head.write('WAVEfmt ',8);head.writeUInt32LE(16,16);head.writeUInt16LE(1,20);head.writeUInt16LE(2,22);
  head.writeUInt32LE(meta.rate,24);head.writeUInt32LE(meta.rate*4,28);head.writeUInt16LE(4,32);head.writeUInt16LE(16,34);head.write('data',36);head.writeUInt32LE(data.length,40);
  writeFileSync(output,Buffer.concat([head,data]));console.log(JSON.stringify({...meta,output,errors}));
});
