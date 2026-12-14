import {hasHydraDirector} from './hydra-scenes';
import type {CompiledScore} from './types';

/** The WORLD pod carries the x[] scene, native visual fields and the timed Hydra
 *  director. A valid score with any of them needs the pod visible: x[] is the
 *  scene itself, v[] renders through the WORLD master, and a scene director has
 *  nowhere else to run. */
export function needsWorldPod(score:Pick<CompiledScore,'world'|'visual'|'shader'|'hydra'>|undefined){
  return !!score&&(!!score.world||!!score.visual?.length||!!score.shader||hasHydraDirector(score));
}
