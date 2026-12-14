// SPDX-License-Identifier: 0BSD
// Gödel weights · a bounded, deterministic self-tuning loop for agentic mutation.
//
// The human seed is mutated through two coupled change weights:
//   F · form      — temporal growth of the written score (duration ratio)
//   B · behaviour — root-mean-square displacement of the behavioural parameters
// The digit k of `&k` (1..9) is the target fraction of the material's measured
// capacity. The planner is driven by a small cost table (percent of B per unit
// of an operator). After every level it measures the real displacement and
// rewrites the cost table: the prompt's weights are learned from the score, not
// asserted. The compiler, the metric and the seed never change.
//
// Run: npx tsx tools/godel/run.ts
// Reads: tools/godel/seed.syn · writes: output/godel/
import {compile} from '../../src/core/parser.ts';
import {createHash} from 'node:crypto';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';

const ROOT = new URL('../../', import.meta.url).pathname;
const OUT = `${ROOT}output/godel/`;
const SEED = 3181;
const LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
/** One table, one place to change the scale. k/9 makes &9 exactly 100 %. */
const levelWeight = (k: number) => k / 9;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/** The score language is written with at most one decimal place. */
const fmt = (v: number) => String(Math.round(v * 10) / 10);
const mean = (r: {start: number; end: number} | undefined) => (r ? (r.start + r.end) / 2 : 0);
const hash = (text: string) => createHash('sha256').update(text).digest('hex').slice(0, 16);

type Compiled = ReturnType<typeof compile>;

interface Profile {
  duration: number;
  events: number;
  semis: number;
  volume: number;
  pan: number;
  index: number;
  delay: number;
  fm: number;
  waves: string;
}

function profile(source: string): Profile {
  const score = compile(source, SEED);
  if (score.diagnostics.length) throw new Error(score.diagnostics[0].message);
  if (!score.events.length) throw new Error('The score has no events.');
  const events = score.events;
  const n = events.length;
  const semis = events.reduce((a, e) => a + 12 * Math.log2(Math.max(1, mean(e.freq)) / 110), 0) / n;
  const volume = events.reduce((a, e) => a + mean(e.volume), 0) / n;
  const pan = events.reduce((a, e) => a + (Math.abs(e.pan.start) + Math.abs(e.pan.end)) / 2, 0) / n;
  const index = events.reduce((a, e) => a + mean(e.index), 0) / n;
  const delay = events.reduce((a, e) => a + mean(e.delay), 0) / n;
  const fm = events.reduce((a, e) => a + (e.modulation ? Math.log2(Math.max(1, mean(e.modulation)) / Math.max(1, mean(e.freq))) : 0), 0) / n;
  return {duration: score.duration, events: n, semis, volume, pan, index, delay, fm, waves: events.map(e => e.wave).join('')};
}

/** Normalised behaviour distance: each dimension is divided by its usable range. */
const B_DIMS = ['pitch', 'volume', 'pan', 'index', 'delay', 'fm', 'wave'] as const;
type Dim = (typeof B_DIMS)[number];

function displacement(before: Profile, after: Profile) {
  const parts: Record<Dim, number> = {
    pitch: Math.abs(after.semis - before.semis) / 24,
    volume: Math.abs(after.volume - before.volume) / 9,
    pan: Math.abs(after.pan - before.pan) / 2,
    index: Math.abs(after.index - before.index) / 20,
    delay: Math.abs(after.delay - before.delay) / 8,
    fm: Math.abs(after.fm - before.fm) / 2,
    wave: after.waves === before.waves ? 0 : 0.5,
  };
  const B = Math.sqrt(B_DIMS.reduce((a, d) => a + parts[d] ** 2, 0) / B_DIMS.length);
  const F = after.duration / before.duration - 1;
  return {F, B, parts};
}

// ── edit primitives ─────────────────────────────────────────────────────────
// Every primitive is a pure text transform on the seed. compile() is the judge.

/** Scale written gate seconds and onset prefixes: temporal augmentation. */
function scaleTimes(source: string, factor: number) {
  let out = source.replace(/'\s*([nb]?)(\d+(?:\.\d*)?|\.\d+)/g, (m, musical, n) =>
    musical ? m : `'${fmt(Number(n) * factor)}`);
  out = out.replace(/(^|[\s;\\])(\d+(?:\.\d*)?|\.\d+)(?=[a-z_])/g, (m, pre, n) =>
    `${pre}${fmt(Number(n) * factor)}`);
  return out;
}

