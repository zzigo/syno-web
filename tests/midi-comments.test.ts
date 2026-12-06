import test from 'node:test';
import assert from 'node:assert/strict';
import {midiListCommentBlock,upsertMidiListComments} from '../src/core/midi-comments';

test('the MIDI input list is written as comments', () => {
  const block = midiListCommentBlock([{index:1,name:'Klais'},{index:2,name:'IAC Driver Bus 1'}]);
  assert.equal(block, ['# MIDI inputs · !mlist','# 1 · Klais','# 2 · IAC Driver Bus 1','# /MIDI inputs'].join('\n'));
  assert.ok(midiListCommentBlock([]).includes('# none'));
  assert.ok(midiListCommentBlock([], 'permission denied').includes('# unavailable: permission denied'));
});

test('the block is inserted after !mlist and replaced in place', () => {
  const block = midiListCommentBlock([{index:1,name:'Keys'}]);
  const once = upsertMidiListComments('!mlist\ns220\'1', block);
  assert.equal(once, ['!mlist', ...block.split('\n'), 's220\'1'].join('\n'));
  const twice = upsertMidiListComments(once, midiListCommentBlock([{index:1,name:'Keys 2'}]));
  assert.equal(twice.match(/MIDI inputs · !mlist/g)?.length, 1);
  assert.ok(twice.includes('# 1 · Keys 2'));
  assert.ok(!twice.includes('# 1 · Keys\n'));
  assert.ok(twice.includes("s220'1"));
});

test('a source without !mlist is left unchanged', () => {
  const source = 's220\'1\n# !mlist in a comment';
  assert.equal(upsertMidiListComments(source, midiListCommentBlock([])), source);
});
