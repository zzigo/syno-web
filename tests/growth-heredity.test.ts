import test from 'node:test';import assert from 'node:assert/strict';import {compile,eventData} from '../src/core/parser';
const near=(a:number,b:number,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,`${a} ≠ ${b}`);
const filters=(src:string)=>compile(src).events.map(e=>e.filter!.start);

test('a child blends the parent with its own written sound',()=>{
 const half=filters("G(4,0,1)^0.5 (s110f[=1+$gen]'0.2)");
 near(half[0],1);                                  // root keeps the written sound
 near(half[2],1+.5*((1+1/3)-1));                    // mother 1, own 4/3
 near(half[4],half[2]+.5*((1+2/3)-half[2]));
 const clone=filters("G(4,0,1)^0 (s110f[=1+$gen]'0.2)");
 assert.deepEqual(clone.map(v=>+v.toFixed(6)),[1,1,1,1,1,1,1,1]);
 const own=filters("G(4,0,1)^1 (s110f[=1+$gen]'0.2)");
 near(own[2],1+1/3);near(own.at(-1)!,2);
});

test('the default weight is a balance, and the caret reaches every growth form',()=>{
 const balanced=filters("G(4,0,1)^ (s110f[=1+$gen]'0.2)");
 near(balanced[2],1+.5*((1+1/3)-1));
 for(const source of ["G234^ (s110f2'0.2)","G234^0.4 s110f2'0.2","G(4,0.4,1)^0.4 (s110f2'0.2)","G234@fdr^0.4 (s110f2'0.2)"])assert.deepEqual(compile(source).diagnostics,[],source);
 assert.ok(compile("G234^2 (s110'0.2)").diagnostics.some(d=>/Heredity weight is 0–1/.test(d.message)));
});

test('mutation is deterministic and travels down the lineage',()=>{
 const source="G(4,0.5,1)^0.5 (s110f5r3'0.3)";
 const a=compile(source),b=compile(source);
 assert.deepEqual(eventData(a),eventData(b));
 assert.ok(a.events.some(e=>e.filter&&Math.abs(e.filter.start-5)>1e-3));
 for(const e of a.events.filter(e=>e.node!.parent===null)){near(e.filter!.start,5);near(e.reverb,3);}
});

test('a routed axis belongs to the map, not to heredity',()=>{
 const plain=compile("G(4,0,1)@f__ (s110f[=1+$gen]'0.2)"),inherited=compile("G(4,0,1)@f__^0.5 (s110f[=1+$gen]'0.2)");
 assert.deepEqual(inherited.diagnostics,[]);assert.deepEqual(eventData(inherited),eventData(plain));
});

test('cloud density and waveset mutation inherit',()=>{
 const cloud=compile("G(4,0,1)^0.5 (M[=10+20*$gen](s110)'0.4)");
 assert.deepEqual(cloud.diagnostics,[]);
 const densities=cloud.events.map(e=>e.cloud!.density.start);
 near(densities[0],10);near(densities[2],10+.5*(10+20/3-10));
 const waves=compile("G(4,0.3,1)^0.5 (W234(s220'1))");
 assert.deepEqual(waves.diagnostics,[]);
 const mutations=waves.events.map(e=>e.waveset!.ops.mutation!);
 assert.ok(mutations.every(v=>v>0.1&&v<0.5));
 assert.ok(new Set(mutations.map(v=>v.toFixed(4))).size>1);
});

test('heredity never touches a plain sound with no body to inherit',()=>{
 const source="G(4,0.5,1)^0.5 (s110'0.3)";
 const s=compile(source);assert.deepEqual(s.diagnostics,[]);
 for(const e of s.events){assert.equal(e.filter,undefined);assert.equal(e.delay,undefined);assert.equal(e.chop,undefined);assert.equal(e.generatorMix,undefined);}
});

test('slots choose what a child inherits and what it defines',()=>{
 const read=(src:string)=>compile(src).events.map(e=>({born:e.node!.born!,f:e.filter?.start,r:e.reverb}));
 const source=(slots:string)=>`G(4,0,1)^${slots} (s110f[=1+$gen]r[=1+4*$born]'0.2)`;
 const whole=read(source(''));
 const onlyF=read(source('[f]'));
 const onlyR=read(source('[r]'));
 const both=read(source('0.5[f r]'));
 const ownR=(born:number)=>1+4*((born-1)/3),ownF=(born:number)=>1+((born-1)/3);
 for(const row of onlyF) near(row.r,ownR(row.born));          // r is written by the child, not inherited
 for(const row of onlyR) near(row.f!,ownF(row.born));          // f is written by the child
 assert.deepEqual(onlyF.map(r=>r.f),whole.map(r=>r.f)); // f still follows the lineage
 assert.deepEqual(both.map(r=>[+r.f!.toFixed(6),+r.r.toFixed(6)]),whole.map(r=>[+r.f!.toFixed(6),+r.r.toFixed(6)]));
 assert.deepEqual(compile("G234^[f r] s110f2r3'0.2").diagnostics,[]);
 assert.ok(compile("G(4,0,1)^[z] (s110'0.2)").diagnostics.some(d=>/Unknown heredity slot 'z'/.test(d.message)));
});

test('a slot the map routes is still owned by the map',()=>{
 const routed=compile("G(4,0,1)@f__^[f] (s110f[=1+$gen]'0.2)"),plain=compile("G(4,0,1)@f__ (s110f[=1+$gen]'0.2)");
 assert.deepEqual(routed.diagnostics,[]);
 assert.deepEqual(routed.events.map(e=>e.filter!.start),plain.events.map(e=>e.filter!.start));
});