/** Shift every number of a control chain (v9>0 becomes v8.5>0, i1>9 becomes i3>11). */
function nudgeControl(source: string, op: string, delta: number, lo: number, hi: number) {
  const re = new RegExp(`(^|[^A-Za-z_])${op}(-?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[<>^]-?(?:\\d+(?:\\.\\d*)?|\\.\\d+))*)`, 'g');
  return source.replace(re, (m, pre, chain) =>
    pre + op + chain.replace(/-?(?:\d+(?:\.\d*)?|\.\d+)/g, n => fmt(clamp(Number(n) + delta, lo, hi))));
}

/** Multiply every number of a control chain; used to move pan toward the centre. */
function scaleControl(source: string, op: string, factor: number, lo: number, hi: number) {
  const re = new RegExp(`(^|[^A-Za-z_])${op}(-?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[<>^]-?(?:\\d+(?:\\.\\d*)?|\\.\\d+))*)`, 'g');
  return source.replace(re, (m, pre, chain) =>
    pre + op + chain.replace(/-?(?:\d+(?:\.\d*)?|\.\d+)/g, n => fmt(clamp(Number(n) * factor, lo, hi))));
}

/** Transpose carrier and modulator together, so the FM ratio survives. */
function transpose(source: string, semitones: number) {
  const ratio = 2 ** (semitones / 12);
  return source.replace(/([staq])(\d+(?:\.\d*)?|\.\d+)/g, (m, wave, n) =>
    `${wave}${fmt(clamp(Number(n) * ratio, 0.1, 12000))}`);
}

/** Move only the modulator frequency: the FM ratio is the timbre. */
function fmRatio(source: string, factor: number) {
  return source.replace(/:([staq])(\d+(?:\.\d*)?|\.\d+)/g, (m, wave, n) =>
    `:${wave}${fmt(clamp(Number(n) * factor, 1, 8000))}`);
}

/** Swap every tonal atom for its neighbour: s→t, t→a, a→q, q→s. */
function swapWave(source: string) {
  const next: Record<string, string> = {s: 't', t: 'a', a: 'q', q: 's'};
  return source.replace(/(^|[^A-Za-z0-9_])([staq])(?=\d)/g, (m, pre, wave) => pre + next[wave]);
}

// ── the operator menu ───────────────────────────────────────────────────────
// cost = expected normalised B per unit, before calibration. max = material cap.
interface Operator {
  dim: Dim;
  cost: number;
  max: number;
  apply: (source: string, units: number) => string;
  describe: (units: number) => string;
}

const OPS: Operator[] = [
  {dim: 'pitch', cost: 1 / 24, max: 24, apply: (s, n) => transpose(s, n), describe: n => `transpose +${n} st`},
  {dim: 'volume', cost: 0.5 / 9, max: 9, apply: (s, n) => nudgeControl(s, 'v', -0.5 * n, 0, 9), describe: n => `v −${fmt(0.5 * n)}`},
  {dim: 'pan', cost: 0.05, max: 9, apply: (s, n) => scaleControl(s, 'p', clamp(1 - 0.1 * n, 0, 1), -1, 1), describe: n => `pan ×${fmt(1 - 0.1 * n)}`},
  {dim: 'index', cost: 1 / 20, max: 20, apply: (s, n) => nudgeControl(s, 'i', n, 0, 20), describe: n => `i +${n}`},
  {dim: 'delay', cost: 0.5 / 8, max: 12, apply: (s, n) => nudgeControl(s, 'd', 0.5 * n, 0.001, 8), describe: n => `d +${fmt(0.5 * n)} s`},
  {dim: 'fm', cost: 0.05, max: 20, apply: (s, n) => fmRatio(s, 1 + 0.1 * n), describe: n => `FM ×${fmt(1 + 0.1 * n)}`},
  {dim: 'wave', cost: 0.5, max: 1, apply: (s, n) => (n > 0 ? swapWave(s) : s), describe: () => 'timbre swap'},
];

