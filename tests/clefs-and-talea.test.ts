import test from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../src/core/parser';
import { syntaxSpans } from '../src/editor/syntax';

test('syNo clefs inside [...] resolve chords, American notes, proto-LilyPond octaves, MIDI notes, and mixed clefs', () => {
  // 1. Default [...] treats c4 and c7 as chords (Csus4, C7), and rejects ambiguous bare c3 without n clef
  const chordDefault = compile("s[c/d c4 c7]'pad'1");
  assert.deepEqual(chordDefault.diagnostics, []);
  assert.ok(chordDefault.events.length >= 9);
  assert.ok(chordDefault.events.every(e => !!e.chord));

  const bareAmbiguous = compile('s[c3 d3]');
  assert.equal(bareAmbiguous.diagnostics.length, 1);
  assert.match(bareAmbiguous.diagnostics[0].message, /requires a note clef/i);

  // 2. American note clef: s[n c4 d4]
  const american = compile("!sa\ns[n c4 d4]'0.5");
  assert.deepEqual(american.diagnostics, []);
  assert.equal(american.events.length, 2);
  assert.ok(Math.abs(american.events[0].freq.start - 261.6256) < 0.05);
  assert.ok(Math.abs(american.events[1].freq.start - 293.6648) < 0.05);

  // 3. Proto-LilyPond octave clef: s[n4 c d] and register shifts + / -
  const lily = compile("!sa\ns[n4 c d +c]'0.5");
  assert.deepEqual(lily.diagnostics, []);
  assert.equal(lily.events.length, 3);
  assert.ok(Math.abs(lily.events[0].freq.start - 261.6256) < 0.05);
  assert.ok(Math.abs(lily.events[1].freq.start - 293.6648) < 0.05);
  assert.ok(Math.abs(lily.events[2].freq.start - 523.2511) < 0.05);

  // 4. MIDI note clef: s[m 60 62]
  const midi = compile("!sa\ns[m 60 62]'0.5");
  assert.deepEqual(midi.diagnostics, []);
  assert.equal(midi.events.length, 2);
  assert.ok(Math.abs(midi.events[0].freq.start - 261.6256) < 0.05);
  assert.ok(Math.abs(midi.events[1].freq.start - 293.6648) < 0.05);

  // 5. Mixed clefs inside one bracket: s[c/d dm m60 62 nd5]
  const mixed = compile("!sa\ns[c/d dm m60 62 nd5]'pad'0.5");
  assert.deepEqual(mixed.diagnostics, []);
  const onsets = [...new Set(mixed.events.map(e => Number(e.t.toFixed(4))))];
  assert.deepEqual(onsets, [0, 0.5, 1, 1.5, 2]);
  // Slot 0 & 1 are polyphonic chords; slot 2 (m60), slot 3 (62), slot 4 (nd5 = 587.33 Hz) are single notes
  const at1 = mixed.events.filter(e => Math.abs(e.t - 1) < 1e-6);
  const at15 = mixed.events.filter(e => Math.abs(e.t - 1.5) < 1e-6);
  const at2 = mixed.events.filter(e => Math.abs(e.t - 2) < 1e-6);
  assert.equal(at1.length, 1);
  assert.ok(Math.abs(at1[0].freq.start - 261.6256) < 0.05);
  assert.equal(at15.length, 1);
  assert.ok(Math.abs(at15[0].freq.start - 293.6648) < 0.05);
  assert.equal(at2.length, 1);
  assert.ok(Math.abs(at2[0].freq.start - 587.3295) < 0.05);
});

test('Chords with Talea default to intact pad block chords unless alberti/strum/up/down is explicit', () => {
  const padTalea = compile("s[c/d f g]'[x x x]");
  assert.deepEqual(padTalea.diagnostics, []);
  const onsets = [...new Set(padTalea.events.map(e => Number(e.t.toFixed(4))))];
  assert.equal(onsets.length, 3, 'Three chord hits, not unfolded into 12 Alberti sub-notes');
  // Every hit sounds multiple chord voices simultaneously
  for (const t of onsets) {
    const voices = padTalea.events.filter(e => Math.abs(e.t - t) < 1e-6);
    assert.ok(voices.length >= 4, `Expected full chord voicing at t=${t}`);
  }
});

