import {HELIX_DEFAULTS,HELIX_LIMITS,TUNNEL_DEFAULTS,TUNNEL_LIMITS,type HelixSpec,type TunnelSpec,type SurfaceTexture} from './surface';
import type {Ramp} from '../../core/types';
// SPDX-License-Identifier: 0BSD
// Spatial score data, independent of rendering and audio.
import {ENV_ALIASES,dayPresetAt} from './env-presets';
import {KLEE_DEFAULTS,KLEE_RAMPS} from './klee';
import {readCamMod} from '../../core/cam-signals';
const KLEE_LIMITS={planes:[1,24],turns:[1,6],twist:[-180,180],tilt:[-60,60],grow:[-.9,4],stretch:[-.9,4],gap:[0,20],coil:[0,1],noise:[0,5],smooth:[0,1],height:[0,100],thick:[0,2],speed:[0,50],draw:[0,1]} as const;
import {generateRooms} from './procedural';
export type Vec3 = [number, number, number];
export interface Room { id: string; size: Vec3; origin?:Vec3 }
export interface SoundBinding {name:string;from:number;to:number}
export interface SimsConfig {seed?:number;generations:number;population:number}
/** One step of an embedded-clip program: clip by name or index, optional duration in seconds. */
export interface ClipStep {clip:string|number;seconds?:number;rate?:number}
/** clip[a'4 b*2'8 c*0'3,rate,fade]: steps loop on the score clock; *n scales one step (0 holds its first pose), rate all steps; fade crossfades steps (s). */
export interface ClipMotion {steps:ClipStep[];rate:number;fade:number}
export const MAX_CLIP_STEPS=32;
export const SHOT_KINDS={wide:2,close:1,zoom:2,track:2,orbit:2,low:1,side:1,top:1,follow:2} as const;
export type ShotKind=keyof typeof SHOT_KINDS;
/** One camera shot: kind[target,args…]'seconds. Target = entity name[] or room id. */
export interface Shot {kind:ShotKind;target:string;args:number[];seconds:number}
export const MAX_SHOTS=128;
/** path[roomN[x,y,z]'s …]: each waypoint then the seconds spent walking to the next; the last walks back to the first. */
export interface PathPoint {room:string;position:Vec3;seconds:number}
export const MAX_PATH_POINTS=64;
/** view[90v1>0'8 …]: image processes on the whole WORLD frame. onset (s) · letter · value or a>b · 'seconds. */
export const VIEW_CONTROLS={v:[0,4,1],f:[0,40,0],x:[0,4,1],s:[0,4,1],c:[-360,360,0],i:[0,1,0],h:[0,30,0],k:[0,1,0],d:[0,1,0]} as const;
export type ViewControl=keyof typeof VIEW_CONTROLS;
export interface ViewSegment {control:ViewControl;at:number;from:number;to:number;seconds:number}
export const MAX_VIEW_SEGMENTS=128;
/** credits[scroll'1,1.4 / static'1,3 — lines: role, name · a title · caption, logo-<a, b>]; blank line = new screen.
 *  credits[title'.5,2.5 …]: a title plate at the opening — static screens from .5 s, 2.5 s each, over black. */
