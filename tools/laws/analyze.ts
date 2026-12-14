// SPDX-License-Identifier: 0BSD
// Musical-law probes · notation-side proxies for the composer's eight laws.
// These are measurements, not verdicts: audio perception, culture and performance
// are not in the score. The report is meant to guide a correction, not to grade art.
//
// Run: npx tsx tools/laws/analyze.ts [score.syn]
import {compile} from '../../src/core/parser.ts';
import {readFileSync} from 'node:fs';

const file = process.argv[2] ?? new URL('./example.syn', import.meta.url).pathname;
const source = readFileSync(file, 'utf8');
const score = compile(source, 3181);
if (score.diagnostics.length) {
  console.error(score.diagnostics.map(d => d.message).join('\n'));
  process.exit(1);
}

type Ev = (typeof score.events)[number];
const hz = (e: Ev) => Math.max(1, (e.freq.start + e.freq.end) / 2);
const pclass = (e: Ev) => ((Math.round(12 * Math.log2(hz(e) / 440)) % 12) + 12) % 12;
const reg = (e: Ev) => 12 * Math.log2(hz(e) / 110);
const vol = (e: Ev) => Math.max(e.volume.start, e.volume.end, ...(e.volume.points?.map(p => p.value) ?? []));
const pan = (e: Ev) => (e.pan.start + e.pan.end) / 2;
const isTonal = (e: Ev) => e.wave !== 'n' && e.wave !== 'i' && !e.sample;

// interval-class roughness for a pitch-class set (unison 0, m2/M7 1, tritone .8 …)
const IC = [0, 1, .5, .3, .2, .4, .8, .4, .2, .3, .5, 1];
const dissonance = (pcs: number[]) => {
  if (pcs.length < 2) return 0;
  let sum = 0, n = 0;
  for (let i = 0; i < pcs.length; i++) for (let j = i + 1; j < pcs.length; j++) {
    const d = Math.abs(pcs[i] - pcs[j]);
    sum += IC[Math.min(d, 12 - d)]; n++;
  }
  return sum / Math.max(1, n);
};
const jaccard = (a: Set<number>, b: Set<number>) => {
  if (!a.size || !b.size) return 0;
  let inter = 0; for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
};
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const mean = (a: number[]) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const zscores = (a: number[]) => { const m = mean(a), sd = Math.sqrt(mean(a.map(v => (v - m) ** 2))) || 1; return a.map(v => (v - m) / sd); };
const entropy = (bins: number[], slots = 8) => {
  if (!bins.length) return 0;
  const counts = new Array(slots).fill(0); for (const b of bins) counts[clamp(b, 0, slots - 1)]++;
  const p = counts.map(c => c / bins.length).filter(v => v > 0);
  return -p.reduce((s, v) => s + v * Math.log(v), 0) / Math.log(slots);
};
/** Shannon entropy in bits, normalised by the alphabet size (Galanter's measure). */
const shannon = (values: number[], slots: number) => {
  if (!values.length) return 0;
  const counts = new Array(slots).fill(0); for (const v of values) counts[clamp(Math.round(v), 0, slots - 1)]++;
  const p = counts.filter(Boolean).map(n => n / values.length);
  return -p.reduce((s, v) => s + v * Math.log2(v), 0) / Math.log2(slots);
};

const duration = Math.max(0.001, score.duration);
const win = clamp(duration / 24, .25, 2);
const nWin = Math.max(1, Math.ceil(duration / win));
interface W { a: number; b: number; onsets: Ev[]; active: Ev[]; pcs: Set<number>; bins: Set<number>; density: number; voices: number; register: number; dynamic: number; diss: number; gates: number[]; waves: Set<string>; }
const windows: W[] = [];
for (let i = 0; i < nWin; i++) {
  const a = i * win, b = Math.min(duration, a + win);
  const onsets = score.events.filter(e => e.t >= a && e.t < b && !e.inputChannel && e.feedbackBus === undefined);
  const active = score.events.filter(e => e.t < b && e.t + e.dur > a && !e.inputChannel && e.feedbackBus === undefined);
  const tonal = active.filter(isTonal);
  const pcs = new Set(onsets.filter(isTonal).map(pclass));
  windows.push({
    a, b, onsets, active, pcs,
    bins: new Set(onsets.map(e => clamp(Math.round((e.t - a) / Math.max(.001, b - a) * 8), 0, 7))),
    density: onsets.length / Math.max(.001, b - a),
    voices: active.length,
    register: mean(tonal.map(reg)),
    dynamic: mean(active.map(vol)),
    diss: dissonance([...pcs]),
    gates: onsets.map(e => e.dur),
    waves: new Set(active.map(e => e.wave)),
  });
}