type Costs = Record<Dim, number>;

function plan(source: string, w: number, capacity: Record<Dim, number>, costs: Costs) {
  const steps: {dim: string; units: number; text: string}[] = [];
  let out = scaleTimes(source, 1 + w);
  steps.push({dim: 'form', units: w, text: `augment ×${fmt(1 + w)}`});
  for (const op of OPS) {
    const desired = w * capacity[op.dim];
    const units = clamp(Math.round(desired / Math.max(1e-4, costs[op.dim])), 0, op.max);
    if (units <= 0) continue;
    const next = op.apply(out, units);
    if (next === out) continue;
    try { profile(next); } catch { continue; }
    out = next;
    steps.push({dim: op.dim, units, text: op.describe(units)});
  }
  return {source: out, steps};
}

function calibrate(costs: Costs, results: {w: number; parts: Record<Dim, number>; steps: {dim: string; units: number}[]}[]) {
  const next = {...costs};
  for (const result of results) {
    for (const step of result.steps) {
      const dim = step.dim as Dim;
      if (!(dim in next) || step.units <= 0) continue;
      const measured = result.parts[dim] / step.units;
      if (!Number.isFinite(measured)) continue;
      next[dim] = clamp(0.5 * next[dim] + 0.5 * measured, 1e-4, 2);
    }
  }
  return next;
}

// ── run ─────────────────────────────────────────────────────────────────────
mkdirSync(OUT, {recursive: true});
const seedSource = readFileSync(`${ROOT}tools/godel/seed.syn`, 'utf8')
  .split('\n').filter(line => !line.trim().startsWith('#')).join('\n').trim();
const seedProfile = profile(seedSource);

// Capacity: the furthest this material can move parametrically. Level 9 is 100 % of it.
let capacitySource = seedSource;
for (const op of OPS) capacitySource = op.apply(capacitySource, op.max);
const capacity = displacement(seedProfile, profile(capacitySource));
const capacityB = capacity.B;

let costs: Costs = Object.fromEntries(OPS.map(op => [op.dim, op.cost])) as Costs;
const initialCosts = {...costs};
const rounds: {round: number; meanError: number; results: any[]}[] = [];

for (let round = 0; round < 2; round++) {
  const results = LEVELS.map(k => {
    const w = levelWeight(k);
    const targetB = w * capacityB;
    const {source, steps} = plan(seedSource, w, capacity.parts, costs);
    const after = profile(source);
    const {F, B, parts} = displacement(seedProfile, after);
    const error = (Math.abs(F - w) + Math.abs(B - targetB) / Math.max(1e-6, capacityB)) / 2;
    return {k, w, targetB, source, steps, F, B, parts, after, error};
  });
  const meanError = results.reduce((a, r) => a + r.error, 0) / results.length;
  rounds.push({round, meanError, results});
  if (round === 0) costs = calibrate(costs, results);
}

const final = rounds.at(-1)!;
const report = {
  seed: {hash: hash(seedSource), duration: seedProfile.duration, events: seedProfile.events, profile: seedProfile},
  scale: 'k/9 (one constant in run.ts)',
  capacityB: +capacityB.toFixed(4),
  capacityParts: Object.fromEntries(B_DIMS.map(d => [d, +capacity.parts[d].toFixed(4)])),
  initialCosts,
  learnedCosts: costs,
  rounds: rounds.map(r => ({round: r.round, meanError: +r.meanError.toFixed(4)})),
  levels: final.results.map(r => ({
    level: r.k,
    weight: +r.w.toFixed(4),
    targetB: +r.targetB.toFixed(4),
    duration: +r.after.duration.toFixed(3),
    F: +r.F.toFixed(4),
    B: +r.B.toFixed(4),
    error: +r.error.toFixed(4),
    steps: r.steps,
    hash: hash(r.source),
  })),
};

writeFileSync(`${OUT}report.json`, JSON.stringify(report, null, 2) + '\n');

