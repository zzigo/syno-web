import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';

test('a sample sequence can vocode a tuned carrier with s[...]:carrier and w blend',()=>{
  const r=compile("s[bd sd hh sd]:t110w6'0.5v4");
  assert.deepEqual(r.diagnostics,[]);
  const samples=r.events.filter(e=>e.sample);
  assert.ok(samples.length>=3);
  for(const e of samples){
    assert.ok(e.modulation,'carrier modulation present on sample');
    assert.equal(e.modulation!.start,110);
    assert.equal(e.modulatorWave,'t');
    assert.ok(e.vocoderMix,'w blend present');
    assert.equal(e.vocoderMix!.start,6);
  }
});

test('w without a carrier or lyric voice is still rejected',()=>{
  assert.match(compile("s220w4'0.5").diagnostics[0]?.message??'',/vocoder blend/);
  assert.match(compile("s[bd sd]w4'0.5").diagnostics[0]?.message??'',/vocoder blend/);
});

test('a plain sample sequence stays un-vocoded (no carrier, no mix)',()=>{
  const r=compile("s[bd sd hh]'0.5");
  assert.deepEqual(r.diagnostics,[]);
  for(const e of r.events.filter(e=>e.sample)){assert.equal(e.modulation,undefined);assert.equal(e.vocoderMix,undefined);}
});

test('FM on a tonal voice is unaffected by the sample-vocoder path',()=>{
  const r=compile("s440:s100i3'1");
  assert.deepEqual(r.diagnostics,[]);
  const e=r.events[0];assert.ok(e.modulation&&!e.sample&&!e.vocoderMix);
});
