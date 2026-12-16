import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {syntaxSpans} from '../src/editor/syntax';

const ok=(source:string)=>{
  const score=compile(source);
  assert.deepEqual(score.diagnostics,[],source);
  return score;
};
const near=(actual:number,expected:number)=>{
  assert.ok(Math.abs(actual-expected)<1e-9,`${actual} ≠ ${expected}`);
};

test('one to three trailing dots lengthen musical figures',()=>{
  near(ok("!b120 s220'n8.").events[0].dur,0.375);
  near(ok("!b120 s220'n8..").events[0].dur,0.4375);
  near(ok("!b120 s220'n8...").events[0].dur,0.46875);
  near(ok("!b120 s220'n4.").events[0].dur,0.75);
  near(ok("!b120 s220'n3.").events[0].dur,0.25);
  near(ok("!b120 s220'b2.").events[0].dur,1.5);
  near(ok("!b120 s220'n8/3.").events[0].dur,1.125);
  assert.ok(compile("!b120 s220'n8....").diagnostics.length);
});

test('a decimal point followed by digits stays a decimal figure',()=>{
  near(ok("!b120 s220'n8.5").events[0].dur,4/8.5*0.5);
});

test('dotted figures work in the colon duration list and with )N',()=>{
  const list=ok('!b120 s[n4 c d]:[n 8. 16]');
  assert.deepEqual(list.events.map(event=>+event.dur.toFixed(6)),[0.375,0.125]);
  const repeated=ok('!b120 s[n4 c d e f]:[n 8.)4]');
  assert.deepEqual(repeated.events.map(event=>+event.dur.toFixed(6)),[0.375,0.375,0.375,0.375]);
});

test('dotted per-note sample durations persist and keep their selectors',()=>{
  const melody=ok("!b120 ban[n4 c4'n8. d4 e4'n16]");
  assert.deepEqual(melody.events.map(event=>+event.dur.toFixed(6)),[0.375,0.375,0.125]);
  const selected=ok("!b120 ban[n4 c4.stacc'n8. d4]");
  assert.equal(selected.events[0].sample?.name,'ban_stacc_f');
  assert.deepEqual(selected.events.map(event=>+event.dur.toFixed(6)),[0.375,0.375]);
  const delayed=ok("!b120 ban[n4 c4.stacc.d.3'n8.]");
  assert.equal(delayed.events[0].sample?.name,'ban_stacc_f');
  assert.equal(delayed.events[0].delay?.start,0.3);
});

test('dotted durations keep the talea highlight',()=>{
  const source="ban[n4 c4'n8.]";
  const spans=syntaxSpans(source);
  const at=source.indexOf("'n8.");
  assert.ok(spans.some(span=>span.from===at&&span.cls==='syno-talea'));
  assert.ok(spans.some(span=>span.cls==='syno-talea-number'&&source.slice(span.from,span.to)==='8.'));
});
