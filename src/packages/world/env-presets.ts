// SPDX-License-Identifier: 0BSD
// env[] environments: each preset is light (sky colour + a view[] offset) and a soundscape written
// in syNo. The soundscape is an ordinary named expression: a score that defines the same name
// (sunset=(...)) replaces the built-in one. Each built-in is an 8 s group that env[] repeats
// through its segment, so random choices (?) differ from one repetition to the next.
import type {ViewState} from './view-fx';
import type {World} from './model';

/** sun: elevation and azimuth in degrees (azimuth 0 = +Z, 90 = +X, 180 = −Z: behind the room as the
    default views see it, so the light comes toward the audience), colour 0–255, rays and halo 0–1.
    fog: exponential density per metre toward the sky colour. glow: halo around each figure (0–1). */
export interface EnvSun {el:number;az:number;color:[number,number,number];rays:number;halo:number}
export interface EnvLight {sky:[number,number,number];v:number;x:number;s:number;c:number;k:number;sun:EnvSun;fog:number;glow:number}
export interface EnvPreset {light:EnvLight;sound:string;note:string}

export const ENV_PRESETS={
 sunrise:{note:'cold air warming, the first birds',
  light:{sky:[44,36,52],v:.85,x:1,s:1.1,c:-12,k:.35,sun:{el:6,az:150,color:[255,170,140],rays:.9,halo:.8},fog:.05,glow:.2},
  sound:"(n1v0>.03>0'8.4fh700d.5r9p-.4>.4 1.2s2637^3400'.07v.11e0r6p-.6 1.4s2794^3520'.05v.08e0r6p-.6 4.1s3136^2637'.09v.09e0r7p.5 6.3s3520^4186'.06v.07e0r6p.2?8[~])"},
 sunshine:{note:'open day: birds, bright air, distant insects',
  light:{sky:[38,64,78],v:1.15,x:1.05,s:1.15,c:0,k:0,sun:{el:40,az:175,color:[255,240,210],rays:.55,halo:.5},fog:.015,glow:0},
  sound:"(n1v.035'8.4fh2600d.4r9 n1v.012'8.4fh6000d.3r9p.6 .3s3136^3729'.06v.12e0r6p-.3 .45s3729^3136'.05v.1e0r6p-.3 1.9s2794^3520'.07v.1e0r6p.6 3s4186^3520'.04v.08e0r6 3.1s4186^3520'.04v.07e0r6 4.6s2637^3136'.08v.1e0r7p-.7?7[~] 5.8s3520^4699'.05v.09e0r6p.4 7s3136^2794'.07v.08e0r6p.1?8[~])"},
 sunset:{note:'warm wind in gusts, few birds, a low hum',
  light:{sky:[74,40,28],v:.9,x:1.05,s:1.3,c:-15,k:.55,sun:{el:4,az:210,color:[255,140,70],rays:1,halo:1},fog:.04,glow:.3},
  sound:"(n2v0>.06>0'8.4fb500>1400>600,3d.6r9p-.6>.6 s55v.03'8.4e0r8f[o u] 2.2s2349^2093'.12v.07e0r8p-.5 5.5s2093^1760'.14v.06e0r8p.5?8[~])"},
 night:{note:'crickets, a far owl, stillness',
  light:{sky:[5,7,13],v:.55,x:1.1,s:.8,c:190,k:.3,sun:{el:28,az:190,color:[150,180,255],rays:.25,halo:.6},fog:.07,glow:.8},
  sound:"(n1v.018'8.4f2d.6r9 (0s4400'.018v.05e0p-.7 .06s4400'.018v.05e0p-.7 .12s4400'.018v.05e0p-.7 1.1s4650'.018v.04e0p.6 1.16s4650'.018v.04e0p.6 1.22s4650'.018v.04e0p.6)4 3.5s392^349'.5v.06e0r9p.2 4.2s392^349'.6v.05e0r9p.2?7[~])"},
} satisfies Record<string,EnvPreset>;
export type EnvName=keyof typeof ENV_PRESETS;
export const ENV_ALIASES:Record<string,EnvName>={dawn:'sunrise',day:'sunshine',dusk:'sunset',sunrise:'sunrise',sunshine:'sunshine',sunset:'sunset',night:'night'};
export interface EnvSegment {preset:EnvName;at:number;seconds:number}

const mix=(a:number,b:number,u:number)=>a+(b-a)*u;
/** Light at score time: segments run once in order and the last holds; each crossfades in
    from the previous over min(5 s, half its length). */
export function envLight(world:World,time:number):EnvLight|undefined{
 const segments=world.env;if(!segments?.length)return undefined;
 const t=Math.max(0,time);let index=segments.findIndex(s=>t<s.at+s.seconds);if(index<0)index=segments.length-1;
 const current=ENV_PRESETS[segments[index].preset].light;if(index===0)return current;
 const fade=Math.min(5,segments[index].seconds/2),u=fade>0?Math.min(1,(t-segments[index].at)/fade):1;
 if(u>=1)return current;const previous=ENV_PRESETS[segments[index-1].preset].light,e=u*u*(3-2*u);
 const rgb=(a:[number,number,number],b:[number,number,number])=>[0,1,2].map(i=>mix(a[i],b[i],e)) as [number,number,number];
 const turn=((current.sun.az-previous.sun.az+540)%360)-180;
 return {sky:rgb(previous.sky,current.sky),v:mix(previous.v,current.v,e),x:mix(previous.x,current.x,e),
  s:mix(previous.s,current.s,e),c:mix(previous.c,current.c,e),k:mix(previous.k,current.k,e),fog:mix(previous.fog,current.fog,e),glow:mix(previous.glow,current.glow,e),
  sun:{el:mix(previous.sun.el,current.sun.el,e),az:previous.sun.az+turn*e,color:rgb(previous.sun.color,current.sun.color),rays:mix(previous.sun.rays,current.sun.rays,e),halo:mix(previous.sun.halo,current.sun.halo,e)}};
}
/** env[] multiplies light, contrast and saturation, adds hue, and stacks colorize on view[]. */
export function withEnv(state:ViewState,light?:EnvLight):ViewState{
 if(!light)return state;
 return {...state,v:state.v*light.v,x:state.x*light.x,s:state.s*light.s,c:state.c+light.c,k:1-(1-state.k)*(1-light.k)};
}
export const skyColour=(light:EnvLight)=>`rgb(${light.sky.map(v=>Math.round(v)).join(',')})`;

/** Unit vector toward the sun (or moon) in world coordinates, +Y up. */
export function sunDirection(sun:EnvSun):[number,number,number]{
 const el=sun.el*Math.PI/180,az=sun.az*Math.PI/180;return [Math.cos(el)*Math.sin(az),Math.sin(el),Math.cos(el)*Math.cos(az)];
}
