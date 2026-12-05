import {test} from 'node:test';
import assert from 'node:assert/strict';
import {syntaxSpans} from '../src/editor/syntax';
const marked=(src:string)=>syntaxSpans(src).filter(s=>/cam|shot|entity/.test(s.cls)).map(s=>`${src.slice(s.from,s.to)}=${s.cls.split(' ')[0].replace('syno-','')}`);
test('@cam and @shot mappings have their own highlight, in the score and in listen[]',()=>{
  assert.deepEqual(marked("s110f@cam.speed[2>8]'4"),['@cam=cam-source','.=cam-dot','speed=cam-signal','[=cam-bracket','2=cam-range','>=cam-bracket','8=cam-range',']=cam-bracket']);
  assert.deepEqual(marked("s110@shot.near:3[-1200>1200]'4").slice(0,4),['@shot=shot-source','.=cam-dot','near=cam-signal',':3=cam-signal']);
  assert.ok(marked("x[sphere[room0[1,1,1],.5,listen[g@cam.facing[.7>1]]]]").includes('facing=cam-signal'));
  assert.deepEqual(marked("# f@cam.speed[2>8] in a comment"),[]);
});
test('an entity as source: @pelota.hit has its own colour',()=>{
  assert.deepEqual(marked("s110f@pelota.hit[2>8]'4").slice(0,3),['@pelota=entity-source','.=cam-dot','hit=cam-signal']);
});
