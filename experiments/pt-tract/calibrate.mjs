// Calibrates vowel articulator presets against LPC formants. Own code, no deps.
import {render, VOWELS, shape} from './tract.js';
const SR = 48000;
const TARGETS = {a: [800, 1150, 2800], e: [400, 1700, 2600], i: [320, 2300, 3000], o: [400, 800, 2600], u: [320, 700, 2500]};
function hamming(n) { return Array.from({length: n}, (_, i) => 0.54 - 0.46 * Math.cos(2 * Math.PI * i / (n - 1))); }
function autocorrelation(x, order) {
  const r = new Float64Array(order + 1);
  for (let lag = 0; lag <= order; lag++) { let s = 0; for (let i = 0; i < x.length - lag; i++) s += x[i] * x[i + lag]; r[lag] = s; }
  return r;
}
/** Levinson–Durbin: returns the LPC polynomial A(z) = 1 + a1 z^-1 + … */
function lpc(x, order) {
  const r = autocorrelation(x, order), a = new Float64Array(order + 1); a[0] = 1; let e = r[0];
  for (let i = 1; i <= order; i++) {
    let acc = r[i]; for (let j = 1; j < i; j++) acc -= a[j] * r[i - j];
    const k = e > 1e-12 ? acc / e : 0;
    const next = new Float64Array(order + 1); next[0] = 1;
    for (let j = 1; j < i; j++) next[j] = a[j] - k * a[i - j];
    next[i] = k; for (let j = 0; j <= order; j++) a[j] = next[j];
    e *= 1 - k * k; if (e <= 1e-12) break;
  }
  return a;
}
/** Peaks of |1/A(e^jw)| — the LPC formants. */
function formants(x, order = 16) {
  const a = lpc(x, order), points = 2048, mag = new Float64Array(points);
  for (let p = 0; p < points; p++) {
    const w = Math.PI * p / (points - 1); let re = 0, im = 0;
    for (let j = 0; j <= order; j++) { re += a[j] * Math.cos(-j * w); im += a[j] * Math.sin(-j * w); }
    mag[p] = 1 / Math.max(1e-9, Math.hypot(re, im));
  }
  const peaks = [];
  for (let p = 2; p < points - 2; p++) {
    if (mag[p] > mag[p - 1] && mag[p] >= mag[p + 1] && mag[p] > mag[p - 2] && mag[p] >= mag[p + 2]) {
      const hz = w => hz;  // placeholder
      const freq = w => (w / Math.PI) * (SR / 2);
      const f = freq(Math.PI * p / (points - 1));
      if (f > 180 && f < 4200) peaks.push(f);
    }
  }
  return peaks.slice(0, 4).sort((a, b) => a - b);
}
function measure(targets, seconds = 0.7) {
  const {samples} = render({targets: [targets], seconds, pitch: 180, seed: 5});
  const from = Math.round(SR * 0.2), to = Math.round(SR * 0.6);
  const seg = new Float64Array(to - from), win = hamming(to - from);
  let mean = 0; for (let i = from; i < to; i++) mean += samples[i];
  mean /= (to - from);
  for (let i = 0; i < seg.length; i++) seg[i] = (samples[from + i] - mean) * win[i];
  return formants(seg);
}
function cost(measured, target) {
  if (measured.length < 2) return 1e9;
  const f1 = measured[0], f2 = measured.find(f => f > f1 * 1.3) ?? measured[1];
  return Math.abs(f1 - target[0]) / target[0] + 1.2 * Math.abs(f2 - target[1]) / target[1];
}
const grid = {tongueIndex: [0.2, 0.35, 0.5, 0.65, 0.8], tongueDiameter: [0.1, 0.3, 0.5, 0.7], lips: [0.15, 0.35, 0.55, 0.75]};
const result = {};
for (const vowel of Object.keys(TARGETS)) {
  let best = {cost: Infinity, targets: VOWELS[vowel], formants: []};
  for (const tongueIndex of grid.tongueIndex) for (const tongueDiameter of grid.tongueDiameter) for (const lips of grid.lips) {
    const targets = {tongueIndex, tongueDiameter, lips, velum: 0.03};
    const f = measure(targets);
    const c = cost(f, TARGETS[vowel]);
    if (c < best.cost) best = {cost: c, targets, formants: f};
  }
  result[vowel] = best;
  console.log(vowel, 'best cost', best.cost.toFixed(3), 'target', TARGETS[vowel], 'measured', best.formants.map(v => Math.round(v)), JSON.stringify(best.targets));
}
const calibrated = Object.fromEntries(Object.entries(result).map(([v, r]) => [v, r.targets]));
console.log('CALIBRATED', JSON.stringify(calibrated));
