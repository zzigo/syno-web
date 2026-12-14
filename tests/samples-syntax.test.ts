import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';

const score = (s: string, seed = 3181, cycle = 0) => {
  const c = compile(s, seed, cycle);
  assert.deepEqual(c.diagnostics, []);
  return c;
};

test('standard drumset 2-letter names emit sample events without collision with musical pitches', () => {
  const c = score('s[bd sd (hh)4]');
  assert.equal(c.events.length, 6);
  assert.equal(c.events[0].sample?.name, 'bd');
  assert.equal(c.events[1].sample?.name, 'sd');
  for (let i = 2; i < 6; i++) {
    assert.equal(c.events[i].sample?.name, 'hh');
  }
});

test('parallel layers delimited by comma play simultaneously in the measure', () => {
  const c = score("s[bd sd, (hh)4]'1");
  assert.equal(c.events.length, 6);

  // Layer 0: bd and sd (each 0.5s)
  const bds = c.events.filter(e => e.sample?.name === 'bd');
  const sds = c.events.filter(e => e.sample?.name === 'sd');
  const hhs = c.events.filter(e => e.sample?.name === 'hh');

  assert.equal(bds.length, 1);
  assert.equal(sds.length, 1);
  assert.equal(hhs.length, 4);

  assert.equal(bds[0].t, 0);
  assert.equal(bds[0].dur, 0.5);

  assert.equal(sds[0].t, 0.5);
  assert.equal(sds[0].dur, 0.5);

  // Layer 1: hh 4 times (each 0.25s)
  assert.equal(hhs[0].t, 0);
  assert.equal(hhs[0].dur, 0.25);
  assert.equal(hhs[1].t, 0.25);
  assert.equal(hhs[1].dur, 0.25);
  assert.equal(hhs[2].t, 0.5);
  assert.equal(hhs[2].dur, 0.25);
  assert.equal(hhs[3].t, 0.75);
  assert.equal(hhs[3].dur, 0.25);
});

test('GitHub Strudel repository syntax scopes following sample names and supports sample indices', () => {
  const c = score('s[yaxu/clean-breaks clean sport:2 rill]');
  assert.equal(c.events.length, 3);
  assert.equal(c.events[0].sample?.repo, 'yaxu/clean-breaks');
  assert.equal(c.events[0].sample?.name, 'clean');
  assert.equal(c.events[0].sample?.index, undefined);

  assert.equal(c.events[1].sample?.repo, 'yaxu/clean-breaks');
  assert.equal(c.events[1].sample?.name, 'sport');
  assert.equal(c.events[1].sample?.index, 2);

  assert.equal(c.events[2].sample?.repo, 'yaxu/clean-breaks');
  assert.equal(c.events[2].sample?.name, 'rill');
});

test('@alias sets repository for sample sequences', () => {
  const c = score('@breaks = yaxu/clean-breaks\ns[@breaks clean sport]');
  assert.equal(c.events.length, 2);
  assert.equal(c.events[0].sample?.repo, 'yaxu/clean-breaks');
  assert.equal(c.events[0].sample?.name, 'clean');
  assert.equal(c.events[1].sample?.repo, 'yaxu/clean-breaks');
  assert.equal(c.events[1].sample?.name, 'sport');
});

test('super-operator s combines samples, numerical Hz, chords and pitch classes in one sequence', () => {
  const c = score("s[yaxu/clean-breaks clean 100 c/e 3 sport]'alberti");
  // clean (sample) + 100 (single event) + c/e (4 Alberti beats * 2 hands = 8 events) + 3 (single event) + sport (sample)
  assert.equal(c.events[0].sample?.name, 'clean');
  assert.equal(c.events[0].sample?.repo, 'yaxu/clean-breaks');

  assert.equal(c.events[1].freq.start, 100);
  assert.equal(c.events[1].sample, undefined);

  // c/e chord notes
  assert.ok(c.events[2].chord);

  // 3 pitch class (last chord beat is at event 9, so event 10 is pitch class 3)
  assert.equal(c.events[10].sample, undefined);

  // sport (sample)
  const last = c.events.at(-1)!;
  assert.equal(last.sample?.name, 'sport');
  assert.equal(last.sample?.repo, 'yaxu/clean-breaks');
});

test('quoted string URLs and sample definitions resolve into sample events', () => {
  const c1 = score('s["https://example.com/kick.wav"]');
  assert.equal(c1.events.length, 1);
  assert.equal(c1.events[0].sample?.url, 'https://example.com/kick.wav');
  assert.equal(c1.events[0].sample?.name, 'kick');

  const c2 = score('kick = "https://example.com/custom_kick.wav"\ns[kick kick]');
  assert.equal(c2.events.length, 2);
  assert.equal(c2.events[0].sample?.url, 'https://example.com/custom_kick.wav');
  assert.equal(c2.events[0].sample?.name, 'kick');
  assert.equal(c2.events[1].sample?.url, 'https://example.com/custom_kick.wav');
});

test('round-robin sample lists resolve indexed variations', () => {
  const c = score('snare = "https://example.com/snare1.wav", "https://example.com/snare2.wav"\ns[snare:0 snare:1]');
  assert.equal(c.events.length, 2);
  assert.equal(c.events[0].sample?.url, 'https://example.com/snare1.wav');
  assert.equal(c.events[1].sample?.url, 'https://example.com/snare2.wav');
});

test('sample playback ranges individualize each sample token instead of underlining the entire line', () => {
  const code = 's[bd sd]';
  const c = score(code);
  assert.equal(c.events.length, 2);

  // 'bd' is at indices 2..4 in 's[bd sd]'
  assert.equal(c.events[0].soundRange?.from, 2);
  assert.equal(c.events[0].soundRange?.to, 4);

  // 'sd' is at indices 5..7 in 's[bd sd]'
  assert.equal(c.events[1].soundRange?.from, 5);
  assert.equal(c.events[1].soundRange?.to, 7);
});

test('continuous sequence mode does not merge sample sequences into oscillator slides', () => {
  const c = score('!sc\ns[bd sd]');
  assert.equal(c.events.length, 2);
  assert.equal(c.events[0].sample?.name, 'bd');
  assert.equal(c.events[1].sample?.name, 'sd');
});

test('parallel layers inherit shared processors and sound controls', () => {
  const c = score("s[bd sd, (hh)4]v2p-0.5r1d0.2'1");
  for (const event of c.events) {
    assert.equal(event.volume.start, 2);
    assert.equal(event.pan.start, -0.5);
    assert.equal(event.reverb, 1);
    assert.equal(event.delay?.start, 0.2);
  }
});
