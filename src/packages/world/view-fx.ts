// SPDX-License-Identifier: 0BSD
// view[] image processes: a pure function of score time → CSS filter for the whole WORLD frame.
import {VIEW_CONTROLS,type World,type ViewControl} from './model';
export type ViewState=Record<ViewControl,number>;
const DEFAULTS=Object.fromEntries(Object.entries(VIEW_CONTROLS).map(([k,v])=>[k,v[2]])) as ViewState;
/** Loops with cam[] when there is one, else over the program's own end. */
export function viewPeriod(world:World){
 const cam=world.camera?.shots.reduce((sum,shot)=>sum+shot.seconds,0);
 return cam||Math.max(0,...(world.view??[]).map(s=>s.at+s.seconds));
}
export function viewState(world:World,time:number):ViewState{
 const state={...DEFAULTS},segments=world.view;if(!segments?.length)return state;
 const period=viewPeriod(world),t=period>0?((Math.max(0,time)%period)+period)%period:Math.max(0,time);
 // Per control, the latest segment that has started wins; before its end it interpolates, after it holds.
 for(const control of Object.keys(DEFAULTS) as ViewControl[]){
  const started=segments.filter(s=>s.control===control&&s.at<=t).sort((a,b)=>a.at-b.at);
  const segment=started.at(-1);if(!segment)continue;
  const u=segment.seconds>0?Math.min(1,(t-segment.at)/segment.seconds):1;state[control]=segment.from+(segment.to-segment.from)*u;
 }
 // Strobe h: a square gate at h Hz on the light, on the same clock.
 if(state.h>0&&Math.floor(t*state.h*2)%2===1)state.v=0;
 return state;
}
/** Credits run after the film: base end (score or cam) + pause; the frame goes black under them. */
export function creditsAt(world:World,time:number){
 // A title plate at the opening, over black, on the score clock.
 const opening=world.opening;if(opening&&time>=opening.start!&&time<opening.start!+opening.duration){const local=time-opening.start!,page=Math.min(opening.pages.length-1,Math.floor(local/opening.rate));return {credits:opening,progress:local/opening.duration,page,pageTime:local-page*opening.rate};}
 const credits=world.credits;if(!credits||credits.start===undefined)return undefined;
 const period=credits.start+credits.duration,t=((Math.max(0,time)%period)+period)%period;
 if(t<credits.start)return undefined;const local=t-credits.start;
 if(credits.mode==='scroll')return {credits,progress:local/credits.duration,page:0,pageTime:local};
 const page=Math.min(credits.pages.length-1,Math.floor(local/credits.rate));return {credits,progress:local/credits.duration,page,pageTime:local-page*credits.rate};
}
/** d: deterministic displacement seed, twelve changes a second, on the score clock. */
export const disruptionSeed=(time:number)=>Math.floor(Math.max(0,time)*12)%997+1;
export function viewFilter(state:ViewState,disrupt=''){
 const parts:string[]=[];
 if(state.v!==1)parts.push(`brightness(${state.v.toFixed(3)})`);
 if(state.x!==1)parts.push(`contrast(${state.x.toFixed(3)})`);
 // k colorize: a self-made tint — sepia to a single hue, then c turns that hue.
 if(state.k>0)parts.push(`sepia(${state.k.toFixed(3)})`,`saturate(${(1+2*state.k).toFixed(3)})`);
 if(state.s!==1)parts.push(`saturate(${state.s.toFixed(3)})`);
 if(state.c!==0)parts.push(`hue-rotate(${state.c.toFixed(1)}deg)`);
 if(state.i!==0)parts.push(`invert(${state.i.toFixed(3)})`);
 if(state.f>0)parts.push(`blur(${state.f.toFixed(2)}px)`);
 if(state.d>0&&disrupt)parts.push(`url(#${disrupt})`);
 return parts.join(' ')||'none';
}
