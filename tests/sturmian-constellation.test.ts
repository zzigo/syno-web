import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile} from '../src/core/parser';

const source = readFileSync(new URL('../library/pieces/2007-Julian-Rohrhuber-Sturmian/Sturmian-constellation.syn', import.meta.url), 'utf8');

/** 0→01, 1→0, written as A→AB, B→A. */
const rewrite = (word: string) => [...word].map(symbol => symbol === 'A' ? 'AB' : 'A').join('');
const derive = (iterations: number) => {
  let word = 'AABAB';
  for (let i = 0; i < iterations; i++) word = rewrite(word);
  return word;
};

test('the sturmian reading compiles as eight words on one beat grid', () => {
  const score = compile(source, 3181);
  assert.deepEqual(score.diagnostics, []);
  assert.equal(score.lSystems.length, 8);
  const beat = 60 / score.tempos![0].bpm;
  assert.ok(Math.abs(beat - 0.27) < 1e-4, `beat ${beat} should be the patch dt 0.27 s`);

  score.lSystems.forEach((system, index) => {
    const iterations = index + 4;
    const word = derive(iterations);
    assert.equal(system.iterations, iterations);
    assert.equal(system.axiom, 'AABAB');
    assert.equal(system.word, word);
    assert.equal(word.includes('BB'), false);
  });

  const strikes = score.events.filter(event => event.symbol);
  assert.ok(strikes.every(event => event.symbol === 'B'));
  for (const event of strikes) {
    const slot = Math.round(event.t / beat);
    assert.ok(Math.abs(event.t - slot * beat) < 1e-6, `strike at ${event.t} is off the beat`);
    assert.ok(Math.abs(event.dur - beat) < 1e-6);
  }
  const strikesByWord = score.lSystems.map(system => (system.word.match(/B/g) ?? []).length);
  assert.equal(strikes.length, strikesByWord.reduce((sum, n) => sum + n, 0));
  assert.equal(score.events.length, 974);
  assert.ok(Math.abs(score.duration - 987 * beat) < 1e-4);
  assert.equal(score.outputBuses.length, 8);
  assert.ok(score.outputBuses.every(bus => bus.t === 0));
  assert.equal(score.outputBuses[0].effects.find(effect => effect.kind === 'pan')?.mod, undefined);
  const heard = ['bell', 'warm', 'reed', 'wood', 'wire', 'glass', 'hum'];
  score.outputBuses.slice(1).forEach((bus, index) => {
    const pan = bus.effects.find(effect => effect.kind === 'pan');
    assert.equal(pan?.mod?.kind, 'formula');
    if (pan?.mod?.kind === 'formula') assert.deepEqual(pan.mod.inputs.filter(input => input.kind === 'voice').map(input => input.name), [heard[index]]);
  });

  const high = strikes.filter(event => event.resonator?.modes.some(mode => mode.freq > 10000));
  assert.ok(high.length > 0);
  assert.ok(high.every(event => event.resonator!.modes.every(mode => mode.freq <= 20000)));
  assert.ok(high.some(event => event.resonator!.modes.length === 2));
});
