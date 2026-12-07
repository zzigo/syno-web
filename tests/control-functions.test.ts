import test from 'node:test';
import assert from 'node:assert/strict';
import {parseControl,controlValue,controlRate,controlRamp,type ControlContext,type ControlLibrary} from '../src/core/control-functions';
import {compile} from '../src/core/parser';
import {probabilisticSilence} from '../src/core/silence';
const library=():ControlLibrary=>({definitions:new Map(),tables:new Map(),constants:new Map()});
const frame=(extra:Partial<ControlContext>={}):ControlContext=>({seed:3181,cycle:0,event:0,time:0,duration:1,random:new Map(),...extra});
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const score=(source:string,cycle=0,elapsed=0)=>{const r=compile(source,3181,cycle,elapsed);assert.deepEqual(r.diagnostics,[],source);return r;};

test('control math: precedence, implicit multiplication, functions and restricted grammar',()=>{
 const lib=library();lib.constants!.set('base',220);
 for(const [expr,value] of [['2+3*4',14],['2^3^2',512],['-2^2',-4],['20sin(pi/2)+15cos(0)',35],['clip(abs(-5),.2,1)',1],['min(2,3)+max(4,5)',7],['2base',440]] as const)near(controlValue(parseControl(expr),frame(),lib),value);
 for(const invalid of ['Math.random()','globalThis.process','x=>x','sin()','clip(1,2)','[1,2]','1;2','"hello"'])assert.throws(()=>controlValue(parseControl(invalid),frame(),lib));
 for(const invalid of ['1/0','(-1)^.5','unknown(2)','clip(1,3,2)','$f0'])assert.throws(()=>controlValue(parseControl(invalid),frame(),lib));
 assert.throws(()=>parseControl('('.repeat(70)+'1'+')'.repeat(70)));
 assert.throws(()=>parseControl('1+'.repeat(1100)+'1'));
});

test('control dependencies infer rates, compose GEN and reject cycles',()=>{
 const lib=library();lib.tables.set('env',[{t:0,v:0},{t:5,v:1},{t:10,v:0}]);lib.definitions.set('bend',parseControl('env($u^2)'));lib.definitions.set('macro',parseControl('sin($c*.2)'));
 for(const [expr,rate] of [['1','constant'],['macro','cycle'],['?','event'],['$n','event'],['bend','control'],['env(.5)','constant'],['env($u)','control'],['$t','control']] as const)assert.equal(controlRate(parseControl(expr),lib),rate);
 near(controlValue(parseControl('bend'),frame({u:.5}),lib),.5);
 lib.definitions.set('a',parseControl('b'));lib.definitions.set('b',parseControl('a'));
 assert.throws(()=>controlRate(parseControl('a'),lib),/Circular/);
 assert.throws(()=>controlValue(parseControl('a'),frame(),lib),/Circular/);
});

test('named random is shared per event, independent inline draws and cycles remain seeded',()=>{
 const lib=library();lib.definitions.set('accent',parseControl('?',100));const ctx=frame();
 const first=controlValue(parseControl('accent'),ctx,lib,'v');
 near(first,controlValue(parseControl('accent'),{...ctx,u:1},lib,'p'));
 assert.notEqual(first,controlValue(parseControl('accent'),frame({event:1}),lib));
 assert.notEqual(first,controlValue(parseControl('accent'),frame({cycle:1}),lib));
 near(first,controlValue(parseControl('accent'),frame(),lib));
 assert.notEqual(controlValue(parseControl('?',0),ctx,lib),controlValue(parseControl('?',10),ctx,lib));
 const ramp=controlRamp(parseControl('accent+.1sin($u*pi)'),ctx,lib);
 near(ramp.start,first);near(ramp.end,first);assert.equal(ramp.points!.length,101);
});

