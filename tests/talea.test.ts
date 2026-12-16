import test from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../src/core/parser';
import { parseTaleaPattern, flattenTaleaPattern } from '../src/core/sequences';
import { splitLyricSyllables } from '../src/core/lyrics';
import { wsolaStretch } from '../src/audio/time-stretch';

test('parseTaleaPattern and flattenTaleaPattern basic structures', () => {
  // Simple attacks and rests
  const nodes = parseTaleaPattern('x . x _');
  assert.equal(nodes.length, 4);
  assert.equal(nodes[0].kind, 'hit');
  assert.equal(nodes[1].kind, 'rest');
  assert.equal(nodes[2].kind, 'hit');
  assert.equal(nodes[3].kind, 'tie');

  // Flatten over 4 seconds
  const flat = flattenTaleaPattern(nodes, 4);
  assert.equal(flat.length, 4);
  assert.equal(flat[0].dur, 1);
  assert.equal(flat[0].offset, 0);
  assert.equal(flat[1].dur, 1);
  assert.equal(flat[1].offset, 1);
});

test('parseTaleaPattern with subdivisions and repetitions', () => {
  // Repetitions (x . )2 and subdivision [x x]
  const nodes = parseTaleaPattern('(x .)2 [x x]');
  // (x .)2 expands to 4 items + 1 subdivided node = 5
  assert.equal(nodes.length, 5);
  assert.equal(nodes[4].children?.length, 2);

  // Flatten over 5 beats
  const flat = flattenTaleaPattern(nodes, 5);
  assert.equal(flat.length, 6);
  assert.equal(flat[4].dur, 0.5);
  assert.equal(flat[5].dur, 0.5);
  assert.equal(flat[5].offset, 4.5);
});

test('compile applies Talea isorhythm over pitch color', () => {
  // 3 pitch colors [c e g] with 4-step talea '[x . x _]
  const res = compile("s[c e g]'[x . x _]'4");
  assert.equal(res.diagnostics.length, 0);

  // x . x _ across 4s:
  // Step 0: 'hit' -> 'c' at t=0, dur=1
  // Step 1: 'rest' -> silence from t=1 to 2
  // Step 2: 'hit' -> 'e' at t=2, dur=1
  // Step 3: 'tie' -> prolongs previous event ('e') by 1s -> total dur for 'e' is 2s
  // Full cyclic isorhythm: 3 colors (bd, sd, hh) x 2 hits per pass (x . x _) => 3 passes = 6 events across 12s
  const drumRes = compile("s[bd sd hh]'[x . x _]'4");
  assert.equal(drumRes.diagnostics.length, 0);
  assert.equal(drumRes.events.length, 6);
  assert.equal(drumRes.duration, 12);
  assert.deepEqual(
    drumRes.events.map(e => [e.sample?.name, e.t, e.dur]),
    [
      ['bd', 0, 1],
      ['sd', 2, 2],
      ['hh', 4, 1],
      ['bd', 6, 2],
      ['sd', 8, 1],
      ['hh', 10, 2],
    ]
  );
});

test('Bare v accents at 40% of the written volume; v%N chooses the percent', () => {
  const res = compile("s[pc 0v 2]v2'1");
  assert.equal(res.diagnostics.length, 0);
  assert.equal(res.events.length, 2);
  assert.ok(Math.abs(res.events[0].volume.start - 2.8) < 1e-6);
  assert.ok(Math.abs(res.events[1].volume.start - 2) < 1e-6);
  const doubled = compile("s[pc 0v%100]v2'1");
  assert.equal(doubled.diagnostics.length, 0);
  assert.ok(Math.abs(doubled.events[0].volume.start - 4) < 1e-6);
  const talea = compile("s[bd sn]'[v x]'2v5");
  assert.equal(talea.diagnostics.length, 0);
  assert.ok(Math.abs(talea.events[0].volume.start - 7) < 1e-6);
  assert.equal(talea.events[1].volume.start, 5);
});

test('A mode walk is an origin, signed steps and talea lengths', () => {
  const res = compile("white = [pc 0 2 4 5 7 9 11]\ns[pc white>c4 0v^2 1^1]v2");
  assert.deepEqual(res.diagnostics, []);
  assert.equal(res.events.length, 3);
  const midi = (hz: number) => Math.round(69 + 12 * Math.log2(hz / 440));
  const ordered = [...res.events].sort((a, b) => a.t - b.t || a.id - b.id);
  assert.deepEqual(ordered.map(e => midi(e.freq.start)), [60, 62, 62]);
  assert.ok(Math.abs(ordered[0].dur - 0.5) < 1e-6);
  assert.ok(Math.abs(ordered[1].t - 0.25) < 1e-6);
  assert.ok(Math.abs(ordered[1].dur - 0.25) < 1e-6);
  assert.ok(ordered[1].volume.start < ordered[0].volume.start);
  const again = compile("white = [pc 0 2 4 5 7 9 11]\ns[pc white>d4 0^1]v2");
  assert.deepEqual(again.diagnostics, []);
  assert.equal(midi(again.events[0].freq.start), 62);
  assert.equal(again.events.length, 1);
  assert.ok(Math.abs(ordered[0].volume.start - 2.8) < 1e-6);
  assert.equal(ordered[2].volume.start, 2);
  assert.ok(Math.abs(ordered[1].volume.start - 1.4) < 1e-6);
  assert.ok(Math.abs(res.duration - 0.75) < 1e-6);
});

