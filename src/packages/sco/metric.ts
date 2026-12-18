/**
 * Metric layer for systems written in bars (§ 4/4 3/4 =50). x stays proportional to
 * time; this layer adds what a metric reader expects: note values (heads, stems, flags,
 * dots, beams, ties across barlines), rests that fill each staff, barlines and time
 * signatures. Values come from durations in seconds and the system tempo.
 */
import type {Item, System, Meter} from './ir';
import {GLYPH} from './smufl';
import {SP, f, music, staffY, drawItem, type PlacedLane} from './render-svg';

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

export const barBeats = (m: Meter) => (m.num * 4) / m.den;

/** Bar start times in seconds, plus the end. */
export function barTimes(system: System): number[] {
  const beat = 60 / (system.tempo ?? 60), times = [0];
  for (const m of system.meters ?? []) times.push(times.at(-1)! + barBeats(m) * beat);
  return times;
}

interface Piece {t: number; v: number; items: Item[]; tieNext: boolean}

export function drawMetric(system: System, lanes: PlacedLane[], x: (t: number) => number, find: (item: Item) => PlacedLane | undefined): string {
  const out: string[] = [], bars = barTimes(system), beat = 60 / (system.tempo ?? 60);
  const toBeats = (s: number) => s / beat;
  const firstTop = lanes[0]?.top ?? 0;
  const staves = lanes.filter(l => l.lane.kind === 'staff' || l.lane.kind === 'grand');

  // Barlines on every staff, and time signatures above the system where the meter changes.
  for (const l of staves) for (const t of bars.slice(1)) out.push(`<line x1="${f(x(t) - SP * 0.3)}" y1="${f(l.top)}" x2="${f(x(t) - SP * 0.3)}" y2="${f(l.top + l.height)}" stroke="#000" stroke-width="${f(SP * 0.12)}"/>`);
  (system.meters ?? []).forEach((m, i) => {
    const prev = system.meters![i - 1];
    if (prev && prev.num === m.num && prev.den === m.den) return;
    const digits = (n: number) => [...String(n)].map(d => String.fromCharCode(0xE080 + Number(d))).join('');
    const tx = x(bars[i]) + SP * 0.4;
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
        for (const v of split(toBeats(cut - t))) { pieces.push({t, v, items: chord, tieNext: true}); t += v * beat; }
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
        if (s > t + EPS) for (const v of split(toBeats(s - t))) { out.push(rest(v, x(t), top)); t += v * beat; }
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
  const stems: {x: number; tip: number; up: boolean; v: number; t: number}[] = [];
  pieces.forEach((p, i) => {
    const x0 = x(p.t), first = i === 0 || pieces[i - 1].items !== p.items;
    const ys = p.items.map(n => staffY(n.pitch!, placed).y);
    for (const n of p.items) {
      const head = n.head === 'diamond' || n.head === 'diamondWhite' ? (p.v >= 2 ? 'diamondWhite' : 'diamond') : p.v >= 4 ? 'white' : p.v >= 2 ? 'half' : 'black';
      out.push(drawItem({...n, t0: p.t, t1: undefined, head, ...(first ? {} : {dyn: undefined, text: undefined})}, placed, x));
    }
    const lo = Math.max(...ys), hi = Math.min(...ys);
    const center = mid;
    const up = (lo + hi) / 2 > center;
    if (dotted(p.v)) for (const y of ys) out.push(`<text x="${f(x0 + SP * 0.9)}" y="${f(y - SP * 0.25)}" ${music()}>${GLYPH.augmentationDot}</text>`);
    if (p.v < 4) {
      const sx = up ? x0 + SP * 0.6 : x0 - SP * 0.52, tip = up ? hi - SP * 3.5 : lo + SP * 3.5;
      out.push(`<line x1="${f(sx)}" y1="${f(up ? lo : hi)}" x2="${f(sx)}" y2="${f(tip)}" stroke="#000" stroke-width="${f(SP * 0.12)}"/>`);
      stems.push({x: sx, tip, up, v: p.v, t: p.t});
    }
    if (p.tieNext && pieces[i + 1]) {
      const x1 = x(pieces[i + 1].t);
      for (const y of ys) { const dy = up ? SP * 0.9 : -SP * 0.9; out.push(`<path d="M ${f(x0 + SP * 0.7)} ${f(y + dy * 0.6)} Q ${f((x0 + x1) / 2)} ${f(y + dy * 1.8)} ${f(x1 - SP * 0.7)} ${f(y + dy * 0.6)}" fill="none" stroke="#000" stroke-width="${f(SP * 0.14)}"/>`); }
    }
  });
  // Beams: consecutive flagged stems inside one beat group share a beam; lone ones get flags.
  // The group is a quarter in x/4, a dotted quarter in 6/8 9/8 12/8, the whole bar in other x/8 and x/16.
  const beatIndex = (t: number) => {
    let b = 0; while (b + 1 < bars.length && bars[b + 1] <= t + EPS) b++;
    const m = meters[b], unit = m.den <= 4 ? 1 : m.num % 3 === 0 && m.num > 3 ? 1.5 : barBeats(m);
    return `${b}:${Math.floor((t - bars[b]) / (unit * beat) + EPS)}`;
  };
  const groups: typeof stems[] = [];
  for (const s of stems) {
    const g = groups.at(-1), prev = g?.at(-1);
    if (s.v < 1 && prev && prev.v < 1 && beatIndex(prev.t) === beatIndex(s.t)) g!.push(s); else groups.push([s]);
  }
  for (const g of groups) {
    // shortcut: a group whose stems disagree gets flags, not a beam; upgrade with per-group stem direction.
    if (g.length === 1 || g[0].v >= 1 || g.some(s => s.up !== g[0].up)) {
      for (const s of g) if (flags(s.v)) out.push(`<text x="${f(s.x - SP * 0.06)}" y="${f(s.tip)}" ${music()}>${[GLYPH.flag8thUp, GLYPH.flag16thUp, GLYPH.flag32ndUp][flags(s.v) - 1].replace(/./, c => s.up ? c : String.fromCharCode(c.charCodeAt(0) + 1))}</text>`);
      continue;
    }
    const up = g.filter(s => s.up).length * 2 >= g.length, tip = up ? Math.min(...g.map(s => s.tip)) : Math.max(...g.map(s => s.tip));
    for (const s of g) out.push(`<line x1="${f(s.x)}" y1="${f(s.tip)}" x2="${f(s.x)}" y2="${f(tip)}" stroke="#000" stroke-width="${f(SP * 0.12)}"/>`);
    for (let level = 0; level < 3; level++) {
      const y = tip + (up ? 1 : -1) * level * SP * 0.75;
      for (let i = 0; i < g.length - 1; i++) if (flags(g[i].v) > level && flags(g[i + 1].v) > level)
        out.push(`<line x1="${f(g[i].x)}" y1="${f(y)}" x2="${f(g[i + 1].x)}" y2="${f(y)}" stroke="#000" stroke-width="${f(SP * 0.5)}"/>`);
    }
  }
  return out;
}
