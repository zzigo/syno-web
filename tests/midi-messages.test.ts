import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';

test('!mlist is accepted at score level',()=>{
  const score=compile("!mlist\ns100'1");
  assert.deepEqual(score.diagnostics,[]);
  assert.equal(score.midiList,true);
  assert.equal(score.events.length,1);
});

test('!mdev selects by number or by name',()=>{
  const byIndex=compile('!mdev=2\ns100\'1');
  assert.deepEqual(byIndex.diagnostics,[]);
  assert.equal(byIndex.midiDevice,2);
  const byName=compile('!mdev="Klais console"\ns100\'1');
  assert.deepEqual(byName.diagnostics,[]);
  assert.equal(byName.midiDevice,'Klais console');
});

test('!mdev rejects a bad selector and stays score level',()=>{
  assert.ok(compile('!mdev=99\ns100\'1').diagnostics.length);
  assert.ok(compile('!mdev\ns100\'1').diagnostics.length);
  assert.ok(compile('s\n!mlist\'1').diagnostics.length);
});
