import type {NoteEvent} from '../core/types';
const names:Record<string,string>={p:'PAN',o:'FREQUENCY',v:'INTENSITY',f:'FILTER',r:'REVERB',h:'CHOPPER',d:'DELAY',i:'FM INDEX',g:'GENERATORS',m:'DENSITY',w:'GRAIN',j:'RESONATOR',t:'TRANSPOSE',_:'UNMAPPED'};
const label=(target:string,held?:string)=>`${target} ${names[target]??target}${held?' ('+held+')':''}`;
/** Use compiled routing, including lexical scope, held manual pan and a turning map, not editor regexes. */
export function cubeAxes(events:NoteEvent[]){
 const growth=events.filter(e=>e.node),maps=[...new Set(growth.map(e=>e.axisMap??'pov'))];
 if(!maps.length)maps.push('pov');
 const labels=[0,1,2].map(axis=>{
  const targets=growth.length
    ?growth.map(e=>{const a=(e.axisMap??'pov')[axis]??'_',b=e.axisMapB?.[axis];return {text:b?`${label(a,e.axisHolds?.[axis])} → ${label(b,e.axisHoldsB?.[axis])}`:label(a,e.axisHolds?.[axis])};})
    :maps.map(map=>({text:label(map[axis]??'_')}));
  const descriptions=[...new Set(targets.map(target=>target.text))];
  return `${'XYZ'[axis]} · ${descriptions.join(' / ')}`;
 }) as [string,string,string];
 const turned=growth.find(e=>e.axisMapB);
 const summary=turned?`@${turned.axisMap}>${turned.axisMapB}${turned.axisAt&&(turned.axisAt[0]!==.5||turned.axisAt[1]!==.25)?','+turned.axisAt[0]+(turned.axisAt[1]!==.25?','+turned.axisAt[1]:''):''}`:maps.map(map=>'@'+map).join(' · ');
 return {labels,summary};
}
