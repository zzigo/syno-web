/**
 * Score IR → one SVG string per page (cover first). Page units are 0.1 mm, so the
 * SVG prints at true size. Time-space notation: x is proportional to seconds.
 * Glyphs are SMuFL text in Bravura (installed or bundled; see docs/BACKENDS.md).
 */
import {drawMetric, barTimes, barPads, timeMap, breakSystem} from './metric';
import type {Score, System, Item, Lane, Instrument} from './ir';
import type {Fingering} from './techniques';
import {GLYPH, dynamicGlyph} from './smufl';
import {renderCover} from './cover';

export const PAGE = {
  A3: {landscape: [4200, 2970], portrait: [2970, 4200]},
  A4: {landscape: [2970, 2100], portrait: [2100, 2970]},
  tablet: {landscape: [2800, 2100], portrait: [2100, 2800]},
} as const;

/** Largest staff space, 2.8 mm (Incursion's tuba lanes). renderScore lowers it when one
 *  system is taller than the page (orchestra); it is module state for one render. */
const SP_MAX = 28;
export let SP = SP_MAX;
/** Hairpin stroke, from !hairpin1–9 (set per render). */
let hairpinWeight = SP * 0.096;
/** SMuFL text: font size 4 staff spaces = one staff height (the SMuFL em). */
export const music = (size = SP * 4) => `font-family="ScoBravura, Bravura" font-size="${f(size)}"`;

/** Where Bravura comes from. Each page carries its own @font-face, so glyphs survive
 *  print frames, popout windows and the CLI, which do not share the editor's fonts. */
export interface RenderOptions {font?: string}
let fontFace = '';
const SANS = `font-family="Helvetica Neue, Helvetica, Arial, sans-serif"`;
const MONO = `font-family="Courier New, Courier, monospace"`;
export const f = (n: number) => +n.toFixed(1);
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export interface PlacedLane {lane: Lane; instrument: Instrument; top: number; height: number; mid: number; /** This system's dynamics line (centre of hairpins). */ dynY?: number}

export function pageSize(score: Score): [number, number] {
  const [w, h] = PAGE[score.meta.paper][score.meta.orientation];
  return [w, h];
}

/**
 * Staff spaces each staff needs beyond its outer lines, over the whole score: ledger
 * notes plus their head, and the dynamic or text written above a note.
 */
export function reach(score: Score): Map<string, {above: number; below: number}> {
  const lines = {treble: ['F5', 'E4'], bass: ['A3', 'G2'], alto: ['G4', 'F3'], perc: ['F5', 'E4']};
  const out = new Map<string, {above: number; below: number}>();
  for (const instrument of score.instruments) for (const lane of instrument.lanes) {
    if (lane.kind !== 'staff' && lane.kind !== 'grand') continue;
    const [topLine, bottomLine] = lane.kind === 'grand' ? ['F5', 'G2'] : lines[lane.clef ?? 'treble'];
    const r = {above: 0, below: 0};
    for (const system of score.systems) for (const item of system.items) {
      if (item.instrument !== instrument.alias || item.lane !== lane.id) continue;
      for (const pitch of item.pitches ?? (item.pitch ? [item.pitch] : [])) {
        const d = diatonic(pitch);
        // A fingering diagram stands above the chord's top (or the staff, whichever is higher).
        const diagram = item.fingering ? Math.max(5.4, (Math.max(...item.pitches!.map(diatonic)) - diatonic(topLine)) / 2 + 1.2) + DIAGRAM : 0;
        r.above = Math.max(r.above, (d - diatonic(topLine)) / 2 + (item.dyn || item.text ? 2.8 : 1), diagram);
        r.below = Math.max(r.below, (diatonic(bottomLine) - d) / 2 + 1, (item.hairpin || item.dyn) && lane.kind === 'staff' ? Math.max(0, (diatonic(bottomLine) - d) / 2) + 4.4 : 0);
      }
    }
    out.set(`${instrument.alias}.${lane.id}`, r);
  }
  return out;
}

