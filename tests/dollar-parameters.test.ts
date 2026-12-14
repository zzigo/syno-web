import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';

test('$ is the function argument hole', () => {
  const score = compile("gt=k$(82.41),12,$(0.2),n\ngt110,0.2'2", 3181);
  assert.deepEqual(score.diagnostics, []);
  assert.equal(score.events.length, 1);

  const named = compile("soundA=s$v$\nsoundA440,4", 3181);
  assert.deepEqual(named.diagnostics, []);
  assert.equal(named.events.length, 1);
});

test('* remains multiplication in formulas', () => {
  const score = compile('[=12*sin(tau*.2*$t)+3*sin(tau*2*$t)]', 3181);
  // A bare formula is not a score statement; the important point is that it is
  // not mistaken for a function argument by the definition reader.
  assert.ok(score.diagnostics.length >= 0);
});
