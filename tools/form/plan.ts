// SPDX-License-Identifier: 0BSD
// Form-first prototype: conjecture a macro/micro attack form before writing notes.
// The style dial is Apollonian (1) ↔ baroque (0): geometric/periodic vs irregular/
// asymmetric. The host renders a playable skeleton; a model can then fill pitches,
// timbres and ornaments inside each section instead of inventing time ad hoc.
//
// Run: npx tsx tools/form/plan.ts [apollo 0..1] [duration seconds]
import {compile} from '../../src/core/parser.ts';
import {writeFileSync, mkdirSync} from 'node:fs';

const apollo = Math.max(0, Math.min(1, Number(process.argv[2] ?? .65)));
const total = Math.max(12, Math.min(60, Number(process.argv[3] ?? 24)));

const roles = [
  {name: 'exposition', share: .25, density: 2, register: 0, tutti: 0, silence: 0},
  {name: 'proliferation', share: .28, density: 4, register: 1, tutti: 0, silence: 0},
  {name: 'saturation', share: .17, density: 7, register: 2, tutti: 1, silence: 0},
  {name: 'reset', share: .30, density: 1.5, register: -1, tutti: 0, silence: 1},
];
const sections = roles.map((role, i) => {
  const dur = Math.max(2, Math.round(total * role.share * 2) / 2);
  const grid = apollo > .6 ? .5 : apollo > .3 ? .375 : .25;
  const pattern = apollo > .6 ? [1, 0, 1, 0, 1, 1, 0, 1] : apollo > .3 ? [1, 0, 1, 1, 0, 1, 0, 1] : [1, 0, 0, 1, 1, 0, 1, 0];
  return {...role, dur, grid, pattern, start: sectionsStart(i)};
});
function sectionsStart(index: number) {
  let t = 0; for (let i = 0; i < index; i++) t += Math.max(2, Math.round(total * roles[i].share * 2) / 2);
  return t;
}
const plan = {
  style: {apollonian: apollo, baroque: 1 - apollo},
  macro: {total, sections: sections.map(({name, role, dur: d, density, register, tutti, silence}) => ({name, role, dur: d, density, register, tutti, silence}))},
  micro: {grid: apollo > .6 ? .5 : apollo > .3 ? .375 : .25, talea: apollo > .6 ? 'x . X _' : 'x . . X x . X .', ornament: apollo > .5 ? 'accent' : 'appoggiatura', drift: apollo > .5 ? .25 : .6},
};

const scale = [220, 261.6, 293.7, 349.2, 392, 440, 523.3];
const num = (v: number) => String(Math.round(v * 10) / 10);
const lines: string[] = [`!t[Form plan · apollo ${apollo}]`, '!b100'];
for (const s of sections) {
  lines.push(`;${s.name}`);
  if (s.tutti) {
    // a mass, then a fast release
    const chord = [0, 2, 4, 5].map(i => `${scale[(i + 2) % scale.length]}`);
    lines.push(chord.map(f => `0s${num(f)}v.9e0254'2`).join(' '));
    lines.push(`${s.dur - 2}s${num(scale[0])}v.6e0254'0.5`);
    continue;
  }
  const attacks = Math.max(2, Math.floor(s.dur / s.grid));
  const cells: string[] = [];
  for (let a = 0; a < attacks; a++) {
    const on = s.pattern[a % s.pattern.length];
    if (!on) continue;
    const pitch = scale[(a + (s.register >= 0 ? 2 : 0) + (s.register >= 2 ? 2 : 0)) % scale.length];
    const gate = s.grid * (apollo > .5 ? 1 : (a % 3 === 0 ? 1.5 : .75));
    cells.push(`${num(a * s.grid)}s${num(pitch)}v${num(.4 + .05 * (a % 4))}e0254'${num(gate)}`);
  }
  lines.push(cells.join(' ') || `0s${num(scale[0])}v.2e0254'${num(s.dur)}`);
  if (s.silence) lines.push(`;${num(s.silence)}`);
}
const skeleton = lines.join('\n') + '\n';
mkdirSync(new URL('../../output/form/', import.meta.url), {recursive: true});
writeFileSync(new URL('../../output/form/skeleton.syn', import.meta.url), skeleton);
writeFileSync(new URL('../../output/form/plan.json', import.meta.url), JSON.stringify(plan, null, 2) + '\n');
const score = compile(skeleton, 3181);
console.log(JSON.stringify(plan, null, 2));
console.log(`skeleton · ${score.duration.toFixed(2)} s · ${score.events.length} events · ${score.diagnostics.length ? score.diagnostics[0].message : 'compiles'}`);
