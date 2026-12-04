import test from 'node:test';
import assert from 'node:assert/strict';
import {parseArpNote,arpNoteOffsets,arpNoteUnitSeconds} from '../src/core/arp-note';

test('bare arp on a note is a tap with three steps',()=>{
  const {spec}=parseArpNote('arp');
  assert.deepEqual(spec.intervals,[0,0,0]);
  assert.equal(spec.count,3);
  assert.equal(arpNoteUnitSeconds(spec,2),1);
});

test('fifths accumulate and the unit forms all work',()=>{
  const fifths=parseArpNote("arp7'/2)3").spec;
  assert.deepEqual(fifths.intervals,[0,7,14]);
  assert.equal(arpNoteUnitSeconds(fifths,2),1);
  const figure=parseArpNote("arp7'n8)4").spec;
  assert.deepEqual(figure.intervals,[0,7,14,21]);
  assert.equal(arpNoteUnitSeconds(figure,2,60),.5);
  const seconds=parseArpNote("arp7'0.25)2").spec;
  assert.equal(arpNoteUnitSeconds(seconds,2),.25);
});

test('interval lists are explicit transpositions and l loops them',()=>{
  const list=parseArpNote('arp[0 7 14 7 0]').spec;
  assert.deepEqual(list.intervals,[0,7,14,7,0]);
  assert.deepEqual(arpNoteOffsets(list),[0,7,14,7,0]);
  const looped=parseArpNote('arpl[0 5 10]').spec;
  assert.deepEqual(arpNoteOffsets(looped),[0,5,10,5]);
  assert.deepEqual(parseArpNote('arpl7)2').spec.intervals,[0,7]);
});

test('bad note arps are rejected precisely',()=>{
  assert.throws(()=>parseArpNote('arp99'),/-36…36|36/);
  assert.throws(()=>parseArpNote("arp7'/0"),/1…\/16/);
  assert.throws(()=>parseArpNote('arp[0 7'),/]/);
  assert.throws(()=>parseArpNote("arp7'x"),/unit/);
});
