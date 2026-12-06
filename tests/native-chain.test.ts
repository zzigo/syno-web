// SPDX-License-Identifier: 0BSD
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile} from '../src/core/parser';
import {sectionScore} from '../src/core/sections';
import {musicalCanonical} from '../src/core/visualization';
import {contextCommandAt} from '../src/core/context-command';
import {numberRoles} from '../src/core/number-roles';
import {visualFields} from '../src/visuals/native';
import {compositionPlan,evaluateComposition} from '../src/visuals/native-composition';
import {visualRanges} from '../src/visuals/visual-ranges';
const score=(body:string)=>{const result=compile(`v[${body}]`);assert.deepEqual(result.diagnostics,[],body);return result;};
const snapshot=(body:string,time:number)=>{const s=score(body),fields=visualFields(s.visual!,time);return {duration:s.duration,fields:fields.map(f=>({...f,compositions:f.compositions?.map(({id,...c})=>c)})),plan:compositionPlan(fields)};};
const prefix="O0>1>0(D.7(K.8(s12p0>2:s3i2v4'4)(R0>90(p.3x.4v9'4)))(s6v3'3))";
const chain="(s12p0>2:s3i2v4'4)K.8(R0>90(p.3x.4v9'4))D.7(s6v3'3)O0>1>0";
test('receiver chains compile to the prefix tree with identical contours, clocks and GPU plans',()=>{
 for(const t of [0,.5,1.5,2.5,3.5]){const a=snapshot(prefix,t),b=snapshot(chain,t);assert.equal(a.duration,b.duration);assert.deepEqual(a.fields,b.fields);assert.equal(a.plan.key,b.plan.key);assert.deepEqual(a.plan.amounts,b.plan.amounts);}
 assert.equal(musicalCanonical(`v[${prefix.replace('s12','s!12')}]`),musicalCanonical(`v[${chain.replace('s12','s!12')}]`));
});
test('each suffix owns the accumulated result duration without stretching earlier processes',()=>{
 const after=score("(s1'2)K(s2'4)O0>1"),before=score("(s1'2)O0>1K(s2'4)");assert.equal(after.duration,4);assert.equal(before.duration,4);
 const a=visualFields(after.visual!,1)[0].compositions!,b=visualFields(before.visual!,1)[0].compositions!;
 assert.deepEqual(a.map(c=>[c.kind,c.amount]),[['O',.25],['K',1]]);assert.deepEqual(b.map(c=>[c.kind,c.amount]),[['K',1],['O',.5]]);
 assert.equal(before.visual![0].compositions![1].amount.duration,2);assert.equal(after.visual![0].compositions![0].amount.duration,4);
});
test('chains associate left to right and branches retain their own internal chains',()=>{
 const evalBody=(body:string)=>evaluateComposition(compositionPlan(visualFields(score(body).visual!,0)),[[.8,1],[.5,1],[.2,1]]);
 const a=evalBody("(s1'2)K(s2'2)D(s3'2)"),b=evalBody("(s1'2)K((s2'2)D(s3'2))");assert.ok(Math.abs(a[0]-.2)<1e-9);assert.ok(Math.abs(b[0]-.24)<1e-9);assert.notDeepEqual(a,b);
 const separate=score("(s1'2) K(s2'2)(s3'2)");assert.equal(separate.visual![0].compositions,undefined);assert.equal(separate.visual![1].compositions![0].kind,'K');
});
test('group onsets, local semicolons, section cuts and contextual help preserve native-domain identity',()=>{
 const body="1(s1'2 ; s2'1)K(2s3'4)O0>1",full=score(body);assert.equal(full.duration,7);assert.deepEqual(full.visual!.map(e=>e.t),[1,3,3]);
 const cut=sectionScore({...full,sections:[{name:'cut',t:3,from:0,to:0}]},1);assert.deepEqual(visualFields(cut.visual!,1),visualFields(full.visual!,4));
 const source=`v[${body}]`;assert.equal(visualRanges(source).length,1);assert.deepEqual(numberRoles(source),[]);assert.match(contextCommandAt(source,source.indexOf('K'))!.name,/composition/);
 for(const s of ['v[.5(s1)O.5]','v[(s1)]','v[((s1))]'])assert.deepEqual(compile(s).diagnostics,[]);
});
test('plain grouping is bounded and chained process depth shares the geometry/composition budget',()=>{
 assert.deepEqual(score("(s1'2)"+'O1'.repeat(8)).diagnostics,[]);assert.deepEqual(score('('.repeat(32)+'s1'+')'.repeat(32)).diagnostics,[]);
 for(const body of ["(s1'2)"+'O1'.repeat(9),"S2((s1'2)"+'O1'.repeat(8)+')','('.repeat(33)+'s1'+')'.repeat(33),'(s1)K','(s1)D()','(s1)O2','(s1)O.5(s2)','(s1)K(s2)(s3)','(s1','s1O.5','(s1)s2','(s1)2','(s1)R90(s2)'])assert.ok(compile(`v[${body}]`).diagnostics.length,body);
});
test('the receiver study aligns independent audio to its three visual sections',()=>{
 const result=compile(readFileSync('library/visuals/23-Native-receiver-chains.syn','utf8'));assert.deepEqual(result.diagnostics,[]);assert.equal(result.duration,12);assert.deepEqual(result.sections!.map(s=>s.t),[0,4,8]);assert.deepEqual([...new Set(result.visual!.map(e=>e.t))],[0,4,8]);assert.deepEqual([...new Set(result.events.map(e=>e.t))],[0,4,8]);assert.ok(result.events.every(e=>!e.visualField));
});