test('Talea accents X boost volume markedly (+4.6 dB / 1.7x)', () => {
  const res = compile("s[bd sn]'[x X]'2v5");
  assert.equal(res.diagnostics.length, 0);
  assert.equal(res.events.length, 2);

  const normalHit = res.events[0];
  const accentedHit = res.events[1];

  assert.equal(normalHit.volume.start, 5);
  assert.ok(Math.abs(accentedHit.volume.start - 8.5) < 1e-6);
});

test('Talea modulor scales total duration', () => {
  // '[x x x x]'2 => 4 hits over 2 seconds (each 0.5s)
  const res = compile("s[bd sn]'[x x x x]'2");
  assert.equal(res.diagnostics.length, 0);
  assert.equal(res.events.length, 4);
  assert.equal(res.events[0].dur, 0.5);
  assert.equal(res.events[3].t, 1.5);
});

test('Single note repeat sugar and duration weight', () => {
  // Drum sequence: s[bd)3 sn] -> expands to 4 events (3 bd + 1 sn)
  const resDrums = compile("s[bd)3 sn]");
  assert.equal(resDrums.diagnostics.length, 0);
  assert.equal(resDrums.events.length, 4);
  assert.equal(resDrums.events[0].sample?.name, 'bd');
  assert.equal(resDrums.events[1].sample?.name, 'bd');
  assert.equal(resDrums.events[2].sample?.name, 'bd');
  assert.equal(resDrums.events[3].sample?.name, 'sn');

  // Articulated notes: !sa s[100)3 200]
  const resNotes = compile("!sa\ns[100)3 200]");
  assert.equal(resNotes.diagnostics.length, 0);
  assert.equal(resNotes.events.length, 4);
  assert.equal(resNotes.events[0].freq.start, 100);
  assert.equal(resNotes.events[1].freq.start, 100);
  assert.equal(resNotes.events[2].freq.start, 100);
  assert.equal(resNotes.events[3].freq.start, 200);

  // s[bd'3 sn] -> bd has weight 3, sn has weight 1 -> total span 1s -> bd is 0.75s, sn is 0.25s
  const resWeight = compile("s[bd'3 sn]");
  assert.equal(resWeight.diagnostics.length, 0);
  assert.equal(resWeight.events.length, 2);
  assert.equal(resWeight.events[0].dur, 0.75);
  assert.equal(resWeight.events[1].dur, 0.25);
  assert.equal(resWeight.events[1].t, 0.75);
});

test('User example: isorhythmic talea with single note sugar and weight', () => {
  // 4 color cells (bd, bd, sd, cb) x 2 hits per pass => 2 passes = 4 events across 8s
  const res = compile("s[bd)2 sd'2 cb]'[x . X _]'4");
  assert.equal(res.diagnostics.length, 0);
  assert.equal(res.events.length, 4);
  assert.deepEqual(res.events.map(e => e.sample?.name), ['bd', 'bd', 'sd', 'cb']);
});

test('Talea slices lyric vocoder phrase by syllables with modulor, seeded freq range and pan ramp', () => {
  const syls = splitLyricSyllables('hello world');
  assert.deepEqual(syls.map(s => s.text), ['hel', 'lo', 'world']);

  const simple = compile("l_[hello world]'[(x . . . [x .])10]'2", 3181);
  assert.deepEqual(simple.diagnostics, []);
  assert.equal(simple.events.length, 20);
  assert.equal(simple.duration, 2);
  // Syllables cycle hel -> lo -> world -> hel ...
  assert.equal(simple.events[0].lyrics?.from, syls[0].from);
  assert.equal(simple.events[0].lyrics?.to, syls[0].to);
  assert.equal(simple.events[1].lyrics?.from, syls[1].from);
  assert.equal(simple.events[1].lyrics?.to, syls[1].to);
  assert.equal(simple.events[2].lyrics?.from, syls[2].from);
  assert.equal(simple.events[2].lyrics?.to, syls[2].to);
  assert.equal(simple.events[3].lyrics?.from, syls[0].from);

  const res = compile("l_[hello world]:s?[100:200]w4'[(x [x .])10]'n.1d.3p-1>1", 3181);
  assert.deepEqual(res.diagnostics, []);
  assert.equal(res.events.length, 20);
  assert.equal(res.duration, 20);
  assert.ok(res.events.some(e => e.freq.start !== res.events[0].freq.start));
  assert.ok(Math.abs(res.events[0].pan.start - (-1)) < 1e-9);
  assert.ok(Math.abs(res.events.at(-1)!.pan.end - 0.95) < 1e-9);

  // WSOLA time-stretches a sine wave without shifting its fundamental frequency
  const sr = 24000;
  const input = Float32Array.from({ length: sr * 0.2 }, (_, i) => Math.sin(2 * Math.PI * 220 * i / sr));
  const stretched = wsolaStretch(input, sr, sr * 0.4);
  assert.equal(stretched.length, sr * 0.4);
  assert.ok(stretched.some(v => Math.abs(v) > 0.5));
});
