import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {TRACT_SECTIONS,tractDiameters,vocalTractFrame,vowelArticulation,VOWEL_ARTICULATION} from '../src/core/vocal-tract';

test('!vg selects the vocal tract view',()=>{
  const score=compile("!vg\n!b96\ny[a e i]220'2");
  assert.deepEqual(score.diagnostics,[]);
  assert.equal(score.visualization,'vocalTract');
  assert.equal(score.viewMessages.length,1);
});

test('the tract has 44 tubes and vowels change the shape',()=>{
  assert.equal(TRACT_SECTIONS,44);
  const a=tractDiameters(vowelArticulation('a')),i=tractDiameters(vowelArticulation('i'));
  assert.equal(a.length,44);
  assert.notDeepEqual(a,i);
  for(const d of a) assert.ok(d>=0.18&&Number.isFinite(d));
  assert.ok(Object.keys(VOWEL_ARTICULATION).length===5);
});

test('the frame follows the y event on the score clock',()=>{
  const events=[{t:0,dur:3,wave:'y',vowels:['a','e','i']}];
  assert.equal(vocalTractFrame(events,0)?.vowel,'a');
  assert.equal(vocalTractFrame(events,1.2)?.vowel,'e');
  assert.equal(vocalTractFrame(events,2.6)?.vowel,'i');
  assert.equal(vocalTractFrame(events,0)?.progress,0);
  assert.equal(vocalTractFrame([{t:0,dur:1,wave:'s'}],0),undefined);
});
