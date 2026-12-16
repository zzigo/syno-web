import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {syntaxSpans} from '../src/editor/syntax';

const ok=(source:string)=>{
  const score=compile(source,3181,0);
  assert.deepEqual(score.diagnostics,[],source);
  return score;
};
const durations=(source:string)=>ok(source).events.map(event=>Number(event.dur.toFixed(6)));

test('figure mode after :[n reads bare numbers as note values',()=>{
  const a=ok('!b120 s[n4 c d e f]:[n 8 8 8 8]');
  const b=ok('!b120 s[n4 c d e f]:[n8 n8 n8 n8]');
  assert.equal(a.duration,1);
  assert.deepEqual(a.events.map(e=>[e.t,e.dur]),b.events.map(e=>[e.t,e.dur]));
  assert.deepEqual(durations('!b120 s[n4 c d e f]:[n 8 16 16 8]'),[0.25,0.125,0.125,0.25]);
});

test('the default duration list is seconds and the apostrophe switches to it',()=>{
  const seconds=ok('!b120 s[n4 c d e f]:[2 3 1 .3]');
  assert.equal(seconds.duration,6.3);
  assert.deepEqual(seconds.events.map(e=>[e.t,Number(e.dur.toFixed(6))]),[[0,2],[2,3],[5,1],[6,0.3]]);
  const mixed=ok('!b120 s[n4 c d e f]:[n 8 8 \'1 .25]');
  assert.equal(mixed.duration,1.75);
  assert.deepEqual(mixed.events.map(e=>[e.t,e.dur]),[[0,0.25],[0.25,0.25],[0.5,1],[1.5,0.25]]);
});

test('a duration token may be repeated with )N',()=>{
  const repeated=ok('!b120 s[n4 c d e f]:[n 8)4]');
  const explicit=ok('!b120 s[n4 c d e f]:[n 8 8 8 8]');
  assert.deepEqual(repeated.events.map(e=>[e.t,e.dur]),explicit.events.map(e=>[e.t,e.dur]));
  const melody=ok('!b120 ban[pc e9764e9764]:[n 8 16 16 8 4 8 16)4]');
  const melodyExplicit=ok('!b120 ban[pc e9764e9764]:[n 8 16 16 8 4 8 16 16 16 16]');
  assert.deepEqual(melody.events.map(e=>[e.t,e.dur]),melodyExplicit.events.map(e=>[e.t,e.dur]));
  assert.equal(ok('!b120 s[n4 c d]:[4)2]').duration,8);
  assert.ok(compile('!b120 s[n4 c d]:[n 8)0]').diagnostics.length);
});

test('sample-instrument note durations are absolute and persist until renewed',()=>{
  const one=ok('!b120 ban[n5 c4\'1]');
  assert.equal(one.duration,1);
  assert.equal(one.events[0].dur,1);
  const phrase='!b120 ban[n4 c6\'n8 b4\'n16 a4 g4 f#4.stacc\'n8 a4.sus\'n4 d4\'n8 c4]';
  const score=ok(phrase);
  assert.equal(score.duration,1.875);
  assert.deepEqual(durations(phrase),[0.25,0.125,0.125,0.125,0.25,0.5,0.25,0.25]);
  assert.deepEqual(durations('!b120 ban[n4 c4\'0.25 d4]'),[0.25,0.25]);
});

test('the pc clef works with sample durations and a talea list',()=>{
  assert.deepEqual(durations("!b120 ban[pc 0'n8 4'n16 7'n16 11'n8 2]"),[0.25,0.125,0.125,0.25,0.25]);
  assert.deepEqual(durations('!b120 ban[pc 0 4 7]:[n 8 8 4]'),[0.25,0.25,0.5]);
});

test('ordinary sequence weights are still proportional',()=>{
  const score=ok("s[220'2 330'1]");
  assert.equal(score.duration,1);
  assert.deepEqual(score.events.map(e=>Number(e.dur.toFixed(6))),[0.666667,0.333333]);
});

test('sample durations reject ambiguous combinations',()=>{
  for(const source of [
    "ban[n4 c4'n8 (d4 e4) f4]",
    "ban[n4 c4'n8 d4]:[n8 n8]",
    "ban[n4 c4'n8 d4]'n1",
    "ban[n4 c4'0 d4]"
  ]){
    const score=compile(source);
    assert.ok(score.diagnostics.length,source);
  }
});

