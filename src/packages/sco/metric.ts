/**
 * Metric layer for systems written in bars (§ 4/4 3/4 =50). x is proportional to time
 * where there is room (timeMap); this layer adds what a metric reader expects: note values (heads, stems, flags,
 * dots, beams, ties across barlines), rests that fill each staff, barlines and time
 * signatures. Values come from durations in seconds and the system tempo.
 */
import type {Item, System, Meter} from './ir';
import {GLYPH} from './smufl';
import {SP, f, music, staffY, drawItem, type PlacedLane, sectionRuns} from './render-svg';

/** Representable values in quarter-note beats, longest first (dotted values included). */
const VALUES = [4, 3, 2, 1.5, 1, 0.75, 0.5, 0.375, 0.25, 0.1875, 0.125];
const EPS = 1e-6;
const flags = (v: number) => (v >= 1 ? 0 : v >= 0.5 ? 1 : v >= 0.25 ? 2 : 3);
const dotted = (v: number) => [3, 1.5, 0.75, 0.375, 0.1875].includes(v);

/** Beats as a tied chain of representable values (greedy; the remainder below a 32nd is dropped). */
export function split(beats: number): number[] {
  const out: number[] = [];
  let left = beats;
  for (const v of VALUES) while (left >= v - EPS) { out.push(v); left -= v; }
  return out.length ? out : [VALUES.at(-1)!];
}

/** A written value and the real beats it lasts (they differ inside a k:base tuplet). */
export interface Written {w: number; real: number; k?: number}
const TUPLETS = [[3, 2], [5, 4], [6, 4], [7, 4], [9, 8]];
const exact = (beats: number, chain: number[]) => Math.abs(chain.reduce((a, b) => a + b, 0) - beats) < 1e-3;

/** Beats as written values: plain when they add up, else the first tuplet (3:2, 5:4 …) that writes them exactly. */
export function notate(beats: number): Written[] {
  const plain = split(beats);
  if (exact(beats, plain)) return plain.map(w => ({w, real: w}));
  for (const [k, base] of TUPLETS) {
    const chain = split(beats * k / base);
    if (exact(beats * k / base, chain)) return chain.map(w => ({w, real: w * base / k, k}));
  }
  return plain.map(w => ({w, real: w}));
}

/** Which bars show a time signature: the first, and every change. */
export const showsMeter = (system: System) => (system.meters ?? []).map((m, i, all) => { const prev = i ? all[i - 1] : system.continued; return !prev || prev.num !== m.num || prev.den !== m.den; });

/** Space before each bar's first event: a staff space after the barline (Gould p. 42), more after a time signature (p. 42: 1–1½ spaces). */
export const barPads = (system: System) => showsMeter(system).map(shown => SP * (1.4 + (shown ? 2.4 : 0)));

export const barBeats = (m: Meter) => (m.num * 4) / m.den;

/** Bar start times in seconds, plus the end. */
export function barTimes(system: System): number[] {
  const beat = 60 / (system.tempo ?? 60), times = [0];
  for (const m of system.meters ?? []) times.push(times.at(-1)! + barBeats(m) * beat);
  return times;
}

/**
 * Where time t falls along `width` in a metric system. Time stays proportional while it can;
 * an onset keeps at least the room its notehead needs (more when the next onset has an
 * accidental), and the time-proportional share shrinks to pay for it. Bar padding is added
 * by the caller.
 */
export function timeMap(system: System, width: number): (t: number) => number {
  const {pts, dt, need} = segments(system);
  // Water-filling: lower the seconds-to-width scale until the segments it would squeeze are held at their minimum.
  let k = width / system.duration;
  for (let n = 0; n < 50 && k > 0; n++) {
    let fixed = 0, free = 0;
    dt.forEach((d, i) => { if (d * k < need[i]) fixed += need[i]; else free += d; });
    const next = free ? (width - fixed) / free : 0;
    if (next >= k - 1e-9) break;
    k = next;
  }
  let w = dt.map((d, i) => Math.max(d * Math.max(k, 0), need[i]));
  const sum = w.reduce((a, b) => a + b, 0);
  // shortcut: an overfull system is squeezed evenly; upgrade when systems negotiate how many bars they hold.
  if (sum > width) w = w.map(v => v * width / sum);
  const xs = w.map((_, i) => w.slice(0, i).reduce((a, b) => a + b, 0));
  return t => {
    let i = 0;
    while (i + 1 < dt.length && pts[i + 1] <= t) i++;
    return xs[i] + (dt[i] ? (t - pts[i]) / dt[i] * w[i] : 0);
  };
}

