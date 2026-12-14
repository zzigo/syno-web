// SPDX-License-Identifier: 0BSD
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {withBrowser} from '../fulldome/browser.mjs';
await withBrowser(async({evaluate,errors})=>{
 const result=await evaluate(`(async()=>{
  const {createTimedComb,ensureTimedComb}=await import('/src/audio/timed-comb.ts'),{compile}=await import('/src/core/parser.ts'),{AudioEngine}=await import('/src/audio/engine.ts');
  const comb=async(channels,decay)=>{const sr=48000,ctx=new OfflineAudioContext(channels,14400,sr);await ensureTimedComb(ctx);const input=ctx.createBuffer(channels,480,sr);input.getChannelData(0)[0]=1;const source=ctx.createBufferSource();source.buffer=input;const comb=createTimedComb(ctx,{start:.02,end:.02,duration:0},decay,0,.01,false,channels);source.connect(comb.input);comb.output.connect(ctx.destination);source.start(0);const out=await ctx.startRendering();let error=0,leak=0;const g=Math.sign(decay)*Math.exp(Math.log(.001)*.02/Math.abs(decay));for(let n=0;n<10000;n++){const expected=n>0&&n%960===0?g**(n/960):0;error=Math.max(error,Math.abs(out.getChannelData(0)[n]-expected));for(let c=1;c<channels;c++)leak=Math.max(leak,Math.abs(out.getChannelData(c)[n]));}return {channels,decay,error,leak,first:out.getChannelData(0)[960],dry:out.getChannelData(0)[0]};};
  const impulses=[await comb(2,.2),await comb(6,.2),await comb(2,-.2)];
  const render=async code=>{const score=compile(code);if(score.diagnostics.length)throw Error(JSON.stringify(score.diagnostics));return (await new AudioEngine().render(score,false,.6)).buffer;};
  const difference=(a,b)=>{if(a.length!==b.length)throw Error('Different audio lengths');let max=0;for(let c=0;c<a.numberOfChannels;c++)for(let i=0;i<a.length;i++)max=Math.max(max,Math.abs(a.getChannelData(c)[i]-b.getChannelData(c)[i]));return max;};
  const pitch=await render("s110o:[=1],12o:[=1],12v2'1e0"),fixed=await render("s440v2'1e0"),exponentialError=difference(pitch,fixed);
  const continuum=await render("!sc s[110 110 110]o:s.7i12:.5v2e0"),held=await render("s110o:s.7i12'1.5v2e0"),continuityError=difference(continuum,held);
  const bubbles="{s880o:a.4i24o:a8i3'3v2e0p-1 s880o:a.4i24o:a7.23i3'3v2e0p1}dc.2,4";
  const pwm="!sc {q[48 54 64]w.5:s.2i.49f4.3657040831,10:s.14i3.0158461055:1v1e0p-1 q[48.5 54.5 64.5]w.5:s.2i.49f4.3657040831,10:s.14i3.0158461055:1v1e0p1}dc.27,2";
  const comparisons=[];for(const code of [bubbles,pwm]){const a=await render(code),b=await render(code);let peak=0,tail=0,bad=0,stereo=0;for(let i=0;i<a.length;i++){const l=a.getChannelData(0)[i],r=a.getChannelData(1)[i];if(!Number.isFinite(l)||!Number.isFinite(r))bad++;peak=Math.max(peak,Math.abs(l),Math.abs(r));stereo=Math.max(stereo,Math.abs(l-r));if(i>3*48000)tail=Math.max(tail,Math.abs(l));}comparisons.push({repeatError:difference(a,b),peak,tail,bad,stereo,seconds:a.duration});}
  const spatialScore=compile("spk5.1 {s220p[o1]'0.02v1e0}dc.02,.2");if(spatialScore.diagnostics.length)throw Error(JSON.stringify(spatialScore.diagnostics));const spatialBuffer=(await new AudioEngine().render(spatialScore,true,.6)).buffer;let spatialLeak=0,spatialPeak=0;for(let c=0;c<6;c++)for(const x of spatialBuffer.getChannelData(c))if(c===0)spatialPeak=Math.max(spatialPeak,Math.abs(x));else spatialLeak=Math.max(spatialLeak,Math.abs(x));
  const engine=new AudioEngine();engine.loop=false;await engine.start(compile("s110o:s.7i12'2dc.02,.2e0"));await new Promise(r=>setTimeout(r,150));const running=engine.running,ids=engine.activeSourceIds;engine.stop();await new Promise(r=>setTimeout(r,50));const error=engine.lastError;await engine.dispose();return {impulses,exponentialError,continuityError,comparisons,spatialLeak,spatialPeak,live:{running,ids,error}};
 })()`);
 for(const impulse of result.impulses){assert.ok(impulse.error<1e-7,JSON.stringify(impulse));assert.equal(impulse.leak,0);assert.equal(impulse.dry,0);}
 assert.ok(result.exponentialError<1e-6,JSON.stringify(result));assert.ok(result.continuityError<1e-6,JSON.stringify(result));
 for(const x of result.comparisons){assert.equal(x.repeatError,0);assert.equal(x.bad,0);assert.ok(x.peak>.001&&x.peak<1);assert.ok(x.tail>0);assert.ok(x.stereo>.001);}
 assert.equal(result.spatialLeak,0);assert.ok(result.spatialPeak>.001);
 assert.equal(result.live.running,true);assert.ok(result.live.ids.length);assert.equal(result.live.error,'');assert.deepEqual(errors,[]);
 const out=new URL('../../output/timed-comb-pitch/',import.meta.url);await mkdir(out,{recursive:true});await writeFile(new URL('verification.json',out),JSON.stringify({pass:true,...result},null,2));console.log(JSON.stringify({pass:true,...result},null,2));
});
