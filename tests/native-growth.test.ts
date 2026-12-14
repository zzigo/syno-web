// SPDX-License-Identifier: 0BSD
import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {rampValueAt} from '../src/core/curves';
import {adsrPoints} from '../src/core/envelope';
import {musicalCanonical} from '../src/core/visualization';
import {visualFields,visualProcessPaths} from '../src/visuals/native';
import {sectionScore} from '../src/core/sections';
const score=(code:string,seed=3181)=>{const s=compile(code,seed);assert.deepEqual(s.diagnostics,[],code);return s;};
const level=(v:NonNullable<ReturnType<typeof compile>['visual']>[number],t:number)=>rampValueAt(v.volume,t)*rampValueAt(v.compositions![0].amount,t+v.compositions![0].offset);
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
test('growth templates follow actual excitations, gate edits and seeds without changing audio',()=>{
 for(const seed of [3181,19])for(const gate of [.4,.9]){
  const sound=`s220v4'${gate}e1454`,plain=score(`G234(${sound})`,seed),linked=score(`G234(${sound} v[p.04x[=$x]y[=$z]v9])`,seed);
  assert.deepEqual(linked.events,plain.events);near(linked.duration,plain.duration);assert.equal(linked.visual!.length,plain.events.length);
  for(const v of linked.visual!){const e=linked.events.find(e=>e.id===v.growthAudioId)!;near(v.t,e.t);near(v.dur,e.dur);near(v.position![0].start,e.node!.x);near(v.position![1].start,e.node!.z);const attack=adsrPoints(e.envelope,e.dur)[1].time;near(level(v,attack),rampValueAt(e.volume,attack));near(level(v,0),0);near(level(v,v.dur),0);}
 }
 const a=score("G234(s220'1 v[p.02x[=$x]])",19),b=score("G234(s220'1 v[p.02x[=$x]])",20);assert.notEqual(a.visual![0].position![0].start,b.visual![0].position![0].start);
});
test('templates use final call suffixes, clonal alignment and inheritance',()=>{
 const s=score("tone=(s220'1e1454) body=(tone v[p.02x[=$x]v9]) A244^0.6(body'0.7v5)");
 assert.equal(s.visual!.length,s.events.length);
 for(const v of s.visual!){const e=s.events.find(e=>e.id===v.growthAudioId)!;near(v.t,e.t);near(v.dur,e.dur);near(level(v,adsrPoints(e.envelope,e.dur)[1].time),e.volume.start);}
});
test('process IDs and clocks belong to each excitation and each repeated call',()=>{
 const s=score("body=(s220'1e0 v[O[=$u](R[=90*$e](p.02x.4'1))]) (G234(body))2");
 const ids=s.visual!.map(v=>v.compositions![0].id);assert.equal(new Set(ids).size,ids.length);
 for(const v of s.visual!){const at=v.t+.5,paths=visualProcessPaths([v],at)[0],fields=visualFields([v],at);near(fields[0].transforms![0].value,45);near(paths[1].type==='composition'?paths[1].amount:NaN,.5);}
});
test('GEN pointers, morphology and global/owner functions remain separate',()=>{
 const s=score("size=[=.02+.01*$energy] G234(s220'2e0 v[p[size]x[=.5*$x]y[=.1*sin($e)]v[=9*$u]])");
 for(const v of s.visual!){const e=s.events.find(e=>e.id===v.growthAudioId)!;near(v.size![0].start,.02+.01*(e.node!.energy??1));near(rampValueAt(v.position![1],1),.1*Math.sin(1));near(level(v,1),e.volume.start*.5);}
});
test('section audition and visual-only edits retain musical identity',()=>{
 const s=score("G234(s220'1 v[p.02x[=$x]]) ;<Later> G234(s330'1 v[p.03x[=$x]])");const cut=sectionScore(s,1),start=s.sections![0].t;
 assert.deepEqual(visualFields(cut.visual!,.1),visualFields(s.visual!,start+.1));
 const a=score("G234(s220'1 v[p.02x[=$x]])"),b=score("G234(s220'1 v[p.08x[=.5*$x]])");assert.equal(musicalCanonical(a.canonical),musicalCanonical(b.canonical));
});
test('nested independent blocks, missing hosts, unsupported sources and duplicated sends fail explicitly',()=>{
 for(const code of ["(s220 v[p.02])","G234(v[p.02])","G234(s220 v[s!110])","G234(s220 v[p.02x[=$i1]])","G234(s220 v[p.02x[=3*$x]])","G234(s220'1 v[p.02 p.02 p.02 p.02 p.02])"]){assert.ok(compile(code).diagnostics.length,code);}
 const tooDeep="G234(s220 v["+"R0(".repeat(8)+"p.02"+")".repeat(8)+"])";assert.match(compile(tooDeep).diagnostics[0].message,/reserves one/);
 const independent=score("G234(s220'1) v[p.02'2]");assert.equal(independent.visual!.length,1);assert.equal(independent.visual![0].growthAudioId,undefined);
});
