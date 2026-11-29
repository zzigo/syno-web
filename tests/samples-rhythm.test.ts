import test from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../src/core/parser';
import { euclideanPattern } from '../src/core/sequences';

test('euclideanPattern generates standard Bjorklund patterns', () => {
  // E(3, 8) -> [1, 0, 0, 1, 0, 0, 1, 0] (Cuban tresillo)
  const e38 = euclideanPattern(3, 8);
  assert.equal(e38.length, 8);
  assert.equal(e38.filter(Boolean).length, 3);
  assert.deepEqual(e38, [true, false, false, true, false, false, true, false]);

  // E(4, 16) -> [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0] (four on the floor)
  const e416 = euclideanPattern(4, 16);
  assert.equal(e416.length, 16);
  assert.equal(e416.filter(Boolean).length, 4);

  // E(5, 8) -> [1, 0, 1, 1, 0, 1, 1, 0] (cinquillo)
  const e58 = euclideanPattern(5, 8);
  assert.equal(e58.length, 8);
  assert.equal(e58.filter(Boolean).length, 5);
});

test('euclideanPattern supports rotation', () => {
  const e38 = euclideanPattern(3, 8, 0);
  const e38Rot1 = euclideanPattern(3, 8, 1);
  assert.deepEqual(e38Rot1, [false, true, false, false, true, false, false, true]);
});

test('compile parses Euclidean rhythms on sound sequences', () => {
  // s[bd sd]'[3, 8]'0.5 distributes samples over E(3, 8) in total span of 1s (2 cells * 0.5s)
  const score = compile("s[bd sd]'[3, 8]'0.5");
  assert.equal(score.diagnostics.length, 0);
  assert.equal(score.events.length, 3);
  // Total span 1s -> each of 8 steps is 0.125s
  // Pulses at steps 0, 3, 6 -> times: 0, 0.375, 0.75
  const times = score.events.map(e => Number(e.t.toFixed(4)));
  assert.deepEqual(times, [0, 0.375, 0.75]);
  // Alternates between bd, sd, bd
  assert.equal(score.events[0].sample?.name, 'bd');
  assert.equal(score.events[1].sample?.name, 'sd');
  assert.equal(score.events[2].sample?.name, 'bd');
});

test('compile parses directional rhythm operators up, down, rev', () => {
  // s[400 200 100 300]'[up]'1
  const scoreUp = compile("s[400 200 100 300]'[up]'1");
  assert.equal(scoreUp.diagnostics.length, 0);
  assert.equal(scoreUp.events.length, 4);
  assert.deepEqual(scoreUp.events.map(e => e.freq.start), [100, 200, 300, 400]);

  // s[100 200 400 300]'[down]'1
  const scoreDown = compile("s[100 200 400 300]'[down]'1");
  assert.equal(scoreDown.diagnostics.length, 0);
  assert.equal(scoreDown.events.length, 4);
  assert.deepEqual(scoreDown.events.map(e => e.freq.start), [400, 300, 200, 100]);

  // s[100 200 400 300]'[rev]'1
  const scoreRev = compile("s[100 200 400 300]'[rev]'1");
  assert.equal(scoreRev.diagnostics.length, 0);
  assert.equal(scoreRev.events.length, 4);
  assert.deepEqual(scoreRev.events.map(e => e.freq.start), [300, 400, 200, 100]);
});

test('combines samples with Euclidean rhythm and layering', () => {
  const score = compile("s[bd, hh]'[5, 8]'1");
  assert.equal(score.diagnostics.length, 0);
  assert.equal(score.events.length, 5);
});
