// SPDX-License-Identifier: 0BSD
// Spatial score data, independent of rendering and audio.
export type Vec3 = [number, number, number];
export interface Room { id: string; size: Vec3 }
export interface Prop { kind: 'cube'|'sphere'; room: string; position: Vec3; size: number }
export interface Player { room: string; position: Vec3 }
export interface World { rooms: Room[]; props: Prop[]; player: Player }
export class WorldError extends Error {
  constructor(public from:number, public to:number, message:string){super(message);}
}
export const ROOM_SIZE:Vec3=[3,3,3];
export const WORLD_EXAMPLE="x[room0 cube[room0[.25,.5,.35]] sphere[room0[.75,.5,.65]] player[room0[.5,.5,.85]]]";
export function metres(position:Vec3, room:Room):Vec3 {
  return position.map((v,i)=>v*room.size[i]) as Vec3;
}
/** Parse a single x[...] statement at its absolute source offset. */
export function parseWorld(source:string, from=0):{world:World;to:number}{
  let p=from;
  const rooms=new Map<string,Room>(), declared=new Set<string>(), props:Prop[]=[];
  let player:Player|undefined;
  const fail=(message:string):never=>{throw new WorldError(p,Math.min(source.length,p+1),message);};
  const skip=()=>{while(p<source.length){if(/\s/.test(source[p]))p++;else if(source[p]==='#'){while(p<source.length&&source[p]!=='\n')p++;}else break;}};
  const expect=(s:string)=>{skip();if(!source.startsWith(s,p))fail("Expected '"+s+"' in x[] world.");p+=s.length;};
  const name=()=>{skip();const v=source.slice(p).match(/^[A-Za-z][A-Za-z0-9_]*/)?.[0];if(!v)return fail('Expected a world identifier.');p+=v.length;return v;};
  const number=(min:number,max:number)=>{skip();const token=source.slice(p).match(/^(?:\d+(?:\.\d*)?|\.\d+)/)?.[0];if(!token)return fail('Expected a number.');const v=Number(token);if(!Number.isFinite(v)||v<min||v>max)return fail('World value must be '+min+'–'+max+'.');p+=token.length;return v;};
  const triple=(min:number,max:number):Vec3=>{expect('[');const x=number(min,max);expect(',');const y=number(min,max);expect(',');const z=number(min,max);expect(']');return [x,y,z];};
  const room=(id:string)=>{if(!/^room[0-9]+$/.test(id))fail('Expected room followed by digits, e.g. room0.');if(!rooms.has(id)){if(rooms.size>=32)fail('World exceeds 32 rooms.');rooms.set(id,{id,size:[...ROOM_SIZE]});}return rooms.get(id)!;};
  const location=():Player=>{const id=name();room(id);skip();return {room:id,position:source[p]==='['?triple(0,1):[.5,.5,.5]};};
  expect('x[');
  while(true){
    skip();if(source[p]===']'){p++;break;}if(p>=source.length)fail('Close x[] world with ].');
    const id=name();
    if(/^room[0-9]+$/.test(id)){
      const r=room(id);if(declared.has(id))fail('Duplicate room declaration: '+id);declared.add(id);skip();if(source[p]==='[')r.size=triple(.1,100);continue;
    }
    if(id!=='cube'&&id!=='sphere'&&id!=='player')fail('Unknown world primitive: '+id+'. Use roomN, cube, sphere or player.');
    expect('[');const loc=location();skip();
    if(id==='player'){if(player)fail('Declare one player per world.');player=loc;}
    else {if(props.length>=256)fail('World exceeds 256 props.');let size=.35;if(source[p]===','){p++;size=number(.01,10);}props.push({kind:id,...loc,size});}
    expect(']');
  }
  if(!rooms.size)room('room0');
  player??={room:rooms.keys().next().value!,position:[.5,.5,.85]};
  return {world:{rooms:[...rooms.values()],props,player},to:p};
}
