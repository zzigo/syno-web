import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {vowelsFromText,isVocalText} from '../src/core/vocal-text';

test('text maps to vowel letters, words with no vowel become a',()=>{
  assert.deepEqual(vowelsFromText('hello world'),['e','o','o']);
  assert.deepEqual(vowelsFromText('sky hymn'),['a','a']);
  assert.deepEqual(vowelsFromText('a e i'),['a','e','i']);
  assert.equal(isVocalText('hello'),true);
  assert.equal(isVocalText('a e i o u'),false);
});

test('y accepts a phrase and keeps its gate',()=>{
  const score=compile("!b96\ny[hello world]196'2.4v3");
  assert.deepEqual(score.diagnostics,[]);
  assert.equal(score.events[0].wave,'y');
  assert.deepEqual(score.events[0].vowels,['e','o','o']);
  assert.equal(score.events[0].dur,2.4);
  assert.ok(compile("!b96\ny[]196").diagnostics.length);
});
