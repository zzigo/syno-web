import {validateDomeWorld} from '../packages/world/surface';
import {hydraSceneAt,hydraSceneClock,hasHydraDirector} from '../core/hydra-scenes';
import type {HydraCue} from '../core/hydra';
import {hasNativeHydra,validateNativeHydra} from '../visuals/native-hydra';
// SPDX-License-Identifier: 0BSD
import type {CompiledScore} from '../core/types';
import {tempoAt,sectionAtTime} from '../core/sections';
import {TEXTURE_EXPORT} from '../visuals/texture-budget';
export const DOME_CHANNELS=['L','R','C','LFE','Ls','Rs'] as const;
export interface DomeOptions {size:number;fps:number;duration:number;master:number;diagnostic?:boolean}
export function domeOptions(input:Partial<DomeOptions>={}):DomeOptions {
 const result={size:TEXTURE_EXPORT,fps:30,duration:90,master:.6,...input};
 if(!Number.isInteger(result.size)||result.size<128||result.size>8192)throw Error('Dome size must be an integer from 128 to 8192.');
 if(!Number.isInteger(result.fps)||result.fps<1||result.fps>60)throw Error('Dome fps must be an integer from 1 to 60.');
 if(!Number.isFinite(result.duration)||result.duration<=0||result.duration>900||Math.abs(result.duration*result.fps-Math.round(result.duration*result.fps))>1e-7)throw Error('Duration must be positive, at most 900 seconds, and contain a whole number of frames.');
 if(!Number.isFinite(result.master)||result.master<0||result.master>1)throw Error('Master must be between 0 and 1.');
 return result;
}
/** Front is at the lower rim; right is at the right rim; centre is zenith. */
export function domeDirection(u:number,v:number):[number,number,number]|null {
 const x=2*u-1,z=2*v-1,r=Math.hypot(x,z);if(r>1+1e-12)return null;
 const theta=r*Math.PI/2,k=r>0?Math.sin(theta)/r:0;
 return [x*k,Math.cos(theta),z*k];
}
export function frameTime(index:number,options:DomeOptions){
 if(!Number.isInteger(index)||index<0||index>=Math.round(options.duration*options.fps))throw Error('Frame index outside the render.');
 return index/options.fps;
}
export function validateDomeScore(score:CompiledScore,options:DomeOptions){
 if(score.diagnostics.length)throw Error(score.diagnostics.map(d=>d.message).join('\n'));
 if(score.speakerLayout?.key!=='5.1'||score.speakers?.length!==6)throw Error('Dome export requires spk5.1 (L R C LFE Ls Rs).');
 if(!score.hydra?.length&&!score.visual?.length&&!score.shader&&!score.world?.dome)throw Error('Dome export needs h[] or v[] visual material.');
 if(score.hydra?.length&&score.visual?.length){if(!score.world?.dome&&!hasNativeHydra(score)&&!hasHydraDirector(score))throw Error('Connect h[] to the native master with src(v) before exporting both domains.');validateNativeHydra(score);}
 if(!score.visual?.length&&score.hydra?.length&&score.hydra[0].t>0)throw Error('Dome export needs h[] visual material at time zero.');
 if(Math.abs(score.duration-options.duration)>1/48000)throw Error(`Score duration ${score.duration}s differs from render duration ${options.duration}s.`);
 if(score.mutations?.length||score.events.some(e=>e.inputChannel||e.lyrics)||score.world&&!score.world.dome)throw Error('Freeze the score first: live input, agents, speech and WORLD are not supported by this exporter.');
 if(score.world?.dome)validateDomeWorld(score.world,!!(score.visual?.length||score.shader),!!score.hydra?.length);
 for(const cue of score.hydra??[]){
  for(const name of cue.program.signals)if(!['t','b','c','s','e','u'].includes(name))throw Error(`Offline visual signal $${name} is not supported. Bake measured/live signals before exporting; supported: $t $b $c $s $e $u.`);
  for(const statement of cue.program.statements)if(statement.k==='source'||statement.k==='chain'&&JSON.stringify(statement.calls).includes('"name":"fold"'))throw Error('Offline dome export requires self-contained visual material; external and FOLD sources are unsupported.');
 }
}
export function domeSignal(score:CompiledScore,time:number,name:string,cue?:HydraCue){
 switch(name){case 'e':case 'u':{const clock=hydraSceneClock(score.hydra,cue??hydraSceneAt(score.hydra,time)?.cue,time,score.duration);return name==='e'?clock.elapsed:clock.phase;}case 't':return time;case 'c':return time/score.duration;case 's':return Math.max(0,sectionAtTime(score,time));case 'b':{
  let beats=0,from=0,bpm=120;for(const tempo of score.tempos??[]){if(tempo.t>time)break;beats+=(tempo.t-from)*bpm/60;from=tempo.t;bpm=tempo.bpm;}return (beats+(time-from)*(tempoAt(score,time)??bpm)/60)%1;
 }default:throw Error(`Unavailable offline visual signal $${name}.`);}
}
/** The picture is the minimum length. Silence after it is trimmed. An audible tail is kept, and a short buffer is filled with silence. */
export function exactAudio(channels:Float32Array[],frames:number){
 if(!Number.isSafeInteger(frames)||frames<=0)throw Error('Invalid audio length.');
 if(channels.length!==6||channels.some(c=>c.length!==channels[0].length))throw Error('Expected six matching audio channels.');
 let end=frames;
 for(const channel of channels)for(let i=channel.length-1;i>=frames;i--){
  if(!Number.isFinite(channel[i]))throw Error('Non-finite audio sample.');
  if(Math.abs(channel[i])>1e-6){end=Math.max(end,i+1);break;}
 }
 return channels.map(channel=>{const out=new Float32Array(end);out.set(channel.subarray(0,Math.min(channel.length,end)));return out;});
}
/** Whole frames that cover the picture and any audible tail, capped at the export limit. */
export function coveredDuration(audioFrames:number,pictureSeconds:number,fps:number){
 const seconds=Math.max(pictureSeconds,audioFrames/48000);
 const frames=Math.ceil(seconds*fps-1e-9);
 return Math.min(900,frames/fps);
}