/** Stack every instrument's lanes for one system, starting at y; a gap grows to clear what its neighbours reach. */
function placeLanes(score: Score, y: number): PlacedLane[] {
  const placed: PlacedLane[] = [], room = reach(score);
  let below = 0;
  score.instruments.forEach((instrument, n) => instrument.lanes.forEach((lane, i) => {
    const r = room.get(`${instrument.alias}.${lane.id}`) ?? {above: 0, below: 0};
    const gap = n > 0 && i === 0 ? score.meta.separation ?? lane.gap ?? 0 : lane.gap ?? 0;
    y += Math.max(gap, below + r.above) * SP;
    below = r.below;
    const height = lane.height * SP;
    placed.push({lane, instrument, top: y, height, mid: y + height / 2});
    y += height;
  }));
  return placed;
}

function systemHeight(score: Score): number {
  const lanes = placeLanes(score, 0);
  const last = lanes.at(-1);
  const below = last ? reach(score).get(`${last.instrument.alias}.${last.lane.id}`)?.below ?? 0 : 0;
  return (last ? last.top + last.height : 0) + Math.max(4, below + 1) * SP;
}

/** Staff names need a left margin; graphic instruments (no name) keep Incursion's. */
const hasNames = (score: Score) => score.instruments.some(i => i.label);

export function renderScore(score: Score, options: RenderOptions = {}): string[] {
  fontFace = options.font ? `<defs><style>@font-face{font-family:ScoBravura;src:url("${options.font}")}</style></defs>` : '';
  const [W, H] = pageSize(score);
  const pages: string[] = [];
  if (score.meta.cover !== 'none') pages.push(renderCover(score.meta, W, H));
  const top = 160, header = 300, bottom = 220;
  SP = SP_MAX;
  // An explicit staff size wins even when a system overflows the page (the composer's call).
  SP = score.meta.staffsize ? score.meta.staffsize * 10 / 4 : Math.min(SP_MAX, Math.floor((H - top - header - bottom) / (systemHeight(score) / SP)));
  hairpinWeight = SP * 0.024 * (score.meta.hairpin ?? 4);
  const sysH = systemHeight(score), sep = SP * (score.meta.systemGap ?? 6);
  let body: string[] = [], y = top + header, onPage = 0, marks = 0, pageNo = 0;
  const flush = () => {
    if (!onPage) return;
    pageNo++;
    const head = pageNo === 1 && score.meta.title ? titleLine(score) : '';
    pages.push(svg(W, H, head + body.join('') + `<text x="${W - 110}" y="${H - 90}" ${MONO} font-size="150" text-anchor="end">${pageNo}</text>`));
    body = []; y = top + header; onPage = 0;
  };
  let clock = 0;
  for (const system of score.systems.flatMap(s => breakSystem(s, lineSpan(score, W)))) {
    if (onPage && y + sep + sysH > H - bottom) flush();
    if (onPage) { body.push(separator(y + sep * 0.15)); y += sep; }
    const drawn = drawSystem(score, system, y, W, marks, clock);
    clock += system.duration;
    marks += system.marks.length;
    body.push(drawn);
    y += sysH; onPage++;
  }
  flush();
  return pages;
}

function svg(W: number, H: number, content: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W / 10}mm" height="${H / 10}mm">${fontFace}<rect width="${W}" height="${H}" fill="#fff"/>${content}</svg>`;
}

function titleLine(score: Score): string {
  const {title = '', composer = '', year = ''} = score.meta;
  return `<text x="90" y="150" ${SANS} font-size="80"><tspan font-weight="700">${esc(title.toUpperCase())}</tspan><tspan dx="50">${esc([composer.toUpperCase(), year].filter(Boolean).join(' | '))}</tspan></text>`;
}

function separator(y: number): string {
  // SMuFL systemDivider: two parallelograms with vertical ends.
  return `<text x="90" y="${f(y + SP * 1.5)}" ${music(SP * 4)}>${GLYPH.systemDivider}</text>`;
}

/** Consecutive staves of one orchestral section; an instrument without a section stands alone (Gould p. 518). */
export function sectionRuns(staves: PlacedLane[]): PlacedLane[][] {
  const runs: PlacedLane[][] = [];
  for (const l of staves) { const prev = runs.at(-1)?.at(-1); if (prev && prev.instrument.section && prev.instrument.section === l.instrument.section) runs.at(-1)!.push(l); else runs.push([l]); }
  return runs;
}

