// SPDX-License-Identifier: 0BSD
import test from 'node:test';
import assert from 'node:assert/strict';
import {compile,eventData} from '../src/core/parser';
import {parseControl,controlValue} from '../src/core/control-functions';
import {signalFormula} from '../src/core/signal-functions';
import {syntaxSpans} from '../src/editor/syntax';

const library={definitions:new Map(),tables:new Map()};
test('audio aliases lower to exactly the same typed DSP program as long names',()=>{
 for(const [short,long] of [['f($roll,300)','lp($roll,300)'],['fh($roll,300)','hp($roll,300)'],['e(edge($roll,.5,0),.03)','decay(edge($roll,.5,0),.03)'],['|$roll|','abs($roll)']] as const){
  assert.deepEqual(signalFormula(parseControl(short),library,()=>{}),signalFormula(parseControl(long),library,()=>{}));
  const score=(formula:string)=>compile(`roll=(n1v0'4) roll s220'4v0:[=${formula}],3`);
  const a=score(short),b=score(long);assert.deepEqual(a.diagnostics,[]);assert.deepEqual(b.diagnostics,[]);assert.deepEqual(a.events.at(-1)!.paramMods,b.events.at(-1)!.paramMods);
 }
});
test('absolute-value bars preserve precedence, nesting and implicit products in both evaluators',()=>{
 const context={seed:1,cycle:0,event:0,time:0,duration:1,random:new Map()};
 for(const [expression,value] of [['|-3|',3],['|1-3|^2',4],['2|-3|',6],['|2|*|-3|',6],['||-3||',3],['-|1-3|',-2],['|1|+|-3|',4]] as const)assert.equal(controlValue(parseControl(expression),context,library),value,expression);
 for(const invalid of ['|','|1','||','1|'])assert.throws(()=>parseControl(invalid));
 const score=compile("s220'4v[=|sin($t)|]");assert.deepEqual(score.diagnostics,[]);
});
test('aliases do not change score operators, interpolation or alternatives',()=>{
 assert.deepEqual(compile("n1f300fh100'2").diagnostics,[]);
 assert.deepEqual(compile("s220'2eX").diagnostics,[]);
 assert.deepEqual(compile("s[|220 330|]'2").diagnostics,[]);
 assert.deepEqual(compile("s220>440'2").diagnostics,[]);
 assert.deepEqual(compile("s220v0:[=f(1,-3)],3'2").diagnostics.map(d=>d.message),['lp needs a nonnegative time or frequency.']);
 const code='shape=[=f(|$roll|,300)+e(1,.03)]',spans=syntaxSpans(code);
 for(const name of ['f','e']){const at=code.indexOf(name+'(');assert.ok(spans.some(s=>s.from===at&&s.cls==='syno-builtin'));}
 assert.ok(spans.some(s=>code.slice(s.from,s.to)==='|'&&s.cls==='syno-math-operator'));
});
