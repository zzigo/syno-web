import type {CompiledScore} from '../core/types';

/** A sounding event touches two places in the score: the sound it was defined
 *  at, and the call that started it. They get different underlines. */
export interface ActiveRange {from:number;to:number;kind:'definition'|'call'}

export function activeRanges(score:CompiledScore|undefined,ids:number[]):ActiveRange[]{
  if(!score||!ids.length)return [];
  const selected=new Set(ids),out:ActiveRange[]=[];
  for(const event of score.events){
    if(!selected.has(event.id))continue;
    const definition=event.soundRange??event.exprRange??{from:event.from,to:event.to};
    out.push({from:definition.from,to:definition.to,kind:'definition'});
    const call=event.exprRange;
    if(call&&(call.from!==definition.from||call.to!==definition.to))out.push({from:call.from,to:call.to,kind:'call'});
  }
  const seen=new Set<string>();
  return out.filter(range=>range.to>range.from&&!seen.has(`${range.from}:${range.to}:${range.kind}`)&&(seen.add(`${range.from}:${range.to}:${range.kind}`),true));
}
