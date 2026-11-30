import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';

test('a sample carries a scrub pattern reusing the sequence grammar',()=>{
  const r=compile("s[switchangel/pad swpad:0[(0.1)2 .25'3 (0.7)2 0.8:1.5]]'4");
  assert.deepEqual(r.diagnostics,[]);
  const scrub=r.events[0].sample!.scrub!;
  assert.deepEqual(scrub,[
    {pos:0.1},{pos:0.1},{pos:0.25,hold:3},{pos:0.7},{pos:0.7},{pos:0.8,speed:1.5}
  ]);
});

test('a scrub group is accumulable: (0.8\'3:1.5)2 repeats position, hold and speed',()=>{
  const scrub=compile("s[switchangel/pad swpad:0[(0.8'3:1.5)2]]'4").events[0].sample!.scrub!;
  assert.deepEqual(scrub,[{pos:0.8,hold:3,speed:1.5},{pos:0.8,hold:3,speed:1.5}]);
});

test('~ is a silent scrub slot',()=>{
  const scrub=compile("s[yaxu/clean-breaks amen[0.1 ~ 0.5]]'2").events[0].sample!.scrub!;
  assert.deepEqual(scrub,[{pos:0.1},{pos:0,rest:true},{pos:0.5}]);
});

test('github:owner/repo Strudel shorthand loads the repo by name',()=>{
  const r=compile("s[github:switchangel/pad swpad:0 swpad:1]'1");
  assert.deepEqual(r.diagnostics,[]);
  assert.ok(r.events.every(e=>e.sample!.repo==='switchangel/pad'&&e.sample!.name==='swpad'));
  assert.deepEqual(r.events.map(e=>e.sample!.index),[0,1]);
});

test('scrub positions and speeds are validated',()=>{
  assert.match(compile("s[yaxu/clean-breaks amen[1.5]]'2").diagnostics[0].message,/position is 0..1/);
  assert.match(compile("s[yaxu/clean-breaks amen[0.5:99]]'2").diagnostics[0].message,/-16..16/);
});

test('a scrub position can be a variable',()=>{
  const scrub=compile("@p = 0.33\ns[yaxu/clean-breaks amen[@p 0.7]]'2").events[0].sample!.scrub!;
  assert.deepEqual(scrub,[{pos:0.33},{pos:0.7}]);
});

test('a negative scrub speed is allowed (reverse) and mirrors the position',()=>{
  const scrub=compile("s[switchangel/pad swpad:0[.6:-.3]]'2").events[0].sample!.scrub!;
  assert.deepEqual(scrub,[{pos:0.6,speed:-0.3}]);
  assert.match(compile("s[yaxu/clean-breaks amen[0.5:0]]'2").diagnostics[0].message,/not 0/);
  assert.match(compile("s[yaxu/clean-breaks amen[0.5:-20]]'2").diagnostics[0].message,/-16..16/);
});
