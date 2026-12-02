#!/usr/bin/env node
/**
 * verify-spectrum.mjs — reference numerical verification of syNo parallel FM.
 * Partials sit at f = fc + Σ ni fi with signed amplitude Π Jni(Ii): f < 0 reflects onto |f|
 * with a minus sign, and partials on one frequency sum as signed amplitudes, never as
 * magnitudes. Imports nothing from src/, compiles nothing: it checks LANGUAGE graph semantics
 * and FM mathematics, NOT the Web Audio engine (the engine sums the same deviations but is not
 * bit-identical to this offline renderer). Time-varying indices would need integration.
 * CLI: node tools/verify-spectrum.mjs → writes ../data/spectrum-check.json, exit 0/1.
 */

import { writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
export const OUTPUT_PATH = join(resolve(HERE, '..'), 'data', 'spectrum-check.json');
export const MAX_PARTIAL_INDEX = 12, SAMPLE_RATE = 48000, DURATION_SECONDS = 8;
export const COINCIDENCE_TOLERANCE_HZ = 1e-6, TABLE_FLOOR = 1e-8;
export const COMPARE_FLOOR = 1e-6, RELATIVE_TOLERANCE = 1e-3;
/* Bessel Jn: series for |x| ≤ 12, asymptotic (A&S 9.2.7–9.2.10) above. */
function besselSeries(n, x) {
  const half = x / 2;
  let term = Math.pow(half, n);
  for (let k = 2; k <= n; k++) term /= k;
  let sum = term;
  for (let k = 1; k < 400; k++) {
    term *= -(half * half) / (k * (k + n));
    sum += term;
    if (Math.abs(term) < Math.abs(sum) * 1e-18) break;
  }
  return sum;
}
function besselAsymptotic(n, x) {
  const mu = 4 * n * n;
  const z = 8 * x;
  let p = 1;
  let q = (mu - 1) / z;
  let pTerm = 1;
  let qTerm = q;
  for (let k = 1; k <= 14; k++) {
    pTerm *= -((mu - (4 * k - 3) ** 2) * (mu - (4 * k - 1) ** 2)) / ((2 * k - 1) * (2 * k) * z * z);
    qTerm *= -((mu - (4 * k - 1) ** 2) * (mu - (4 * k + 1) ** 2)) / ((2 * k) * (2 * k + 1) * z * z);
    p += pTerm;
    q += qTerm;
    if (Math.abs(pTerm) < 1e-22 && Math.abs(qTerm) < 1e-22) break;
  }
  const omega = x - (n * Math.PI) / 2 - Math.PI / 4;
  return Math.sqrt(2 / (Math.PI * x)) * (Math.cos(omega) * p - Math.sin(omega) * q);
}

export function besselJ(n, x) {
  if (!Number.isInteger(n)) throw new TypeError(`besselJ: integer order required, got ${n}`);
  if (x === 0) return n === 0 ? 1 : 0;
  const order = Math.abs(n);
  const value = Math.abs(x) <= 12 ? besselSeries(order, Math.abs(x)) : besselAsymptotic(order, Math.abs(x));
  return value * (n < 0 && order % 2 === 1 ? -1 : 1) * (x < 0 && order % 2 === 1 ? -1 : 1);
}
/* Deliberately small score reader: s<fc>, then one `:s<f>i<i>` cascade or one
   `:[s<f>i<i> ...]` parallel group. Not the language parser; nested cascades are out of scope. */
export function parseFmGraph(source) {
  const text = String(source).trim();
  let at = 0;
  const skip = () => { while (at < text.length && /\s/.test(text[at])) at++; };
  const number = () => {
    const match = /^-?\d+(?:\.\d+)?/.exec(text.slice(at));
    if (!match) throw new SyntaxError(`expected a number at ${at} in ${JSON.stringify(text)}`);
    at += match[0].length;
    return Number(match[0]);
  };
  const operator = () => {
    if (text[at] !== 's') throw new SyntaxError(`expected an s operator at ${at} in ${JSON.stringify(text)}`);
    at++;
    const freq = number();
    skip();
    let index = 1;
    if (text[at] === 'i') { at++; index = number(); }
    return { freq, index };
  };
  skip();
  const carrier = operator();
  const modulators = [];
  skip();
  if (text[at] === ':') {
    at++;
    skip();
    if (text[at] === '[') {
      for (at++; ;) {
        skip();
        if (text[at] === ']') { at++; break; }
        if (at >= text.length) throw new SyntaxError(`unterminated parallel group in ${JSON.stringify(text)}`);
        modulators.push(operator());
      }
    } else modulators.push(operator());
  }
  skip();
  if (at !== text.length) throw new SyntaxError(`unsupported FM score tail at ${at} in ${JSON.stringify(text)}`);
  return { fc: carrier.freq, modulators };
}

/* Fold a continuous partial onto the sampled axis: above Nyquist aliases with a minus
   sign, negative f reflects onto |f| with a minus sign; DC/Nyquist vanish when sampled. */
function foldFrequency(frequency, sampleRate) {
  const remainder = ((frequency % sampleRate) + sampleRate) % sampleRate;
  if (remainder === 0 || Math.abs(remainder - sampleRate / 2) < 1e-12) return null;
  return remainder < sampleRate / 2
    ? { frequency: remainder, sign: 1 }
    : { frequency: sampleRate - remainder, sign: -1 };
}

/** Theoretical partial table: folded frequencies and signed sums of coincident terms. */
export function buildPartialTable(graph, options = {}) {
  if (!graph || !Number.isFinite(graph.fc) || !Array.isArray(graph.modulators)) {
    throw new TypeError('buildPartialTable: expected { fc, modulators: [{ freq, index }] }');
  }
  const maxIndex = options.maxIndex ?? MAX_PARTIAL_INDEX;
  const sampleRate = options.sampleRate ?? SAMPLE_RATE;
  const terms = [];
  const indices = new Array(graph.modulators.length).fill(-maxIndex);
  const visit = (depth) => {
    if (depth === graph.modulators.length) {
      let frequency = graph.fc;
      let amplitude = 1;
      for (let i = 0; i < graph.modulators.length; i++) {
        frequency += graph.modulators[i].freq * indices[i];
        amplitude *= besselJ(indices[i], graph.modulators[i].index);
      }
      const folded = amplitude === 0 ? null : foldFrequency(frequency, sampleRate);
      if (folded) terms.push({ indices: indices.slice(), signedFrequency: frequency, frequency: folded.frequency, amplitude: amplitude * folded.sign });
      return;
    }
    for (let n = -maxIndex; n <= maxIndex; n++) { indices[depth] = n; visit(depth + 1); }
  };
  visit(0);
  terms.sort((a, b) => a.frequency - b.frequency);
  const groups = [];
  for (const term of terms) {
    const last = groups[groups.length - 1];
    if (last && Math.abs(term.frequency - last.frequency) <= COINCIDENCE_TOLERANCE_HZ) last.terms.push(term);
    else groups.push({ frequency: term.frequency, terms: [term] });
  }
  for (const group of groups) {
    group.amplitude = group.terms.reduce((sum, term) => sum + term.amplitude, 0);
    group.magnitudeSum = group.terms.reduce((sum, term) => sum + Math.abs(term.amplitude), 0);
  }
  return { graph, maxIndex, sampleRate, terms, groups };
}

/** Phase-continuous reference renderer: x(t) = sin(2π fc t + Σ Ii sin(2π fi t)). */
export function renderSignal(graph, options = {}) {
  const sampleRate = options.sampleRate ?? SAMPLE_RATE;
  const length = Math.round(sampleRate * (options.durationSeconds ?? DURATION_SECONDS));
  const signal = new Float64Array(length);
  const step = (2 * Math.PI) / sampleRate;
  const carrier = step * graph.fc;
  const modulators = graph.modulators.map((m) => ({ step: step * m.freq, index: m.index }));
  for (let k = 0; k < length; k++) {
    let phase = carrier * k;
    for (const m of modulators) phase += m.index * Math.sin(m.step * k);
    signal[k] = Math.sin(phase);
  }
  return signal;
}

/** Direct correlation at exact frequencies: c(f) = (2/Σw) Σ x[k]w[k]e^(−i2πfk/fs).
    For a sin partial c = −iA, so the measured signed amplitude is −Im(c).  The Hann
    window removes scalloping and its |W| ~ 1/u³ sidelobes keep leakage far below 1e-3. */
export function analyzeFrequencies(signal, sampleRate, frequencies) {
  const length = signal.length;
  const weights = Float64Array.from({ length }, (_, k) => 0.5 - 0.5 * Math.cos((2 * Math.PI * k) / length));
  const gain = weights.reduce((sum, weight) => sum + weight, 0);
  const samples = new Float64Array(length);
  for (let k = 0; k < length; k++) samples[k] = signal[k] * weights[k];
  const scale = 2 / gain;
  return frequencies.map((frequency) => {
    const omega = (-2 * Math.PI * frequency) / sampleRate;
    const stepCos = Math.cos(omega);
    const stepSin = Math.sin(omega);
    let rotorRe = 1;
    let rotorIm = 0;
    let sumRe = 0;
    let sumIm = 0;
    for (let k = 0; k < length; k++) {
      if ((k & 2047) === 0) { rotorRe = Math.cos(omega * k); rotorIm = Math.sin(omega * k); }
      else {
        const nextRe = rotorRe * stepCos - rotorIm * stepSin;
        rotorIm = rotorRe * stepSin + rotorIm * stepCos;
        rotorRe = nextRe;
      }
      sumRe += samples[k] * rotorRe;
      sumIm += samples[k] * rotorIm;
    }
    return { frequency, re: sumRe * scale, im: sumIm * scale };
  });
}
function closestPairs(terms, count = 5) {
  const found = [];
  for (let i = 0; i < terms.length; i++) {
    for (let j = i + 1; j < terms.length; j++) {
      const spacing = Math.abs(Math.abs(terms[i].signedFrequency) - Math.abs(terms[j].signedFrequency));
      if (spacing > COINCIDENCE_TOLERANCE_HZ) found.push({ spacing, first: terms[i], second: terms[j] });
    }
  }
  found.sort((a, b) => a.spacing - b.spacing);
  return found.slice(0, count).map(({ spacing, first, second }) => ({
    spacingHz: spacing,
    first: { indices: first.indices, continuousFrequency: Math.abs(first.signedFrequency), amplitude: first.amplitude },
    second: { indices: second.indices, continuousFrequency: Math.abs(second.signedFrequency), amplitude: second.amplitude },
  }));
}

/** Measure every significant theoretical partial of one graph and compare it with theory. */
export function measureGraph(graph, options = {}) {
  const sampleRate = options.sampleRate ?? SAMPLE_RATE;
  const table = buildPartialTable(graph, { sampleRate, maxIndex: options.maxIndex ?? MAX_PARTIAL_INDEX });
  const groups = table.groups.filter((g) => Math.abs(g.amplitude) >= TABLE_FLOOR || g.magnitudeSum >= TABLE_FLOOR);
  const signal = renderSignal(graph, { sampleRate, durationSeconds: options.durationSeconds ?? DURATION_SECONDS });
  const coefficients = analyzeFrequencies(signal, sampleRate, groups.map((g) => g.frequency));
  const partials = groups.map((group, i) => {
    group.measured = -coefficients[i].im;
    group.measuredMagnitude = Math.hypot(coefficients[i].re, coefficients[i].im);
    return { frequency: group.frequency, theory: group.amplitude, measured: group.measured, magnitudeSum: group.magnitudeSum, termCount: group.terms.length };
  });
  let comparedCount = 0, maxAbsoluteError = 0, maxRelativeError = 0, maxMagnitudeAbsoluteError = 0, maxMagnitudeRelativeError = 0, worst = null;
  for (const group of groups) {
    if (Math.abs(group.amplitude) < COMPARE_FLOOR) continue;
    comparedCount++;
    const absoluteError = Math.abs(group.measured - group.amplitude);
    const relativeError = absoluteError / Math.abs(group.amplitude);
    const magnitudeAbsoluteError = Math.abs(group.measuredMagnitude - Math.abs(group.amplitude));
    const magnitudeRelativeError = magnitudeAbsoluteError / Math.abs(group.amplitude);
    maxAbsoluteError = Math.max(maxAbsoluteError, absoluteError);
    maxMagnitudeAbsoluteError = Math.max(maxMagnitudeAbsoluteError, magnitudeAbsoluteError);
    maxMagnitudeRelativeError = Math.max(maxMagnitudeRelativeError, magnitudeRelativeError);
    if (relativeError > maxRelativeError) {
      maxRelativeError = relativeError;
      worst = { frequency: group.frequency, theory: group.amplitude, measured: group.measured, measuredMagnitude: group.measuredMagnitude, relativeError, magnitudeRelativeError };
    }
  }
  const describe = (group) => ({
    frequency: group.frequency, termCount: group.terms.length,
    terms: group.terms.slice().sort((a, b) => Math.abs(b.amplitude) - Math.abs(a.amplitude)).slice(0, 6)
      .map((term) => ({ indices: term.indices, continuousFrequency: Math.abs(term.signedFrequency), amplitude: term.amplitude })),
    theory: group.amplitude, magnitudeSum: group.magnitudeSum, measured: group.measured ?? null,
    magnitudeExcessRelative: (group.magnitudeSum - Math.abs(group.amplitude)) / Math.max(Math.abs(group.amplitude), 1e-12),
  });
  const exactGroupCandidates = table.groups.filter((g) => g.terms.length > 1 && g.magnitudeSum >= COMPARE_FLOOR);
  const exactGroups = exactGroupCandidates.map(describe)
    .sort((a, b) => b.magnitudeExcessRelative - a.magnitudeExcessRelative).slice(0, 8);
  const significantTerms = table.terms.filter((term) => Math.abs(term.amplitude) >= COMPARE_FLOOR);
  const allClosest = closestPairs(table.terms);
  const significantClosest = closestPairs(significantTerms);
  return {
    signal, partials,
    comparison: { floor: COMPARE_FLOOR, tolerance: RELATIVE_TOLERANCE, comparedCount, maxAbsoluteError, maxRelativeError, maxMagnitudeAbsoluteError, maxMagnitudeRelativeError, worst, passes: comparedCount > 0 && maxRelativeError <= RELATIVE_TOLERANCE },
    coincidence: { exactGroupCount: exactGroupCandidates.length, exactGroups, closestPairs: allClosest, closestSignificantPairs: significantClosest,
      minimumSpacingHz: allClosest.length ? allClosest[0].spacingHz : null, minimumSignificantSpacingHz: significantClosest.length ? significantClosest[0].spacingHz : null },
  };
}

export const CASES = [
  { id: 'golden-550', name: 'Golden-ratio laboratory', score: 's550:[s889.919i1 s1439.919i0.6]',
    description: 'Carrier 550 Hz with 550φ ≈ 889.919 Hz and 550φ² ≈ 1439.919 Hz. f2 − f1 = 550 makes some partials collide exactly by reflection, and Fibonacci approximations of φ give the closest mathematical near-coincidences (30.648 Hz, from high-order terms) and the closest audible ones (80.243 Hz, from terms whose |JnJm| ≥ 1e-6).' },
  { id: 'coincident-1000', name: 'Exact-coincidence control (signed amplitudes)', score: 's1000:[s2000i1 s3000i1]',
    description: 'fc = 1000 Hz, fm = 2000/3000 Hz: f = 1000(1 + 2n + 3m), so each frequency collects many (n, m) terms (2n + 3m = const). At 2000 Hz the signed terms interfere destructively: the complex sum is ≈0.1016 while summing magnitudes gives ≈0.5900 (≈480% mismatch). The rendered signal follows the complex sum.' },
  { id: 'cascade-reduction', name: 'Parallel reduces to cascade when the second index is 0', score: 's1000:s1618i2', compareScore: 's1000:[s1618i2 s2618i0]',
    description: 'Jm(0) is 1 for m = 0 and 0 otherwise, so a parallel group whose second index is zero must reproduce the single-colon cascade exactly. Both graphs are rendered and their samples and measured coefficients compared.' },
];

export function getCase(id) {
  const definition = CASES.find((entry) => entry.id === id);
  if (!definition) throw new Error(`unknown spectrum case ${JSON.stringify(id)}`);
  return definition;
}

/** Evaluate one case: score string → graph → render → theory/measurement comparison. */
export function evaluateCase(definition, options = {}) {
  const graph = parseFmGraph(definition.score);
  const measured = measureGraph(graph, options);
  const record = {
    id: definition.id, name: definition.name, score: definition.score, graph, description: definition.description,
    analysis: { sampleRate: options.sampleRate ?? SAMPLE_RATE, durationSeconds: options.durationSeconds ?? DURATION_SECONDS, window: 'hann', partialIndexRange: [-MAX_PARTIAL_INDEX, MAX_PARTIAL_INDEX], tableFloor: TABLE_FLOOR, compareFloor: COMPARE_FLOOR, foldedToNyquist: true },
    partials: measured.partials, comparison: measured.comparison, coincidence: measured.coincidence, passes: measured.comparison.passes,
  };
  if (definition.compareScore) {
    const other = measureGraph(parseFmGraph(definition.compareScore), options);
    let maxSampleDifference = 0;
    for (let k = 0; k < measured.signal.length; k++) maxSampleDifference = Math.max(maxSampleDifference, Math.abs(measured.signal[k] - other.signal[k]));
    const twins = new Map(other.partials.map((row) => [row.frequency, row.measured]));
    let maxSpectralDifference = 0;
    for (const row of measured.partials) {
      if (twins.has(row.frequency)) maxSpectralDifference = Math.max(maxSpectralDifference, Math.abs(row.measured - twins.get(row.frequency)));
    }
    record.reduction = { compareScore: definition.compareScore, maxSampleDifference, maxSpectralDifference, passes: maxSampleDifference <= 1e-12 && maxSpectralDifference <= RELATIVE_TOLERANCE };
    record.passes = record.passes && record.reduction.passes;
  }
  return record;
}

const SCOPE =
  'Validates the syNo LANGUAGE GRAPH semantics and the mathematics of parallel FM: the parallel group sums its modulators\' deviations inside one carrier frequency, the spectrum is the Jacobi–Anger series with signed complex amplitudes, and the cascade is the one-modulator case. It does NOT validate the Web Audio implementation: the engine schedules oscillators and sums the same deviations, but it is not bit-identical to this offline reference renderer.';

function buildReport(results) {
  const passed = results.filter((result) => result.passes).length;
  const maxRelativeError = Math.max(...results.map((result) => result.comparison.maxRelativeError));
  return {
    tool: 'library/pieces/1977-John-Chowning-Stria/tools/verify-spectrum.mjs',
    generatedBy: 'node tools/verify-spectrum.mjs',
    scope: SCOPE,
    validates: 'LANGUAGE GRAPH SEMANTICS AND MATHEMATICS ONLY — not the Web Audio implementation. The engine sums the same deviations, but this reference renderer is an offline mathematical check and is not bit-identical to the engine.',
    determinism: 'No Math.random and no Date: fixed sample rate, duration, window, index range and floors, so this JSON is reproducible byte-for-byte in a fixed Node version.',
    method: {
      expansion: 'x(t) = sin(2π fc t + Σ Ik sin(2π fk t)) = Σ Jn1(I1)...Jnk(Ik) sin(2π (fc + Σ ni fi) t)',
      partials: 'f = fc + n1 f1 + ... + nk fk with each ni in −12..12',
      amplitude: 'A(f) = Σ Π Jni(Ii) over every term landing on f; negative f reflects with sign −1',
      rendering: '8 s at 48000 Hz, direct phase-continuous evaluation; time-varying indices would need integration and are out of scope',
      analysis: 'Hann-windowed direct correlation at each exact partial frequency; measured signed amplitude = −Im(c), measured magnitude = |c|; both signed-amplitude and magnitude errors are reported',
      folding: 'partials are folded onto [0, fs/2] because this renderer samples the signal; reflected/aliased partials enter with sign −1, never as magnitudes',
      coincidence: 'folded frequencies agreeing within 1e-6 Hz are summed as signed amplitudes; magnitude sums are reported separately to expose the convention',
      integerCycleNote: 'exact integer-cycle orthogonality for the 0.001 Hz lattice of 889.919/1439.919 would need 1000 s of 48 kHz audio (or an equivalent commensurate set); the Hann-windowed exact-frequency correlation keeps residual leakage below 1e-3 for every compared partial instead',
      comparedPartialFloor: `pass/fail covers |theory| ≥ ${COMPARE_FLOOR}; smaller partials are listed but excluded because 8 s of analysis cannot certify 1e-3 relative accuracy there (the golden case reaches 2.1e-3 at |A| ≈ 9.2e-8, which is reported, not hidden)`,
    },
    tolerance: { relativeAmplitudeError: RELATIVE_TOLERANCE, comparisonFloor: COMPARE_FLOOR, tableFloor: TABLE_FLOOR, note: 'a case passes when every compared partial satisfies |measured − theory| / |theory| ≤ 1e-3; no tolerance is loosened per case' },
    runtimeNote: 'Offline reference only: roughly 0.1–0.4 s of Node CPU per case (four graphs plus one duplicate render). It is not used by the Web Audio engine, the score compiler or any render path; it exists to pin the language graph semantics and the FM mathematics. The engine is expected to match the mathematics but is not bit-identical to this renderer.',
    cases: results,
    summary: { caseCount: results.length, passed, failed: results.length - passed, maxRelativeError, passes: passed === results.length, runtimeNote: 'deterministic; runtime is not part of this JSON' },
  };
}

/** Run every case; with options.write, also replace data/spectrum-check.json. */
export function runVerification(options = {}) {
  const report = buildReport(CASES.map((definition) => evaluateCase(definition, options)));
  if (options.write) writeFileSync(OUTPUT_PATH, `${JSON.stringify(report, null, 2)}\n`);
  return report;
}

export function formatReport(report) {
  const lines = ['syNo parallel-FM spectrum check (reference renderer, not Web Audio)', `tolerance: relative amplitude error <= ${RELATIVE_TOLERANCE} over |theory| >= ${COMPARE_FLOOR}`];
  for (const result of report.cases) {
    const { comparison, coincidence, reduction } = result;
    lines.push(`[${result.passes ? 'PASS' : 'FAIL'}] ${result.id}  ${result.score}`,
      `  partials ${result.partials.length}, compared ${comparison.comparedCount}, max signed |rel| ${comparison.maxRelativeError.toExponential(3)}, max magnitude |rel| ${comparison.maxMagnitudeRelativeError.toExponential(3)}`);
    if (coincidence.exactGroupCount) lines.push(`  coincident groups ${coincidence.exactGroupCount}; closest spacing ${coincidence.minimumSpacingHz.toFixed(3)} Hz (audible ${coincidence.minimumSignificantSpacingHz.toFixed(3)} Hz)`);
    if (reduction) lines.push(`  reduces from ${reduction.compareScore}: max sample diff ${reduction.maxSampleDifference.toExponential(3)}, max spectral diff ${reduction.maxSpectralDifference.toExponential(3)}`);
  }
  lines.push(`summary: ${report.summary.passed}/${report.summary.caseCount} cases pass; JSON → data/spectrum-check.json`);
  return lines.join('\n');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = runVerification({ write: true });
  console.log(formatReport(report));
  process.exitCode = report.summary.passes ? 0 : 1;
}
