import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile} from '../src/core/parser';
import {domeOptions,domeDirection,frameTime,validateDomeScore,exactAudio,coveredDuration,domeSignal} from '../src/capture/dome';
import {encodeMonoWav} from '../src/audio/mono-wav';
import {protectPeak} from '../src/audio/render-file';
const fixture=(name:string)=>readFileSync(new URL(`./fixtures/fulldome/${name}.syn`,import.meta.url),'utf8');
test('dome geometry: zenith, front, back, sides, exterior and equal angular steps',()=>{
 const close=(actual:number[],expected:number[])=>actual.forEach((n,i)=>assert.ok(Math.abs(n-expected[i])<1e-10));
 close(domeDirection(.5,.5)!,[0,1,0]);close(domeDirection(.5,0)!,[0,0,-1]);close(domeDirection(1,.5)!,[1,0,0]);close(domeDirection(0,.5)!,[-1,0,0]);close(domeDirection(.5,1)!,[0,0,1]);
 assert.equal(domeDirection(0,0),null);close(domeDirection(.5,.25)!,[0,Math.SQRT1_2,-Math.SQRT1_2]);
});
test('fixed clock: exact frame/sample count and invalid settings',()=>{
 const options=domeOptions();assert.equal(options.duration*options.fps,2700);assert.equal(frameTime(2699,options),2699/30);
 for(const x of [-1,2700,.1,NaN])assert.throws(()=>frameTime(x,options));
 for(const input of [{size:0},{size:4096.5},{fps:29.97},{fps:Infinity},{master:NaN},{duration:0},{duration:.01}])assert.throws(()=>domeOptions(input));
});
test('pilot and channel check are finite original scores in 5.1 with exact section clocks',()=>{
 for(const [name,duration] of [['pilot',90],['channel-check',20]] as const){const score=compile(fixture(name));assert.deepEqual(score.diagnostics,[],name);assert.equal(score.duration,duration);assert.doesNotThrow(()=>validateDomeScore(score,domeOptions({duration})));assert.equal(score.speakerLayout?.channelMask,1551);}
 const s=compile(fixture('pilot'));assert.deepEqual(s.hydra!.map(c=>c.t),[0,30,60]);assert.ok(s.events.some(e=>e.wave==='z'));assert.ok(s.events.some(e=>e.modulation));
 assert.equal(domeSignal(s,30,'s'),1);assert.equal(domeSignal(s,45,'c'),.5);
});
test('offline export rejects unavailable signals and media rather than substituting zeros',()=>{
 const score=compile("spk5.1 h[domeRings(8 $v).out()] s110'1");assert.throws(()=>validateDomeScore(score,domeOptions({duration:1})),/\$v/);
 assert.throws(()=>validateDomeScore(compile("spk5.1 h[src(fold).out()] s110'1"),domeOptions({duration:1})),/sources/);
});
test('tail alignment trims only silence and shares protection between mono and interleaved files',async()=>{
 const channels=Array.from({length:6},(_,i)=>new Float32Array([i===0?2:.5,0,0]));const exact=exactAudio(channels,2);const result=protectPeak(exact);assert.equal(result.gain,.475);assert.ok(Math.abs(exact[1][0]-.2375)<1e-7);
 assert.throws(()=>exactAudio(channels,0));
 const short=channels.map(channel=>channel.subarray(0,1));assert.equal(exactAudio(short,2)[0].length,2);assert.equal(exactAudio(short,2)[0][1],0);
 channels[5][2]=.01;const kept=exactAudio(channels,2);assert.equal(kept[5].length,3);assert.ok(Math.abs(kept[5][2]-.01)<1e-7);
 assert.equal(coveredDuration(2*48000,2,30),2);assert.ok(coveredDuration(2*48000+100,2,30)>2);assert.equal(Math.round(coveredDuration(2*48000+100,2,30)*30),Math.ceil((2+100/48000)*30));
 channels[0][2]=NaN;assert.throws(()=>exactAudio(channels,2),/Non-finite/);
 const wav=new DataView(await encodeMonoWav(exact[0]).arrayBuffer());assert.equal(wav.getUint16(20,true),1);assert.equal(wav.getUint32(16,true),16);assert.equal(wav.getUint32(24,true),48000);assert.equal(wav.getUint32(40,true),6);
 assert.throws(()=>encodeMonoWav(new Float32Array([NaN])));assert.throws(()=>encodeMonoWav(new Float32Array([2])));
});
