import test from 'node:test';
import assert from 'node:assert/strict';
import {compile,eventData} from '../src/core/parser';
import {hybridConfig} from '../src/core/hybrid-systems';
import {hybridWindow} from '../src/core/hybrid-process';
import {rampValueAt} from '../src/core/curves';
import {sectionScore} from '../src/core/sections';
import {contextCommandAt} from '../src/core/context-command';
import {helpSections} from '../src/core/help-content';

test('Y defaults compile through existing event and output-bus IR',()=>{
  const score=compile("Y(s110e0'6 | n2e0'6)");
  assert.deepEqual(score.diagnostics,[]);assert.equal(score.duration,6);
  assert.equal(score.hybrids!.length,1);assert.equal(score.outputBuses.length,2);
  const h=score.hybrids![0];assert.deepEqual(h.window.config,hybridConfig());
  assert.equal(h.window.version,'Y/1');assert.equal(h.window.start.tick,0);assert.equal(h.window.end.tick,600);
  assert.ok(h.window.transitions.length>1);
  assert.deepEqual(score.events.map(e=>e.outputBus),h.buses);
  assert.ok(score.outputBuses[1].volume.points!.some(p=>p.value>8));
  assert.deepEqual(eventData(score),eventData(compile("Y555(s110e0'6 | n2e0'6)")));
});
test('growth regimes reuse generators and restore their enclosing musical controls',()=>{
  const source="Y738(G234(s110'1) | S432(n2'1)) t330'1";
  const score=compile(source),again=compile(source);
  assert.deepEqual(score.diagnostics,[]);assert.deepEqual(score,again);
  const outside=score.events.find(e=>e.wave==='t'&&e.freq.start===330)!;
  assert.equal(outside.wave,'t');assert.equal(outside.node,undefined);assert.equal(outside.outputBus,undefined);
  assert.ok(score.events.some(e=>e.node));
  assert.equal(score.hybrids![0].window.config.plasticity,8/9);
});
test('nested Y, named bodies and repeated executions get independent bus ownership',()=>{
  const score=compile("tone=(s110'2) aa=(Y(Y(tone | t220'2) | a330'2)) (aa)2");
  assert.deepEqual(score.diagnostics,[]);assert.equal(score.hybrids!.length,4);
  assert.deepEqual(score.hybrids!.map(h=>h.id),[0,1,2,3]);
  for(const h of score.hybrids!)for(const id of h.buses)assert.equal(score.outputBuses[id].dur,h.duration);
  assert.equal(score.outputBuses[1].parent,0);assert.equal(score.outputBuses[2].parent,0);
});
test('transport loop lowering replays memory rather than initializing again',()=>{
  const source="Y738(s110'2.345 | t220'2.345)";
  const first=compile(source),next=compile(source,3181,1,2.345);
  assert.deepEqual(next.diagnostics,[]);assert.equal(next.randomTimeSource,source);
  for(let q=0;q<2;q++)assert.ok(Math.abs(first.outputBuses[q].volume.end-next.outputBuses[q].volume.start)<1e-12);
  const expected=hybridWindow(hybridConfig([7,3,8]),2.345,2.345);
  assert.deepEqual(next.hybrids![0].window.end,expected.end);
});
test('Y separator is contextual, comments and inner score syntax keep their scopes',()=>{
  const score=compile("Y( s[110 220]'2 # | is only comment text\n | (t330'1)2 )");
  assert.deepEqual(score.diagnostics,[]);assert.equal(score.hybrids![0].window.config.regimes,2);
  for(const source of ["s110 | t220","(s110 | t220)","Y((s110 | t220) | a330)","Y(s[110|220] | a330)"])
    assert.ok(compile(source).diagnostics.length,source);
});
test('unfinished grammar and nested free agents fail explicitly',()=>{
  for(const source of ['Y(s110)','Y(|n2)','Y(s110|)','Y55(s110|n2)','Y5555(s110|n2)','Y(s110|n2','Y[drive](s110|n2)',"Y(s110& | n2)","Y(&(s110)|n2)"])
    assert.ok(compile(source).diagnostics.length,source);
  assert.deepEqual(compile('Y738&(G234(s110)|S432(n2))').diagnostics,[]);
  assert.ok(compile("hidden=(&(s110)) Y(hidden|t220)").diagnostics.length);
});
test('finite lowering enforces horizon, bus and automation budgets',()=>{
  assert.ok(compile("Y(s110'121|t220'121)").diagnostics.length);
  const score=compile("Y(s110'1|t220'2|a330'3)");
  assert.deepEqual(score.diagnostics,[]);assert.equal(score.duration,3);
  for(let i=0;i<3;i++)assert.equal(score.outputBuses[i].dur,3);
  for(const t of [0,.5,1.9,3])assert.ok(Math.abs(score.outputBuses.reduce((sum,b)=>sum+rampValueAt(b.volume,t),0)-9)<1e-12);
  assert.ok(compile('Y('+Array.from({length:17},()=>"s110'1").join('|')+')').diagnostics.length);
});
test('named Y shorthand and contextual Help expose the implemented defaults',()=>{
  const source="organism=Y738(s110'3|t220'3) organism";
  assert.deepEqual(compile(source).diagnostics,[]);
  const command=contextCommandAt(source,source.indexOf('Y738')+2)!;
  assert.equal(command.token,'Y738');assert.ok(helpSections.some(s=>s.title===command.section));
});
test('section inspection keeps process origins and remaps surviving bus identities',()=>{
  const score=compile("{s55'1} ;next Y(s110'2|t220'2)"),selected=sectionScore(score,1);
  assert.deepEqual(score.diagnostics,[]);assert.deepEqual(selected.hybrids![0].buses,[0,1]);
  assert.equal(selected.hybrids![0].t,0);assert.equal(selected.hybrids![0].window.origin,1);
  assert.equal(selected.hybrids![0].window.start.tick,100);
});
test('time rescaling cannot silently desynchronize a hybrid output bus',()=>{
  for(const source of ["aa=Y(s110'2|t220'2) aa'4","(Y(s110'2|t220'2))n4 n8"])
    assert.ok(compile(source).diagnostics.length,source);
});