export interface CreditLine {title?:string;role?:string;name?:string;logos?:string[]}
export interface Credits {opening?:boolean;mode:'scroll'|'static';pause:number;rate:number;pages:CreditLine[][];start?:number;duration:number}
export const MAX_CREDIT_LINES=64;
export function parseCredits(body:string,fail:(message:string)=>never):Credits{
  const lines=body.replace(/\r/g,'').split('\n');let head=lines.shift()!.trim();
  const opening=/^title\b/.test(head),mode=/^scroll\b/.test(head)?'scroll':'static';head=head.replace(/^(scroll|static|title)\b/,'').trim();
  let pause=1,rate=mode==='scroll'?1.4:3;
  const timing=head.match(/^(?:'((?:\d+(?:\.\d*)?|\.\d+)))?(?:,((?:\d+(?:\.\d*)?|\.\d+)))?/);
  if(timing?.[1]!==undefined)pause=Number(timing[1]);if(timing?.[2]!==undefined)rate=Number(timing[2]);
  const rest=head.slice(timing?.[0].length??0).trim();if(rest)lines.unshift(rest);
  if(pause>600||rate<.2||rate>60)fail("credits['pause,rate]: pause ≤ 600 s, rate 0.2–60 s.");
  const pages:CreditLine[][]=[[]];let count=0;
  for(const raw of lines){
    const line=raw.trim();if(line.startsWith('#'))continue;
    if(!line){if(pages.at(-1)!.length)pages.push([]);continue;}
    if(++count>MAX_CREDIT_LINES)fail('credits[] accepts at most '+MAX_CREDIT_LINES+' lines.');if(line.length>160)fail('A credits line is at most 160 characters.');
    const logo=line.match(/^(.*?)(?:,\s*)?logo-<([^>]*)>\s*$/);
    if(logo){const logos=logo[2].split(/[\s,]+/).filter(Boolean);if(!logos.length||logos.some(n=>!/^[a-z0-9][a-z0-9_-]*$/i.test(n)))fail('logo-<name, name> takes logo names such as nmh, untref.');pages.at(-1)!.push({...(logo[1].trim()?{role:logo[1].trim()}:{}),logos:logos.map(n=>n.toLowerCase())});continue;}
    const comma=line.indexOf(',');
    pages.at(-1)!.push(comma<0?{title:line}:{role:line.slice(0,comma).trim(),name:line.slice(comma+1).trim()});
  }
  if(!pages.at(-1)!.length)pages.pop();if(!pages.length)fail('credits[] needs at least one line.');
  const total=pages.reduce((sum,page)=>sum+page.length,0);
  if(opening)return {opening,mode,pause,rate,pages,start:pause,duration:pages.length*rate};
  return {mode,pause,rate,pages,duration:mode==='scroll'?(total+pages.length-1+6)*rate:pages.length*rate};
}
export interface Prop { terrain?: import('./terrain').TerrainSpec; voxel?: import('./voxel').VoxelSpec; move?: import('./motion').MoveSpec; foley?: {material:string;level:number;from:number;to:number}; listen?: import('../../core/cam-signals').CamMod[]; texture?:SurfaceTexture;spin?:Ramp;metallic?:Ramp;roughness?:Ramp;tint?:Vec3;helix?:HelixSpec;tunnel?:TunnelSpec;kind: 'tunnel'|'helix'|'cube'|'sphere'|'asset'|'sims'|'chimera'|'klee'|'terrain'|'voxel'; klee?: import('./klee').KleeSpec; face?: import('./face').FaceTimeline; asset?:string; name?:string; clip?:number; motion?:ClipMotion; path?:PathPoint[]; sims?:SimsConfig; room: string; position: Vec3; size: number; parts?:{index:number;sound:SoundBinding}[]; sound?:SoundBinding }
export interface Player { room: string; position: Vec3 }
export interface Passage {from:string;to:string;width:number;height:number}
import {CREDITS_ENABLED} from '../../core/build-flags';
import {MOVE_DEFAULTS,MOVE_LIMITS} from './motion';
import {TERRAIN_MATERIALS} from './terrain';
import {VOXEL_MATERIALS} from './voxel';

export interface World { environment?:{source:'v'|'h';intensity:number};dome?:(Player&{follow?:{target:string;progress:Ramp}});opening?:Credits; rooms: Room[]; props: Prop[]; player: Player; passages?:Passage[]; showSpeakers?:boolean; hearing?:{range:number;reference:number}; camera?:{shots:Shot[]}; view?:ViewSegment[]; env?:import('./env-presets').EnvSegment[]; credits?:Credits; generation?:{word:string;iterations:number} }
export class WorldError extends Error {
  constructor(public from:number, public to:number, message:string){super(message);}
}
export const ROOM_SIZE:Vec3=[3,3,3];
export const MAX_WORLD_METRES=1e9;
export const WORLD_EXAMPLE="x[room0 cube[room0[.8,1.5,1]] sphere[room0[1.9,1.5,1],.5] player[room0[1.5,1.5,2.55]]]";
/** Parse a single x[...] statement at its absolute source offset. */
import {parseFace} from './face';

export function parseWorld(source:string, from=0):{world:World;to:number}{
  let p=from;
  const rooms=new Map<string,Room>(), declared=new Set<string>(), props:Prop[]=[];
  let dome:World['dome'],environment:World['environment'];
  let player:Player|undefined,hearing:World['hearing'],generation:World['generation'];
  let showSpeakers=false;const passages:Passage[]=[];let camera:World['camera'];let view:World['view'];let env:World['env'];let credits:World['credits'];let opening:World['opening'];const shotTargets:{target:string;from:number;to:number}[]=[];
  const defaults:{room:string;position:Vec3;spawn:boolean}[]=[];
  const defaultPosition=(room:string,spawn=false):Vec3=>{const position:Vec3=[0,0,0];defaults.push({room,position,spawn});return position;};
  const fail=(message:string):never=>{throw new WorldError(p,Math.min(source.length,p+1),message);};
  const skip=()=>{while(p<source.length){if(/\s/.test(source[p]))p++;else if(source[p]==='#'){while(p<source.length&&source[p]!=='\n')p++;}else break;}};
  const expect=(s:string)=>{skip();if(!source.startsWith(s,p))fail("Expected '"+s+"' in x[] world.");p+=s.length;};
  const name=()=>{skip();const v=source.slice(p).match(/^[A-Za-z_][A-Za-z0-9_]*/)?.[0];if(!v)return fail('Expected a world identifier.');p+=v.length;return v;};
  const number=(min:number,max:number)=>{skip();const token=source.slice(p).match(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/)?.[0];if(!token)return fail('Expected a number.');const v=Number(token);if(!Number.isFinite(v)||v<min||v>max)return fail('World value must be '+min+'–'+max+'.');p+=token.length;return v;};
  const surfacePath=(min:number,max:number):Ramp=>{
    const values=[number(min,max)];while(source[p]==='>'){p++;values.push(number(min,max));if(values.length>16)fail('Surface paths accept at most sixteen values.');}
    let duration=values.length>1?10:0;if(source[p]==="'"){p++;duration=number(.001,86400);}
    return {start:values[0],end:values.at(-1)!,duration,...(values.length>1?{points:values.map((value,i)=>({time:duration*i/(values.length-1),value}))}:{})};
  };
  const triple=(min:number,max:number):Vec3=>{expect('[');const x=number(min,max);expect(',');const y=number(min,max);expect(',');const z=number(min,max);expect(']');return [x,y,z];};
  const room=(id:string)=>{if(!/^room[0-9]+$/.test(id))fail('Expected room followed by digits, e.g. room0.');if(!rooms.has(id)){if(rooms.size>=32)fail('World exceeds 32 rooms.');rooms.set(id,{id,size:[...ROOM_SIZE]});}return rooms.get(id)!;};
  const location=():Player=>{const id=name();room(id);skip();return {room:id,position:source[p]==='['?triple(-MAX_WORLD_METRES,MAX_WORLD_METRES):defaultPosition(id)};};
  // terrain[room0,cerros,base[2],crush[1,.5],island[.6],material[stone],name[n]]
  // voxel[room0,.5,seq[phrase,.25],terrain[cerros],L[…],life[B5-7/S5-8,.3'2],box[…],material[wood],scale[0 2 4 7 9],root[110],scan[x'8],name[n]]
  const groundEntity=(kind:'terrain'|'voxel'):Prop=>{
    const from=p;expect('[');const roomId=name();const r=room(roomId);skip();
    const centre=():Vec3=>[r.size[0]/2,0,r.size[2]/2];
    let entityName:string|undefined,sound:SoundBinding|undefined;
    const seen=new Set<string>(),once=(k:string)=>{if(seen.has(k))fail('Duplicate '+kind+' component: '+k);seen.add(k);};
    const bracket=()=>{expect('[');const start=p;let depth=1;while(p<source.length&&depth){if(source[p]==='[')depth++;else if(source[p]===']')depth--;if(depth)p++;}if(depth)fail('Close the bracket with ].');const body=source.slice(start,p);p++;return body;};
    const scale=(text:string)=>{const v=text.trim().split(/[\s,]+/).map(Number);if(!v.length||v.some(x=>!Number.isFinite(x)||x<0||x>=12))fail('scale[] takes semitones 0–11, e.g. scale[0 2 4 7 9].');return v;};
    if(kind==='terrain'){
      expect(',');const expression=name();const spec:import('./terrain').TerrainSpec={expression,base:0,height:1,island:0,material:'stone',layers:[],from,to:from};
      skip();while(source[p]===','){p++;const optionFrom=p,option=name();once(option);
        if(option==='base'){expect('[');spec.base=number(-1e6,1e6);expect(']');}
        else if(option==='height'){expect('[');spec.height=number(0,1e4);expect(']');}
        else if(option==='crush'){expect('[');const c=number(.05,1e6);let st=c;skip();if(source[p]===','){p++;st=number(.01,1e6);}expect(']');spec.crush=[c,st];}
        else if(option==='island'){expect('[');spec.island=number(0,1);expect(']');}
        else if(option==='material'){expect('[');spec.material=name();expect(']');if(!TERRAIN_MATERIALS.includes(spec.material))fail('material[] takes '+TERRAIN_MATERIALS.join(', ')+'.');}
        else if(option==='name'){expect('[');entityName=name();expect(']');}
        else if(option==='sound'){expect('[');const n=name();expect(']');sound={name:n,from:optionFrom,to:p};}
        else fail('terrain[] takes base[], height[], crush[cell,step], island[], material[], name[], sound[].');skip();}
      expect(']');spec.to=p;
      return {kind,room:roomId,position:centre(),size:Math.max(r.size[0],r.size[2]),terrain:spec,...(entityName?{name:entityName}:{}),...(sound?{sound}:{})};
    }
    expect(',');const cell=number(.05,1e6);
    const spec:import('./voxel').VoxelSpec={cell,material:'stone',scale:[0,1,2,3,4,5,6,7,8,9,10,11],root:110,boxes:[],from,to:from};
    skip();while(source[p]===','){p++;const optionFrom=p,option=option_name();once(option);
      if(option==='seq'){expect('[');const n=name();let per=.25;skip();if(source[p]===','){p++;per=number(.01,60);}expect(']');spec.seq={name:n,per,cells:[]};}
      else if(option==='terrain'){expect('[');spec.terrain={name:name()};expect(']');}
      else if(option==='L'){const body=bracket(),m=body.match(/^\s*(\d+)\s*:\s*([^\s/]+)\s*\/\s*(-?[\d.]+)\s*(.*)$/s);if(!m)fail('L[] takes iterations:axiom/angle rules, e.g. L[4:F/25 F>F[+F][-F][&F]].');
        const rules:Record<string,string>={};for(const rule of m![4].trim().split(/\s+/).filter(Boolean)){const [a,b]=rule.split('>');if(!a||a.length!==1||b===undefined)fail('Write rules as F>F[+F]F.');rules[a]=b;}
        const iterations=Number(m![1]);if(iterations>8)fail('L[] in voxel[] takes at most 8 iterations.');spec.lsystem={iterations,axiom:m![2],angle:Number(m![3]),rules};}
      else if(option==='life'){const body=bracket(),m=body.match(/^\s*B([\d,-]*)\/S([\d,-]*)\s*(?:,\s*([\d.]+))?\s*(?:'\s*([\d.]+))?\s*$/);if(!m)fail("life[] takes a rule, a fill and a period, e.g. life[B5-7/S5-8,.3'2].");
        const counts=(text:string)=>{const set=new Set<number>();for(const part of text.split(',').filter(Boolean)){const [a,b]=part.split('-').map(Number);for(let k=a;k<=(b??a);k++)if(k>=0&&k<=26)set.add(k);}return set;};
        spec.life={born:counts(m![1]),survive:counts(m![2]),fill:m![3]?Math.min(1,Number(m![3])):0,period:m![4]?Math.max(.05,Number(m![4])):1};}
      else if(option==='box'){once('box'+spec.boxes.length);expect('[');const v=[number(0,4096)];for(let k=0;k<5;k++){expect(',');v.push(number(0,4096));}expect(']');spec.boxes.push(v as [number,number,number,number,number,number]);seen.delete('box');}
      else if(option==='material'){expect('[');spec.material=name();expect(']');if(!VOXEL_MATERIALS.includes(spec.material as never))fail('material[] takes '+VOXEL_MATERIALS.join(', ')+'.');}
      else if(option==='scale'){spec.scale=scale(bracket());}
      else if(option==='root'){expect('[');spec.root=number(8,8000);expect(']');}
      else if(option==='scan'){expect('[');const axis=name();if(!['x','y','z'].includes(axis))fail('scan[] takes an axis x, y or z and seconds, e.g. scan[x\'8].');expect("'");const seconds=number(.1,3600);expect(']');spec.scan={axis:'xyz'.indexOf(axis) as 0|1|2,seconds};}
      else if(option==='name'){expect('[');entityName=name();expect(']');}
      else if(option==='sound'){expect('[');const n=name();expect(']');sound={name:n,from:optionFrom,to:p};}
      else fail('voxel[] takes seq[], terrain[], L[], life[], box[], material[], scale[], root[], scan[], name[], sound[].');skip();}
    expect(']');spec.to=p;
    if(!spec.seq&&!spec.terrain&&!spec.lsystem&&!spec.life&&!spec.boxes.length)fail('voxel[] needs a source: seq[], terrain[], L[], life[] or box[].');
    if(spec.life&&!spec.life.fill&&!spec.seq&&!spec.terrain&&!spec.lsystem&&!spec.boxes.length)fail('life[] needs a fill (life[B5-7/S5-8,.3\'2]) or another source to grow from.');
    return {kind,room:roomId,position:[r.size[0]/2,r.size[1]/2,r.size[2]/2],size:Math.max(...r.size),voxel:spec,...(entityName?{name:entityName}:{}),...(sound?{sound}:{})};
  };
  const option_name=()=>{skip();const v=source.slice(p).match(/^(?:L|[a-z]+)/)?.[0];if(!v)return fail('Expected a voxel component.');p+=v.length;return v;};
  expect('x[');
  while(true){
    skip();if(source[p]===']'){p++;break;}if(p>=source.length)fail('Close x[] world with ].');
    const id=name();
    if(id==='environment'){if(environment)fail('Declare one environment[] resource per world.');expect('[');const sourceName=name();if(sourceName!=='v'&&sourceName!=='h')fail('environment[v/h] reads generated material.');let intensity=1;if(source[p]===','){p++;intensity=number(0,20);}expect(']');environment={source:sourceName as 'v'|'h',intensity};continue;}
    if(id==='spk'){if(showSpeakers)fail('Declare spk once inside x[].');showSpeakers=true;continue;}
    if(id==='hear'){
      if(hearing)fail('Declare hear[] once per world.');expect('[');const range=number(.02,MAX_WORLD_METRES);skip();let reference=Math.min(1,range/2);
      if(source[p]===','){p++;reference=number(.01,MAX_WORLD_METRES);}expect(']');
      if(reference>=range)fail('hear[range,reference] requires reference < range.');hearing={range,reference};continue;
    }
    if(id==='cam'){
      // cam[wide[fig]'4 close[fig,.5]'2 zoom[fig,6,1]'8]: a looping shot list on the score clock.
      if(camera)fail('Declare cam[] once per world.');expect('[');const shots:Shot[]=[];camera={shots};skip();
      while(source[p]!==']'){
        if(p>=source.length)fail('Close cam[] with ].');if(shots.length>=MAX_SHOTS)fail('cam[] accepts at most '+MAX_SHOTS+' shots.');
        const shotFrom=p,kind=name();if(!(kind in SHOT_KINDS))fail('Unknown shot '+kind+'. Use '+Object.keys(SHOT_KINDS).join(', ')+'.');
        expect('[');const target=name(),args:number[]=[];skip();
        while(source[p]===','){p++;if(args.length>=SHOT_KINDS[kind as ShotKind])fail(kind+'[] takes a target and at most '+SHOT_KINDS[kind as ShotKind]+' numbers.');args.push(number(-1e6,1e6));skip();}
        expect(']');let seconds=4;if(source[p]==="'"){p++;seconds=number(.05,1e6);}
        shots.push({kind:kind as ShotKind,target,args,seconds});shotTargets.push({target,from:shotFrom,to:p});skip();
      }
      p++;if(!shots.length)fail('cam[] needs at least one shot.');continue;
    }
    if(id==='credits'){
      expect('[');const start=p;
      let depth=1;while(p<source.length){if(source[p]==='[')depth++;else if(source[p]===']'&&--depth===0)break;p++;}if(p>=source.length)fail('Close credits[] with ].');
      const parsed=parseCredits(source.slice(start,p),fail);p++;
      if(parsed.opening){if(opening)fail('Declare one credits[title…] per world.');opening=parsed;}else{if(credits)fail('Declare credits[] once per world (and one credits[title…]).');credits=parsed;}
      continue;
    }
    if(id==='env'){
      // env[sunrise'10 sunshine'30 sunset'15 night'25]: environments in order on the score clock.
      if(env)fail('Declare env[] once per world.');expect('[');env=[];let at=0;skip();
      while(source[p]!==']'){
        if(p>=source.length)fail('Close env[] with ].');if(env.length>=64)fail('env[] accepts at most 64 segments.');
        const label=name();
        // daytime[from,to]'seconds: a stretch of one continuous day (0 = midnight before dawn … 1),
        // so a whole day can pass over an hour: the sun climbs and sets without jumps.
        if(label==='daytime'){expect('[');const from=number(0,1e6);expect(',');const to=number(0,1e6);expect(']');if(to<from)fail('daytime[from,to] needs to ≥ from.');
          let seconds=10;if(source[p]==="'"){p++;seconds=number(.5,1e6);}env.push({preset:dayPresetAt((from+to)/2),at,seconds,day:[from,to]});at+=seconds;skip();continue;}
        const preset=ENV_ALIASES[label];if(!preset)fail('Unknown environment '+label+'. Use sunrise, sunshine, sunset, night (or dawn, day, dusk), or daytime[from,to].');
        let seconds=10;if(source[p]==="'"){p++;seconds=number(.5,1e6);}
        env.push({preset,at,seconds});at+=seconds;skip();
      }
      p++;if(!env.length)fail('env[] needs at least one environment.');continue;
    }
    if(id==='view'){
      // view[v0>1'3 90v1>0'8 70h8'2 84f6>0'2]: fade, light, blur, contrast, saturation, hue, invert, strobe.
      if(view)fail('Declare view[] once per world.');expect('[');view=[];skip();
      while(source[p]!==']'){
        if(p>=source.length)fail('Close view[] with ].');if(view.length>=MAX_VIEW_SEGMENTS)fail('view[] accepts at most '+MAX_VIEW_SEGMENTS+' segments.');
        let at=0;if(/[\d.]/.test(source[p]??'')){at=number(0,1e6);}
        const control=source[p] as ViewControl;if(!(control in VIEW_CONTROLS))fail('view[] controls: v light, f blur, x contrast, s saturation, c hue, i invert, h strobe, k colorize, d disruption.');p++;
        const [min,max]=VIEW_CONTROLS[control];const from=number(min,max);let to=from;if(source[p]==='>'){p++;to=number(min,max);}
        let seconds=from===to?0:1;if(source[p]==="'"){p++;seconds=number(0,1e6);}
        view.push({control,at,from,to,seconds});skip();
      }
      p++;continue;
    }
    if(id==='place'){expect('[');const loc=location();expect(']');room(loc.room).origin=loc.position;continue;}
    if(id==='link'){
      expect('[');const from=name();room(from);expect(',');const to=name();room(to);let width=1;skip();if(source[p]===','){p++;width=number(.1,100);}expect(']');
      if(from===to)fail('A passage connects different rooms.');if(passages.length>=64)fail('World exceeds 64 passages.');
      if(!passages.some(link=>link.from===from&&link.to===to||link.from===to&&link.to===from))passages.push({from,to,width,height:2.5});continue;
    }
    if(id==='L'){
      if(rooms.size||generation)fail('Place one L[] before room, prop or player references.');expect('[');const start=p;let depth=1;
      while(p<source.length&&depth){if(source[p]==='#'){while(p<source.length&&source[p]!=='\n')p++;continue;}if(source[p]==='[')depth++;else if(source[p]===']')depth--;if(depth)p++;}
      if(depth)fail('Close L[] with ].');const spec=source.slice(start,p);p++;
      try{const generated=generateRooms(spec);for(const r of generated.rooms)rooms.set(r.id,r);passages.push(...generated.passages);generation=generated.generation;}
      catch(error){fail(error instanceof Error?error.message:String(error));}continue;
    }
    if(/^room[0-9]+$/.test(id)){
      const r=room(id);if(declared.has(id))fail('Duplicate room declaration: '+id);declared.add(id);skip();if(source[p]==='[')r.size=triple(.1,MAX_WORLD_METRES);continue;
    }
    if(id==='terrain'||id==='voxel'){
      if(props.length>=256)fail('World exceeds 256 props.');
      const ground=groundEntity(id);props.push(ground);continue;
    }
    if(!['cube','sphere','helix','tunnel','dome','player','asset','sims','chimera','klee'].includes(id))fail('Unknown world entity: '+id+'. Use roomN, cube, sphere, helix, dome, asset, sims, chimera, klee, terrain, voxel or player.');
    expect('[');let asset:string|undefined;
    if(id==='asset'){asset=name();expect(',');}
    const loc=location();skip();
    if(id==='dome'){if(dome)fail('Declare one dome[] camera per world.');dome={...loc};if(source[p]===','){p++;expect('follow');expect('[');const target=name();expect(',');const progress=surfacePath(0,1);expect(']');dome.follow={target,progress};}expect(']');continue;}
    if(id==='player'){if(player)fail('Declare one player per world.');player=loc;expect(']');continue;}
    if(props.length>=256)fail('World exceeds 256 props.');
    const parts:NonNullable<Prop['parts']>=[];
    const kind=id as Prop['kind'];let texture:SurfaceTexture|undefined,spin:Ramp|undefined,metallic:Ramp|undefined,roughness:Ramp|undefined,tint:Vec3|undefined;const tunnel:TunnelSpec|undefined=id==='tunnel'?{...TUNNEL_DEFAULTS}:undefined;const helix:HelixSpec|undefined=id==='helix'?{...HELIX_DEFAULTS}:undefined;let size=kind==='asset'||kind==='sims'?1:kind==='chimera'?.9:kind==='klee'?1.5:.35,sound:SoundBinding|undefined,entityName:string|undefined,clip:number|undefined,motion:ClipMotion|undefined,path:PathPoint[]|undefined;
    const sims:SimsConfig|undefined=kind==='sims'?{generations:4,population:8}:undefined;
    const klee:import('./klee').KleeSpec|undefined=kind==='klee'?{...KLEE_DEFAULTS}:undefined;
    let move:import('./motion').MoveSpec|undefined,foley:Prop['foley'];let face:import('./face').FaceTimeline|undefined;let listen:import('../../core/cam-signals').CamMod[]|undefined;
    if(source[p]===','){
      p++;skip();if(/[-+.\d]/.test(source[p]??'')){size=number(.01,MAX_WORLD_METRES);skip();if(source[p]===','){p++;skip();}else {props.push({kind,...loc,size,...(helix?{helix}:{}),...(tunnel?{tunnel}:{}),...(tint?{tint}:{}),...(texture?{texture}:{}),...(spin?{spin}:{}),...(metallic?{metallic}:{}),...(roughness?{roughness}:{}),...(asset?{asset}:{}),...(sims?{sims}:{}),...(klee?{klee}:{})});expect(']');continue;}}
      const options=new Set<string>();
      while(source[p]!==']'){
        const optionFrom=p,option=name();if(option!=='part'&&options.has(option))fail('Duplicate entity component: '+option);options.add(option);expect('[');if(['texture','spin','tint','metallic','roughness'].includes(option)&&!['cube','sphere','helix','tunnel'].includes(kind))fail(option+'[] supports cube, sphere, helix and tunnel surfaces.');
        if(option==='texture'){
          const sourceName=name();if(sourceName!=='v'&&sourceName!=='h'&&sourceName!=='q')fail('texture[v] reads native material; texture[h] reads Hydra; texture[q] is the UV quilt.');if(!['cube','sphere','helix','tunnel'].includes(kind))fail('texture[] currently supports cube, sphere, helix and tunnel surfaces.');
          texture={source:sourceName as 'v'|'h'|'q',repeat:[1,1],offset:[{start:0,end:0,duration:0},{start:0,end:0,duration:0}]};
          const seen=new Set<string>();skip();while(source[p]===','){p++;const key=name();if(seen.has(key))fail('Duplicate texture option: '+key);seen.add(key);expect('[');
            if(key==='repeat'){texture.repeat=[number(.001,128),(expect(','),number(.001,128))];}
            else if(key==='offset'){texture.offset=[surfacePath(-10000,10000),(expect(','),surfacePath(-10000,10000))];}
            else fail('texture[v/h/q] takes repeat[u,v] and offset[u-path,v-path].');expect(']');skip();
          }expect(']');
        }
        else if(option==='metallic'||option==='roughness'){const value=surfacePath(0,1);if(option==='metallic')metallic=value;else roughness=value;expect(']');}
        else if(option==='tint'){tint=[number(0,1),(expect(','),number(0,1)),(expect(','),number(0,1))];expect(']');}
        else if(tunnel&&option in TUNNEL_LIMITS){const [lo,hi]=TUNNEL_LIMITS[option as keyof TunnelSpec];tunnel[option as keyof TunnelSpec]=number(lo,hi);if((option==='segments'||option==='resolution')&&!Number.isInteger(tunnel[option as keyof TunnelSpec]))fail(option+'[] requires an integer.');expect(']');}
        else if(option==='spin'){if(!['cube','sphere','helix','tunnel'].includes(kind))fail('spin[] currently supports cube, sphere, helix and tunnel surfaces.');spin=surfacePath(-36000,36000);expect(']');}
        else if(helix&&option in HELIX_LIMITS){const [lo,hi]=HELIX_LIMITS[option as keyof HelixSpec];helix[option as keyof HelixSpec]=number(lo,hi);expect(']');}
        else if(option==='part'&&sims){const index=number(0,7);if(!Number.isInteger(index))fail('part[] needs an integer segment index, starting at 0.');if(parts.some(part=>part.index===index))fail('Duplicate Sims part index: '+index);expect(',');expect('sound');expect('[');const soundName=name();expect(']');expect(']');parts.push({index,sound:{name:soundName,from:optionFrom,to:p}});}
        else if(option==='sound'){const soundName=name();expect(']');sound={name:soundName,from:optionFrom,to:p};}
        // listen[v@cam.speed[.5>6], f@cam.near[2>8], g@cam.facing[.6>1.08], pitch@cam.yaw[-700>700]]:
        // how this entity's sound answers the camera. near and facing are measured to this entity.
        else if(option==='listen'){
          listen=[];skip();
          while(source[p]!==']'){
            if(p>=source.length)fail('Close listen[] with ].');
            const target=source.slice(p).match(/^(pitch|[vfpgd])(?=@)/)?.[0];if(!target)fail('listen[] takes v@cam.…, f@…, p@…, g@…, d@… or pitch@cam.… mappings.');p+=target!.length;
            const read=readCamMod(source,p,target as import('../../core/cam-signals').CamTarget);if(!read||'error' in read)fail(read&&'error' in read?read.error:'Write e.g. f@cam.near[2>8].');
            listen.push((read as {mod:import('../../core/cam-signals').CamMod}).mod);p+=(read as {length:number}).length;skip();if(source[p]===','){p++;skip();}
          }
          p++;if(!listen.length)fail('listen[] needs at least one mapping.');}
        else if(option==='name'){entityName=name();expect(']');}
        else if(option==='face'&&kind==='chimera'){
          const start=p;let depth=1;while(p<source.length){if(source[p]==='[')depth++;else if(source[p]===']'&&--depth===0)break;p++;}
          if(p>=source.length)fail('Close face[] with ].');
          const body=source.slice(start,p);p++;
          try{face=parseFace(body,fail);}catch(error){if(error instanceof WorldError)throw error;fail(error instanceof Error?error.message:String(error));}
        }
        // move[v[1,.4,-.7],g[9.8],bounce[.85],drag[0],friction[.3],float[.04,.5]]: a body in flight (motion.ts)
        else if(option==='move'&&(kind==='sphere'||kind==='cube')){
          move={...MOVE_DEFAULTS,v:[0,0,0],from:optionFrom};skip();const seen=new Set<string>();
          while(source[p]!==']'){
            if(p>=source.length)fail('Close move[] with ].');const key=name();if(seen.has(key))fail('Duplicate move component: '+key);seen.add(key);expect('[');
            if(key==='v'){move.v=[number(...MOVE_LIMITS.v),(expect(','),number(...MOVE_LIMITS.v)),(expect(','),number(...MOVE_LIMITS.v))];}
            else if(key==='float'){const amp=number(...MOVE_LIMITS.float);expect(',');move.float=[amp,number(0,20)];}
            else if(key==='kick'){const who=name();if(who!=='cam')fail('kick[cam] lets the camera push the body (figures always do).');let strength=1;skip();if(source[p]===','){p++;strength=number(...MOVE_LIMITS.kick);}move.kick=strength;}
            else if(key==='push'){move.push=[];skip();while(source[p]!==']'){if(p>=source.length)fail('Close push[] with ].');const t=number(0,86400);expect('[');const v:Vec3=[number(...MOVE_LIMITS.v),(expect(','),number(...MOVE_LIMITS.v)),(expect(','),number(...MOVE_LIMITS.v))];expect(']');move.push.push({t,v});skip();if(move.push.length>512)fail('push[] holds at most 512 pushes.');}}
            else if(key==='g'||key==='bounce'||key==='drag'||key==='friction'){const [lo,hi]=MOVE_LIMITS[key];move[key]=number(lo,hi);}
            else fail('move[] takes v[x,y,z], g[], bounce[], drag[], friction[], float[amp,Hz], kick[cam], push[t[x,y,z] …].');
            expect(']');skip();if(source[p]===','){p++;skip();}
          }
          p++;move.to=p;}
        // foley[wood] · foley[metal,1.5] · foley[knock] (a named expression played at each impact)
        else if(option==='foley'&&(kind==='sphere'||kind==='cube')){const material=name();let level=1;skip();if(source[p]===','){p++;level=number(0,9);}expect(']');foley={material,level,from:optionFrom,to:p};}
        else if(option==='path'&&asset){
          path=[];skip();
          while(source[p]!==']'){if(p>=source.length)fail('Close path[] with ].');if(path.length>=MAX_PATH_POINTS)fail('path[] accepts at most '+MAX_PATH_POINTS+' waypoints.');const point=location();let seconds=2;if(source[p]==="'"){p++;seconds=number(.01,1e6);}path.push({...point,seconds});skip();}
          p++;if(!path.length)fail('path[] needs at least one waypoint.');}
        else if(option==='clip'&&asset){
          // clip[0] · clip[kreisel] · clip[kreisel,.5] · clip[atem'4 marsch'2 kreisel'8,1,.3]
          const steps:ClipStep[]=[];skip();
          while(source[p]!==','&&source[p]!==']'){
            if(p>=source.length)fail('Close clip[] with ].');if(steps.length>=MAX_CLIP_STEPS)fail('clip[] accepts at most '+MAX_CLIP_STEPS+' steps.');
            let ref:string|number;if(/\d/.test(source[p]??'')){ref=number(0,255);if(!Number.isInteger(ref))fail('clip[] takes an integer animation index or a clip name.');}else ref=name();
            const step:ClipStep={clip:ref};if(source[p]==='*'){p++;step.rate=number(0,64);}if(source[p]==="'"){p++;step.seconds=number(.001,1e6);}
            if(step.rate===0&&step.seconds===undefined)fail("A held clip step (*0) needs 'seconds.");steps.push(step);skip();
          }
          if(!steps.length)fail('clip[] needs a clip name or index.');
          let rate=1,fade=0;if(source[p]===','){p++;rate=number(.01,64);skip();if(source[p]===','){p++;fade=number(0,60);}}
          motion={steps,rate,fade};if(steps.length===1&&typeof steps[0].clip==='number'&&steps[0].seconds===undefined&&steps[0].rate===undefined&&rate===1)clip=steps[0].clip;expect(']');}
        // klee[roomN[x,y,z],radius,planes[6],turns[1],gap[a>b'T],grow,stretch,twist,tilt,coil,noise,smooth,height[m],thick[m],speed[m/s],draw[1]]
        else if(klee&&option in KLEE_LIMITS){
          const [min,max]=KLEE_LIMITS[option as keyof typeof KLEE_LIMITS],value=number(min,max);
          if(option==='draw')klee.draw=value>0;
          else if((KLEE_RAMPS as readonly string[]).includes(option)){
            // a · a>b (across the planes) · a>b'seconds (travelling round the circuit on the score clock)
            let ramp:import('./klee').KleeValue=value;skip();if(source[p]==='>'){p++;const to=number(min,max);ramp={from:value,to};skip();if(source[p]==="'"){p++;ramp.seconds=number(.1,1e6);}}
            (klee as unknown as Record<string,unknown>)[option]=ramp;
          }else (klee as unknown as Record<string,number>)[option]=option==='planes'||option==='turns'?Math.round(value):value;
          expect(']');}
        else if(option==='seed'&&sims){sims.seed=number(0,4294967295);if(!Number.isInteger(sims.seed))fail('seed[] takes an integer.');expect(']');}
        else if(option==='evolve'&&sims){sims.generations=number(0,12);expect(',');sims.population=number(2,16);if(!Number.isInteger(sims.generations)||!Number.isInteger(sims.population))fail('evolve[generations,population] takes integers.');expect(']');}
        else fail('Unknown component '+option+' for '+kind+'.');
        skip();if(source[p]===','){p++;skip();if(source[p]===']')fail('Write an entity component after the comma.');}else break;
      }
    }
    if(foley&&!move)fail('foley[] sounds the impacts of move[…]: give the body a move[].');
    props.push({kind,...loc,size,...(helix?{helix}:{}),...(tunnel?{tunnel}:{}),...(tint?{tint}:{}),...(texture?{texture}:{}),...(spin?{spin}:{}),...(metallic?{metallic}:{}),...(roughness?{roughness}:{}),...(asset?{asset}:{}),...(sims?{sims}:{}),...(klee?{klee}:{}),...(listen?{listen}:{}),...(move?{move}:{}),...(foley?{foley}:{}),...(sound?{sound}:{}),...(parts.length?{parts}:{}),...(entityName?{name:entityName}:{}),...(clip!==undefined?{clip}:{}),...(motion?{motion}:{}),...(path?{path}:{}),...(face?{face}:{})});expect(']');
  }
  for(const prop of props)if(prop.tunnel&&prop.tunnel.amplitude>=prop.size)fail('Tunnel amplitude must be smaller than its radius.');
  if(props.reduce((sum,p)=>sum+(p.tunnel?(p.tunnel.segments+1)*(p.tunnel.resolution+1):p.helix?Math.ceil(p.helix.turns*64)*13:0),0)>500000)fail('Surface geometry exceeds 500000 vertices.');
  if(dome?.follow&&!props.some(p=>p.name===dome!.follow!.target&&p.kind==='tunnel'))fail('dome[] follow needs a named tunnel surface.');
  if(!rooms.size)room('room0');
  for(const shot of shotTargets)if(!rooms.has(shot.target)&&!props.some(prop=>prop.name===shot.target))throw new WorldError(shot.from,shot.to,'Shot target '+shot.target+' is neither a room nor an entity name[].');
  const firstRoom=rooms.keys().next().value!;
  player??={room:firstRoom,position:defaultPosition(firstRoom,true)};
  // Resolve omitted locations after every room declaration, including forward references.
  for(const value of defaults){const size=rooms.get(value.room)!.size;value.position[0]=size[0]*.5;value.position[1]=size[1]*.5;value.position[2]=size[2]*(value.spawn ? .85 : .5);}
  return {world:{...(environment?{environment}:{}),...(dome?{dome}:{}),rooms:[...rooms.values()],props,player,...(passages.length?{passages}:{}),...(showSpeakers?{showSpeakers}:{}),...(hearing?{hearing}:{}),...(camera?{camera}:{}),...(view?{view}:{}),...(env?{env}:{}),...(credits&&CREDITS_ENABLED?{credits}:{}),...(opening&&CREDITS_ENABLED?{opening}:{}),...(generation?{generation}:{})},to:p};
}
