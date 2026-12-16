// SPDX-License-Identifier: 0BSD
// Render SC and the production worklet separately. Compare wet PCM before either master.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {withBrowser} from '../fulldome/browser.mjs';

const dir=mkdtempSync(join(tmpdir(),'syno-freeverb-'));
const sc='/Applications/SuperCollider.app/Contents/';
const lang=process.env.SCLANG??sc+'MacOS/sclang',synth=process.env.SCSYNTH??sc+'Resources/scsynth';
const run=(bin,args)=>execFileSync(bin,args,{timeout:45000,encoding:'utf8'});
const sha=data=>createHash('sha256').update(data).digest('hex');
const rate=48000,frames=3*rate;
const result={date:'2026-12-16',sc:run(lang,['-v']).trim(),rate,frames,block:64,impulse:192,change:24000,channels:[]};
try{
  const osc=join(dir,'probe.osc'),wave=join(dir,'probe.wav');
  run(lang,['-D','tools/hybrid-systems/freeverb-reference.scd',osc]);
  execFileSync(synth,['-U',process.env.SC_PLUGINS??sc+'Resources/plugins','-o','6','-i','2','-z','64','-N','probe.osc','_','probe.wav',String(rate),'WAV','float'],{cwd:dir,timeout:45000});
  const wav=readFileSync(wave),start=wav.indexOf('data')+8;
  assert.ok(start>8&&wav.length>=start+frames*24);
  const pcm=wav.subarray(start,start+frames*24);
  result.scPCM=sha(pcm);
  await withBrowser(async({evaluate,errors})=>{
    result.browser=await evaluate('navigator.userAgent');
    await evaluate(`(async()=>{
      const {ensureFreeverb,createFreeverb}=await import('/src/audio/freeverb.ts');
      const ctx=new OfflineAudioContext(6,144000,48000);
      await ensureFreeverb(ctx);
      const input=ctx.createBufferSource(),join=ctx.createChannelMerger(6);
      input.buffer=ctx.createBuffer(2,144000,48000);
      input.buffer.getChannelData(0)[192]=1;
      const a={room:.85,damp:.3,returnGain:1},b={room:.9,damp:.22,returnGain:1};
      const mix={start:9,end:9,duration:0};
      for(let i=0;i<3;i++){
        const rev=createFreeverb(ctx,mix,i===1?b:a,0,3),split=ctx.createChannelSplitter(2);
        input.connect(rev.node).connect(split);
        for(let ch=0;ch<2;ch++)split.connect(join,ch,i*2+ch);
        if(i===2)rev.update(mix,b,.5,.5,3);
      }
      join.connect(ctx.destination);input.start();
      window.probe=await ctx.startRendering();
    })()`);
    for(let ch=0;ch<6;ch++){
      const encoded=await evaluate(`(()=>{const bytes=new Uint8Array(window.probe.getChannelData(${ch}).buffer);let s='';for(let i=0;i<bytes.length;i+=4096)s+=String.fromCharCode(...bytes.subarray(i,i+4096));return btoa(s)})()`);
      const data=Buffer.from(encoded,'base64');
      let max=0,squares=0,first=-1,tail=0;
      for(let i=0;i<frames;i++){
        const x=pcm.readFloatLE(24*i+4*ch),y=data.readFloatLE(i*4);
        if(first<0&&y!==0)first=i;
        max=Math.max(max,Math.abs(x-y));squares+=(x-y)**2;
        if(i>=24000)tail+=y*y;
      }
      const row={room:['A','B','A to B'][ch>>1],channel:ch%2?'R':'L',first,max,rms:Math.sqrt(squares/frames),tail,sha256:sha(data)};
      console.log(row);result.channels.push(row);
      assert.equal(first,1308+23*(ch%2));assert.ok(max<1e-6&&tail>0);
    }
    result.engine=await evaluate(`(async()=>{
      const {compile}=await import('/src/core/parser.ts'),{AudioEngine}=await import('/src/audio/engine.ts');
      const engine=new AudioEngine(),renders=[];
      const study=await (await fetch('/library/effects/06-Freeverb.syn')).text();
      for(const text of ["s220v2e0'0.1r9,.85,.3","{s220v2e0'0.1}r9,.85,.3",study]){
        const score=compile(text,3181);
        if(score.diagnostics.length)throw Error(JSON.stringify(score.diagnostics));
        const {buffer}=await engine.render(score,false,.6);
        let tail=0,peak=0;
        for(let c=0;c<2;c++){
          const x=buffer.getChannelData(c);
          for(let i=0;i<x.length;i++){peak=Math.max(peak,Math.abs(x[i]));if(i>(score.duration+.1)*48000)tail+=x[i]*x[i];}
        }
        if(text===study)window.studyBuffer=buffer;
        renders.push({frames:buffer.length,peak,tail});
      }
      const live=[];
      for(const body of ["s220v1'3","{s220v1'3}"]){
        await engine.start(compile(body+"r3.15,.85,.30,.7"));
        await new Promise(r=>setTimeout(r,140));
        const hot=await engine.hotUpdate(compile(body+"r3.15,.9,.22,.7"));
        live.push({body,hot,pending:engine.pendingUpdate,error:engine.lastError});
        engine.stop();
      }
      await engine.dispose();
      return {renders,live};
    })()`);
    console.log(result.engine);
    for(const r of result.engine.renders)assert.ok(r.tail>0&&r.peak>0&&r.peak<1);
    for(const edit of result.engine.live)assert.ok(edit.hot&&!edit.pending&&!edit.error);
    if(process.argv[2]){
      const length=await evaluate(`(async()=>{
        const {encodeWav}=await import('/src/audio/render-file.ts'),b=window.studyBuffer;
        const wav=encodeWav([b.getChannelData(0),b.getChannelData(1)],b.sampleRate);
        window.wav=new Uint8Array(await wav.arrayBuffer());
        return window.wav.length;
      })()`);
      const chunks=[];
      for(let i=0;i<length;i+=524288){
        const data=await evaluate(`(()=>{let s='';const x=window.wav.subarray(${i},${i+524288});for(let j=0;j<x.length;j+=4096)s+=String.fromCharCode(...x.subarray(j,j+4096));return btoa(s)})()`);
        chunks.push(Buffer.from(data,'base64'));
      }
      const wav=Buffer.concat(chunks);
      assert.equal(wav.length,length);
      writeFileSync(process.argv[2],wav,{flag:'wx'});
      result.wav=sha(wav);
    }
    assert.deepEqual(errors,[]);
  });
  result.sources=Object.fromEntries(['tools/hybrid-systems/freeverb-reference.scd','src/audio/freeverb-kernel.js','src/audio/freeverb.ts','src/audio/output-bus.ts','src/audio/engine.ts','library/effects/06-Freeverb.syn'].map(path=>[path,sha(readFileSync(path))]));
  writeFileSync('papers/hybrid-scores/results/2026-12-16-freeverb.json',JSON.stringify(result,null,2)+'\n');
}finally{rmSync(dir,{recursive:true,force:true});}