test('Drumset effects (dotted and compact) and clef syntax highlighting', () => {
  const dotted = compile("s[bd sn.d.3 hh.p-1]");
  assert.deepEqual(dotted.diagnostics, []);
  assert.equal(dotted.events.length, 3);
  assert.equal(dotted.events[1].sample?.name, 'sn');
  assert.equal(dotted.events[1].delay?.start, 0.3);
  assert.equal(dotted.events[2].sample?.name, 'hh');
  assert.equal(dotted.events[2].pan.start, -1);

  const compact = compile("s[bd snd.3 hhp-1d.3]");
  assert.deepEqual(compact.diagnostics, []);
  assert.equal(compact.events.length, 3);
  assert.equal(compact.events[1].sample?.name, 'sn');
  assert.equal(compact.events[1].delay?.start, 0.3);
  assert.equal(compact.events[2].sample?.name, 'hh');
  assert.equal(compact.events[2].pan.start, -1);
  assert.equal(compact.events[2].delay?.start, 0.3);

  // Verify highlighting spans for mixed clefs and drum FX
  const mixedSrc = 's[c/d dm m60 62 nd5]';
  const mSpans = syntaxSpans(mixedSrc);
  const spanFor = (txt: string, cls: string) =>
    mSpans.some(s => s.cls === cls && mixedSrc.slice(s.from, s.to) === txt);
  assert.ok(spanFor('c/d', 'syno-pitch'));
  assert.ok(spanFor('dm', 'syno-pitch'));
  assert.ok(spanFor('m', 'syno-clef'));
  assert.ok(spanFor('60', 'syno-midi'));
  assert.ok(spanFor('62', 'syno-midi'));
  assert.ok(spanFor('n', 'syno-clef'));
  assert.ok(spanFor('d5', 'syno-note'));

  const drumSrc = 's[bd sn.d.3 hhp-1d.3]';
  const dSpans = syntaxSpans(drumSrc);
  assert.ok(dSpans.some(s => s.cls === 'syno-atom' && drumSrc.slice(s.from, s.to) === 'sn'));
  assert.ok(dSpans.some(s => s.cls === 'syno-timeshift' && drumSrc.slice(s.from, s.to) === '.'));
  assert.ok(dSpans.some(s => s.cls === 'syno-atom' && drumSrc.slice(s.from, s.to) === 'hh'));
  assert.equal(
    dSpans.filter(s => s.cls === 'syno-modifier' && ['d', 'p'].includes(drumSrc.slice(s.from, s.to))).length,
    3
  );
  assert.equal(
    dSpans.filter(s => s.cls === 'syno-number' && ['.3', '-1'].includes(drumSrc.slice(s.from, s.to))).length,
    3
  );
});

test('Direct s[x X x. x_] and Talea X accent + x. staccato + x_ tie', () => {
  // Direct s[x X] works even in default !sc mode with strong accent contrast
  const direct = compile('s[x X]v4');
  assert.deepEqual(direct.diagnostics, []);
  assert.equal(direct.events.length, 2);
  assert.equal(direct.events[0].volume.start, 4);
  assert.ok(direct.events[1].volume.start > 6.5);

  // Even at v9, X remains louder than x via headroom scaling
  const loud = compile('s[x X]v9');
  assert.deepEqual(loud.diagnostics, []);
  assert.ok(loud.events[1].volume.start > loud.events[0].volume.start * 1.5);

  // Staccato x. shortens gate while preserving step grid; x_ elongates
  const artic = compile("s[bd sn]'[x. x_ .]'4");
  assert.deepEqual(artic.diagnostics, []);
  // 4 steps across 4s (x., x, _, .): step 0 at t=0 has staccato dur=0.3s; step 1 at t=1 is tied across step 2 => dur=2.0s
  assert.equal(artic.events.length, 2);
  assert.equal(artic.events[0].t, 0);
  assert.ok(Math.abs(artic.events[0].dur - 0.3) < 1e-6);
  assert.equal(artic.events[1].t, 1);
  assert.ok(Math.abs(artic.events[1].dur - 2.0) < 1e-6);
});

test("Tuplet figures: 'n4 quarter, 'n3 eighth-triplet, 'n5 quintuplet, 'n7 septuplet", () => {
  // At 60 BPM, 1 quarter beat = 1.0s
  const q = compile("!b60 s100'n4");
  const n3 = compile("!b60 s100'n3");
  const n5 = compile("!b60 s100'n5");
  const n7 = compile("!b60 s100'n7");
  assert.ok(Math.abs(q.events[0].dur - 1) < 1e-6);
  assert.ok(Math.abs(n3.events[0].dur - 1 / 3) < 1e-6);
  assert.ok(Math.abs(n5.events[0].dur - 1 / 5) < 1e-6);
  assert.ok(Math.abs(n7.events[0].dur - 1 / 7) < 1e-6);
});

test('Real cyclic Talea isorhythm unfolds full Color x Talea cycle and attaches active Talea traces', () => {
  const src = "s[100 200 300]'[(x [x . .])2]";
  const res = compile(src);
  assert.deepEqual(res.diagnostics, []);
  // Color C=3 (100, 200, 300), Talea H=4 hits per pass => R=3 passes = 12 events!
  assert.equal(res.events.length, 12);
  assert.deepEqual(
    res.events.map(e => e.freq.start),
    [100, 200, 300, 100, 200, 300, 100, 200, 300, 100, 200, 300]
  );
  // Every event carries both its pitch token trace AND its active Talea 'x' token trace
  const bracketIdx = src.indexOf("'[(x");
  for (const ev of res.events) {
    assert.ok(
      ev.traces.some(tr => tr.from > bracketIdx && src.slice(tr.from, tr.to) === 'x'),
      'Expected active Talea x trace on emitted event'
    );
  }
});