test('compiler correlates event-level amplitude, filter and pan without resampling',()=>{
 const source="accent=[=?]\nvel=[=.3+.4accent]\npan=[=2accent-1]\n(n2v[vel]p[pan]f[=1+8accent]'.2)12";
 const r=score(source);assert.equal(r.events.length,12);assert.deepEqual(r,score(source));
 for(const e of r.events){const a=(e.volume.start-.3)/.4;near(e.pan.start,2*a-1);near(e.filter!.start,1+8*a);}
 assert.ok(new Set(r.events.map(e=>e.volume.start)).size>10);
 assert.notEqual(r.events[0].volume.start,score(source,1).events[0].volume.start);
});

test('continuous controls use transport seconds, local gate and cycle independently',()=>{
 const r=score("s[=220+20sin($t)]v[=sin($u*pi)]p[=sin($t)]'2",3,10),e=r.events[0];
 near(e.freq.start,220+20*Math.sin(10));near(e.freq.end,220+20*Math.sin(12));near(e.pan.end,Math.sin(12));near(e.volume.start,0);near(e.volume.end,0);near(e.volume.points![100].value,1);
 const c=score("(s[=220+10*$c+2*$n]'.1)3",4);assert.deepEqual(c.events.map(e=>e.freq.start),[260,262,264]);assert.ok(c.randomTimeSource);
});

test('duration controls advance sequence clocks and reuse the event random accent',()=>{
 const r=score("accent=[=?]\ngate=[=.1+.2accent]\n!sa s[220 330 440]v[accent]'[gate]");
 assert.equal(r.events.length,3);let cursor=0;for(const e of r.events){near(e.t,cursor);near(e.dur,.1+.2*e.volume.start);cursor+=e.dur;}near(r.duration,cursor);
 const repeated=score("(s220'[=.1+.02*$n])4");assert.deepEqual(repeated.events.map(e=>+e.dur.toFixed(2)),[.1,.12,.14,.16]);
});

test('dynamic silence samples each candidate once and preserves identities and time',()=>{
 const r=score("s[220 330 440]:.2~?[$n/2]");assert.equal(r.events.length,3);assert.deepEqual(r.events.map(e=>e.restGates![0].chance),[0,.5,1]);assert.deepEqual(r.events.map(e=>e.id),[0,1,2]);near(r.duration,.6);
 const silent=score("(s220'.02~?[1])100");assert.ok(silent.events.every(e=>probabilisticSilence(e.restGates,silent.seed,0)));near(silent.duration,2);
 const varied=score("((s220'.01~?[.3])100)10");const count=varied.events.filter(e=>probabilisticSilence(e.restGates,varied.seed,0)).length;assert.ok(count>240&&count<360,`${count}/1000`);
 const group=score("(s220'.2 t330'.3)~?[.4]");assert.equal(group.events[0].restGates![0].key,group.events[1].restGates![0].key);
});

test('dynamic conditionals change attacks and keep the original candidate schedule',()=>{
 const r=score("!sa s[220 330 440]:.1?[$n/2][v0]");assert.equal(r.events.length,3);assert.equal(r.events[0].volume.start,3);assert.equal(r.events[2].volume.start,0);near(r.duration,.3);
});

test('GEN tables and analytic pointers interoperate without altering old GEN syntax',()=>{
 const r=score("env=[0:0 .5:1 1:0]\nptr=[=$u^2]\ns220v2[env;ptr]'2");near(r.events[0].volume.points![100].value,1);
 const inline=score("env=[0:0 1:1]\ns220v[=env($u)^2]'1");near(inline.events[0].volume.points![50].value,.25);
});

test('growth and L-system bindings expose local morphology to the same controls',()=>{
 const r=score("G N3 @___ s220v[=($x+1)/2]'.1");assert.ok(r.events.length>2);for(const e of r.events)near(e.volume.start,(e.node!.x+1)/2);
 const l=score("tone=s*(220)v.2'.1\nL2:F/25 F>F[+F]F @F=tone[=220+100*$depth]");assert.ok(l.events.length>2);assert.ok(new Set(l.events.map(e=>e.freq.start)).size>1);
});

