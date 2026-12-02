import test from 'node:test';
import assert from 'node:assert/strict';
import {
  besselJ,
  parseFmGraph,
  buildPartialTable,
  evaluateCase,
  getCase,
  runVerification,
  RELATIVE_TOLERANCE,
} from '../library/pieces/1977-John-Chowning-Stria/tools/verify-spectrum.mjs';

const closeTo = (actual: number, expected: number, tolerance: number, label: string) => {
  const error = Math.abs(actual - expected);
  assert.ok(error <= tolerance, `${label}: |${actual} - ${expected}| = ${error} > ${tolerance}`);
};

test('Bessel Jn matches independent reference values (series and asymptotic)', () => {
  // J0(1) and J1(1) as quoted in the brief.
  closeTo(besselJ(0, 1), 0.7651976865579666, 1e-15, 'J0(1)');
  closeTo(besselJ(1, 1), 0.4400505857449335, 1e-15, 'J1(1)');
  // NOTE: the brief quoted J2(0.6) ≈ 0.0440666975, but an independent 50-digit
  // series gives J2(0.6) = 0.04366509671584169 (the quoted value is 9.2e-3
  // relative away). The correct value is asserted here; see the final report.
  closeTo(besselJ(2, 0.6), 0.04366509671584169, 1e-15, 'J2(0.6)');
  // The asymptotic branch (|x| > 12) and the J_{-n} reflection rule.
  closeTo(besselJ(0, 20), 0.16702466434058315, 1e-10, 'J0(20)');
  closeTo(besselJ(1, 20), 0.06683312417585005, 1e-10, 'J1(20)');
  closeTo(besselJ(-2, 0.6), besselJ(2, 0.6), 1e-15, 'J-2(0.6) = J2(0.6)');
});

test('the reference reader reads the parallel-FM syntax', () => {
  const golden = parseFmGraph('s550:[s889.919i1 s1439.919i0.6]');
  assert.equal(golden.fc, 550);
  assert.deepEqual(golden.modulators, [{ freq: 889.919, index: 1 }, { freq: 1439.919, index: 0.6 }]);
  const cascade = parseFmGraph('s1000:s1618i2');
  assert.equal(cascade.fc, 1000);
  assert.deepEqual(cascade.modulators, [{ freq: 1618, index: 2 }]);
});

test('golden-550 rendered spectrum matches theory within 1e-3', () => {
  const result: any = evaluateCase(getCase('golden-550'));
  assert.equal(result.passes, true);
  assert.equal(result.comparison.passes, true);
  assert.ok(result.comparison.comparedCount >= 60, `only ${result.comparison.comparedCount} partials compared`);
  assert.ok(
    result.comparison.maxRelativeError <= RELATIVE_TOLERANCE,
    `max relative error ${result.comparison.maxRelativeError} > ${RELATIVE_TOLERANCE}`,
  );
  assert.ok(result.comparison.maxMagnitudeRelativeError <= RELATIVE_TOLERANCE);

  // 550 Hz is an exact reflection coincidence: (0,0) at +550 Hz plus (2,-2) at -550 Hz
  // (which reflects with a minus sign). The complex sum must use that sign.
  const partial = result.partials.find((row: { frequency: number }) => Math.abs(row.frequency - 550) < 1e-9);
  assert.ok(partial, '550 Hz partial missing');
  const expected = besselJ(0, 1) * besselJ(0, 0.6) - besselJ(2, 1) * besselJ(2, 0.6);
  closeTo(partial.theory, expected, 1e-12, '550 Hz complex theory');
  closeTo(partial.measured, expected, 1e-6, '550 Hz measured');
  assert.equal(partial.termCount, 2);

  // Near-coincidences of the golden lattice: closest mathematical spacing 30.648 Hz
  // (high-order terms, inaudible) and closest audible spacing 80.243 Hz.
  closeTo(result.coincidence.minimumSpacingHz, 30.648, 1e-3, 'closest mathematical spacing');
  closeTo(result.coincidence.minimumSignificantSpacingHz, 80.243, 1e-3, 'closest significant spacing');
});

test('a parallel group with a zero second index reduces exactly to the cascade', () => {
  const result: any = evaluateCase(getCase('cascade-reduction'));
  assert.equal(result.passes, true);
  assert.ok(result.reduction, 'reduction comparison missing');
  assert.equal(result.reduction.maxSampleDifference, 0, 'rendered samples differ');
  assert.equal(result.reduction.maxSpectralDifference, 0, 'measured spectra differ');
  assert.ok(result.comparison.maxRelativeError <= RELATIVE_TOLERANCE);

  // Jm(0) = 0 for m ≠ 0, so both theoretical tables must be identical.
  const cascade: any = buildPartialTable(parseFmGraph('s1000:s1618i2'));
  const parallel: any = buildPartialTable(parseFmGraph('s1000:[s1618i2 s2618i0]'));
  assert.equal(parallel.groups.length, cascade.groups.length);
  for (let i = 0; i < cascade.groups.length; i++) {
    closeTo(parallel.groups[i].frequency, cascade.groups[i].frequency, 1e-12, `group ${i} frequency`);
    closeTo(parallel.groups[i].amplitude, cascade.groups[i].amplitude, 1e-15, `group ${i} amplitude`);
  }
});

test('coincident partials are summed with phase, not as magnitudes', () => {
  const result: any = evaluateCase(getCase('coincident-1000'));
  assert.equal(result.comparison.passes, true);
  const group = result.coincidence.exactGroups.find(
    (entry: { frequency: number }) => Math.abs(entry.frequency - 2000) < 1e-9,
  );
  assert.ok(group, '2000 Hz coincidence group missing');
  assert.ok(group.termCount > 1, 'expected several coincident (n,m) terms');
  // The rendered signal follows the signed complex sum ...
  closeTo(group.measured, group.theory, Math.abs(group.theory) * RELATIVE_TOLERANCE, 'complex sum measurement');
  // ... not the sum of magnitudes, which disagrees by hundreds of percent here.
  const magnitudeError = Math.abs(group.magnitudeSum - Math.abs(group.theory)) / Math.abs(group.theory);
  assert.ok(magnitudeError > 1e-3, `magnitude-sum model would still pass (${magnitudeError})`);
  assert.ok(magnitudeError > 1, `expected strong destructive interference, got ${magnitudeError}`);
});

test('the full reference run passes and states its scope honestly', () => {
  const report = runVerification();
  assert.equal(report.summary.passes, true);
  assert.equal(report.summary.caseCount, 3);
  assert.ok(report.summary.maxRelativeError <= RELATIVE_TOLERANCE);
  assert.match(report.scope, /LANGUAGE GRAPH/);
  assert.match(report.scope, /NOT validate the Web Audio implementation/);
  assert.match(report.validates, /not bit-identical/);
});