/** Margin: a square bracket per section, a brace per grand staff, inside the bracket (Gould pp. 516–517). */
function drawMargin(lanes: PlacedLane[], x0: number): string {
  const out: string[] = [], staves = lanes.filter(l => l.lane.kind === 'staff' || l.lane.kind === 'grand');
  const thick = SP * 0.5, bx = x0 - SP * 1.7;
  for (const run of sectionRuns(staves)) {
    // A keyboard or harp alone in its section is braced, not bracketed.
    if (!run[0].instrument.section || run.every(l => l.instrument === run[0].instrument && l.lane.kind === 'grand')) continue;
    const top = run[0].top, bottom = run.at(-1)!.top + run.at(-1)!.height;
    out.push(`<rect x="${f(bx - thick)}" y="${f(top - SP * 0.25)}" width="${f(thick)}" height="${f(bottom - top + SP * 0.5)}"/>`,
      `<text x="${f(bx - thick)}" y="${f(top - SP * 0.25)}" ${music()}>${GLYPH.bracketTop}</text>`,
      `<text x="${f(bx - thick)}" y="${f(bottom + SP * 0.25)}" ${music()}>${GLYPH.bracketBottom}</text>`);
  }
  for (const l of staves.filter(l => l.lane.kind === 'grand')) {
    const k = l.height / (SP * 4);
    out.push(`<text transform="translate(${f(x0 - SP * 1.1)} ${f(l.top + l.height)}) scale(${f(Math.min(k, 1.6))} ${f(k)})" ${music()}>${GLYPH.brace}</text>`);
  }
  return out.join('');
}

/** Left edge of the staves, start of time, right edge. */
const frame = (score: Score, W: number) => { const x0 = hasNames(score) ? 90 + SP * 6 : 140; return {x0, xm: x0 + SP * 5, x1: W - 90}; };
const lineSpan = (score: Score, W: number) => { const {xm, x1} = frame(score, W); return x1 - xm; };