const sim = (a: W, b: W) => 0.6 * jaccard(a.pcs, b.pcs) + 0.4 * jaccard(a.bins, b.bins);
const sims = windows.slice(1).map((w, i) => sim(windows[i], w));

// Law 1.1 needs a transposition-invariant pulse, not a fixed-window pitch set:
// a sparse study can repeat one cell every 1.6 s while every window looks "new".
const orderedAll = [...score.events].filter(e => !e.inputChannel).sort((a, b) => a.t - b.t);
const pulseStep = .02, pulseLen = Math.max(1, Math.ceil(duration / pulseStep));
const pulse = new Float32Array(pulseLen);
for (const e of orderedAll) pulse[Math.min(pulseLen - 1, Math.round(e.t / pulseStep))] = 1;
let periodicity = 0, period = 0;
for (let lag = Math.round(.1 / pulseStep); lag < Math.min(pulseLen - 1, Math.round(duration / 2 / pulseStep)); lag++) {
  let hit = 0;
  for (let i = 0; i + lag < pulseLen; i++) hit += pulse[i] * pulse[i + lag];
  const score = hit / Math.max(1, orderedAll.length);
  if (score > periodicity) { periodicity = score; period = lag * pulseStep; }
}
const iois = orderedAll.slice(1).map((e, i) => Math.max(.001, e.t - orderedAll[i].t));
const meanIoi = mean(iois) || 1;
const bigrams = iois.map(v => v / meanIoi).slice(1).map((v, i) => [iois[i] / meanIoi, v]);
let repeatedBigrams = 0;
for (let i = 0; i < bigrams.length; i++) for (let j = 0; j < i; j++) {
  if (Math.abs(bigrams[i][0] - bigrams[j][0]) < .15 && Math.abs(bigrams[i][1] - bigrams[j][1]) < .15) { repeatedBigrams++; break; }
}
const motifRepeat = bigrams.length ? repeatedBigrams / bigrams.length : 0;
const novelty = sims.map(s => 1 - s);
const meanSim = mean(sims);
const rep = sims.filter(s => s >= .6).length / Math.max(1, sims.length);
const variation = sims.filter(s => s > .2 && s < .6).length / Math.max(1, sims.length);
const fresh = sims.filter(s => s <= .2).length / Math.max(1, sims.length);

const zReg = zscores(windows.map(w => w.register));
const zDen = zscores(windows.map(w => w.density));
const zDiss = zscores(windows.map(w => w.diss));
const zDyn = zscores(windows.map(w => w.dynamic));
const tension = windows.map((_, i) => zReg[i] + zDen[i] + zDiss[i] + zDyn[i]);

// simultaneity: onsets within 20 ms
const onsetTimes = [...new Set(score.events.map(e => Math.round(e.t * 50) / 50))].sort((a, b) => a - b);
let maxCluster = 0, clusterOnsets = 0, totalOnsets = 0;
for (const t of onsetTimes) {
  const n = score.events.filter(e => Math.abs(e.t - t) < .021).length;
  if (n > maxCluster) maxCluster = n;
  if (n >= 4) clusterOnsets++;
  totalOnsets++;
}
let heteroPairs = 0, samePairs = 0;
for (const w of windows) for (let i = 0; i < w.active.length; i++) for (let j = i + 1; j < w.active.length; j++) {
  const a = w.active[i], b = w.active[j];
  if (!isTonal(a) || !isTonal(b) || Math.abs(a.t - b.t) > .03) continue;
  if (pclass(a) !== pclass(b)) continue;
  samePairs++;
  if (a.wave !== b.wave || Math.abs(pan(a) - pan(b)) > .1) heteroPairs++;
}
const hetero = samePairs ? heteroPairs / samePairs : 0;
const rhythmHetero = mean(windows.map(w => entropy(w.onsets.map(e => clamp(Math.round((e.t - w.a) / Math.max(.001, w.b - w.a) * 8), 0, 7)))));

// strategic silence: a real gap between sounding material, not the opening/closing edge
const ordered = [...score.events].filter(e => !e.inputChannel).sort((a, b) => a.t - b.t);
let cursor = 0, strategic = 0, gaps: number[] = [];
for (const e of ordered) {
  if (e.t - cursor >= .2 && cursor > .05 && e.t < duration - .1) { strategic++; gaps.push(e.t - cursor); }
  cursor = Math.max(cursor, e.t + e.dur);
}

// articulation: short ornaments next to longer material + gate variety
const gates = windows.flatMap(w => w.gates);
const gateVar = (() => { const m = mean(gates); return m > 0 ? Math.sqrt(mean(gates.map(g => (g - m) ** 2))) / m : 0; })();
const ornaments = ordered.filter(e => e.dur < .12 && ordered.some(o => o !== e && Math.abs(o.t - e.t) < .12 && o.dur > .2)).length / Math.max(1, ordered.length);
const articulation = clamp(.5 * clamp(gateVar) + .5 * clamp(ornaments * 3));

