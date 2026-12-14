// SPDX-License-Identifier: 0BSD
// A proto-dynamic, performative memory of the formal process: the current
// conjecture of the macroformal curve. It is a ghost, not a gate: the score may
// diverge, a human &() may revise the premise, and the next conjecture replaces it.
export interface FormPlanSection {
  name: string;
  role: 'state' | 'deviate' | 'saturate' | 'reset';
  from: number;
  to: number;
  density: number;
  register: number;
  tutti: boolean;
  silence: number;
  tension: number;
  /** Target complexity per section (0–10); the next step must move two of them. */
  complexity?: {spectral: number; rhythmic: number; organological: number; spatial: number};
}

export interface FormPlan {
  version: 1;
  /** 0 = baroque/irregular, 1 = Apollonian/geometric. */
  apollonian: number;
  duration: number;
  sections: FormPlanSection[];
  micro?: {grid: number; talea: string; ornament: string; drift: number};
  source: 'host' | 'model' | 'human';
}

const ROLES: {name: string; role: FormPlanSection['role']; share: number; density: number; register: number; tutti: boolean; silence: number; tension: number; complexity: {spectral: number; rhythmic: number; organological: number; spatial: number}}[] = [
  {name: 'exposition', role: 'state', share: .25, density: 2, register: 0, tutti: false, silence: 0, tension: .32, complexity: {spectral: 3, rhythmic: 3, organological: 1, spatial: 2}},
  {name: 'proliferation', role: 'deviate', share: .28, density: 4, register: 1, tutti: false, silence: 0, tension: .62, complexity: {spectral: 5, rhythmic: 6, organological: 2, spatial: 3}},
  {name: 'saturation', role: 'saturate', share: .17, density: 7, register: 2, tutti: true, silence: 0, tension: .95, complexity: {spectral: 7, rhythmic: 8, organological: 4, spatial: 4}},
  {name: 'reset', role: 'reset', share: .30, density: 1.5, register: -1, tutti: false, silence: .8, tension: .22, complexity: {spectral: 3, rhythmic: 2, organological: 2, spatial: 2}},
];

/** Conjecture the macroformal curve for a span. The host uses it as a ghost and
 *  as the first-stage budget for Development; a model may return the same shape. */
export function conjectureForm(duration: number, apollonian = .65): FormPlan {
  const total = Math.max(2, duration);
  const style = Math.max(0, Math.min(1, apollonian));
  let cursor = 0;
  const sections = ROLES.map(role => {
    // Apollonian: balanced shares; baroque: asymmetric, with the reset allowed to
    // take more or less than its nominal share.
    const jitter = style > .6 ? 0 : (role.role === 'reset' ? .08 : role.role === 'saturate' ? -.04 : .02);
    const span = Math.max(.5, Math.round(total * (role.share + jitter) * 2) / 2);
    const from = cursor;
    cursor = Math.min(total, from + span);
    return {
      name: role.name,
      role: role.role,
      from,
      to: cursor,
      density: style > .6 ? role.density : role.density * (role.role === 'deviate' ? 1.25 : 1),
      register: role.register,
      tutti: role.tutti,
      silence: role.silence,
      tension: role.tension,
      complexity: role.complexity,
    };
  });
  return {version: 1, apollonian: style, duration: total, sections, micro: {grid: style > .6 ? .5 : .375, talea: style > .6 ? 'x . X _' : 'x . . X x . X .', ornament: style > .5 ? 'accent' : 'appoggiatura', drift: style > .5 ? .25 : .6}, source: 'host'};
}
