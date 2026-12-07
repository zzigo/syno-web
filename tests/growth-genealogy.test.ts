import test from 'node:test';import assert from 'node:assert/strict';import {compile} from '../src/core/parser';

const near=(a:number,b:number,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,`${a} ≠ ${b}`);
const clip=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));

test('gen and born follow the node genealogy',()=>{
 const gen=compile("G234@___ (s110v[=.5+.5*$gen]'0.2)");assert.deepEqual(gen.diagnostics,[]);
 near(gen.events[0].volume.start,.5);near(gen.events.at(-1)!.volume.start,1);
 const gens=gen.events.map(e=>e.volume.start);for(let i=1;i<gens.length;i++)assert.ok(gens[i]>=gens[i-1]-1e-9);
 const born=compile("G234@___ (s110'[=.1+.1*$born])");assert.deepEqual(born.diagnostics,[]);
 near(born.events[0].dur,.1);near(born.events.at(-1)!.dur,.2);
 for(const e of born.events)near(e.dur,.1+.1*((e.node!.born!-1)/3));
});

test('energy and kin reach the sound',()=>{
 const energy=compile("R234@___ (s110v[=.2+.5*$energy]'0.2)");assert.deepEqual(energy.diagnostics,[]);
 for(const e of energy.events)near(e.volume.start,.2+.5*(e.node!.energy??1));
 const kin=compile("A234@___ (s110v[=.5+.5*$kin]'0.2)");assert.deepEqual(kin.diagnostics,[]);
 const lineages=[...new Set(kin.events.map(e=>e.node!.capsule?.lineage))].sort();
 assert.deepEqual(lineages,[0,1]);
 for(const e of kin.events)near(e.volume.start,.5+.5*(e.node!.capsule?.lineage??0));
});

test('a cloud grain reads its own node',()=>{
 const score=compile("G234@___ (M40(s?[300:3000]v[=clip(.2+.5*$z,0,1)]'[=clip(.01+.03*$x,.005,.05)]eG)'2)");assert.deepEqual(score.diagnostics,[]);
 for(const e of score.events){assert.ok(e.cloud);near(e.cloud.grain.volume.start,clip(.2+.5*e.node!.z,0,1));near(e.cloud.grain.dur,clip(.01+.03*e.node!.x,.005,.05));}
 assert.ok(new Set(score.events.map(e=>e.cloud!.grain.dur)).size>1);
});

test('a waveset genome inherits its node and stays renderable',()=>{
 const score=compile("G234@___ (W(s[=220+110*$y]'1)2)");assert.deepEqual(score.diagnostics,[]);
 for(const e of score.events){
   const spec=e.waveset!;assert.ok(spec.morph);near(spec.morph!.y,e.node!.y);
   const body=compile(spec.source,3181,0,0,false,undefined,spec.morph);
   assert.deepEqual(body.diagnostics,[]);
   near(body.events[0].freq.start,220+110*e.node!.y);
 }
 const plain=compile("W(s220'1)2");assert.deepEqual(plain.diagnostics,[]);assert.equal(plain.events[0].waveset!.morph,undefined);
});

test('genealogy stays unavailable outside a growth',()=>{
 const score=compile("s220v[=.5+.5*$gen]'0.2");
 assert.ok(score.diagnostics.some(d=>/unavailable/.test(d.message)));
});