test('bus and feedback curves use their own lifetime after child emission',()=>{
 const r=score("{s220v.2e0'2}p[=sin($t)]r[=2+sin($u*pi)]");near(r.outputBuses[0].effects[0].ramp!.end,Math.sin(2));near(r.outputBuses[0].effects[1].ramp!.points![100].value,3);
 const f=score("{n1v.02e0'.02}d[=.02+.01sin($u*pi)]g[=.8+.1sin($u*pi)]'2");near(f.feedback[0].gain.points![100].value,.9);
});

test('invalid formula domains and unavailable sources are precise diagnostics',()=>{
 for(const s of ["s220v[=10]","s220p[=2]","s220r[=10]","s220h[=10]","s220'[=-1]","s220'.1~?[1.1]","s220v[=$f0]","a=[=b]\nb=[=a]\ns220v[a]"]){assert.ok(compile(s).diagnostics.length,s);}
});

test('formula syntax highlighting names functions and temporal sources as complete tokens',async()=>{
 const {sequenceTokens}=await import('../src/editor/syntax');
 const text='pitch=[=20sin($n*.03)+15cos($t*.07)]';
 const spans=sequenceTokens(text);
 assert.ok(spans.some(s=>text.slice(s.from,s.to)==='sin'&&s.cls==='syno-builtin'));
 assert.ok(spans.some(s=>text.slice(s.from,s.to)==='$n'&&s.cls==='syno-hydra-signal'));
 assert.ok(!spans.some(s=>s.cls==='syno-pitch'||s.cls==='syno-atom'));
});

test('spatial coordinate controls and named call suffixes keep their own event context',()=>{
 const r=score("!spk[000 900 909 009]\ns220p[xyz [=sin($t)] 0 [=cos($t)]]'.8");
 near(r.events[0].spatial!.values[0].end,Math.sin(.8));near(r.events[0].spatial!.values[2].end,Math.cos(.8));
 const c=score("voice=(s*(220)'.2 t330'.3)\nvoice220v[=.2+.1*$n]");assert.deepEqual(c.events.map(e=>+e.volume.start.toFixed(2)),[.2,.3]);
});

test('bus random scope is independent of its first child, but internally shared',()=>{
 const r=score("accent=[=?]\n{s220v[accent]'.2}p[=2accent-1]v[accent]");
 const bus=r.outputBuses[0],pan=bus.effects.find(e=>e.kind==='pan')!,volume=bus.effects.find(e=>e.kind==='volume')!;
 near(pan.value,2*volume.value-1);assert.notEqual(r.events[0].volume.start,volume.value);
});

test('late invalid controls are rejected after deriving bus and circuit lifetimes',()=>{
 assert.ok(compile("{s220'.5}r[=30*$u]").diagnostics.length);
 assert.ok(compile("{n1v.02'.02}g[=$t]d.02'2").diagnostics.length);
});

test('overlapping named calls and sections share indices without sharing local time',()=>{
 const r=score("voice=(s*(220)v[=.2+.1*$n]p[=sin($t)]'.3)\nvoice220 voice330\n;next\nvoice440",2,7);
 assert.deepEqual(r.events.map(e=>+e.volume.start.toFixed(2)),[.2,.3,.4]);
 assert.deepEqual(r.events.map(e=>e.t),[0,0,.3]);near(r.events[0].pan.start,Math.sin(7));near(r.events[2].pan.start,Math.sin(7.3));
 for(const e of r.events)near(e.pan.end,Math.sin(7+e.t+.3));
});

test('every control-library study compiles at multiple transport cycles',async()=>{
 const {readdir,readFile}=await import('node:fs/promises');
 for(const file of await readdir(new URL('../library/control-functions/',import.meta.url))){
  const source=await readFile(new URL('../library/control-functions/'+file,import.meta.url),'utf8');
  for(const cycle of [0,1,4]){const r=score(source,cycle,cycle*20);assert.ok(r.events.length>0,file);assert.ok(Number.isFinite(r.duration),file);}
 }
});