/** Breakpoints of a metric system (bars and onsets), their durations, and the least width each needs. */
function segments(system: System) {
  const notes = system.items.filter(i => i.shape === 'note' || i.shape === 'multi');
  const at = (t: number) => notes.filter(n => Math.abs(n.t0 - t) < EPS);
  const accidental = (n: Item) => [n.pitch, ...(n.pitches ?? [])].some(p => !!p && /^[a-g](#|b|x)/i.test(p));
  const pts = [...new Set([...barTimes(system), system.duration, ...notes.map(n => n.t0)])].filter(t => t >= 0 && t <= system.duration).sort((a, b) => a - b);
  const dt = pts.slice(1).map((t, i) => t - pts[i]);
  const need = dt.map((_, i) => at(pts[i]).length ? SP * (1.8 + (at(pts[i + 1]).some(accidental) ? 1.1 : 0)) : 0);
  return {pts, dt, need};
}

/**
 * A § longer than the line becomes several systems, broken at barlines: bars are added while
 * their comfortable width (a quarter = 2.5 spaces, never under the minimum) fits. Each § still
 * starts a new system.
 */
export function breakSystem(system: System, width: number): System[] {
  if (!system.meters || system.meters.length < 2) return [system];
  const bars = barTimes(system), beat = 60 / (system.tempo ?? 60), pads = barPads(system), {pts, dt, need} = segments(system);
  const cost = system.meters.map((_, b) => pads[b] + dt.reduce((a, d, i) => a + (pts[i] >= bars[b] - EPS && pts[i] < bars[b + 1] - EPS ? Math.max(need[i] * 1.3, d / beat * SP * 2.5) : 0), 0));
  const starts = [0];
  let used = 0;
  // A line may squeeze its comfortable widths by 15% before it breaks.
  cost.forEach((c, b) => { if (b > starts.at(-1)! && used + c > width * 1.15) { starts.push(b); used = 0; } used += c; });
  if (starts.length === 1) return [system];
  return starts.map((b, n) => slice(system, bars[b], bars[starts[n + 1] ?? bars.length - 1], system.meters!.slice(b, starts[n + 1]), n ? system.meters![b - 1] : undefined));
}

/** The part of a system between times a and e, shifted to start at 0; items crossing a or e are cut there. */
function slice(system: System, a: number, e: number, meters: Meter[], continued?: Meter): System {
  const inside = (t: number) => t >= a - EPS && t < e - EPS, shift = (t: number) => t - a;
  const items: Item[] = [];
  for (const item of system.items) {
    const end = item.t1 ?? item.t0;
    if (!(item.t0 < e - EPS && (inside(item.t0) || end > a + EPS))) continue;
    const head = inside(item.t0), cut = end > e + EPS;
    const piece: Item = {...item, t0: shift(Math.max(item.t0, a))};
    if (item.t1 !== undefined) piece.t1 = shift(Math.min(item.t1, e));
    if (!head) { delete piece.dyn; delete piece.text; delete piece.accent; delete piece.fingering; }
    if (item.hairpin) piece.hairpin = {dir: item.hairpin.dir, ...(cut ? {} : {to: item.hairpin.to}), ...(item.hairpin.t1 !== undefined ? {t1: shift(Math.min(Math.max(item.hairpin.t1, a), e))} : {})};
    if (item.points) {
      const v = (t: number) => { const p = item.points!, j = p.findIndex(q => q[0] >= t); if (j <= 0) return p[Math.max(j, 0)][1]; const [ta, va] = p[j - 1], [tb, vb] = p[j]; return tb === ta ? vb : va + (vb - va) * (t - ta) / (tb - ta); };
      const from = Math.max(item.points[0][0], a), to = Math.min(item.points.at(-1)![0], e);
      piece.points = [[from, v(from)], ...item.points.filter(p => p[0] > from && p[0] < to), [to, v(to)]].map(([t, y]) => [shift(t), y] as [number, number]);
    }
    items.push(piece);
  }
  // shortcut: a note tied across a system break is restarted without its tie; draw the tie when ties reach system ends.
  return {...system, duration: e - a, meters, continued, ...(continued ? {label: undefined, note: undefined} : {}),
    marks: system.marks.filter(inside).map(shift), sync: system.sync.filter(inside).map(shift),
    below: system.below.filter(n => inside(n.t)).map(n => ({...n, t: shift(n.t)})), items};
}

interface Piece {t: number; v: number; w: number; k?: number; items: Item[]; tieNext: boolean}

export function drawMetric(system: System, lanes: PlacedLane[], x: (t: number) => number, find: (item: Item) => PlacedLane | undefined): string {
  const out: string[] = [], bars = barTimes(system), beat = 60 / (system.tempo ?? 60);
  const toBeats = (s: number) => s / beat;
  const firstTop = lanes[0]?.top ?? 0;
  const staves = lanes.filter(l => l.lane.kind === 'staff' || l.lane.kind === 'grand');

  // Barlines on every staff, and time signatures above the system where the meter changes.
  // Barlines run through each section (Gould p. 518): consecutive staves of one section share them.
  const bar = (t: number) => x(t - EPS) - SP * 0.3;
  for (const run of sectionRuns(staves)) for (const t of bars.slice(1)) out.push(`<line x1="${f(bar(t))}" y1="${f(run[0].top)}" x2="${f(bar(t))}" y2="${f(run.at(-1)!.top + run.at(-1)!.height)}" stroke="#000" stroke-width="${f(SP * 0.12)}"/>`);
  const shown = showsMeter(system), pads = barPads(system);
  (system.meters ?? []).forEach((m, i) => {
    if (!shown[i]) return;
    const digits = (n: number) => [...String(n)].map(d => String.fromCharCode(0xE080 + Number(d))).join('');
    const tx = (i ? bar(bars[i]) + SP * 0.3 : x(0) - pads[0]) + SP * 0.4;
    out.push(`<text x="${f(tx)}" y="${f(firstTop - SP * 3.4)}" ${music(SP * 3)}>${digits(m.num)}</text><text x="${f(tx)}" y="${f(firstTop - SP * 1.9)}" ${music(SP * 3)}>${digits(m.den)}</text>`);
  });

  // A grand staff is two staves for stems and rests: treble from middle C up, bass below.
  const treble = (pitch: string) => Number(pitch.match(/-?\d$/)![0]) * 7 + 'CDEFGAB'.indexOf(pitch[0]) >= 28;
  const parts = staves.flatMap(placed => placed.lane.kind === 'grand'
    ? [{placed, top: placed.top, keep: (i: Item) => treble(i.pitch!)}, {placed, top: placed.top + placed.height - SP * 4, keep: (i: Item) => !treble(i.pitch!)}]
    : [{placed, top: placed.top, keep: () => true}]);
  for (const {placed, top, keep} of parts) {
    const notes = system.items.filter(i => i.shape === 'note' && find(i) === placed && keep(i)).sort((a, b) => a.t0 - b.t0);
    const onsets = [...new Set(notes.map(n => n.t0))];
    // Pieces: each chord (same onset) cut at barlines and split into tied values.
    const pieces: Piece[] = [];
    for (const t0 of onsets) {
      const chord = notes.filter(n => Math.abs(n.t0 - t0) < EPS);
      const next = onsets.find(t => t > t0 + EPS);
      const barEnd = bars.find(t => t > t0 + EPS) ?? bars.at(-1)!;
      // A note without a span lasts until the next onset in its staff, at most to its barline.
      const end = Math.max(...chord.map(n => n.t1 ?? Math.min(next ?? barEnd, barEnd)));
      let t = t0;
      for (const cut of [...bars.filter(b => b > t0 + EPS && b < end - EPS), end]) {
        for (const n of notate(toBeats(cut - t))) { pieces.push({t, v: n.real, w: n.w, ...(n.k ? {k: n.k} : {}), items: chord, tieNext: true}); t += n.real * beat; }
        t = cut;
      }
      pieces.at(-1)!.tieNext = false;
    }
    // Rests: every stretch of a bar not covered by a piece (or by a spanning gesture).
    const covered: [number, number][] = [
      ...pieces.map(p => [p.t, p.t + p.v * beat] as [number, number]),
      ...system.items.filter(i => i.shape !== 'note' && i.t1 !== undefined && find(i) === placed).map(i => [i.t0, i.t1!] as [number, number]),
    ];
    for (let b = 0; b < bars.length - 1; b++) {
      const [bs, be] = [bars[b], bars[b + 1]];
      const inBar = covered.filter(([s, e]) => e > bs + EPS && s < be - EPS).sort((p, q) => p[0] - q[0]);
      if (!inBar.length) { out.push(rest(4, (x(bs) + x(be)) / 2 - SP * 0.6, top)); continue; }
      let t = bs;
      for (const [s, e] of [...inBar, [be, be] as [number, number]]) {
        if (s > t + beat / 16) for (const n of notate(toBeats(s - t))) { out.push(rest(n.w, x(t), top)); t += n.real * beat; } // gaps under a 64th are rounding
        t = Math.max(t, e);
      }
    }
    out.push(...drawPieces(pieces, placed, top, x, beat, bars, system.meters ?? []));
  }
  return out.join('');
}

function rest(v: number, rx: number, top: number): string {
  const glyph = v >= 4 ? GLYPH.restWhole : v >= 2 ? GLYPH.restHalf : v >= 1 ? GLYPH.restQuarter : v >= 0.5 ? GLYPH.rest8th : v >= 0.25 ? GLYPH.rest16th : GLYPH.rest32nd;
  // SMuFL: the whole rest hangs from the 4th line, every other rest centres on the middle line.
  const y = v >= 4 ? top + SP : top + SP * 2;
  return `<text x="${f(rx)}" y="${f(y)}" ${music()}>${glyph}</text>${dotted(v) ? `<text x="${f(rx + SP * 1.4)}" y="${f(top + SP * 1.5)}" ${music()}>${GLYPH.augmentationDot}</text>` : ''}`;
}

function drawPieces(pieces: Piece[], placed: PlacedLane, staffTop: number, x: (t: number) => number, beat: number, bars: number[], meters: Meter[]): string[] {
  const out: string[] = [], mid = staffTop + SP * 2;
  const stems: {x0: number; lo: number; hi: number; v: number; t: number}[] = [];
  pieces.forEach((p, i) => {
    const x0 = x(p.t), first = i === 0 || pieces[i - 1].items !== p.items;
    const ys = p.items.map(n => staffY(n.pitch!, placed).y);
    for (const n of p.items) {
      const head = n.head === 'diamond' || n.head === 'diamondWhite' ? (p.w >= 2 ? 'diamondWhite' : 'diamond') : p.w >= 4 ? 'white' : p.w >= 2 ? 'half' : 'black';
      out.push(drawItem({...n, t0: p.t, t1: undefined, head, ...(first ? {} : {dyn: undefined, text: undefined})}, placed, x));
    }
    const lo = Math.max(...ys), hi = Math.min(...ys);
    const center = mid;
    const up = (lo + hi) / 2 > center;
    if (dotted(p.w)) for (const y of ys) out.push(`<text x="${f(x0 + SP * 0.9)}" y="${f(y - SP * 0.25)}" ${music()}>${GLYPH.augmentationDot}</text>`);
    if (p.w < 4) stems.push({x0, lo, hi, v: p.w, t: p.t});
    if (p.tieNext && pieces[i + 1]) {
      const x1 = x(pieces[i + 1].t);
      for (const y of ys) { const dy = up ? SP * 0.9 : -SP * 0.9; out.push(`<path d="M ${f(x0 + SP * 0.7)} ${f(y + dy * 0.6)} Q ${f((x0 + x1) / 2)} ${f(y + dy * 1.8)} ${f(x1 - SP * 0.7)} ${f(y + dy * 0.6)}" fill="none" stroke="#000" stroke-width="${f(SP * 0.14)}"/>`); }
    }
  });
  // Tuplet numbers: a run of pieces of one k:base tuplet closes when its written values fill k of the smallest.
  let run: Piece[] = [];
  const close = () => {
    if (!run.length) return;
    const xa = x(run[0].t), xb = x(run.at(-1)!.t), y = Math.min(staffTop - SP * 1.6, ...run.flatMap(p => p.items.map(n => staffY(n.pitch!, placed).y - SP * 3.4)));
    const digits = [...String(run[0].k)].map(d => String.fromCharCode(0xE880 + Number(d))).join('');
    // Bracket over the group, broken for the number, hooks pointing at the notes.
    const mid = (xa + xb + SP * 1.2) / 2, by = y - SP * 0.55, hook = SP * 0.7, left = xa - SP * 0.2, right = xb + SP * 1.4;
    const path = (a: number, b: number, hookAt: number) => `<path d="M ${f(hookAt)} ${f(by + hook)} L ${f(hookAt)} ${f(by)} L ${f(a === hookAt ? b : a)} ${f(by)}" fill="none" stroke="#000" stroke-width="${f(SP * 0.12)}"/>`;
    out.push(path(left, mid - SP * 0.9, left), path(mid + SP * 0.9, right, right));
    out.push(`<text x="${f(mid)}" y="${f(y)}" ${music(SP * 3)} text-anchor="middle">${digits}</text>`);
    run = [];
  };
  for (const p of pieces) {
    if (!p.k || (run.length && run[0].k !== p.k)) close();
    if (!p.k) continue;
    run.push(p);
    const sum = run.reduce((a, q) => a + q.w, 0), least = Math.min(...run.map(q => q.w));
    if (sum >= p.k * least - EPS) close();
  }
  close();
  // Beams: consecutive flagged stems inside one beat group share a beam; lone ones get flags.
  // The group is a quarter in x/4, a dotted quarter in 6/8 9/8 12/8, the whole bar in other x/8 and x/16.
  const beatIndex = (t: number) => {
    let b = 0; while (b + 2 < bars.length && bars[b + 1] <= t + EPS) b++; // the closing barline belongs to the last bar
    const m = meters[b], unit = m.den <= 4 ? 1 : m.num % 3 === 0 && m.num > 3 ? 1.5 : barBeats(m);
    return `${b}:${Math.floor((t - bars[b]) / (unit * beat) + EPS)}`;
  };
  const groups: typeof stems[] = [];
  for (const s of stems) {
    const g = groups.at(-1), prev = g?.at(-1);
    if (s.v < 1 && prev && prev.v < 1 && beatIndex(prev.t) === beatIndex(s.t)) g!.push(s); else groups.push([s]);
  }
  const stem = (sx: number, y1: number, y2: number) => `<line x1="${f(sx)}" y1="${f(y1)}" x2="${f(sx)}" y2="${f(y2)}" stroke="#000" stroke-width="${f(SP * 0.12)}"/>`;
  for (const g of groups) {
    // One direction per group: up when the group's notes sit, on average, below the middle line.
    const up = g.reduce((a, s) => a + (s.lo + s.hi) / 2, 0) / g.length > mid;
    const sx = (s: typeof g[0]) => up ? s.x0 + SP * 0.6 : s.x0 - SP * 0.52;
    if (g.length === 1 || g[0].v >= 1) {
      for (const s of g) {
        const tip = up ? s.hi - SP * 3.5 : s.lo + SP * 3.5;
        out.push(stem(sx(s), up ? s.lo : s.hi, tip));
        if (flags(s.v)) out.push(`<text x="${f(sx(s) - SP * 0.06)}" y="${f(tip)}" ${music()}>${[GLYPH.flag8thUp, GLYPH.flag16thUp, GLYPH.flag32ndUp][flags(s.v) - 1].replace(/./, c => up ? c : String.fromCharCode(c.charCodeAt(0) + 1))}</text>`);
      }
      continue;
    }
    // shortcut: beams are horizontal; slanted beams come with !dynfrench-style angle rules.
    const tip = up ? Math.min(...g.map(s => s.hi)) - SP * 3.5 : Math.max(...g.map(s => s.lo)) + SP * 3.5;
    for (const s of g) out.push(stem(sx(s), up ? s.lo : s.hi, tip));
    for (let level = 0; level < 3; level++) {
      const y = tip + (up ? 1 : -1) * level * SP * 0.75;
      for (let i = 0; i < g.length - 1; i++) if (flags(g[i].v) > level && flags(g[i + 1].v) > level)
        out.push(`<line x1="${f(sx(g[i]))}" y1="${f(y)}" x2="${f(sx(g[i + 1]))}" y2="${f(y)}" stroke="#000" stroke-width="${f(SP * 0.5)}"/>`);
    }
  }
  return out;
}
