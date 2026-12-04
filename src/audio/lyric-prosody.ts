// SPDX-License-Identifier: 0BSD
// Prosody on the lyric chain (voices.ts PROSODY): whisper, shout and emotional colour.
// Whisper = 60 % of the voice itself, 40 % breath: its spectral envelope on noise (16-band vocoder,
// noise carrier, 30 %) and the voice convolved with a short noise burst (10 %), so words stay clear.
// murmur (whisper 1.75) turns it to 70 % breath, 30 % voice.
// Shout = drive into a soft clipper, presence and fast compression. Emotions are filters and gain.
import {lyricVocoder} from './lyric-vocoder';
import type {ProsodyShape} from '../core/voices';

let noiseCache=new WeakMap<BaseAudioContext,AudioBuffer>();
function noise(ctx:BaseAudioContext){
 let buffer=noiseCache.get(ctx);
 if(!buffer){buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const data=buffer.getChannelData(0);let seed=0x9e3779b9;
  for(let i=0;i<data.length;i++){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;data[i]=((seed>>>0)/4294967296)*2-1;}
  noiseCache.set(ctx,buffer);}
 return buffer;
}
/** 40 ms of decaying white noise: the impulse that turns a vowel into breath. */
function breathImpulse(ctx:BaseAudioContext){
 const length=Math.round(ctx.sampleRate*.04),buffer=ctx.createBuffer(1,length,ctx.sampleRate),data=buffer.getChannelData(0),src=noise(ctx).getChannelData(0);
 for(let i=0;i<length;i++)data[i]=src[i]*Math.exp(-i/(length*.3));
 return buffer;
}
/** Same samples declared at another rate: played back, the pitch moves by `semitones`; the lyric
    time-stretch then restores the written duration. */
export function pitchedBuffer(ctx:BaseAudioContext,buffer:AudioBuffer,semitones:number){
 if(!semitones)return buffer;
 const rate=Math.min(192000,Math.max(3000,buffer.sampleRate*2**(semitones/12)));
 const out=ctx.createBuffer(buffer.numberOfChannels,buffer.length,rate);
 for(let c=0;c<buffer.numberOfChannels;c++)out.getChannelData(c).set(buffer.getChannelData(c));
 return out;
}
const softClip=(drive:number)=>Float32Array.from({length:2049},(_,i)=>{const x=i/1024-1;return Math.tanh(x*drive)/Math.tanh(drive);});

export function prosodyChain(ctx:BaseAudioContext,input:AudioNode,shape:ProsodyShape){
 const nodes:AudioNode[]=[],sources:AudioScheduledSourceNode[]=[];let out:AudioNode=input;
 const link=<T extends AudioNode>(node:T)=>{nodes.push(node);out.connect(node);out=node;return node;};
 if(shape.whisper>0){
  const mix=ctx.createGain();nodes.push(mix);
  const carrier=ctx.createBufferSource();carrier.buffer=noise(ctx);carrier.loop=true;sources.push(carrier);nodes.push(carrier);
  const vocoder=lyricVocoder(ctx,input,carrier);nodes.push(...vocoder.nodes);
  const vocoded=ctx.createGain();vocoded.gain.value=.3*shape.whisper;vocoder.output.connect(vocoded).connect(mix);nodes.push(vocoded);
  const convolver=ctx.createConvolver();convolver.normalize=true;convolver.buffer=breathImpulse(ctx);
  const smear=ctx.createGain();smear.gain.value=.1*shape.whisper;input.connect(convolver).connect(smear).connect(mix);nodes.push(convolver,smear);
  const dry=ctx.createGain();dry.gain.value=Math.max(.2,1-.4*shape.whisper);input.connect(dry).connect(mix);nodes.push(dry);
  out=mix;
 }
 if(shape.drive>0){
  const pre=link(ctx.createGain());pre.gain.value=1+5*shape.drive;
  const clip=link(ctx.createWaveShaper());clip.curve=softClip(1+3*shape.drive);clip.oversample='2x';
  const comp=link(ctx.createDynamicsCompressor());comp.threshold.value=-20;comp.ratio.value=8;comp.attack.value=.003;comp.release.value=.12;comp.knee.value=6;
  const post=link(ctx.createGain());post.gain.value=.55;
 }
 if(shape.highpass>0){const f=link(ctx.createBiquadFilter());f.type='highpass';f.frequency.value=shape.highpass;f.Q.value=.7;}
 if(shape.lowpass>0){const f=link(ctx.createBiquadFilter());f.type='lowpass';f.frequency.value=shape.lowpass;f.Q.value=.6;}
 if(shape.presence){const f=link(ctx.createBiquadFilter());f.type='peaking';f.frequency.value=2800;f.Q.value=.9;f.gain.value=shape.presence;}
 if(shape.gain!==1){const g=link(ctx.createGain());g.gain.value=shape.gain;}
 return {output:out,nodes,sources};
}
