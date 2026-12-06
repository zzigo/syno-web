// SPDX-License-Identifier: 0BSD
import test from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {sectionScore} from '../src/core/sections';
import {musicalCanonical} from '../src/core/visualization';
import {contextCommandAt} from '../src/core/context-command';
import {visualFields} from '../src/visuals/native';
import {visualRanges} from '../src/visuals/visual-ranges';
import {compositionPlan,evaluateComposition} from '../src/visuals/native-composition';
const compileVisual=(body:string)=>{const score=compile(`v[${body}]`);assert.deepEqual(score.diagnostics,[]);return score;};
const evaluate=(body:string,leaves:[number,number][],time=0)=>evaluateComposition(compositionPlan(visualFields(compileVisual(body).visual!,time)),leaves);
const near=(a:number[],b:number[])=>a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-9,`${a} vs ${b}`));
test('mask, difference and opacity operate on premultiplied layers, distinct from light level',()=>{
 near(evaluate("K(s1'2)(s2'2)",[[.8,1],[.25,1]]),[.2,.25]);
 near(evaluate("K0(s1'2)(s2'2)",[[.8,1],[0,1]]),[.8,1]);
 near(evaluate("D(s1'2)(s2'2)",[[.8,1],[.3,1]]),[.5,1]);
 near(evaluate("D(s1'2)(s2'2)",[[.8,1],[.8,1]]),[0,1]);
 near(evaluate("s1'2 O.5(s2'2)",[[.8,1],[0,1]]),[.4,1]);
 near(evaluate("s1'2 O0(s2'2)",[[.8,1],[0,1]]),[.8,1]);
 near(evaluate("s1'2 K(s2'2)(s3'2)",[[.8,1],[0,1],[0,1]]),[.8,1]);
 near(evaluate("s1'2 s2'2",[[.8,1],[.8,1]]),[1,1]);
 near(evaluate("O.5(s1'2 s2'2)",[[.8,1],[.8,1]]),[.5,.5]);
});
test('process paths share both body clocks, including delayed branches and section audition',()=>{
 const score=compileVisual("1K0>1(s1'2 ; s2'1)(2s3'4)");assert.equal(score.duration,7);assert.deepEqual(score.visual!.map(e=>e.t),[1,3,3]);
 const fields=visualFields(score.visual!,4);assert.equal(fields.length,1);assert.equal(fields[0].compositions![0].amount,.5);
 const cut=sectionScore({...score,sections:[{name:'cut',t:3,from:0,to:0}]},1);assert.deepEqual(visualFields(cut.visual!,1),fields);
 const body=compileVisual("K(s1'1)(2s2'1)");near(evaluateComposition(compositionPlan(visualFields(body.visual!,.5)),[[1,1]]),[0,0]);near(evaluateComposition(compositionPlan(visualFields(body.visual!,2.5)),[[1,1]]),[0,0]);
});
test('nested processes preserve independent branches, transform ancestry and bounded structure',()=>{
 const score=compileVisual("R0>90(K(O.5(s1'2))(D(s2'2)(s3'2)))");assert.equal(score.visual!.length,3);assert.ok(score.visual!.every(e=>e.transforms?.[0].kind==='R'));
 const fields=visualFields(score.visual!,1),plan=compositionPlan(fields);near(evaluateComposition(plan,[[1,1],[1,1],[.5,1]]),[.25,.25]);assert.equal(plan.amounts.length,3);
 const later=compositionPlan(visualFields(compileVisual("O0>1(s1'2)").visual!,1)),start=compositionPlan(visualFields(compileVisual("O0>1(s1'2)").visual!,0));assert.equal(later.key,start.key);assert.notDeepEqual(later.amounts,start.amounts);
 for(const body of ['K(s1)','D(s1)()','O2(s1)','K-1(s1)(s2)','D(s1)(s2)(s3)',`O1(${Array(17).fill("s1'2").join(' ')})`,'O1('.repeat(9)+'s1'+')'.repeat(9)])assert.ok(compile(`v[${body}]`).diagnostics.length,body);
});
test('compositing leaves audio sends independent and does not reclassify visual controls as musical',()=>{
 const score=compileVisual("K(s!12'2)(O.5(s3'2))");assert.equal(score.events.length,1);assert.equal(score.events[0].freq.start,12);assert.equal(score.events[0].dur,2);
 assert.equal(musicalCanonical("v[K(s!12'2)(s3'2)]"),musicalCanonical("v[O.3(K(s!12'2)(s6'2))]"));
 assert.notEqual(musicalCanonical("v[K(s!12'2)(s3'2)]"),musicalCanonical("v[K(s!12'2)(s3'3)]"));
 const source="v[1K(s1'2)(s2'2)]";assert.equal(visualRanges(source).length,1);assert.match(contextCommandAt(source,5)!.name,/composition/);
});

test('the compositing study keeps material, mask and independent audio on one section clock',()=>{
 const score=compile(readFileSync('library/visuals/22-Native-masks-layers.syn','utf8'));assert.deepEqual(score.diagnostics,[]);assert.equal(score.duration,12);assert.deepEqual(score.sections!.map(s=>s.t),[0,4,8]);assert.deepEqual([...new Set(score.visual!.map(e=>e.t))],[0,4,8]);assert.deepEqual([...new Set(score.events.map(e=>e.t))],[0,4,8]);assert.ok(score.events.every(e=>!e.visualField));
});
