import {rng} from '../vendor/fold-generators.js';
import type {ScrubStep} from './sequences';

type Kind=keyof NonNullable<ScrubStep['random']>;
const LOG:Kind[]=['stretch','speed','speedEnd','window'];

/** Resolve a scrub list's random brackets for one event in one loop. Positions and holds are
 * uniform; stretch factors and speeds are log-uniform, so a range is even in ratio (pitch). */
export function resolveScrubSteps(steps:ScrubStep[],seed:number,eventId:number,cycle:number):ScrubStep[]{
  if(!steps.some(step=>step.random))return steps;
  const random=rng(((seed>>>0)^Math.imul(eventId+1,2654435761)^Math.imul(cycle+1,40503))>>>0);
  return steps.map(step=>{
    if(!step.random)return step;
    const out:ScrubStep={...step};delete out.random;
    for(const kind of ['pos','hold','stretch','speed','speedEnd','window','phase','spread'] as Kind[]){
      const spec=step.random[kind];if(!spec)continue;
      const u=random();
      let value:number;
      if('choices' in spec)value=spec.choices[Math.min(spec.choices.length-1,Math.floor(u*spec.choices.length))];
      else{
        const [lo,hi]=spec.range;
        if(LOG.includes(kind)&&lo*hi>0){const sign=Math.sign(lo),a=Math.log(Math.abs(lo)),b=Math.log(Math.abs(hi));value=sign*Math.exp(a+(b-a)*u);}
        else value=lo+(hi-lo)*u;
      }
      (out as Record<Kind,number>)[kind]=value;
    }
    return out;
  });
}
