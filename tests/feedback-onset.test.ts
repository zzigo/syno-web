import test from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../src/core/parser';
import { numberRoles } from '../src/core/number-roles';

test('an onset prefix delays a whole feedback circuit or bus, like a delayed group', () => {
  const src = "s220v1'1 .4{s330v0.06e0'0.04}d0.024g1.10f4x0.6v2'20";
  const score = compile(src);
  assert.deepEqual(score.diagnostics, []);
  assert.equal(score.feedback.length, 1);
  assert.ok(Math.abs(score.feedback[0].t - 0.4) < 1e-9);
  const excitation = score.events.find(e => e.feedbackBus === 0)!;
  assert.ok(Math.abs(excitation.t - 0.4) < 1e-9);
  assert.ok(Math.abs(score.duration - 20.4) < 1e-6);

  const bus = compile("1.5{s220'1 t330'1}r4");
  assert.deepEqual(bus.diagnostics, []);
  assert.ok(Math.abs(bus.outputBuses[0].t - 1.5) < 1e-9);
  assert.ok(bus.events.every(e => Math.abs(e.t - 1.5) < 1e-9));

  assert.equal(numberRoles(src).find(r => r.text === '.4')?.kind, 'timeshift');
});
