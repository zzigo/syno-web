/**
 * Struck modal bodies (`k`): the physics of a free–free bar, as data.
 *
 * The compiler turns written material / mode count / strike position into a
 * mode table. The engine only multiplies each ratio by the sounding frequency
 * and each decay by the written gate, so transposition, tuning and growth move
 * the whole body without touching the physics.
 *
 *   ratios  — (beta_n / beta_1)^2 for a uniform free–free beam. Inharmonic:
 *             no octave, no fifth. This is why a key is not a note.
 *   damping — T60 of mode n relative to the fundamental's T60 (the gate).
 *             Higher modes radiate and dissipate faster.
 *   amps    — |sin(n·π·x)| / sqrt(n): a strike at x cannot excite a mode with
 *             a node there, and radiation falls gently with mode number.
 */

export type ModalMaterial = 'b' | 's' | 'g' | 'w' | 'n' | 't' | 'r';
export type ModalFamily = 'bar' | 'string' | 'bowed';

export interface ModalMode {
  /** Frequency relative to the written f0. */
  ratio: number;
  /** Amplitude after normalisation; the modes sum to one. */
  amp: number;
  /** T60 relative to the event's gate. */
  decay: number;
}

export interface ModalSpec { family: ModalFamily; modes: ModalMode[] }

/** Free–free beam eigenvalues (β_n·L), n = 1…16. */
const BETA = [
  4.73004074, 7.85320462, 10.9956078, 14.1371655, 17.2787597, 20.4203522,
  23.561945, 26.7035376, 29.8451302, 32.9867229, 36.1283156, 39.2699082,
  42.4115008, 45.5530935, 48.6946861, 51.8362788,
];
export const MODAL_RATIOS: number[] = BETA.map(beta => (beta / BETA[0]) ** 2);

interface Material {
  name: string;
  /** A bar is struck and inharmonic; a string is plucked and harmonic. */
  family: ModalFamily;
  /** How fast the ring falls away with mode number: decay_n = ratio_n ** -q. */
  loss: number;
  /** Modes the material naturally shows before it turns to a click. */
  natural: number;
}

const MATERIALS: Record<ModalMaterial, Material> = {
  b: { name: 'bronze', family: 'bar', loss: 0.42, natural: 6 },
  s: { name: 'steel', family: 'bar', loss: 0.22, natural: 6 },
  g: { name: 'glass', family: 'bar', loss: 0.12, natural: 5 },
  w: { name: 'wood', family: 'bar', loss: 1.1, natural: 3 },
  // Plucked strings. The loss exponent is the one measured in the webTar
  // guitar model (damping ∝ n^1.35 for nylon), so a written gate is the T60
  // of the fundamental and every partial dies at n^-1.35 of it.
  n: { name: 'nylon', family: 'string', loss: 1.35, natural: 12 },
  t: { name: 'string steel', family: 'string', loss: 1.1, natural: 16 },
  // Bowed string: the bow owns the spectrum while it moves, so there is no
  // per-mode decay. `natural` is how many harmonics the bow wave carries.
  r: { name: 'rosin (bowed)', family: 'bowed', loss: 1, natural: 16 },
};

export const MODAL_MATERIALS = MATERIALS;

export function isModalMaterial(value: string): value is ModalMaterial {
  return value in MATERIALS;
}

/** A material's natural mode count, used when the score does not write one. */
export function isBowed(material: ModalMaterial): boolean {
  return MATERIALS[material].family === 'bowed';
}

export function naturalModeCount(material: ModalMaterial): number {
  return MATERIALS[material].natural;
}

/** Default strike point: 22% along the body. */
export const DEFAULT_STRIKE = 0.22;

/**
 * Build the mode table for one body.
 * @param material bronze / steel / glass / wood
 * @param count    how many modes to keep, 1..16
 * @param strike   where the body is hit, 0..1 along its length
 */
export function modalSpec(material: ModalMaterial, count: number, strike: number): ModalSpec {
  const { loss, family } = MATERIALS[material];
  const n = Math.max(1, Math.min(16, Math.round(count)));
  const x = Math.max(0.02, Math.min(0.98, strike));
  const modes: ModalMode[] = [];
  for (let i = 0; i < n; i++) {
    // A string's modes are harmonic. The contact point excites mode n with
    // |sin(n·π·x)| / n² for a pluck (classic plucked-string coefficient) and
    // / n for a bowed string: near the bridge the low partials weaken, which is
    // why ponticello is bright and tasto is hollow; a node silences the mode.
    const ratio = family === 'bar' ? MODAL_RATIOS[i] : i + 1;
    const law = family === 'string' ? (i + 1) ** 2 : i + 1;
    const excitation = Math.abs(Math.sin((i + 1) * Math.PI * x)) / law;
    const decay = Math.max(0.05, Math.min(1, ratio ** -loss));
    modes.push({ ratio, amp: excitation, decay });
  }
  const sum = modes.reduce((total, mode) => total + mode.amp, 0);
  // A node exactly at every contact point would silence the body; keep it audible.
  if (sum < 1e-6) modes[0].amp = 1;
  else for (const mode of modes) mode.amp /= sum;
  return { family, modes };
}
