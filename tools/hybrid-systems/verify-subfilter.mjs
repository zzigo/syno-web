// SPDX-License-Identifier: 0BSD
// Freeze SC NRT stems for subFilterSwitch. Hashes are reference artifacts, not a syNo null test.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';

const root=join(dirname(fileURLToPath(import.meta.url)),'../..');
const dir=mkdtempSync(join(tmpdir(),'syno-subfilter-'));
const sc='/Applications/SuperCollider.app/Contents/';
const lang=process.env.SCLANG??sc+'MacOS/sclang',synth=process.env.SCSYNTH??sc+'Resources/scsynth';
const run=(bin,args)=>execFileSync(bin,args,{timeout:60000,encoding:'utf8'});
const sha=data=>createHash('sha256').update(data).digest('hex');
const rate=48000,frames=8*rate,channels=6,block=64;
const labels=['parameter','regime','switched','sub','delayMixL','wetL'];
const result={
  date:'2026-12-16',
  sc:run(lang,['-v']).trim(),
  rate,frames,block,duration:8,
  labels,
  seed:3181,
  note:'RandSeed.ir(1, 3181) inside the SynthDef; bit-stable on the same SC 3.14.1 build/plugins, not a cross-machine claim.',
  channels:[],
};
try{
  const osc=join(dir,'probe.osc'),wave=join(dir,'probe.wav');
  run(lang,['-D',join(root,'tools/hybrid-systems/subfilter-reference.scd'),osc]);
  execFileSync(synth,[
    '-U',process.env.SC_PLUGINS??sc+'Resources/plugins',
    '-o',String(channels),'-i','2','-z',String(block),
    '-N','probe.osc','_','probe.wav',String(rate),'WAV','float',
  ],{cwd:dir,timeout:60000});
  const wav=readFileSync(wave),start=wav.indexOf('data')+8;
  assert.ok(start>8&&wav.length>=start+frames*channels*4);
  const pcm=wav.subarray(start,start+frames*channels*4);
  result.scPCM=sha(pcm);
  const stride=channels*4;
  for(let ch=0;ch<channels;ch++){
    const mono=Buffer.alloc(frames*4);
    let max=0,squares=0,first=-1,nonzero=0;
    for(let i=0;i<frames;i++){
      const x=pcm.readFloatLE(i*stride+ch*4);
      mono.writeFloatLE(x,i*4);
      if(first<0&&x!==0)first=i;
      if(x!==0)nonzero++;
      max=Math.max(max,Math.abs(x));
      squares+=x*x;
    }
    const row={label:labels[ch],first,peak:max,rms:Math.sqrt(squares/frames),nonzero,sha256:sha(mono)};
    console.log(row);
    result.channels.push(row);
    assert.ok(row.peak>0,labels[ch]+' silent');
    assert.ok(row.nonzero>rate,labels[ch]+' too sparse');
  }
  assert.ok(result.channels[0].peak>0.1&&result.channels[0].peak<=1.5,'parameter range');
  assert.ok(result.channels[1].peak>=0.5,'regime should reach high');
  assert.ok(result.channels[2].rms>1e-4,'switched energy');
  assert.ok(result.channels[5].rms>1e-5,'wet energy');
  result.sources=Object.fromEntries([
    'tools/hybrid-systems/subfilter-reference.scd',
    'tools/hybrid-systems/verify-subfilter.mjs',
    'library/hybrid-systems/05-Continuous-threshold.syn',
    'src/core/signal-functions.ts',
    'src/audio/signal-kernel.js',
  ].map(path=>[path,sha(readFileSync(join(root,path)))]));
  const out=join(root,'papers/hybrid-scores/results/2026-12-16-subfilter-nrt.json');
  mkdirSync(dirname(out),{recursive:true});
  writeFileSync(out,JSON.stringify(result,null,2)+'\n');
  console.log('wrote',out);
}finally{rmSync(dir,{recursive:true,force:true});}