function drawSystem(score: Score, system: System, y0: number, W: number, marksBefore: number, start = 0): string {
  const xLabel = 105, {x0, xm, x1} = frame(score, W);
  // Metric systems leave a staff space after each barline (Gould p. 42): proportional inside a bar, padded between bars.
  const bars = system.meters ? barTimes(system) : [0, system.duration], pads = system.meters ? barPads(system) : [0];
  const before = pads.map((_, b) => pads.slice(0, b + 1).reduce((a, p) => a + p, 0)), total = before.at(-1)!;
  const span = x1 - xm - total, at = system.meters ? timeMap(system, span) : (t: number) => (t / system.duration) * span;
  const x = (t: number) => { let b = 0; while (b + 2 < bars.length && bars[b + 1] <= t) b++; return xm + before[b] + at(t); };
  const lanes = placeLanes(score, y0);
  // One dynamics line per staff and system, low enough for every item on it (Gould p. 105); between a grand staff's staves (p. 102).
  for (const placed of lanes) {
    if (placed.lane.kind === 'grand') { placed.dynY = placed.top + placed.height / 2; continue; }
    const own = system.items.filter(i => i.instrument === placed.instrument.alias && i.lane === placed.lane.id);
    // The line clears every note of the staff, and in bars the stems that hang below a note on or above the middle line.
    // shortcut: assumes a stem down when the note is no lower than a space under the middle line; read metric.ts's stems if that misjudges.
    const stems = system.meters ? own.filter(i => i.shape === 'note' && i.pitch).map(i => staffY(i.pitch!, placed).y).filter(y => y <= placed.mid + SP).map(y => y + SP * 5) : [];
    if (placed.lane.kind === 'staff' && own.some(i => i.dyn || i.hairpin)) placed.dynY = Math.max(...own.filter(i => i.pitch || i.pitches || i.dyn || i.hairpin).map(i => dynamicY(i, placed)), ...stems);
  }
  const find = (item: Item) => lanes.find(l => l.instrument.alias === item.instrument && l.lane.id === item.lane);
  const out: string[] = [];
  // Where each moment of this system falls, for a playhead: x sampled at 200 equal steps of its seconds from the score start.
  const steps = 200, end = lanes.at(-1) ? lanes.at(-1)!.top + lanes.at(-1)!.height : y0;
  out.push(`<g class="sco-time" data-t="${f(start)}" data-dur="${f(system.duration)}" data-y0="${f((lanes[0]?.top ?? y0) - SP * 2)}" data-y1="${f(end + SP * 2)}" data-x="${Array.from({length: steps + 1}, (_, i) => f(x(system.duration * i / steps))).join(',')}"/>`);

  // Header: big label, tempo, note.
  const headY = y0 - SP * 4.2;
  if (system.label) out.push(`<text x="${90}" y="${f(headY + SP * 2.6)}" ${MONO} font-size="${SP * 5}">${esc(system.label)}</text>`);
  if (system.tempo && !system.continued) out.push(`<text x="${xLabel + SP * 3.2}" y="${f(headY)}" ${music(SP * 2)}>${GLYPH.metNoteQuarterUp}</text><text x="${xLabel + SP * 4.3}" y="${f(headY)}" ${MONO} font-size="${SP * 1.3}">= ${system.tempo}</text>`);
  if (system.note) out.push(`<text x="${xLabel + SP * 12}" y="${f(headY + SP * 0.3)}" ${MONO} font-size="${SP * 1.3}">${esc(system.note)}</text>`);

  // Grounds: every lane's own staff.
  const firstTop = lanes[0]?.top ?? y0, groundBottom = lanes.filter(l => l.lane.kind !== 'lane').at(-1);
  for (const placed of lanes) out.push(drawGround(placed, xLabel, x0, x1));
  for (const instrument of score.instruments) {
    const own = lanes.filter(l => l.instrument === instrument && l.lane.kind !== 'lane');
    if (instrument.label && own.length) out.push(`<text x="${f(x0 - SP * (instrument.section ? 3.4 : 0.8))}" y="${f((own[0].top + own.at(-1)!.top + own.at(-1)!.height) / 2 + SP * 0.45)}" ${SANS} font-size="${f(SP * 1.25)}" text-anchor="end">${esc(instrument.label)}</text>`);
  }
  out.push(drawMargin(lanes, x0));
  if (groundBottom) out.push(`<line x1="${x0}" y1="${f(firstTop)}" x2="${x0}" y2="${f(groundBottom.top + groundBottom.height)}" stroke="#000" stroke-width="5"/>`);

  // Synchronisation guides, then marks.
  const guideBottom = groundBottom ? groundBottom.top + groundBottom.height : firstTop;
  for (const t of system.sync) out.push(`<line x1="${f(x(t))}" y1="${f(firstTop + SP * 1.5)}" x2="${f(x(t))}" y2="${f(guideBottom - SP)}" stroke="#000" stroke-width="2.4" stroke-dasharray="11 8"/>`);
  system.marks.forEach((t, i) => out.push(`<circle cx="${f(x(t))}" cy="${f(firstTop - SP * 1.3)}" r="${SP * 0.8}" fill="#dcdcdc"/><text x="${f(x(t))}" y="${f(firstTop - SP * 1.3 + SP * 0.42)}" ${SANS} font-size="${SP * 1.2}" text-anchor="middle">${marksBefore + i + 1}</text>`));

  // A metric system draws its notes with values, rests, barlines and signatures (metric.ts).
  const metricNote = (item: Item, placed: PlacedLane) => !!system.meters && item.shape === 'note' && (placed.lane.kind === 'staff' || placed.lane.kind === 'grand');
  for (const item of system.items) {
    const placed = find(item);
    if (placed && !metricNote(item, placed)) out.push(drawItem(item, placed, x));
  }
  if (system.meters) out.push(drawMetric(system, lanes, x, find));
  for (const item of system.items) { const placed = find(item); if (placed && item.hairpin) out.push(drawHairpin(item, placed, x)); }
  const lastBottom = lanes.at(-1) ? lanes.at(-1)!.top + lanes.at(-1)!.height : y0;
  for (const note of system.below) out.push(`<text x="${f(x(note.t))}" y="${f(lastBottom + SP * 3.6)}" ${MONO} font-size="${SP * 1.3}">${esc(note.text)}</text>`);
  return `<g data-line="${system.line}">${out.join('')}</g>`;
}

/** The dynamics line under a staff item: below the staff, or below its lowest tone. */
function dynamicY(item: Item, placed: PlacedLane): number {
  if (placed.dynY !== undefined) return placed.dynY;
  const low = Math.max(placed.top + placed.height, ...(item.pitches ?? (item.pitch ? [item.pitch] : [])).map(p => staffY(p, placed).y + SP * 0.6));
  return low + SP * 1.9;
}

