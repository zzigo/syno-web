// SPDX-License-Identifier: 0BSD
// Own PT-style vocal tract spike: Rosenberg glottis → 44-section Kelly–Lochbaum
// waveguide → lip radiation, with a minimal nasal branch. Pure JS, no Web Audio,
// so it runs in Node and in tests. Articulators are the same channels the WORLD
// chimera face uses: tongue, tongue diameter, lips, velum, tenseness.
export const SECTIONS = 44;
export const DEFAULT_RATE = 48000;
/** Neutral tract profile, diameter in cm-ish units (glottis → lips). */
export function restDiameters(n = SECTIONS) {
  const d = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    d[i] = 0.55 + 1.35 * Math.sin(Math.PI * Math.pow(t, 0.8)) * (1 - 0.25 * t);
  }
  return d;
}
/** Vowel articulator presets: tongueIndex 0 back … 1 front, tongueDiameter 0 rest … 1 narrow, lips 0 closed … 1 open. */
export const VOWELS = {
  a: { tongueIndex: 0.28, tongueDiameter: 0.22, lips: 0.62, velum: 0.05 },
  e: { tongueIndex: 0.52, tongueDiameter: 0.45, lips: 0.42, velum: 0.03 },
  i: { tongueIndex: 0.86, tongueDiameter: 0.72, lips: 0.22, velum: 0.02 },
  o: { tongueIndex: 0.30, tongueDiameter: 0.38, lips: 0.70, velum: 0.04 },
  u: { tongueIndex: 0.46, tongueDiameter: 0.52, lips: 0.78, velum: 0.03 },
};
/** Diameters from articulators: tongue bump, lip taper, velum handled separately. */
export function shape(targets, n = SECTIONS) {
  const d = restDiameters(n);
  const tonguePos = 8 + targets.tongueIndex * (n - 16);
  const depth = 0.05 + targets.tongueDiameter * 1.15;
  const sigma = 3.5 + targets.tongueDiameter * 4;
  for (let i = 0; i < n; i++) {
    const bump = depth * Math.exp(-0.5 * Math.pow((i - tonguePos) / sigma, 2));
    d[i] = Math.max(0.18, d[i] - bump);
  }
  const lip = 0.12 + targets.lips * 1.1;
  d[n - 1] = Math.min(d[n - 1], lip);
  d[n - 2] = Math.min(d[n - 2], lip + 0.35);
  return d;
}
/** Rosenberg glottal flow derivative: open phase, closing phase, closed rest. */
class Glottis {
  constructor(sr) { this.sr = sr; this.phase = 0; this.prevFlow = 0; this.noise = 0; this.low = 0; }
  step(pitch, tenseness, intensity, rng) {
    const open = 0.42 - 0.16 * tenseness;
    const close = 0.10 + 0.14 * tenseness;
    this.phase += pitch / this.sr;
    if (this.phase >= 1) this.phase -= 1;
    const t = this.phase;
    let flow = 0;
    if (t < open) flow = 0.5 * (1 - Math.cos(Math.PI * t / open));
    else if (t < open + close) flow = 0.5 * (1 + Math.cos(Math.PI * (t - open) / close));
    const derivative = flow - this.prevFlow;
    this.prevFlow = flow;
    const breath = (1 - tenseness) * 0.06;
    const noise = rng() * 2 - 1;
    const raw = derivative * 2.4 + noise * breath;
    // Glottal spectral tilt: one-pole low-pass around 4 kHz keeps the source from hissing.
    this.low += (raw - this.low) * 0.36;
    return this.low * intensity;
  }
}
/** Deterministic mulberry32, the same family the compiler uses. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Render a sequence of targets (one per vowel step) across `seconds`. */
export function render({ targets, seconds, pitch = 220, sr = DEFAULT_RATE, seed = 1, vibrato = 0.004, vibratoRate = 5.2, intensity = 0.9, tenseness = 0.55 } = {}) {
  const frames = Math.max(1, Math.round(seconds * sr));
  const n = SECTIONS;
  const steps = Math.max(1, targets.length);
  const stepFrames = frames / steps;
  const out = new Float32Array(frames);
  const glottis = new Glottis(sr);
  const random = rng(seed);
  const uf = new Float64Array(n), ub = new Float64Array(n);
  const nuf = new Float64Array(n), nub = new Float64Array(n);
  const r = new Float64Array(n + 1);
  const nasal = new Float64Array(64);
  const LOSS = 0.9962;
  let nasalPos = 0, lipPrev = 0, dcPrevIn = 0, dcPrevOut = 0, radiationState = 0;
  const start = performance.now();
  let smoothed = null;
  for (let f = 0; f < frames; f++) {
    const step = Math.min(steps - 1, Math.floor(f / stepFrames));
    const current = targets[step];
    if (!smoothed) smoothed = { ...current };
    for (const key of ['tongueIndex', 'tongueDiameter', 'lips', 'velum']) smoothed[key] += (current[key] - smoothed[key]) * 0.01;
    if (f % 64 === 0) {
      const d = shape(smoothed, n);
      const area = new Float64Array(n);
      for (let i = 0; i < n; i++) area[i] = Math.max(0.0004, d[i] * d[i]);
      for (let i = 0; i < n - 1; i++) r[i] = (area[i + 1] - area[i]) / (area[i + 1] + area[i]);
    }
    const vib = 1 + vibrato * Math.sin(2 * Math.PI * vibratoRate * f / sr);
    let source = glottis.step(pitch * vib, tenseness, intensity, random);
    nuf[0] = source + -0.88 * ub[0];
    nub[n - 1] = -0.72 * uf[n - 1];
    const velumNode = 18, nasalCoupling = smoothed.velum;
    for (let i = 1; i < n; i++) {
      const fw = uf[i - 1], bw = ub[i], refl = r[i];
      let outLeft = refl * fw + (1 - refl) * bw;
      let outRight = (1 + refl) * fw - refl * bw;
      if (i === velumNode && nasalCoupling > 0) {
        const nasalIn = nasalCoupling * outLeft;
        const nasalOut = nasal[nasalPos];
        nasal[nasalPos] = nasalIn;
        nasalPos = (nasalPos + 1) % nasal.length;
        outLeft += nasalOut * nasalCoupling;
      }
      nub[i - 1] = outLeft * LOSS;
      nuf[i] = outRight * LOSS;
    }
    uf.set(nuf); ub.set(nub);
    const radiated = uf[n - 1] - lipPrev * 0.9;
    lipPrev = uf[n - 1];
    // Radiation impedance: first difference plus a one-pole low-pass around 4.2 kHz.
    radiationState += (radiated - radiationState) * 0.36;
    const dc = radiationState - dcPrevIn + 0.995 * dcPrevOut;
    dcPrevIn = radiationState; dcPrevOut = dc;
    out[f] = dc;
  }
  // Normalise to a sane peak.
  let peak = 0;
  for (let i = 0; i < frames; i++) peak = Math.max(peak, Math.abs(out[i]));
  const gain = peak > 1e-9 ? 0.6 / peak : 0;
  for (let i = 0; i < frames; i++) out[i] *= gain;
  return { samples: out, sr, cpuMs: performance.now() - start };
}
