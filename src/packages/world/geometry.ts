// SPDX-License-Identifier: 0BSD
import type {World,Vec3} from './model';
export function worldPoint(world:World,roomId:string,position:Vec3):Vec3{
 const origin=world.rooms.find(r=>r.id===roomId)?.origin??[0,0,0];return position.map((v,i)=>v+origin[i]) as Vec3;
}
export function connectedRooms(world:World,roomId:string):Set<string>{
 const ids=new Set([roomId]);let changed=true;
 while(changed){changed=false;for(const p of world.passages??[])if(ids.has(p.from)||ids.has(p.to)){const size=ids.size;ids.add(p.from);ids.add(p.to);if(ids.size!==size)changed=true;}}
 return ids;
}
export function roomAt(world:World,position:Vec3,current:string){
 const connected=connectedRooms(world,current);
 return world.rooms.find(room=>connected.has(room.id)&&position.every((v,i)=>v>=(room.origin?.[i]??0)&&v<=(room.origin?.[i]??0)+room.size[i]))?.id??current;
}