/** Hairpin under the staff (under the lane's middle for graphic lanes), with its end dynamic. */
function drawHairpin(item: Item, placed: PlacedLane, x: (t: number) => number): string {
  const {lane, mid} = placed;
  const h = item.hairpin!, end = h.t1 ?? item.t1 ?? item.t0;
  const y = lane.kind === 'staff' || lane.kind === 'grand' ? dynamicY(item, placed) : mid + SP * 2.4, open = SP * 0.6;
  // A chord's start dynamic sits on the hairpin line, before the hairpin (Gould p. 105).
  const startDyn = item.shape === 'multi' && item.dyn ? `<text x="${f(x(item.t0))}" y="${f(y + SP * 0.5)}" ${music(SP * 3)} text-anchor="middle">${dynamicGlyph(item.dyn)}</text>` : '';
  // Without its own end dynamic a hairpin stops short of where the next one may stand.
  const xa = x(item.t0) + SP * (item.dyn ? 1.8 : 0.6), xb = Math.max(xa + SP * 2, x(end) - (h.to ? SP * 4 : SP * 2));
  const [narrow, wide] = h.dir === '<' ? [xa, xb] : [xb, xa];
  // Dal / al niente: a small circle at the narrow tip, the lines start from its edge.
  const r = SP * 0.3, start = h.niente ? narrow + (h.dir === '<' ? r : -r) : narrow;
  const line = (y2: number) => `<line x1="${f(start)}" y1="${f(y)}" x2="${f(wide)}" y2="${f(y2)}" stroke="#000" stroke-width="${f(hairpinWeight)}"/>`;
  const circle = h.niente ? `<circle cx="${f(narrow)}" cy="${f(y)}" r="${f(r)}" fill="none" stroke="#000" stroke-width="${f(hairpinWeight)}"/>` : '';
  return startDyn + circle + line(y - open) + line(y + open) + (h.to ? `<text x="${f(xb + SP * 0.5)}" y="${f(y + SP * 0.5)}" ${music(SP * 3)}>${dynamicGlyph(h.to)}</text>` : '');
}

function drawGround({lane, top, height, mid}: PlacedLane, xLabel: number, x0: number, x1: number): string {
  const out: string[] = [];
  const thin = (y: number) => `<line x1="${x0}" y1="${f(y)}" x2="${x1}" y2="${f(y)}" stroke="#000" stroke-width="1.6"/>`;
  const box = (label: string, y: number) => `<rect x="${xLabel - SP * 0.45}" y="${f(y - SP * 0.42)}" width="${SP * 0.9}" height="${SP * 0.84}" fill="none" stroke="#000" stroke-width="2"/><text x="${xLabel}" y="${f(y + SP * 0.32)}" ${SANS} font-size="${SP * 0.85}" text-anchor="middle" font-weight="600">${esc(label)}</text>`;
  switch (lane.kind) {
    case 'line':
      out.push(thin(mid));
      if (lane.label) out.push(box(lane.label, mid));
      if (lane.icon === 'bell') out.push(`<path transform="translate(${xLabel} ${f(mid)}) scale(${SP / 14})" d="M -9 -11 L 9 -11 Q 8 0 3 4 L 3 10 L -3 10 L -3 4 Q -8 0 -9 -11 Z" fill="#fff" stroke="#000" stroke-width="1.4"/>`);
      break;
    case 'band': {
      const n = lane.lines ?? 5;
      for (let i = 0; i < n; i++) out.push(thin(top + (height * i) / (n - 1)));
      out.push(`<line x1="${x0 - 6}" y1="${f(top)}" x2="${x0 - 6}" y2="${f(top + height)}" stroke="#000" stroke-width="6"/>`);
      if (lane.label) out.push(box(lane.label, mid));
      break;
    }
    case 'staff':
    case 'grand': {
      const staves = lane.kind === 'grand' ? [top, top + height - SP * 4] : [top];
      staves.forEach((st, i) => {
        for (let l = 0; l < 5; l++) out.push(thin(st + l * SP));
        const clef = lane.kind === 'grand' ? (i === 0 ? 'treble' : 'bass') : lane.clef ?? 'treble';
        // Each clef sits on its own line: G on the 2nd from the bottom, F on the 4th, C and percussion on the middle.
        const [glyph, line] = {treble: [GLYPH.gClef, 3], bass: [GLYPH.fClef, 1], alto: [GLYPH.cClef, 2], perc: [GLYPH.unpitchedPercussionClef1, 2]}[clef] as [string, number];
        out.push(`<text x="${f(x0 + SP * 0.6)}" y="${f(st + SP * line)}" ${music()}>${glyph}</text>`);
      });
      break;
    }
    case 'lane': break;
  }
  return out.join('');
}

