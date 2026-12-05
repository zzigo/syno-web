// SPDX-License-Identifier: 0BSD
// The camera as an instrument. In WORLD the camera is already the ear (proximity, DBAP); here it
// also plays: its movement and its relation to what it films become control signals for sounds.
//
//   v@cam.speed[.5>6]   a parameter (v f p g d, or the pitch after a frequency) follows a camera
//                       signal, normalised 0…1, mapped onto the range lo>hi in that parameter's units
//   @cam.…              the camera on screen: the director's shot, or yours when you take it (C)
//                       and move with WASD / drag — performed, live, like a microphone
//   @shot.…             the camera the score writes in cam[], even while you fly freely —
//                       composed, deterministic, the same at every playback
// Entities can declare the same mappings for themselves: listen[f@cam.near[2>8], g@cam.facing[.6>1.08]].
export const CAM_SIGNALS={
 speed:'translation speed: still 0, walking ≈ .33, Shift ≈ 1',
 turn:'turning speed (yaw and pitch), 0–3 rad/s → 0…1',
 yaw:'heading: 0 facing into the room (−Z), 1 facing back (+Z), continuous',
 pitch:'looking down 0 … level .5 … up 1',
 x:'position across the current room, 0…1',
 y:'height in the current room, 0…1',
 z:'depth in the current room, 0…1 (1 = the front, where you enter)',
 near:'nearness: for a sound on an entity, to that entity; elsewhere, to the nearest sounding entity (1 at it, 0 at the hearing range)',
 facing:'how squarely the camera looks at the entity (or the nearest one): 0 away … 1 dead on',
 cut:'a shot change: jumps to 1 and decays over 0.4 s (directed cameras)',
 ground:'height of the ground (terrain[], voxel[] cells) under the camera, 0…1 of the room',
 slope:'steepness of the ground under the camera: flat 0 … 45° and steeper 1',
 above:'the camera above the ground: 0 on it … 1 at 10 m and higher',
} as const;
/** @name.signal: any named entity is a source too. Its flight is written (move[], path[]), so these
 *  are deterministic: computed by the engine itself, live and offline, WORLD open or not. */
export const ENTITY_SIGNALS={
 speed:'how fast it moves: still 0, 1 m/s ≈ .33, fast ≈ 1',
 x:'position across its room, 0…1',
 y:'height in its room, 0…1',
 z:'depth in its room, 0…1',
 hit:'an impact on a wall (move[]): jumps with the impact speed, decays over .25 s',
} as const;
export type EntitySignal=keyof typeof ENTITY_SIGNALS;
export type CamSignal=keyof typeof CAM_SIGNALS|EntitySignal;
/** 'cam', 'shot', or the name[] of an entity. */
export type CamSource=string;
export const isEntitySource=(source:string)=>source!=='cam'&&source!=='shot';
/** v (level, 0–9) · f (lowpass, 0–9) · p (pan, −1…1) · pitch (cents, after the frequency) · g d on feedback circuits. */
export type CamTarget='v'|'f'|'p'|'pitch'|'g'|'d';
export interface CamMod {target:CamTarget;source:CamSource;signal:CamSignal;lo:number;hi:number;from?:number;to?:number}
const LIMITS:Record<CamTarget,[number,number]>={v:[0,9],f:[0,9],p:[-1,1],pitch:[-4800,4800],g:[0,1.5],d:[.001,9]};
/** Reads "@cam.speed[lo>hi]" at position at (pointing at the "@"). Returns the mod and the length read. */
export function readCamMod(text:string,at:number,target:CamTarget):{mod:CamMod;length:number}|{error:string}|undefined{
 const m=text.slice(at).match(/^@([A-Za-z_][A-Za-z0-9_]*)\.([a-z]+)\[\s*(-?\d*\.?\d+)\s*>\s*(-?\d*\.?\d+)\s*\]/);
 if(!m){if(/^@(cam|shot)\./.test(text.slice(at)))return {error:`Write ${target==='pitch'?'s220':target}@cam.speed[lo>hi]: a signal (${Object.keys(CAM_SIGNALS).join(', ')}) and a range.`};return undefined;}
 const entity=isEntitySource(m[1]);
 if(entity&&!(m[2] in ENTITY_SIGNALS))return {error:`An entity offers ${Object.keys(ENTITY_SIGNALS).join(', ')}: @${m[1]}.speed[lo>hi].`};
 if(!entity&&!(m[2] in CAM_SIGNALS))return {error:`Unknown camera signal ${m[2]}. Use ${Object.keys(CAM_SIGNALS).join(', ')}.`};
 const lo=Number(m[3]),hi=Number(m[4]),[min,max]=LIMITS[target];
 if(![lo,hi].every(v=>v>=min&&v<=max))return {error:`${target==='pitch'?'Pitch (cents)':target} range must be ${min}–${max}.`};
 return {mod:{target,source:m[1],signal:m[2] as CamSignal,lo,hi,from:at,to:at+m[0].length},length:m[0].length};
}
/** Key of the live signal a mod reads: per entity for near and facing when the sound sits on one. */
export function camKey(mod:Pick<CamMod,'source'|'signal'>,prop?:number){return `${mod.source}.${mod.signal}${(mod.signal==='near'||mod.signal==='facing')&&prop!==undefined?':'+prop:''}`;}
