// SPDX-License-Identifier: 0BSD
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {withBrowser} from './browser.mjs';
await withBrowser(async({evaluate,send,frameBytes,errors,url})=>{
 const output=new URL('../../output/native-warp/',import.meta.url);await mkdir(output,{recursive:true});
 const gpu=await evaluate(`(async()=>{
  const {compile}=await import('/src/core/parser.ts'),{NativeVisualTexture}=await import('/src/visuals/native-texture.ts');
  const texture=new NativeVisualTexture(128),copy=document.createElement('canvas');copy.width=copy.height=128;const ctx=copy.getContext('2d');
  const image=(body,t=0)=>{const s=compile('v['+body+']');if(s.diagnostics.length)throw Error(JSON.stringify(s.diagnostics));texture.render(s.visual,t,3181);ctx.fillStyle='#000';ctx.fillRect(0,0,128,128);ctx.drawImage(texture.canvas,0,0);return new Uint8Array(ctx.getImageData(0,0,128,128).data);};
  const delta=(a,b)=>{let max=0;for(let i=0;i<a.length;i+=4)max=Math.max(max,Math.abs(a[i]-b[i]));return max;};
  const original=image("s2v.4'4 R0>60(K(s12p0>1:s3i2v6'4)(O.7(p.4x.2v9'4)))",1);
  const zero=image("(s2v.4'4 R0>60(K(s12p0>1:s3i2v6'4)(O.7(p.4x.2v9'4))))W0(R90(s2v9'4))",1),zeroError=delta(original,zero);
  const white=image("(p.08v9'2)W.25(b2,2v9'2)"),right=image("p.08x.25v9'2"),whiteError=delta(white,right);
  const black=image("(p.08v9'2)W.25(b2,2v0'2)"),left=image("p.08x-.25v9'2"),blackError=delta(black,left);
  const grey=image("(p.08v9'2)W.25(b2,2v4.5'2)"),point=image("p.08v9'2"),greyError=delta(grey,point),transparent=image("(p.08v9'2)W.25((b2,2v9'2)O0)"),transparentError=delta(transparent,point);
  const geometryOutside=image("R90((p.08v9'2)W.25(b2,2v9'2))"),up=image("p.08y.25v9'2"),geometryOutsideError=delta(geometryOutside,up);
  const geometryInside=image("(R90(p.08v9'2))W.25(b2,2v9'2)"),geometryInsideError=delta(geometryInside,right);
  const before=image("(s12v6'4)W.2(R90(s2p0>6.2831853072v9'4))",.5),changed=image("(s12v6'4)W.2(R90(s2p0>6.2831853072v9'4))",1.5),motion=delta(before,changed);
  const materialId=texture.material.uuid;image("(s12v6'4)W.2(R90(s2p0>6.2831853072v9'4))",2);const reuse=materialId===texture.material.uuid;
  const chain=image("(s12'4)D(s12p.4'4)K(s2v9'4)W.15(R90(s3p1v9'4))O.7"),prefix=image("O.7(W.15(K(D(s12'4)(s12p.4'4))(s2v9'4))(R90(s3p1v9'4)))"),prefixError=delta(chain,prefix);
  const movedMask=image("((p.16v9'2)K(b.2,.4v9'2))W.25(b2,2v9'2)"),maskReference=image("K(p.16x.25v9'2)(b.2,.4x.25v9'2)"),wholeMaskError=delta(movedMask,maskReference);
  texture.dispose();return {wholeMaskError,zeroError,whiteError,blackError,greyError,transparentError,geometryOutsideError,geometryInsideError,motion,reuse,prefixError};
 })()`);console.log(JSON.stringify(gpu));for(const name of ['wholeMaskError','zeroError','whiteError','blackError','greyError','transparentError','geometryOutsideError','geometryInsideError','prefixError'])assert.ok(gpu[name]<=1,JSON.stringify(gpu));assert.equal(gpu.zeroError,0);assert.ok(gpu.motion>50);assert.ok(gpu.reuse);
 const sound=await evaluate(`(async()=>{const {compile}=await import('/src/core/parser.ts'),{AudioEngine}=await import('/src/audio/engine.ts');const plain=compile("spk5.1 v[s!120p0>2:s30p0>-1i2v4'1]"),warped=compile("spk5.1 v[(s!120p0>2:s30p0>-1i2v4'1)W0>.2>0(R90(s3v9'1))]");const a=await new AudioEngine().render(plain,true,.6),b=await new AudioEngine().render(warped,true,.6);let error=0;for(let c=0;c<6;c++){const x=a.buffer.getChannelData(c),y=b.buffer.getChannelData(c);for(let i=0;i<x.length;i++)error=Math.max(error,Math.abs(x[i]-y[i]));}return {error,channels:b.buffer.numberOfChannels};})()`);assert.equal(sound.error,0);assert.equal(sound.channels,6);
 const source=await readFile(new URL('../../library/visuals/24-Native-displacement.syn',import.meta.url),'utf8');
 const meta=await evaluate(`synoDome.load(${JSON.stringify(source)},{size:128,fps:30,duration:12})`);assert.equal(meta.frames,360);
 for(let i=0;i<360;i++){const png=await frameBytes(i);if([30,60,180,300].includes(i))await writeFile(new URL(`frame-${i}.png`,output),png);}
 await evaluate('synoDome.audio()');assert.equal((await evaluate('synoDome.metadata()')).audioFrames,576000);
 await send('Page.navigate',{url:new URL('/',url).href});await evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{if(document.querySelector('.cm-editor'))resolve(true);else if(n++>200)reject(Error('Editor did not load'));else setTimeout(check,50)};check()})`);
 await evaluate(`(async()=>{const {replaceSource,session}=await import('/src/state.svelte.ts');session.loop=false;replaceSource(${JSON.stringify(source)},'Native · coordinate displacement');})()`);
 await evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{if(document.querySelector('.visual-surface canvas'))resolve(true);else if(n++>200)reject(Error('WORLD did not open'));else setTimeout(check,50)};check()})`);
 await evaluate(`document.querySelector('[aria-label="Switch to master"]').click()`);
 const playback=await evaluate(`(async()=>{const {play,engine}=await import('/src/state.svelte.ts');const ok=await play();for(let i=0;i<100&&engine.audibleCycleTime<1;i++)await new Promise(r=>setTimeout(r,50));return {ok,time:engine.audibleCycleTime,playing:engine.running};})()`);assert.ok(playback.ok);assert.ok(playback.time>=1,JSON.stringify(playback));assert.ok(playback.playing);
 const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('desktop.png',output),Buffer.from(shot.data,'base64'));
 await evaluate(`(async()=>{const {stop}=await import('/src/state.svelte.ts');stop();})()`);
 await send('Emulation.setDeviceMetricsOverride',{width:380,height:740,deviceScaleFactor:1,mobile:true});await evaluate('new Promise(r=>setTimeout(r,100))');
 const mobile=await evaluate('({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,error:document.querySelector(".visual-surface .error")?.textContent})');assert.ok(mobile.scrollWidth<=mobile.width);assert.ok(!mobile.error);
 assert.deepEqual(errors,[]);const result={pass:true,gpu,sound,playback,mobile};await writeFile(new URL('verification.json',output),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
});
