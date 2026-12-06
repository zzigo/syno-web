// SPDX-License-Identifier: 0BSD
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {withBrowser} from './browser.mjs';
const source=await readFile(new URL('../../tests/fixtures/fulldome/pilot.syn',import.meta.url),'utf8');
await withBrowser(async({evaluate,audioBytes,errors})=>{
 const opts={size:256,fps:30};const call=(name,...args)=>evaluate(`synoDome.${name}(${args.map(a=>JSON.stringify(a)).join(',')})`);
 console.log('Checking deterministic visual frames…');
 const meta=await call('load',source,opts);assert.equal(meta.frames,2700);
 const first=[];for(let i=0;i<3;i++)first.push(await call('frame',i));
 assert.notEqual(first[0],first[1],'the visual clock must actually advance');
 await call('load',source,opts);for(let i=0;i<3;i++)assert.equal(await call('frame',i),first[i],'repeat render must match');
 // Test real Hydra feedback from an explicit cleared state as well as the pilot.
 const feedback="spk5.1 !vh h[domeRings(8 $t).blend(src(o0) .7).out()] s110v.1'1";
 await call('load',feedback,opts);const a=[await call('frame',0),await call('frame',1)];await call('load',feedback,opts);assert.equal(await call('frame',0),a[0]);assert.equal(await call('frame',1),a[1]);
 await assert.rejects(()=>call('frame',5),/Sequential/);
 const pixels=await evaluate(`(()=>{const c=document.querySelector('#stage>canvas'),x=c.getContext('2d'),p=(u,v)=>Array.from(x.getImageData(u,v,1,1).data);return {corner:p(0,0),centre:p(128,128)};})()`);
 assert.deepEqual(pixels.corner,[0,0,0,255]);assert.ok(pixels.centre.some((v,i)=>i<3&&v>0),'image must not be black');
 // Every discrete channel receives a real independent sine, with the LFE at 55 Hz.
 console.log('Rendering 20 s channel check…');
 const check=await readFile(new URL('../../tests/fixtures/fulldome/channel-check.syn',import.meta.url),'utf8');
 await call('load',check,{size:256,diagnostic:true});const audio=await call('audio');assert.equal(audio.audioFrames,20*48000);
 const wav=await audioBytes(-1);assert.equal(wav.readUInt16LE(22),6);assert.equal(wav.readUInt32LE(24),48000);assert.equal(wav.readUInt16LE(34),24);assert.equal(wav.readUInt32LE(40),1551);
 const mono=await audioBytes(3);assert.equal(mono.readUInt16LE(20),1);assert.equal(mono.readUInt32LE(16),16);assert.equal(mono.readUInt16LE(22),1);
 const pcm=(sample,ch)=>wav.readIntLE(68+(sample*6+ch)*3,3)/8388607;
 const starts=[.5,3,5.5,8,10.5,13];const matrix=starts.map(t=>Array.from({length:6},(_,ch)=>{let sum=0;for(let i=Math.round((t+.2)*48000);i<Math.round((t+.8)*48000);i++)sum+=pcm(i,ch)**2;return Math.sqrt(sum/(.6*48000));}));
 for(let ch=0;ch<6;ch++)for(let dest=0;dest<6;dest++)assert.ok(ch===dest?matrix[ch][dest]>.001:matrix[ch][dest]===0,`channel ${ch+1} leaked/missing on ${dest+1}`);
 // Real 90 s audio render, including z AudioWorklet, tail policy and exact duration.
 console.log('Rendering 90 s pilot audio…');
 await call('load',source,opts);const pilotAudio=await call('audio');assert.equal(pilotAudio.audioFrames,90*48000);
 assert.deepEqual(errors,[]);console.log(JSON.stringify({pass:true,frames:2700,repeatablePng:true,feedbackReset:true,blackCorners:true,channelRms:matrix,pilotAudio,firstPngSha256:createHash('sha256').update(Buffer.from(first[0],'base64')).digest('hex')},null,2));
});
