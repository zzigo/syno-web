import assert from 'node:assert/strict';
import test from 'node:test';
import {compile} from '../src/core/parser';
import {syntaxSpans} from '../src/editor/syntax';

test('an instrument keeps its calls and gains the modifiers written after *', () => {
  const piano = compile('pno = pno*r5d.4\npno[pc 0]v2p0.35');
  assert.deepEqual(piano.diagnostics, []);
  assert.equal(piano.events.length, 1);
  assert.equal(piano.events[0].sample?.name, 'piano');
  assert.equal(piano.events[0].reverb, 5);
  assert.equal(piano.events[0].delay?.start, 0.4);
  assert.equal(piano.events[0].pan.start, 0.35);
  assert.equal(piano.events[0].volume.start, 2);

  const written = compile('pno = pno*r5\npno[pc 0]r1');
  assert.deepEqual(written.diagnostics, []);
  assert.equal(written.events[0].reverb, 1);

  const named = compile('hall = pno*r4,2\nhall[pc 0]');
  assert.deepEqual(named.diagnostics, []);
  assert.equal(named.events[0].reverb, 4);
  assert.equal(named.events[0].roomSize, 2);
});

test('a generator can be modified the same way, and a written slot still wins', () => {
  const sine = compile('s = s*p-1r4\ns220');
  assert.deepEqual(sine.diagnostics, []);
  assert.equal(sine.events[0].freq.start, 220);
  assert.equal(sine.events[0].pan.start, -1);
  assert.equal(sine.events[0].reverb, 4);

  const named = compile('warm = s*p0.5\nwarm330');
  assert.deepEqual(named.diagnostics, []);
  assert.equal(named.events[0].freq.start, 330);
  assert.equal(named.events[0].pan.start, 0.5);

  const parameter = compile("base=s*'*f2r3\nbright=base[f7]\nbright220,0.5");
  assert.deepEqual(parameter.diagnostics, []);
  assert.equal(parameter.events[0].freq.start, 220);
});

test('a modified instrument stays green, a step apart from the plain atom', () => {
  const spans = syntaxSpans('pno = pno*r5\npno[pc 0]\ns220');
  const variant = spans.filter(span => span.cls === 'syno-variant').map(span => 'pno = pno*r5\npno[pc 0]\ns220'.slice(span.from, span.to));
  assert.ok(variant.includes('pno'));
  const plain = spans.find(span => span.cls === 'syno-atom' && 'pno = pno*r5\npno[pc 0]\ns220'[span.from] === 's');
  assert.ok(plain);
});

test('Score marks preserve sample instrument and modified instrument highlighting', async () => {
  const {SAMPLE_INSTRUMENT_HEADS}=await import('../src/core/internal-samples');
  for(const head of SAMPLE_INSTRUMENT_HEADS){
    const source=`${head}_[pc 04]:n8`;
    const spans=syntaxSpans(source).filter(span=>span.from<head.length);
    assert.deepEqual(spans,[{from:0,to:head.length,cls:'syno-atom'}],head);
  }
  const source='pno=pno*r5\npno_[pc 04]:n8';
  const at=source.lastIndexOf('pno_');
  assert.deepEqual(syntaxSpans(source).filter(span=>span.from>=at&&span.from<at+3),[{from:at,to:at+3,cls:'syno-variant'}]);
  for(const wave of ['s','t','a','q','n']){
    const source=`${wave}_440`;
    assert.ok(syntaxSpans(source).some(span=>span.from===0&&span.to===1&&span.cls==='syno-atom'),wave);
  }
});
