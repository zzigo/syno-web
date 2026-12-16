import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';

const phrase='!sx\naa=(s[110 220 330 440]:n8)\n';
const cells=(source:string,elapsed:number,cycle=0)=>{
  const score=compile(source,3181,cycle,elapsed);
  assert.deepEqual(score.diagnostics,[]);
  return score.events.filter(e=>e.sequence?.name==='aa').sort((a,b)=>a.t-b.t).map(e=>[+e.t.toFixed(6),e.freq.start]);
};

test('F parses a score-level gradual phase path and rejects missing pieces',()=>{
  const ok=compile(phrase+"F aa 0>2'2\naa");
  assert.deepEqual(ok.diagnostics,[]);
  assert.ok(ok.randomTimeSource);
  assert.ok(compile(phrase+"F aa 0>8\naa").diagnostics.length>0,'a ramp needs a duration or @keypoints');
  assert.ok(compile(phrase+"F missing 0>2'2\naa").diagnostics.length>0,'the target must be a named expression');
  assert.ok(compile(phrase+"F aa 0>2'2\n!sc aa").diagnostics.length>0,'a merged continuous voice is not phased');
});

test('F slides the cell grid by fractional cells, wraps in the phrase period and keeps the loop clock',()=>{
  const source=phrase+"F aa 0>2'2\naa";
  assert.deepEqual(cells(source,.5),[[.125,110],[.375,220],[.625,330],[.875,440]]);
  assert.deepEqual(cells(source,1),[[0,440],[.25,110],[.5,220],[.75,330]]);
  assert.equal(compile(source,3181,0,1).duration,1);
});

test('whole-cell F phase matches the discrete future rotation and both add',()=>{
  const future=compile(phrase+'!f1:1 aa 1\naa',3181,0,1);
  const gradual=compile(phrase+"F aa 0>1'1\naa",3181,0,1);
  assert.deepEqual(cells(phrase+"F aa 0>1'1\naa",1),future.events.filter(e=>e.sequence?.name==='aa').sort((a,b)=>a.t-b.t).map(e=>[+e.t.toFixed(6),e.freq.start]));
  assert.deepEqual(gradual.diagnostics,[]);
  assert.deepEqual(cells(phrase+"!f1:1 aa 1\nF aa 0>1'2\naa",1),[[.125,440],[.375,110],[.625,220],[.875,330]]);
});

test('F accepts absolute keypoints and explicit segment holds',()=>{
  assert.deepEqual(cells(phrase+"F aa 0@0>1@1\naa",.5),[[.125,110],[.375,220],[.625,330],[.875,440]]);
  assert.deepEqual(cells(phrase+"F aa 0>0'1>1'1\naa",1.5),[[.125,110],[.375,220],[.625,330],[.875,440]]);
});
