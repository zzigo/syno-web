// SPDX-License-Identifier: 0BSD
// env[] environments: each preset is light (sky colour + a view[] offset) and a soundscape written
// in syNo. The soundscape is an ordinary named expression: a score that defines the same name
// (sunset=(...)) replaces the built-in one. Each built-in is an 8 s group that env[] repeats
// through its segment. Pitches, pans, silences and cricket counts are drawn (s?[a:b], p?, ~?N,
// (…)?[a:b]) and renew every loop, so no two passes of a morning are the same.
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
  sound:"(3n1'2v.02e9399fh900r3p?~?6 1.2s?[2300:3000]>?[2600:3600]'.07v.11e0193r3p?~?3 1.4s?[2500:3200]>?[2800:3800]'.05v.08e0193r3p?~?4 2.6s?[2700:3300]>?[3000:3900]'.08v.08e0193r3p?~?5 4.1s?[2900:3500]>?[3200:4100]'.09v.09e0193r3p?~?3 5.3s?[3000:3800]>?[3300:4400]'.06v.07e0193r3p?~?6 6.3s?[3200:4100]>?[3500:4700]'.06v.07e0193r3p?~?7 7.3s?[2200:2900]>?[2500:3500]'.1v.06e0193r3p?~?6)"},
 sunshine:{note:'open day: birds, bright air, distant insects',
  light:{sky:[38,64,78],v:1.15,x:1.05,s:1.15,c:0,k:0,sun:{el:40,az:175,color:[255,240,210],rays:.55,halo:.5},fog:.015,glow:0},
  sound:"(2n1'1.5v.015e9399fh2600r3p?~?6 0.3s?[2900:3600]>?[3200:4200]'.06v.12e0193r3p?~?2 0.45s?[3200:3900]>?[3500:4500]'.05v.1e0193r3p?~?3 1.9s?[2600:3400]>?[2900:4000]'.07v.1e0193r3p?~?3 3s?[3800:4400]>?[4100:5000]'.04v.08e0193r3p?~?2 3.1s?[3800:4400]>?[4100:5000]'.04v.07e0193r3p?~?4 4.6s?[2500:3100]>?[2800:3700]'.08v.1e0193r3p?~?6 5.8s?[3300:4500]>?[3600:5100]'.05v.09e0193r3p?~?3 6.6s?[2800:3600]>?[3100:4200]'.06v.08e0193r3p?~?5 7.2s?[3000:3300]>?[3300:3900]'.07v.08e0193r3p?~?7)"},
 sunset:{note:'warm wind in gusts, few birds, a low hum',
  light:{sky:[74,40,28],v:.9,x:1.05,s:1.3,c:-15,k:.55,sun:{el:4,az:210,color:[255,140,70],rays:1,halo:1},fog:.04,glow:.3},
  sound:"(1n2'3v.04e9399fb900,3r3p?~?5 2.2s?[2100:2500]>?[1800:2100]'.12v.07e0193r4p?~?4 5.5s?[1900:2200]>?[1600:1800]'.14v.06e0193r4p?~?6 6.8s?[1700:2000]'.2v.04e0193r4p?~?7)"},
 night:{note:'crickets, a far owl, stillness',
  light:{sky:[5,7,13],v:.55,x:1.1,s:.8,c:190,k:.3,sun:{el:28,az:190,color:[150,180,255],rays:.25,halo:.6},fog:.07,glow:.8},
  sound:"((0s?[4200:4800]'.018v.05e0193p? .06s?[4200:4800]'.018v.05e0193p? .12s?[4200:4800]'.018v.05e0193p?)?[3:6] 1.3(0s?[4200:4800]'.018v.04e0193p? .06s?[4200:4800]'.018v.04e0193p? .12s?[4200:4800]'.018v.04e0193p?)?[2:5] 3.5s?[360:400]>?[320:350]'.5v.06e0193r5p?~?5 4.2s?[360:400]>?[320:350]'.6v.05e0193r5p?~?6)"},
} satisfies Record<string,EnvPreset>;
export type EnvName=keyof typeof ENV_PRESETS;
export const ENV_ALIASES:Record<string,EnvName>={dawn:'sunrise',day:'sunshine',dusk:'sunset',sunrise:'sunrise',sunshine:'sunshine',sunset:'sunset',night:'night'};
export interface EnvSegment {preset:EnvName;at:number;seconds:number;day?:[number,number]}

