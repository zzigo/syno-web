import {hydraSceneAt,hydraSceneClock} from '../core/hydra-scenes';
import {engine,session} from '../state.svelte';
import {soundPositionAt,rampValueAt} from '../core/visualization';
import {scoreSections,sectionAtTime} from '../core/sections';
import type {HydraCue} from '../core/hydra';
import type {CompiledScore} from '../core/types';

/**
 * The nervous system between syNo's audio clock and its visual material.
 * One snapshot per animation frame; every Hydra parameter reads from it, never from the engine.
 * Notated signals ($o $a $x $y $z $p $w $g $n $c $b $s $t, $name) come from the written events and
 * the clock as heard at the speakers. Measured signals ($v $f0–$f7) come from the output analyser.
 */
const WAVES:Record<string,number>={s:0,t:.25,a:.5,q:.75,n:1,i:1};
const ANTICIPATION=.5;
let stamp=-1;const values=new Map<string,number>();let cached:HydraCue[]|undefined;

/** Latest valid h[] cues: visual edits are applied while typing, independently of the U update mode. */
export function hydraCues(){const score=session.score;if(!score.diagnostics.length)cached=score.hydra;return cached;}
function playingScore():CompiledScore{return engine.running?(engine.currentScore??session.applied??session.score):session.score;}
function sectionOffset(){const applied=session.applied,index=applied?.playbackRange?.index??-1;if(index<0||!session.playbackScore)return 0;return scoreSections(session.playbackScore)[index]?.t??0;}

/** Score seconds on the written clock, as heard; cues and $s/$b read this. */
export function hydraScoreTime(){return engine.running?engine.audibleCycleTime+sectionOffset():0;}
export function hydraTempo(){return playingScore().tempos?.[0]?.bpm??120;}

export function hydraFrame(now=performance.now()){
  if(Math.abs(now-stamp)<4)return values;stamp=now;values.clear();
  if(!engine.running){values.set('t',0);return values;}
  const heard=engine.audibleContextTime,score=playingScore();
  // Onsets: Σ v·e^(−Δt/τ), per voice name too; future onsets are known 120 ms early and wait.
  let onset=0,last:(typeof engine.onsetLog)[number]|undefined;
  for(const entry of engine.onsetLog){if(entry.at>heard)continue;last=entry;const k=entry.vel*Math.exp(-(heard-entry.at)/entry.tau);if(k<1e-4)continue;onset+=k;if(entry.name)values.set(entry.name+'.o',Math.min(1,(values.get(entry.name+'.o')??0)+k));}
  values.set('o',Math.min(1,onset));
  if(last){values.set('p',Math.max(0,Math.min(1,Math.log2(Math.max(20,last.freq)/20)/Math.log2(600))));values.set('w',WAVES[last.wave]??0);}
  // Anticipation: the written future is known; the image can breathe in before the sound.
  for(const next of engine.upcomingOnsets(heard,ANTICIPATION)){const a=1-(next.at-heard)/ANTICIPATION;values.set('a',Math.max(values.get('a')??0,a));if(next.name)values.set(next.name+'.a',Math.max(values.get(next.name+'.a')??0,a));}
  // Sounding bodies in FOLD: weighted centre, density and named gates.
  const time=engine.time;let weight=0,x=0,y=0,z=0;const voices=engine.visualEvents;
  for(const voice of voices){const age=Math.max(0,time-voice.t),g=(voice.gateLevel??1)*Math.max(0,rampValueAt(voice.volume,age))/9;if(g<=0)continue;const position=soundPositionAt(voice,time);weight+=g;x+=g*position.x;y+=g*position.y;z+=g*position.z;if(voice.voiceName)values.set(voice.voiceName,(values.get(voice.voiceName)??0)+g);}
  if(weight>0){values.set('x',x/weight);values.set('y',y/weight);values.set('z',z/weight);}
  for(const [key,value] of values)if(!key.includes('.')&&key.length>1&&!/^f[0-7]$/.test(key))values.set(key,1-Math.exp(-2*value));
  values.set('g',1-Math.exp(-weight));values.set('n',Math.min(1,voices.length/48));
  const cycle=score.period??score.duration;values.set('c',cycle>0?Math.min(1,engine.audibleCycleTime/cycle):0);
  const scoreTime=hydraScoreTime(),bpm=hydraTempo();values.set('t',engine.audibleTime);values.set('b',(scoreTime*bpm/60)%1);
  const sections=session.playbackScore??score;const scene=hydraSceneClock(sections.hydra,hydraSceneAt(sections.hydra,scoreTime)?.cue,scoreTime,sections.duration);values.set('e',scene.elapsed);values.set('u',scene.phase);values.set('s',Math.max(0,sectionAtTime(sections,scoreTime)));
  values.set('v',engine.level);engine.spectrum(8).forEach((value,band)=>values.set('f'+band,value));
  return values;
}
export function readHydraSignal(name:string){return hydraFrame().get(name)??0;}

/** Native fields follow the full written timeline in FOLD's live Hydra view too. */
export function nativeHydraInput(freeTime:number){
 const score=engine.running?(session.playbackScore??playingScore()):session.score;
 return {score,time:engine.running?hydraScoreTime():score.duration>0?freeTime%score.duration:0};
}