test('Random ? in Talea varies deterministically across cycles', () => {
  const src = "s[100 200 300]'[x ? [ . x ?]]";
  const c0 = compile(src, 3181, 0);
  const c0Again = compile(src, 3181, 0);
  assert.deepEqual(c0.diagnostics, []);
  assert.equal(c0.randomTimeSource, src);
  assert.deepEqual(c0.events.map(e => e.t), c0Again.events.map(e => e.t));

  // Across cycles 0..7, probabilistic '?' steps produce varying onset counts/patterns
  const patterns = new Set(
    Array.from({ length: 8 }, (_, cyc) =>
      compile(src, 3181, cyc).events.map(e => e.t.toFixed(3)).join(',')
    )
  );
  assert.ok(patterns.size >= 2, 'Expected ? in Talea to vary across cycles');
});

test('Slash-chord local modifiers (db/f.d.3) and sharp inversions (g/f#) compile and highlight without comment leak', () => {
  const src = "s[c c f g7 c- d-7 c-/eb eb/f db/f.d.3 d9/f g9 g/f# cm/eb d7 ab9 cm/g bb/g ab/g'3]'1v4r2";
  const res = compile(src);
  assert.deepEqual(res.diagnostics, []);

  // db/f.d.3 must emit chord 'db/f' with local delay 0.3, not get swallowed as a repo!
  const delayedEvents = res.events.filter(e => e.delay && Math.abs(e.delay.start - 0.3) < 1e-6);
  assert.ok(delayedEvents.length >= 4, 'Expected Db/F chord voices with delay 0.3');
  assert.ok(delayedEvents.every(e => e.chord?.name === 'db/f'));

  // g/f# must emit chord 'g/f#' and all subsequent chords (cm/eb .. ab/g) must emit too
  assert.ok(res.events.some(e => e.chord?.name === 'g/f#'));
  assert.ok(res.events.some(e => e.chord?.name === 'ab/g'));

  // Highlighting check: ZERO syno-comment or syno-repo spans, distinct . + d + .3 spans on db/f.d.3, and syno-pitch on g/f# & cm/eb
  const spans = syntaxSpans(src);
  assert.equal(spans.filter(s => s.cls === 'syno-comment').length, 0, 'g/f# must never paint trailing tokens as comment');
  assert.equal(spans.filter(s => s.cls === 'syno-repo').length, 0, 'db/f.d.3 must never highlight as repo');

  const dbfIdx = src.indexOf('db/f.d.3');
  assert.ok(spans.some(s => s.from === dbfIdx && s.to === dbfIdx + 4 && s.cls === 'syno-pitch'), 'db/f is syno-pitch');
  assert.ok(spans.some(s => s.from === dbfIdx + 4 && s.to === dbfIdx + 5 && s.cls === 'syno-timeshift'), '. separator is syno-timeshift');
  assert.ok(spans.some(s => s.from === dbfIdx + 5 && s.to === dbfIdx + 6 && s.cls === 'syno-modifier'), 'd is syno-modifier');
  assert.ok(spans.some(s => s.from === dbfIdx + 6 && s.to === dbfIdx + 8 && s.cls === 'syno-number'), '.3 is syno-number');

  const gfSharpIdx = src.indexOf('g/f#');
  assert.ok(spans.some(s => s.from === gfSharpIdx && s.to === gfSharpIdx + 4 && s.cls === 'syno-pitch'), 'g/f# is syno-pitch');
  const cmEbIdx = src.indexOf('cm/eb');
  assert.ok(spans.some(s => s.from === cmEbIdx && s.to === cmEbIdx + 5 && s.cls === 'syno-pitch'), 'cm/eb after g/f# is syno-pitch');

  // Also verify without leading [c ...] clef, unclosed bracket while typing, and real trailing # comment
  const noLeadingC = "s[f g7 db/f.d.3 g/f# cm/eb]'pad'1 # real comment";
  const res2 = compile(noLeadingC);
  assert.deepEqual(res2.diagnostics, []);
  assert.ok(res2.canonical.includes('g/f# cm/eb'));
  assert.ok(!res2.canonical.includes('real comment'));
  const spans2 = syntaxSpans(noLeadingC);
  assert.equal(spans2.filter(s => s.cls === 'syno-comment').length, 1);
  assert.equal(noLeadingC.slice(spans2.find(s => s.cls === 'syno-comment')!.from), '# real comment');

  const unclosed = 's[c g/f# cm/eb';
  assert.equal(syntaxSpans(unclosed).filter(s => s.cls === 'syno-comment').length, 0);
});

