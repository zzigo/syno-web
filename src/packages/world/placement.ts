// SPDX-License-Identifier: 0BSD
import type {World,Vec3} from './model';
import type {AssetMetadata} from './asset-format';
import {worldPoint} from './geometry';
const observers=new Map<string,{room:string;position:Vec3;yaw:number}>();
export function rememberWorldView(id:string,value:{room:string;position:Vec3;yaw:number}){observers.set(id,{...value,position:[...value.position]});}
export function assetPlacement(world:World,metadata:AssetMetadata,documentId:string){
 const saved=observers.get(documentId),room=world.rooms.find(r=>r.id===(saved?.room??world.player.room))??world.rooms[0],origin=room.origin??[0,0,0];
 const observer=saved??{...world.player,position:worldPoint(world,world.player.room,world.player.position),yaw:0};
 const dimensions=metadata.bounds.max.map((v,i)=>v-metadata.bounds.min[i]),max=Math.max(...dimensions),margin=Math.min(.1,...room.size.map(v=>v*.05));
 const size=Math.min(1,...dimensions.map((v,i)=>v>1e-8?(room.size[i]-2*margin)*max/v:Infinity));
 const half=dimensions.map(v=>v/max*size/2),distance=Math.min(1.5,room.size[2]*.4),candidate=[observer.position[0]-origin[0]+Math.sin(observer.yaw)*distance,room.size[1]/2,observer.position[2]-origin[2]-Math.cos(observer.yaw)*distance];
 const position=candidate.map((v,i)=>Math.max(margin+half[i],Math.min(room.size[i]-margin-half[i],v))) as Vec3;
 return {room:room.id,position,size};
}