const LETTERS = 'CDEFGAB';
/** Diatonic step number: C0 = 0, D0 = 1 … */
/** Height of a fingering diagram in staff spaces. */
const DIAGRAM = 9;

/** Woodwind fingering as Bok & Wendel and LilyPond draw it: thumb and register key on top, holes 1–3, a rule, 4–6; keys named beside. */
function drawFingering(fg: Fingering, cx: number, bottom: number): string {
  const r = SP * 0.42, step = SP * 1.15, top = bottom - SP * DIAGRAM + SP * 0.6, out: string[] = [];
  const closed = (h: string) => fg.holes.includes(h), half = (h: string) => fg.holes.includes(h + 'h');
  const ring = (x: number, y: number, rad: number, fill: boolean) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rad)}" fill="${fill ? '#000' : '#fff'}" stroke="#000" stroke-width="${f(SP * 0.1)}"/>`;
  out.push(ring(cx - SP * 0.6, top, r * 0.9, closed('T')), ring(cx + SP * 0.45, top - SP * 0.15, r * 0.6, closed('R')));
  for (let i = 1; i <= 6; i++) {
    const y = top + step * (i + 0.2) + (i > 3 ? SP * 0.5 : 0), h = String(i);
    out.push(ring(cx, y, r, closed(h)));
    if (half(h)) out.push(`<path d="M ${f(cx)} ${f(y - r)} A ${f(r)} ${f(r)} 0 0 0 ${f(cx)} ${f(y + r)} Z"/>`);
  }
  const rule = top + step * 3.2 + SP * 0.75;
  out.push(`<line x1="${f(cx - SP * 0.7)}" y1="${f(rule)}" x2="${f(cx + SP * 0.7)}" y2="${f(rule)}" stroke="#000" stroke-width="${f(SP * 0.1)}"/>`);
  const keys = (names: string[], y: number, side: 1 | -1) => names.length ? `<text x="${f(cx + side * SP * 0.9)}" y="${f(y)}" ${SANS} font-size="${f(SP * 1.05)}" text-anchor="${side < 0 ? 'end' : 'start'}">${esc(names.join(' '))}</text>` : '';
  out.push(keys(fg.lh, top + step * 2.4, -1), keys(fg.rh, top + step * 5.6 + SP * 0.5, 1));
  return out.join('');
}

/** Pitch without its arrow: 'E4+' → 'E4'. */
const bare = (pitch: string) => pitch.replace(/[+-]$/, '');

