import {hasHydraDirector} from '../core/hydra-scenes';
// SPDX-License-Identifier: 0BSD
import type {CompiledScore} from '../core/types';
import {hydraReads} from '../core/hydra';
export function hasNativeHydra(score:CompiledScore){return !!score.visual?.length&&!!score.hydra?.some(cue=>hydraReads(cue.program,'v'));}
/** Recorded source and score-clock signals make feedback replayable. Live captures need a recording first. */
export function validateNativeHydra(score:CompiledScore){
 for(const cue of score.hydra??[]){
  for(const signal of cue.program.signals)if(!['t','b','c','s','e','u'].includes(signal))throw Error(`Native/Hydra replay supports $t $b $c $s $e $u; record live signal $${signal} before using it in this master.`);
  if(cue.program.statements.some(s=>s.k==='source')||['fold','s0','s1','s2','s3'].some(name=>hydraReads(cue.program,name)))throw Error('Native/Hydra replay needs self-contained sources; record external or FOLD inputs first.');
 }
}

export function hasHydraMaster(score:CompiledScore){return !!score.world?.dome&&!!score.hydra?.length||hasNativeHydra(score)||hasHydraDirector(score)||!score.visual?.length&&!!score.hydra?.length;}
