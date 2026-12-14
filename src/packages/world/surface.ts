// SPDX-License-Identifier: 0BSD
import type {Ramp} from '../../core/types';
import type {World} from './model';
/** UV coordinates are repeats; spin is degrees around the object's local vertical axis. */
export interface SurfaceTexture {source:'v'|'h'|'q';repeat:[number,number];offset:[Ramp,Ramp]}
export interface HelixSpec {turns:number;height:number;width:number}
export interface TunnelSpec {length:number;segments:number;resolution:number;amplitude:number;period:number;bend:number;curve:number}
export const HELIX_DEFAULTS:HelixSpec={turns:6,height:10,width:.4};
export const HELIX_LIMITS={turns:[.125,32],height:[.01,10000],width:[.001,1000]} as const;
export const TUNNEL_DEFAULTS:TunnelSpec={length:50,segments:100,resolution:50,amplitude:1.5,period:10,bend:.1,curve:.1};
export const TUNNEL_LIMITS={length:[.1,10000],segments:[4,2048],resolution:[8,128],amplitude:[0,1000],period:[.01,10000],bend:[0,1],curve:[0,10]} as const;
export function validateDomeWorld(world:World,hasNative:boolean,hasHydra=false){
 if(!world.dome)throw Error('WORLD dome output needs dome[roomN[x,y,z]].');
 if(world.rooms.length!==1||world.passages?.length||world.camera||world.env||world.view||world.credits||world.opening||world.showSpeakers||world.hearing)throw Error('Dome scenes currently use one room, a dome[] camera and cube/sphere/helix/tunnel surfaces. Other scene direction, environments and view effects are not yet part of this master.');
 if(world.props.some(p=>!['cube','sphere','helix','tunnel'].includes(p.kind)||p.move||p.sound||p.parts?.length||p.listen?.length))throw Error('Dome surfaces support cube, sphere, helix and tunnel with spin[] and texture[v/h/q]. Keep audio in the independent score master.');
 if((world.environment?.source==='v'||world.props.some(p=>p.texture?.source==='v'))&&!hasNative)throw Error('texture[v] needs native v[] material in the same score.');
 if((world.environment?.source==='h'||world.props.some(p=>p.texture?.source==='h'))&&!hasHydra)throw Error('texture[h] needs h[] material in the same score.');
}
/** Authored path times participate in the finite score clock; UV value edits remain visual. */
export function domeWorldDuration(world:World){return world.dome?Math.max(0,world.dome.follow?.progress.duration??0,...world.props.flatMap(p=>[p.spin?.duration??0,p.metallic?.duration??0,p.roughness?.duration??0,...(p.texture?.offset.map(r=>r.duration)??[])])):0;}
