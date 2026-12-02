import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {syntaxSpans} from '../src/editor/syntax';

test('a named call accepts sound effects and operations as a suffix',()=>{
  const suffix=compile('soundA= s*\n\nsoundA100r5');
  assert.deepEqual(suffix.diagnostics,[]);
  assert.equal(suffix.events.length,1);
  assert.equal(suffix.events[0].reverb,5);

  const chained=compile('soundA= s*\n\nsoundA100r5v4p0.2');
  assert.deepEqual(chained.diagnostics,[]);
  assert.equal(chained.events[0].reverb,5);
  assert.equal(chained.events[0].volume.start,4);
  assert.equal(chained.events[0].pan.start,0.2);

  const gated=compile("soundA= s*\n\nsoundA100'2");
  assert.deepEqual(gated.diagnostics,[]);
  assert.equal(gated.events[0].dur,2);
});

test('a named number value resolves in numeric positions',()=>{
  const filter=compile('freqOut=500\ns100f100>freqOut');
  assert.deepEqual(filter.diagnostics,[]);
  assert.equal(filter.events[0].filter?.end,500);

  const gain=compile('gain=4\ns100v gain'.replace(' ',''));
  assert.deepEqual(gain.diagnostics,[]);
  assert.equal(gain.events[0].volume.start,4);
});

test('a value can follow a tonal atom directly as its frequency',()=>{
  const triangle=compile('freqOut=500\nafreqOut');
  assert.deepEqual(triangle.diagnostics,[]);
  assert.equal(triangle.events.length,1);
  assert.equal(triangle.events[0].wave,'a');
  assert.equal(triangle.events[0].freq.start,500);

  const withSuffix=compile("freqOut=500\nafreqOut'2r5");
  assert.deepEqual(withSuffix.diagnostics,[]);
  assert.equal(withSuffix.events[0].freq.start,500);
  assert.equal(withSuffix.events[0].dur,2);
  assert.equal(withSuffix.events[0].reverb,5);
});

test('a sound function can carry default arguments',()=>{
  const allDefaults=compile('soundA=s*(440)v*(3)\nsoundA');
  assert.deepEqual(allDefaults.diagnostics,[]);
  assert.equal(allDefaults.events[0].freq.start,440);
  assert.equal(allDefaults.events[0].volume.start,3);

  const firstOnly=compile('soundA=s*(440)v*(3)\nsoundA100');
  assert.deepEqual(firstOnly.diagnostics,[]);
  assert.equal(firstOnly.events[0].freq.start,100);
  assert.equal(firstOnly.events[0].volume.start,3);

  const both=compile('soundA=s*(440)v*(3)\nsoundA100,5');
  assert.deepEqual(both.diagnostics,[]);
  assert.equal(both.events[0].freq.start,100);
  assert.equal(both.events[0].volume.start,5);

  const skipFirst=compile('soundA=s*(440)v*(3)\nsoundA,5');
  assert.deepEqual(skipFirst.diagnostics,[]);
  assert.equal(skipFirst.events[0].freq.start,440);
  assert.equal(skipFirst.events[0].volume.start,5);

  const required=compile('soundA=s*v*\nsoundA100');
  assert.ok(required.diagnostics.some(diagnostic=>/argument 2 has no default/.test(diagnostic.message)));
});

test('a value definition can carry a default argument and become a function',()=>{
  const defaultCall=compile('freq=500>*100\nafreq');
  assert.deepEqual(defaultCall.diagnostics,[]);
  assert.equal(defaultCall.events.length,1);
  assert.equal(defaultCall.events[0].wave,'a');
  assert.equal(defaultCall.events[0].freq.start,500);
  assert.equal(defaultCall.events[0].freq.end,100);

  const passed=compile('freq=500>*100\nsfreq200');
  assert.deepEqual(passed.diagnostics,[]);
  assert.equal(passed.events[0].wave,'s');
  assert.equal(passed.events[0].freq.start,500);
  assert.equal(passed.events[0].freq.end,200);

  const parenthesised=compile('freq=500>*100\nafreq(300)');
  assert.deepEqual(parenthesised.diagnostics,[]);
  assert.equal(parenthesised.events[0].freq.end,300);

  const fixed=compile('freqOut={500>100}\nafreqOut');
  assert.deepEqual(fixed.diagnostics,[]);
  assert.equal(fixed.events[0].freq.start,500);
  assert.equal(fixed.events[0].freq.end,100);

  const required=compile('freq=500>*\nafreq');
  assert.ok(required.diagnostics.some(diagnostic=>/needs an argument/.test(diagnostic.message)));
});

test('a named time value resolves as a gate at the current tempo',()=>{
  const source="pulsoGeneral = n2\n\ns100'pulsoGeneral";
  const s=compile(source);
  assert.deepEqual(s.diagnostics,[]);
  assert.equal(s.events.length,1);
  assert.equal(s.events[0].dur,1);

  const slower=compile("!b60\npulso=b2\ns100'pulso");
  assert.deepEqual(slower.diagnostics,[]);
  assert.equal(slower.events[0].dur,2);
});

test('@ scalar values keep working',()=>{
  const s=compile("@freqOut=500\ns100f100>@freqOut");
  assert.deepEqual(s.diagnostics,[]);
  assert.equal(s.events[0].filter?.end,500);
});

test('a value is not a musical call',()=>{
  const s=compile('pulso=n2\npulso');
  assert.ok(s.diagnostics.some(diagnostic=>/is a value, not a musical call/.test(diagnostic.message)));
});

test('definitions, call sites and value references are highlighted as names',()=>{
  const source='soundA= s*\n\nsoundA100r5\npulsoGeneral = n2\ns100\'pulsoGeneral';
  const spans=syntaxSpans(source);
  const names=spans.filter(span=>span.cls==='syno-name').map(span=>source.slice(span.from,span.to));
  assert.equal(names.filter(name=>name==='soundA').length,2);
  assert.equal(names.filter(name=>name==='pulsoGeneral').length,2);
  const call=spans.find(span=>span.cls==='syno-name'&&span.from===source.indexOf('soundA100'));
  assert.ok(call);

  const atomSource='freqOut=500\nafreqOut';
  const atomSpans=syntaxSpans(atomSource);
  const reference=atomSpans.find(span=>span.cls==='syno-name'&&span.from===atomSource.indexOf('afreqOut')+1);
  assert.ok(reference);
  assert.equal(atomSource.slice(reference!.from,reference!.to),'freqOut');
  assert.ok(atomSpans.some(span=>span.cls==='syno-atom'&&span.from===atomSource.indexOf('afreqOut')));
});
