import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';

test('!mdev accepts both = and compact forms',()=>{
 for(const s of ['!mdev4','!mdev=4','!mdev 4']){
  const r=compile(`${s}\ns220'1`);
  assert.deepEqual(r.diagnostics,[],s);
  assert.equal(r.midiDevice,4,s);
 }
 const named=compile('!mdev"Klais"\ns220\'1');
 assert.equal(named.midiDevice,'Klais');
});
