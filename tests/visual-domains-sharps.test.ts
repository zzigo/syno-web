import test from 'node:test';
import assert from 'node:assert/strict';
import {visualRanges} from '../src/visuals/visual-ranges';
import {worldRanges} from '../src/packages/world/ranges';

test('sharp notes before visual declarations do not turn closing audio brackets into comments',()=>{
 for(const newline of ['\n','\r\n']){
  const source=["melody=(s_[n4 c# d f# a]'[X . x _]'5)","v[S6(s12:s3i2'10)]",'x[room0[3,4,5]]'].join(newline);
  assert.deepEqual(visualRanges(source).map(r=>source.slice(r.from,r.to)),["v[S6(s12:s3i2'10)]"]);
  assert.deepEqual(worldRanges(source).map(r=>source.slice(r.from,r.to)),['x[room0[3,4,5]]']);
 }
});

test('real comments after sharp notes still protect apparent visual declarations',()=>{
 const source="s[n4 c# d]'2 # v[s99'1] x[hidden]\nv[s12'2]\nx[room0]";
 assert.deepEqual(visualRanges(source).map(r=>source.slice(r.from,r.to)),["v[s12'2]"]);
 assert.deepEqual(worldRanges(source).map(r=>source.slice(r.from,r.to)),['x[room0]']);
});