// Shannon information: interval and rhythm alphabets, with context (repetition).
// Law 4 is Galanter's complexity, not a voice count: a periodic line and white
// noise are both poor, a varied motif with memory is rich.
const clusters: {t: number; events: Ev[]}[] = [];
for (const e of orderedAll) {
  const last = clusters.at(-1);
  if (last && Math.abs(e.t - last.t) < .05) last.events.push(e);
  else clusters.push({t: e.t, events: [e]});
}
const roots = clusters.map(c => Math.min(...c.events.filter(isTonal).map(hz))).filter(Number.isFinite);
const intervalSymbols = roots.slice(1).map((f, i) => Math.round(12 * Math.log2(f / roots[i])) + 24);
const H_int = shannon(intervalSymbols, 49);
const ratios = iois.map(v => clamp(Math.round(v / meanIoi * 4), 1, 15));
const H_rhythm = shannon(ratios, 16);
const H = (H_int + H_rhythm) / 2;
const info = 2 * Math.sqrt(H * (1 - H));
const context = clamp(.5 * periodicity + .5 * motifRepeat);
const mass = Math.max(...windows.map(w => w.voices));
const maxDensity = Math.max(...windows.map(w => w.density));

// Phrase blocks: laws 2, 3 and 5 need phrases, not fixed windows. Eight blocks
// at most, so a 42 s piece is read as large sections rather than 20 windows.
const blockCount = Math.max(2, Math.min(8, Math.round(duration / 2)));
const waveIds = new Map<string, number>();
const waveId = (w: string) => { if (!waveIds.has(w)) waveIds.set(w, waveIds.size); return waveIds.get(w)!; };
type Block = {a: number; b: number; onsets: Ev[]; active: Ev[]; pcs: Set<number>; bins: Set<number>; waves: Set<number>; density: number; voices: number; register: number; dynamic: number; diss: number};
const blocks: Block[] = Array.from({length: blockCount}, (_, i) => {
  const a = i * duration / blockCount, b = (i + 1) * duration / blockCount;
  const onsets = score.events.filter(e => e.t >= a && e.t < b && !e.inputChannel && e.feedbackBus === undefined);
  const active = score.events.filter(e => e.t < b && e.t + e.dur > a && !e.inputChannel && e.feedbackBus === undefined);
  const tonal = active.filter(isTonal);
  const pcs = new Set(onsets.filter(isTonal).map(pclass));
  return {a, b, onsets, active, pcs,
    bins: new Set(onsets.map(e => clamp(Math.round((e.t - a) / Math.max(.001, b - a) * 8), 0, 7))),
    waves: new Set(active.map(e => waveId(e.wave))),
    density: onsets.length / Math.max(.001, b - a),
    voices: active.length,
    register: mean(tonal.map(reg)),
    dynamic: mean(active.map(vol)),
    diss: dissonance([...pcs]),
  };
});
const bsim = (a: Block, b: Block) => .55 * jaccard(a.pcs, b.pcs) + .25 * jaccard(a.bins, b.bins) + .2 * jaccard(a.waves, b.waves);
const bSims = blocks.slice(1).map((b, i) => bsim(blocks[i], b));
const bNovel = bSims.map(s => 1 - s);
const bReturns = blocks.slice(1).some((_, i) => i > 0 && bNovel[i] > .15 && blocks.slice(0, i).some(prev => bsim(prev, blocks[i + 1]) > .55));
const bTension = (() => {
  const z = [zscores(blocks.map(b => b.register)), zscores(blocks.map(b => b.density)), zscores(blocks.map(b => b.diss)), zscores(blocks.map(b => b.dynamic))];
  return blocks.map((_, i) => z.reduce((sum, a) => sum + a[i], 0));
})();
if (process.env.LAW_DEBUG) console.error('blocks', {bTension, bSims, bNovel});
const bPeak = bTension.indexOf(Math.max(...bTension));
const bReset = bTension.slice(bPeak + 1).some((t, i) => bTension[bPeak] - t > 1 && bsim(blocks[bPeak], blocks[bPeak + 1 + i]) < .65);
const bAccum = bPeak > 0 ? bTension.slice(0, bPeak + 1).filter((t, i, a) => i === 0 || t > a[i - 1]).length / (bPeak + 1) : 0;
const bH = blocks.map(b => .5 * shannon([...b.pcs], 12) + .5 * entropy([...b.bins], 8));
const bPeakH = Math.max(...bH), bMinH = Math.min(...bH);
const bNewOrder = bH.at(-1)! < bPeakH - .15 && bsim(blocks[0], blocks.at(-1)!) < .5;
let bTurns = 0; for (let i = 1; i < bH.length; i++) if (Math.sign(bH[i] - bH[i - 1]) !== Math.sign(bH[i - 1] - (bH[i - 2] ?? bH[i - 1]))) bTurns++;

