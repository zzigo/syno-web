// SPDX-License-Identifier: 0BSD
import {deriveLSystem} from '../../core/lsystem';
import {turtleGeometry} from '../../core/lsystem-turtle';
import type {Room,Passage,Vec3} from './model';
/** Reuses SyNo rewriting/turtle, without FOLD's display normalization. X is silent, F advances. */
export function generateRooms(source:string){
 const parts=source.replace(/#[^\n]*/g,'').split(',').map(s=>s.trim());
 if(parts.length>4)throw Error('L[iterations:axiom/angle rules,step,roomSize,passageWidth] takes at most four fields.');
 const head=parts[0].match(/^(\d+)(?::([A-Z+\[\]-]+))?(?:\/(\d+(?:\.\d*)?|\.\d+))?\s+(.+)$/s);
 if(!head)throw Error('Use L[1:F/90 F>F[+F]F[-F]F,6,3,1].');
 const iterations=Number(head[1]),axiom=head[2]??'F',angle=Number(head[3]??90);
 const rules=head[4].trim().split(/\s+/).map(token=>{const match=token.match(/^([A-Z])>([A-Z+\[\]-]*)$/);if(!match)throw Error('World L rules use the existing A>AB notation.');return {symbol:match[1],replacement:match[2]};});
 const dimensions=parts.slice(1).map(Number),step=dimensions[0]??6,size=dimensions[1]??3,width=dimensions[2]??1;
 if(![step,size,width].every(v=>Number.isFinite(v)&&v>=.1&&v<=1e6)||step<=size||width>size)throw Error('World L requires .1–1e6 metres, step > roomSize and passageWidth <= roomSize.');
 const trace=deriveLSystem(rules,iterations,axiom),turtle=turtleGeometry(trace.word,angle,new Set(['F']),1,false);
 if(!turtle.segments.length)throw Error('World L must produce an F step.');
 const rooms:Room[]=[],passages:Passage[]=[],byPosition=new Map<string,string>();
 const at=(x:number,z:number)=>{
  const origin:Vec3=[Math.round(x*step*1e6)/1e6||0,0,Math.round(-z*step*1e6)/1e6||0],key=origin.join(',');
  if(byPosition.has(key))return byPosition.get(key)!;
  if(rooms.length>=32)throw Error('World L exceeds 32 rooms; reduce iterations.');
  const id='room'+rooms.length;rooms.push({id,size:[size,size,size],origin});byPosition.set(key,id);return id;
 };
 at(0,0);
 for(const segment of turtle.segments){
  const from=at(segment.start.x,segment.start.y),to=at(segment.end.x,segment.end.y);
  if(from!==to&&!passages.some(p=>p.from===from&&p.to===to||p.from===to&&p.to===from))passages.push({from,to,width,height:Math.min(2.5,size)});
 }
 if(passages.length>64)throw Error('World L exceeds 64 passages.');
 return {rooms,passages,generation:{word:trace.word,iterations}};
}
