// SPDX-License-Identifier: 0BSD
import test from 'node:test';
import assert from 'node:assert/strict';
import {commentRanges} from '../src/editor/hide-comments';

test('expert mode hides # comments as the parser reads them, never sharps or #> commands',()=>{
  const doc="# title\ns[c#4 e4]'1  # trailing note\n  # indented\n#> switchRate.12\nc#4";
  const hidden=commentRanges(doc).map(r=>doc.slice(r.from,r.to));
  assert.deepEqual(hidden,['# title','  # trailing note','  # indented']);
  assert.deepEqual(commentRanges(doc).map(r=>r.line),[true,false,true]);
});
