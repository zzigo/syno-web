import test from 'node:test';
import assert from 'node:assert/strict';
import {compile,eventData} from '../src/core/parser';
import {musicalCanonical,setViewMessage} from '../src/core/visualization';
import {systemsFrame} from '../src/core/systems-view';
import {syntaxSpans} from '../src/editor/syntax';
import {contextCommandAt} from '../src/core/context-command';
const body="Y550(s110e0'8 | t220e0'8)";
test('systems is a view-only message with complete highlighting and help',()=>{
 const a=compile(body),b=compile('!vsystems\n'+body);
 assert.deepEqual(b.diagnostics,[]);assert.equal(b.visualization,'systems');
 assert.equal(musicalCanonical(a.canonical),musicalCanonical(b.canonical));
 assert.deepEqual(eventData(a),eventData(b));
 assert.ok(syntaxSpans('!vsystems\n'+body).some(s=>s.from===0&&s.to===9));
 assert.equal(contextCommandAt('!vsystems\n'+body,5,b)?.section,'Systems view · !vsystems');
 for(const mode of ['systems','cube'] as const){
  const source=setViewMessage('!vsystems\n'+body,mode,[]);
  assert.deepEqual(compile(source).diagnostics,[]);
  assert.equal(compile(source).visualization,mode);
 }
 assert.ok(compile('( !vsystems s110 )').diagnostics.length);
});
test('systems observes compiled snapshots and bus weights without mutating history',()=>{
 const score=compile(body),h=score.hybrids![0],before=JSON.stringify(score);
 for(const local of [0,.01,1.234,3,7.99,8]){
  const f=systemsFrame(score,h,local);
  const sample=h.window.samples[Math.min(h.window.samples.length-1,Math.floor(local/.01+1e-8))];
  assert.equal(f.sample,sample);assert.ok(Math.abs(f.weights.reduce((a,b)=>a+b,0)-1)<1e-8);
  assert.ok(f.refractoryRemaining>=0);
 }
 assert.equal(systemsFrame(score,h,9).active,false);
 assert.equal(JSON.stringify(score),before);
});
test('systems distinguishes host genealogy and rejects records from another seed',()=>{
 const score=compile('Y550&(s110 | t220)'),h=score.hybrids![0];
 const history={run:1,source:score.canonical,seed:score.seed,initialSource:score.canonical,processes:[{id:h.id,rails:{maxNodes:2},graph:{revision:0,nodes:[{id:'root'}]}}],records:[{process:h.id,run:1,accepted:false,reason:'inactive-regime'},{process:h.id,run:0,accepted:true}]} as any;
 assert.equal(systemsFrame(score,h,0,history).records.length,1);
 assert.equal(systemsFrame(score,h,0,{...history,seed:1}).owned,undefined);
});