const mix=(a:number,b:number,u:number)=>a+(b-a)*u;
/** Light at score time: segments run once in order and the last holds; each crossfades in
    from the previous over min(5 s, half its length). */
export function envLight(world:World,time:number):EnvLight|undefined{
 const segments=world.env;if(!segments?.length)return undefined;
 const t=Math.max(0,time);let index=segments.findIndex(s=>t<s.at+s.seconds);if(index<0)index=segments.length-1;
 const day=segments[index].day;if(day){const u=Math.min(1,Math.max(0,(t-segments[index].at)/segments[index].seconds));return dayLight(day[0]+(day[1]-day[0])*u);}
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

// ---------------------------------------------------------------- one continuous day
/** Fraction of a day (0 = midnight before dawn, wraps at 1) → the preset whose sound it takes. */
export function dayPresetAt(u:number):EnvName{const f=((u%1)+1)%1;return f<.06||f>=.8?'night':f<.2?'sunrise':f<.56?'sunshine':'sunset';}
const DAY_KEYS:[number,EnvName][]=[[0,'night'],[.08,'sunrise'],[.24,'sunshine'],[.5,'sunshine'],[.64,'sunset'],[.78,'night'],[1,'night']];
/** The light of a continuous day: colours, fog and glow blend between the presets; the sun rises in
    the east behind the room, crosses and sets in the west; at night the moon. */
export function dayLight(u:number):EnvLight{
 const f=((u%1)+1)%1;let k=0;while(k<DAY_KEYS.length-2&&f>=DAY_KEYS[k+1][0])k++;
 const [u0,a]=DAY_KEYS[k],[u1,b]=DAY_KEYS[k+1],x=u1>u0?(f-u0)/(u1-u0):0,e=x*x*(3-2*x),A=ENV_PRESETS[a].light,B=ENV_PRESETS[b].light;
 const rgb=(p:[number,number,number],q:[number,number,number])=>[0,1,2].map(i=>mix(p[i],q[i],e)) as [number,number,number];
 // Daylight weight: the moon hands over to the sun around dawn (.03–.09) and back at dusk (.69–.75).
 const ramp=(v:number)=>{const c=Math.min(1,Math.max(0,v));return c*c*(3-2*c);},w=ramp((f-.03)/.06)*ramp((.75-f)/.06);
 const arc=Math.min(1,Math.max(0,(f-.06)/.66)),moon=ENV_PRESETS.night.light.sun,moonAz=180+20*Math.sin(f*Math.PI*2);
 const sunEl=Math.max(2,62*Math.sin(Math.PI*arc)),sunAz=120+120*arc,sunColor=rgb(A.sun.color,B.sun.color);
 const sun={el:mix(moon.el,sunEl,w),az:mix(moonAz,sunAz,w),color:[0,1,2].map(i=>mix(moon.color[i],sunColor[i],w)) as [number,number,number],
  rays:mix(moon.rays,mix(A.sun.rays,B.sun.rays,e),w),halo:mix(moon.halo,mix(A.sun.halo,B.sun.halo,e),w)};
 return {sky:rgb(A.sky,B.sky),v:mix(A.v,B.v,e),x:mix(A.x,B.x,e),s:mix(A.s,B.s,e),c:mix(A.c,B.c,e),k:mix(A.k,B.k,e),fog:mix(A.fog,B.fog,e),glow:mix(A.glow,B.glow,e),sun};
}
