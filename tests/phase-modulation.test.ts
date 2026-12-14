import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';

test(':: marks explicit phase modulation', () => {
  const pm = compile('s220::s110i1', 3181);
  assert.deepEqual(pm.diagnostics, []);
  assert.equal(pm.events[0].phaseModulation, true);
  assert.equal(pm.events[0].modulation?.start, 110);
  assert.equal(pm.events[0].index?.start, 1);

  const fm = compile('s220:s110i1', 3181);
  assert.equal(fm.events[0].phaseModulation, undefined);
  assert.equal(fm.events[0].modulation?.start, 110);

  const parallel = compile('s220::[s110i2 t165i1]', 3181);
  assert.deepEqual(parallel.diagnostics, []);
  assert.equal(parallel.events[0].phaseModulation, true);
  assert.equal(parallel.events[0].fmModulators?.length, 2);

  const cascade = compile('s220::s110i4:s55i2', 3181);
  assert.deepEqual(cascade.diagnostics, []);
  assert.equal(cascade.events[0].phaseModulation, true);
  assert.equal(cascade.events[0].subModulators?.length, 1);
});
