import test from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../src/core/parser';
import { probabilisticSilence } from '../src/core/silence';
import { syntaxSpans } from '../src/editor/syntax';

test('sometimes ?[...] (50%) and sometimesBy ?N[...] / ?0.25[...] apply per-step transformations deterministically', () => {
  // s[(hh)8]'n8?[o-1] — Strudel s("hh*8").sometimes(x => x.speed(0.5))
  const src = "s[(hh)8]'n8?[o-1]";
  const c0 = compile(src, 3181, 0);
  const c0Repeat = compile(src, 3181, 0);
  assert.deepEqual(c0.diagnostics, []);
  assert.equal(c0.events.length, 8);
  assert.equal(c0.randomTimeSource, src);
  assert.deepEqual(
    c0.events.map(e => [e.freq.start, e.sampleExplicitFreq]),
    c0Repeat.events.map(e => [e.freq.start, e.sampleExplicitFreq])
  );

  // Across 20 cycles (160 steps), ~50% should be half-speed (110 Hz, sampleExplicitFreq=true) and ~50% normal (220 Hz, false)
  let shifted = 0;
  let total = 0;
  for (let cyc = 0; cyc < 20; cyc++) {
    const score = compile(src, 3181, cyc);
    for (const ev of score.events) {
      total++;
      if (ev.sampleExplicitFreq && Math.abs(ev.freq.start - 110) < 1e-6) shifted++;
      else assert.equal(ev.freq.start, 220);
    }
  }
  assert.ok(shifted > total * 0.32 && shifted < total * 0.68, `Expected ~50% hits, got ${shifted}/${total}`);

  // ?2[...] = 20% probability, ?0.8[...] = 80% probability
  let hits20 = 0;
  let hits80 = 0;
  for (let cyc = 0; cyc < 25; cyc++) {
    for (const ev of compile("s[(hh)8]'n8?2[d0.25p-0.8]", 3181, cyc).events) {
      if (ev.delay?.start === 0.25 && ev.pan.start === -0.8) hits20++;
    }
    for (const ev of compile("s[(hh)8]'n8?0.8[r6]", 3181, cyc).events) {
      if (ev.reverb === 6) hits80++;
    }
  }
  assert.ok(hits20 > 15 && hits20 < 75, `Expected ~20% of 200, got ${hits20}`);
  assert.ok(hits80 > 125 && hits80 < 190, `Expected ~80% of 200, got ${hits80}`);
});

test('discrete notes, chained ?N[...] blocks, staccato (.), silence (~), waveform swap, and active traces', () => {
  const src = "s[n4 c d f g]'n8?1.0[o+1a f1600 .]";
  const res = compile(src, 3181, 0);
  assert.deepEqual(res.diagnostics, []);
  // Works even in default !sc without merging into 1 note when conditionals are attached!
  assert.equal(res.events.length, 4);
  // c4=261.63 transposed +1 octave => 523.25 Hz, waveform swapped to 'a', filter=1600, staccato gate (0.3 * 0.25 = 0.075s)
  assert.ok(Math.abs(res.events[0].freq.start - 523.2511) < 0.1);
  assert.equal(res.events[0].wave, 'a');
  assert.equal(res.events[0].filter?.start, 1600);
  assert.ok(Math.abs(res.events[0].dur - 0.075) < 1e-6);

  // Active trace includes the conditional block when triggered, and omits it when ?0[...] (0%) misses
  const condFrom = src.indexOf('?1.0[');
  assert.ok(res.events[0].traces.some(tr => tr.from === condFrom && tr.to === src.length));
  const never = compile("s[n4 c d]'n8?0[o+1]", 3181, 0);
  assert.ok(never.events.every(e => !e.traces.some(tr => src.slice(tr.from, tr.to).startsWith('?'))));

  // Conditional ~ mutes via restGates & zero volume while preserving score duration and bus safety
  const mutedBus = compile("{s[bd sn]'n4?1.0[~]}r5", 3181, 0);
  assert.deepEqual(mutedBus.diagnostics, []);
  assert.equal(mutedBus.duration, 1);
  assert.ok(mutedBus.events.every(e => probabilisticSilence(e.restGates, 3181, 0) && e.volume.start === 0));
});