function diatonic(pitch: string): number {
  pitch = bare(pitch);
  const m = pitch.match(/^([A-G])(#|b|n)?(-?\d)$/)!;
  return Number(m[3]) * 7 + LETTERS.indexOf(m[1]);
}

/** y of a pitch on a staff or grand staff lane, plus the ledger lines it needs. */
export function staffY(pitch: string, {lane, top, height}: PlacedLane): {y: number; ledgers: number[]} {
  const d = diatonic(bare(pitch));
  // Bottom-line pitch of each clef; a grand staff takes the treble from middle C up.
  const clef = lane.kind === 'grand' ? (d >= diatonic('C4') ? 'treble' : 'bass') : lane.clef ?? 'treble';
  const bottom = lane.kind === 'grand' && clef === 'bass' ? top + height : top + SP * 4;
  const y = bottom - (d - diatonic({treble: 'E4', bass: 'G2', alto: 'F3', perc: 'E4'}[clef])) * SP / 2;
  const topLine = bottom - SP * 4, ledgers: number[] = [];
  for (let l = bottom + SP; l <= y + 0.1; l += SP) ledgers.push(l);
  for (let l = topLine - SP; l >= y - 0.1; l -= SP) ledgers.push(l);
  return {y, ledgers};
}

export function drawItem(item: Item, placed: PlacedLane, x: (t: number) => number): string {
  const {top, height, mid, lane} = placed;
  const x0 = x(item.t0), x1 = item.t1 !== undefined ? x(item.t1) : x0;
  const color = item.color ?? lane.tint ?? '#000';
  const out: string[] = [];
  const label = (tx: number, ty: number) => item.text ? `<text x="${f(tx)}" y="${f(ty)}" ${SANS} font-size="${SP * 1.15}" font-style="italic">${esc(item.text)}</text>` : '';
  switch (item.shape) {
    case 'bar':
    case 'dash':
      out.push(`<line x1="${f(x0)}" y1="${f(mid)}" x2="${f(x1)}" y2="${f(mid)}" stroke="${color}" stroke-width="${SP * 0.42}"${item.shape === 'dash' ? ` stroke-dasharray="${SP * 2.2} ${SP * 0.7}"` : ''}/>`);
      break;
    case 'curve': {
      const d = item.points!.map(([t, v], i) => `${i ? 'L' : 'M'} ${f(x(t))} ${f(top + v * height)}`).join(' ');
      out.push(`<path d="${d}" fill="none" stroke="${color}" stroke-width="${SP * 0.4}" stroke-linejoin="round"/>`);
      break;
    }
    case 'wedge': {
      const h = SP * 0.75;
      out.push(`<rect x="${f(x0 - SP * 0.35)}" y="${f(mid - SP * 0.35)}" width="${SP * 0.7}" height="${SP * 0.7}" fill="${color}"/><path d="M ${f(x0)} ${f(mid - h / 2)} L ${f(x1)} ${f(mid)} L ${f(x0)} ${f(mid + h / 2)} Z" fill="${color}"/>`);
      if (item.accent) out.push(`<text x="${f(x0)}" y="${f(mid - SP * 0.8)}" ${music()} text-anchor="middle">${GLYPH.articulationMarcatoAbove}</text>`);
      break;
    }
    case 'arrow': {
      const y1 = mid - SP * 0.6;
      out.push(`<line x1="${f(x0)}" y1="${f(mid - SP * 0.2)}" x2="${f(x1 - SP * 0.6)}" y2="${f(y1)}" stroke="${color}" stroke-width="3"/><path d="M ${f(x1)} ${f(y1)} L ${f(x1 - SP * 0.8)} ${f(y1 - SP * 0.35)} L ${f(x1 - SP * 0.8)} ${f(y1 + SP * 0.35)} Z" fill="${color}"/>`);
      break;
    }
    case 'dot':
      out.push(`<circle cx="${f(x0)}" cy="${f(mid)}" r="${SP * 0.42}" fill="${color}"/>`);
      if (x1 > x0) out.push(`<line x1="${f(x0)}" y1="${f(mid)}" x2="${f(x1)}" y2="${f(mid)}" stroke="${color}" stroke-width="${SP * 0.3}"/>`);
      break;
    case 'ring':
      out.push(`<circle cx="${f(x0)}" cy="${f(mid)}" r="${SP * 0.42}" fill="#fff" stroke="${color}" stroke-width="2.4"/>`);
      break;
    case 'text':
      out.push(`<text x="${f(x0)}" y="${f(mid + SP * 0.6)}" ${MONO} font-size="${SP * 1.8}">${esc(item.text ?? '')}</text>`);
      return out.join('');
    case 'haze':
      out.push(`<rect x="${f(x0)}" y="${f(mid - SP * 0.25)}" width="${f(Math.max(x1 - x0, SP))}" height="${SP * 0.5}" fill="${color}" opacity=".85"/>`);
      break;
    case 'multi': {
      // Stemless chord, a thin sustain line per tone, accidentals in alternating columns, arrows for + / -.
      const ys = item.pitches!.map(p => staffY(p, placed));
      for (const l of new Set(ys.flatMap(p => p.ledgers))) out.push(`<line x1="${f(x0 - SP * 0.8)}" y1="${f(l)}" x2="${f(x0 + SP * 0.8)}" y2="${f(l)}" stroke="#000" stroke-width="1.8"/>`);
      item.pitches!.forEach((p, i) => {
        const {y} = ys[i], col = x0 - SP * (1.9 + (i % 2) * 1.3);
        if (x1 > x0) out.push(`<line x1="${f(x0 + SP * 0.6)}" y1="${f(y)}" x2="${f(x1)}" y2="${f(y)}" stroke="${color}" stroke-width="${f(SP * 0.14)}"/>`);
        out.push(`<text x="${f(x0 - SP * 0.55)}" y="${f(y)}" ${music()} fill="${color}">${item.head === 'diamond' || item.head === 'diamondWhite' ? GLYPH.noteheadDiamondWhite : GLYPH.noteheadWhole}</text>`);
        const acc = p.match(/^[A-G](#|b|n)/)?.[1], arrow = p.at(-1) === '+' ? -1 : p.at(-1) === '-' ? 1 : 0;
        if (acc) out.push(`<text x="${f(col)}" y="${f(y)}" ${music()}>${{'#': GLYPH.accidentalSharp, b: GLYPH.accidentalFlat, n: GLYPH.accidentalNatural}[acc]}</text>`);
        if (arrow) {
          const ax = acc ? col - SP * 0.35 : col + SP * 0.4, tip = y + arrow * SP * 1.6, wing = SP * 0.35;
          out.push(`<path d="M ${f(ax)} ${f(y - arrow * SP * 0.4)} L ${f(ax)} ${f(tip)} M ${f(ax - wing)} ${f(tip - arrow * wing * 1.4)} L ${f(ax)} ${f(tip)} L ${f(ax + wing)} ${f(tip - arrow * wing * 1.4)}" fill="none" stroke="#000" stroke-width="${f(SP * 0.12)}"/>`);
        }
      });
      const high = Math.min(...ys.map(p => p.y));
      const diagramBottom = Math.min(high - SP * 1.2, top - SP * 5.4); // clear of time signatures above the staff
      if (item.fingering) out.push(drawFingering(item.fingering, x0, diagramBottom));
      if (item.dyn && !item.hairpin) out.push(`<text x="${f(x0)}" y="${f(dynamicY(item, placed) + SP * 0.5)}" ${music(SP * 3)} text-anchor="middle">${dynamicGlyph(item.dyn)}</text>`);
      out.push(label(x0 + SP * 2.4, diagramBottom - SP * 2));
      return out.join('');
    }
    case 'note': {
      const {y, ledgers} = staffY(item.pitch!, placed);
      for (const l of ledgers) out.push(`<line x1="${f(x0 - SP * 0.8)}" y1="${f(l)}" x2="${f(x0 + SP * 0.8)}" y2="${f(l)}" stroke="#000" stroke-width="1.8"/>`);
      if (x1 > x0) out.push(`<line x1="${f(x0)}" y1="${f(y)}" x2="${f(x1)}" y2="${f(y)}" stroke="${color}" stroke-width="${SP * 0.32}"/>`);
      const head = {black: GLYPH.noteheadBlack, white: GLYPH.noteheadWhole, half: GLYPH.noteheadHalf, diamond: GLYPH.noteheadDiamondBlack, diamondWhite: GLYPH.noteheadDiamondWhite}[item.head ?? 'black'];
      out.push(`<text x="${f(x0 - SP * 0.55)}" y="${f(y)}" ${music()} fill="${color}">${head}</text>`);
      const acc = item.pitch!.match(/^[A-G](#|b|n)/)?.[1];
      if (acc) out.push(`<text x="${f(x0 - SP * 1.9)}" y="${f(y)}" ${music()}>${{'#': GLYPH.accidentalSharp, b: GLYPH.accidentalFlat, n: GLYPH.accidentalNatural}[acc]}</text>`);
      if (item.ottava) out.push(`<text x="${f(x0)}" y="${f(y - SP * 2.6)}" ${MONO} font-size="${SP * 1.4}" text-anchor="middle">${item.ottava}</text>`);
      if (item.dyn) out.push(`<text x="${f(x0 + SP * 0.05)}" y="${f(dynamicY(item, placed) + SP * 0.5)}" ${music(SP * 3)} text-anchor="middle">${dynamicGlyph(item.dyn)}</text>`);
      out.push(label(x0 + SP * 0.9, y - SP * 1.3));
      return out.join('');
    }
  }
  if (item.dyn) out.push(`<text x="${f(x1 - SP * 0.8)}" y="${f(mid + SP * 2.6)}" ${music(SP * 3)}>${dynamicGlyph(item.dyn)}</text>`);
  out.push(label(x0, mid + SP * 2.2));
  return out.join('');
}