test('the colon duration list has its own talea highlight, not a note clef',()=>{
  for(const source of [
    'ban[n4 c6 b4 a4 g4 f#4.stacc a4.sus d4 c4]:[n8 n16 n16 n8 n4 n8 n8 n8]',
    'ban[n4 c6 b4 a4 g4 f#4.stacc a4.sus d4 c4]:[n 8 16 16 8 4 8 8 8]',
    'ban[n4 c6 b4 a4 g4 f#4.stacc a4.sus d4 c4]:[n 8 16 16 \'1 0.25]',
    'ban[pc 0 4 7]:[n 8 16 16]'
  ]){
    const open=source.indexOf(':[')+1, close=source.indexOf(']',open);
    const spans=syntaxSpans(source).filter(span=>span.from>=open&&span.to<=close);
    assert.ok(spans.length>0,source);
    assert.ok(spans.every(span=>span.cls.startsWith('syno-talea')),source);
    assert.ok(!spans.some(span=>span.cls==='syno-clef'||span.cls==='syno-note'),source);
    assert.ok(spans.some(span=>span.cls==='syno-talea-number'),source);
    assert.ok(spans.some(span=>span.cls==='syno-talea-unit'),source);
  }
  const mixed='ban[n4 c6 b4]:[n 8 16 \'1 0.25]';
  const spans=syntaxSpans(mixed).filter(span=>span.from>mixed.indexOf(':['));
  assert.ok(spans.some(span=>span.cls==='syno-talea-time'&&mixed.slice(span.from,span.to)==='0.25'));
  assert.ok(spans.some(span=>span.cls==='syno-talea'&&mixed.slice(span.from,span.to)==="'"));
  const repeated='ban[n4 c d e f]:[n 8)4]';
  const repeatSpans=syntaxSpans(repeated);
  const repeatAt=repeated.indexOf(')');
  assert.ok(repeatSpans.some(span=>span.from===repeatAt&&span.cls==='syno-talea'));
  assert.ok(repeatSpans.some(span=>span.from===repeatAt+1&&span.cls==='syno-talea-number'&&repeated.slice(span.from,span.to)==='4'));
});

test('a per-note musical duration suffix gets the talea hues',()=>{
  const source="ban[n4 c6'n8 b4'n16 a4]";
  const spans=syntaxSpans(source);
  const suffix=source.indexOf("'n8");
  assert.ok(spans.some(span=>span.from===suffix&&span.cls==='syno-talea'));
  assert.ok(spans.some(span=>span.from===suffix+1&&span.cls==='syno-talea-unit'));
  assert.ok(spans.some(span=>span.from===suffix+2&&span.cls==='syno-talea-number'));
});

test('written durations after the apostrophe, colon and section wait keep the talea hues',()=>{
  const cases:[string,string][]=[
    ["s220'n4","'n4"],
    ["s220'2.5","'2.5"],
    ["s220'1/60","'1/60"],
    ["s[220 330]:n4",":n4"],
    ["s[220]'[x . x x]'n4","'n4"],
    ["s[220]'[x . x x]n4","n4"],
    ["s[220]'n4*5v3","'n4*5"],
    ["s[220 330]'n4>n8","'n4>n8"],
    ["s220'1 ;n4 t330'1",";n4"],
    ["n1'n4","'n4"],
  ];
  for(const [source,needle] of cases){
    const at=source.indexOf(needle);
    const spans=syntaxSpans(source).filter(span=>span.from>=at&&span.to<=at+needle.length);
    assert.ok(spans.length>0,source);
    assert.ok(spans.every(span=>span.cls.startsWith('syno-talea')),`${source} => ${spans.map(s=>s.cls).join(',')}`);
  }
});

test('bar-group gates and group duration lists keep the talea hues inside a header',()=>{
  const source="!b60 ban[pc [1 2]'n4*4 [3 4]'n4*4]";
  const positions=[...source.matchAll(/'n4\*4/g)].map(match=>match.index!);
  assert.equal(positions.length,2,source);
  for(const at of positions){
    const spans=syntaxSpans(source).filter(span=>span.from>=at&&span.to<=at+5);
    assert.ok(spans.length>0,source);
    assert.ok(spans.every(span=>span.cls.startsWith('syno-talea')),source);
  }
  const list="!b60 ban[pc [1 2]:[n 4*2 8]'n4]";
  const colon=list.indexOf(':');
  const listSpans=syntaxSpans(list).filter(span=>span.from>=colon&&span.to<=colon+10);
  assert.ok(listSpans.length>0,list);
  assert.ok(listSpans.every(span=>span.cls.startsWith('syno-talea')),list);
});

test('a noise atom before a gate keeps its own colour while the gate is a duration',()=>{
  const source="n1'n4";
  const spans=syntaxSpans(source);
  assert.ok(spans.some(span=>span.from===0&&span.cls==='syno-atom'),source);
  const gate=source.indexOf("'n4");
  assert.ok(spans.some(span=>span.from===gate&&span.cls==='syno-talea'),source);
  assert.ok(spans.some(span=>span.from===gate+1&&span.cls==='syno-talea-unit'),source);
});

test('FM colons and arp apostrophes keep their own colours, not the duration hues',()=>{
  assert.ok(!syntaxSpans('s220:s100').some(span=>span.cls.startsWith('syno-talea')));
  assert.ok(!syntaxSpans('s[220]:[break]').some(span=>span.cls.startsWith('syno-talea')));
  const arp=syntaxSpans("s220'arp5l");
  assert.ok(arp.some(span=>span.cls.startsWith('syno-arp')));
  assert.ok(!arp.some(span=>span.cls.startsWith('syno-talea')));
});