const n = windows.length;
const na = (reason: string) => ({ value: undefined as number | undefined, reason });
const law = {
  '1.1 variation/repetition': n < 2 ? na('needs ≥2 windows') : { value: clamp(.4 * periodicity + .4 * motifRepeat + .2 * (1 - fresh)), reason: `period ${period ? period.toFixed(2) + 's' : '—'} · motif ${motifRepeat.toFixed(2)} · window-new ${fresh.toFixed(2)}` },
  '2 deviation': blockCount < 3 || duration < 6 ? na('needs ≥3 blocks and ≥6 s') : { value: clamp(.7 * mean(bNovel) + .3 * ((mean(bNovel) > .1 && bReturns) ? 1 : 0)), reason: `block novelty ${mean(bNovel).toFixed(2)} · return ${bReturns ? 'yes' : 'no'}` },
  '3 tension/reset': blockCount < 3 || duration < 4 ? na('needs ≥3 blocks and ≥4 s') : { value: clamp(.4 * clamp((Math.max(...bTension) + 1) / 4) + .3 * bAccum + .3 * (bReset ? 1 : 0)), reason: `peak ${Math.max(...bTension).toFixed(2)} z · rise ${(bAccum * 100).toFixed(0)}% · reset ${bReset ? 'yes' : 'no'}` },
  '4 information/context': { value: clamp(.6 * info + .4 * context), reason: `H ${H.toFixed(2)} · info ${info.toFixed(2)} · context ${context.toFixed(2)} · H_int ${H_int.toFixed(2)} · H_rh ${H_rhythm.toFixed(2)}` },
  '5 order→entropy→order': blockCount < 4 ? na('needs ≥4 blocks') : { value: clamp(.5 * clamp((bPeakH - bMinH) / .6) + .3 * (bNewOrder ? 1 : 0) + .2 * clamp(bTurns / 2)), reason: `H ${bMinH.toFixed(2)}→${bPeakH.toFixed(2)}→${bH.at(-1)!.toFixed(2)} · new order ${bNewOrder ? 'yes' : 'no'} · turns ${bTurns}` },
  '6 strategic silence': duration < 4 ? na('needs ≥4 s') : { value: clamp(strategic), reason: `${strategic} gap(s) ${gaps.map(g => g.toFixed(2) + 's').join(', ') || '—'}` },
  '7 articulation/ornament': { value: articulation, reason: `gate var ${gateVar.toFixed(2)} · ornaments ${(ornaments * 100).toFixed(0)}%` },
  '8 mass/tutti': { value: clamp(.6 * clamp(mass / 8) + .4 * clamp(maxDensity / 16)), reason: `mass ${mass} active · ${maxDensity.toFixed(1)} attacks/s · ${clusterOnsets}/${totalOnsets} clustered` },
};

console.log(`LAW REPORT · ${file}`);
console.log(`span ${duration.toFixed(2)} s · ${score.events.length} events · ${n} window(s) of ${win.toFixed(2)} s · ${score.mutations?.length ?? 0} agent region(s)\n`);
for (const [name, v] of Object.entries(law)) {
  const value = v.value === undefined ? 'N/A ' : v.value.toFixed(2);
  console.log(`${name.padEnd(28)} ${value}  ${v.reason}`);
}
console.log('');

const suggestions: string[] = [];
if (duration < 6) suggestions.push('This is a vertical event, not a form: create span first (onsets, repeats, sections) before judging laws 2, 3, 5 or 6.');
if ((law['8 mass/tutti'].value ?? 0) > .8 && strategic === 0) suggestions.push('A single tutti with no silence: add one short strategic gap and a contrasting phrase so the tutti can return.');
if (motifRepeat < .2 && periodicity < .5 && n >= 2) suggestions.push('Almost nothing repeats at form scale: variation needs a recognisable cell to vary.');
if (variation < .2 && rep > .6) suggestions.push('Repetition without variation: state the cell again with a changed parameter, register or articulation.');
if (hetero < .2 && mean(windows.map(w => w.voices)) > 2) suggestions.push('Homophonic block: let one voice keep its own rhythm or timbre (heterophony) instead of doubling.');
if (strategic === 0 && duration >= 6) suggestions.push('No strategic silence: place a 0.2–1 s gap at a phrase boundary, not as a gradual fade.');
if (blockCount >= 4 && bTurns === 0) suggestions.push('One phase throughout: introduce a classic→baroque→classic turn with a return.');
console.log(suggestions.length ? suggestions.map(s => '· ' + s).join('\n') : '· no structural warning at this scale.');