for (const r of final.results) {
  const header = [
    `# Gödel weights · level ${r.k}/9 · weight ${r.w.toFixed(3)}`,
    `# target F +${r.w.toFixed(3)} · target B ${r.targetB.toFixed(3)} (capacity ${capacityB.toFixed(3)})`,
    `# measured F +${r.F.toFixed(3)} · B ${r.B.toFixed(3)} · error ${r.error.toFixed(3)}`,
    `# edits: ${r.steps.map(s => s.text).join(' · ')}`,
    `# seed ${hash(seedSource)} → daughter ${hash(r.source)}`,
  ].join('\n');
  writeFileSync(`${OUT}L${r.k}.syn`, `${header}\n${r.source}\n`);
}

// The prompt patch is the mini fine-tune: calibrated weights, not adjectives.
const patch = [
  '# `&k` mutation patch · generated by tools/godel/run.ts',
  '',
  '## Contract',
  '',
  'You mutate an existing syNo score. Under the grammar in §6 of',
  'docs/agents/godel-weights.md) the digit k (1–9) is the weight w = k/9.',
  'Two budgets move together:',
  '',
  '- **Form** grows the written duration by w: scale gate seconds and onset prefixes by (1 + w).',
  '- **Behaviour** moves the parameters by w × the material capacity:',
  '  pitch, volume, pan, index, delay, FM ratio and timbre. The host measures a',
  '  normalised RMS displacement; advertising a percentage does not make it true.',
  '',
  `Capacity of this seed: B = ${capacityB.toFixed(3)} (the parametric horizon at level 9).`,
  'When a dimension is already at its bound it is unavailable: the table says so.',
  'Do not add voices, sections or effects at levels 1–6; that is a different operator.',
  'Write numbers with at most one decimal. The compiler rejects invalid text; the',
  'host rejects a daughter whose measured displacement leaves the level band.',
  '',
  '## Learned operator costs (fraction of B per unit)',
  '',
  '| operator | initial | learned | unit |',
  '| --- | --- | --- | --- |',
  ...OPS.map(op => `| ${op.dim} | ${initialCosts[op.dim].toFixed(4)} | ${costs[op.dim].toFixed(4)} | ${op.describe(1)} |`),
  '',
  `Mean planning error: round 0 ${rounds[0].meanError.toFixed(4)} → round 1 ${rounds[1].meanError.toFixed(4)}.`,
  'The second row is the mini fine-tune: it comes from measured deltas, not from taste.',
  '',
  '## Level table',
  '',
  '| k | w | form | behaviour plan | measured F | measured B |',
  '| --- | --- | --- | --- | --- | --- |',
  ...final.results.map(r =>
    `| ${r.k} | ${r.w.toFixed(2)} | ×${fmt(1 + r.w)} | ${r.steps.filter(s => s.dim !== 'form').map(s => s.text).join(', ') || '—'} | +${r.F.toFixed(2)} | ${r.B.toFixed(2)} |`),
  '',
  '## Worked example (level 3)',
  '',
  '```',
  `&3(`,
  final.results[2].source.split('\n').filter(line => !line.trim().startsWith('!')).map(line => '  ' + line).join('\n'),
  ')',
  '```',
  '',
  'Reject the proposal if: compile fails; the duration moves outside w ± 0.05; the',
  'measured B moves outside target ± 0.03; a voice duplicates an existing one; or a',
  'parameter is claimed but absent from the table above.',
  '',
  'On rejection, return the measured correction, not an apology:',
  '"B 0.31 vs target 0.19; reduce pitch by 4 st and drop the delay; keep the rest."',
  '',
  'At levels 7–9 parametric mutation saturates. Switch operator: compose new',
  'material (a contrasting gesture or section) and report it as a structural edit,',
  'not as a parameter nudge.',
  '',
].join('\n');
writeFileSync(`${OUT}prompt-patch.md`, patch);

console.log(`seed ${hash(seedSource)} · ${seedProfile.duration}s · capacity B ${capacityB.toFixed(3)}`);
for (const r of rounds) console.log(`round ${r.round} · mean error ${r.meanError.toFixed(4)}`);
console.log('level  w      F      B      error  edits');
for (const r of final.results) console.log(`${String(r.k).padEnd(5)}  ${r.w.toFixed(3)}  ${r.F.toFixed(3)}  ${r.B.toFixed(3)}  ${r.error.toFixed(3)}  ${r.steps.map(s => s.text).join(' · ')}`);
console.log(`written: ${OUT}L1..L9.syn · report.json · prompt-patch.md`);
