// SPDX-License-Identifier: 0BSD
// The articulator model behind y[]: shared by the vocal-tract visualisation now,
// and by the waveguide worklet when it replaces the formant bank.
export const TRACT_SECTIONS = 44;
export interface Articulation { tongueIndex: number; tongueDiameter: number; lips: number; velum: number }
/** Neutral presets: tongue index 0 back … 1 front, tongue diameter 0 rest … 1 narrow, lips 0 closed … 1 open. */
export const VOWEL_ARTICULATION: Record<string, Articulation> = {
  a: { tongueIndex: 0.28, tongueDiameter: 0.22, lips: 0.62, velum: 0.05 },
  e: { tongueIndex: 0.52, tongueDiameter: 0.45, lips: 0.42, velum: 0.03 },
  i: { tongueIndex: 0.86, tongueDiameter: 0.72, lips: 0.22, velum: 0.02 },
  o: { tongueIndex: 0.30, tongueDiameter: 0.38, lips: 0.70, velum: 0.04 },
  u: { tongueIndex: 0.46, tongueDiameter: 0.52, lips: 0.78, velum: 0.03 },
};
export function vowelArticulation(vowel: string): Articulation { return VOWEL_ARTICULATION[vowel] ?? VOWEL_ARTICULATION.a; }
/** Rest profile (glottis → lips) in the same relative diameter units as the spike. */
export function restDiameters(n = TRACT_SECTIONS): number[] {
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    return 0.55 + 1.35 * Math.sin(Math.PI * Math.pow(t, 0.8)) * (1 - 0.25 * t);
  });
}
/** 44 tube diameters from one articulation: tongue bump, lip taper. */
export function tractDiameters(targets: Articulation, n = TRACT_SECTIONS): number[] {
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
/** Where the current vowel sits inside a y event: the visualisation's clock. */
export function vocalTractFrame(events: { t: number; dur: number; wave: string; vowels?: string[] }[], time: number) {
  const voices = events.filter(event => event.wave === 'y');
  if (!voices.length) return undefined;
  const active = voices.find(event => time >= event.t && time < event.t + event.dur);
  const event = active ?? voices[0];
  const vowels = event.vowels ?? ['a'];
  const progress = active ? Math.max(0, Math.min(0.999, (time - event.t) / Math.max(0.001, event.dur))) : 0;
  const index = Math.min(vowels.length - 1, Math.floor(progress * vowels.length));
  return { event, vowels, index, vowel: vowels[index] ?? 'a', progress, active: !!active };
}