test('chords share a single roll per onset, and groups (…)?N[...] share a single roll per execution (someCyclesBy)', () => {
  const chordSrc = "s[c/d fm7 bb7+]'[x x x]?5[o+1r7]";
  for (let cyc = 0; cyc < 12; cyc++) {
    const score = compile(chordSrc, 3181, cyc);
    assert.deepEqual(score.diagnostics, []);
    const onsets = [...new Set(score.events.map(e => Number(e.t.toFixed(4))))];
    for (const t of onsets) {
      const voices = score.events.filter(e => Math.abs(e.t - t) < 1e-6);
      assert.ok(voices.length >= 4);
      // Either ALL voices of the chord got r7, or NONE of them did — never torn apart!
      const withRev = voices.filter(v => v.reverb === 7).length;
      assert.ok(withRev === 0 || withRev === voices.length);
    }
  }

  // Group-level (…)?4[o-1fh400h4]: all events inside the group share one roll per cycle
  const groupSrc = "(s220'0.5 t330'0.5)?5[o-1fh400h4]";
  let triggeredCycles = 0;
  for (let cyc = 0; cyc < 24; cyc++) {
    const score = compile(groupSrc, 3181, cyc);
    assert.equal(score.events.length, 2);
    const e0 = score.events[0], e1 = score.events[1];
    assert.equal(e0.chop === 4, e1.chop === 4, 'Both group events must share the same cycle roll');
    if (e0.chop === 4) {
      triggeredCycles++;
      assert.ok(Math.abs(e0.freq.start - 110) < 1e-6);
      assert.ok(Math.abs(e1.freq.start - 165) < 1e-6);
      assert.equal(e0.filterType, 'highpass');
    }
  }
  assert.ok(triggeredCycles > 4 && triggeredCycles < 20);
});

test('experimental electronics: conditional FM cross-mod, sample vocoding, and Karplus waveguide pitch jump', () => {
  // Conditional FM modulator + index + comb delay, and FM ratio preservation on o+1
  const fmRatio = compile("s220:s330i3'1?1.0[o+1i+5d0.014]", 3181, 0);
  assert.deepEqual(fmRatio.diagnostics, []);
  assert.equal(fmRatio.events[0].freq.start, 440);
  assert.equal(fmRatio.events[0].modulation?.start, 660);
  assert.equal(fmRatio.events[0].index.start, 8);
  assert.equal(fmRatio.events[0].delay?.start, 0.014);

  // Sample cross-vocoder injected conditionally (:a110w8)
  const voc = compile("s[bd sn]'n8?1.0[:a110w8]", 3181, 0);
  assert.deepEqual(voc.diagnostics, []);
  assert.equal(voc.events[0].modulatorWave, 'a');
  assert.equal(voc.events[0].modulation?.start, 110);
  assert.equal(voc.events[0].vocoderMix?.start, 8);

  // Feedback waveguide delay halves on o+1 (+1 octave physical resonance)
  const wg = compile("({n1v0.03'0.02e0}d0.014g0.95f6x0.4v1.1'1.5)?1.0[o+1]", 3181, 0);
  assert.deepEqual(wg.diagnostics, []);
  assert.equal(wg.feedback.length, 1);
  assert.ok(Math.abs(wg.feedback[0].delay.start - 0.007) < 1e-6);
});

test('editor syntax highlighting distinguishes ?N[...] frame, modifiers, numbers, and staccato/silence', () => {
  const src = "s[(hh)8]'n8?4[o-1d0.25~.]";
  const spans = syntaxSpans(src);
  assert.ok(spans.some(s => s.cls === 'syno-clef' && src.slice(s.from, s.to) === '?'));
  assert.ok(spans.some(s => s.cls === 'syno-number' && src.slice(s.from, s.to) === '4'));
  assert.ok(spans.some(s => s.cls === 'syno-modifier' && src.slice(s.from, s.to) === 'o'));
  assert.ok(spans.some(s => s.cls === 'syno-number' && src.slice(s.from, s.to) === '-1'));
  assert.ok(spans.some(s => s.cls === 'syno-modifier' && src.slice(s.from, s.to) === 'd'));
  assert.ok(spans.some(s => s.cls === 'syno-number' && src.slice(s.from, s.to) === '0.25'));
  assert.ok(spans.some(s => s.cls === 'syno-timeshift' && src.slice(s.from, s.to) === '~'));
  assert.ok(spans.some(s => s.cls === 'syno-timeshift' && src.slice(s.from, s.to) === '.'));
});
