/**
 * .sco text → Score IR. Pure and total: bad lines become diagnostics, never throws.
 * Grammar: docs/SYNTAX.md (keep the two in step).
 */
import {findMultiphonic, parseFingering, normPitch, MULTIPHONICS} from './techniques';
import type {Score, System, Item, Shape, Head, Paper, Orientation, Meter} from './ir';
import {INSTRUMENTS} from './instruments';
import {DYNAMICS} from './smufl';

const SHAPES = new Set<Shape>(['bar', 'dash', 'curve', 'wedge', 'arrow', 'dot', 'ring', 'note', 'text', 'haze']);
const COLORS: Record<string, string> = {
  green: '#1fa34a', blue: '#1e90ff', orange: '#ff6a3d', magenta: '#ff00e6',
  lavender: '#d9c9f2', grey: '#9a9a9a', black: '#000000',
};
const PITCH = /^[A-G](#|b|n)?-?\d$/;
/** p<ff, pp>, <, >, <mf: a hairpin over the item's span, with optional start and end dynamics. */
const HAIRPIN = /^(pppp|ppp|pp|p|mp|mf|f|ff|fff|ffff|o|0)?([<>])(pppp|ppp|pp|p|mp|mf|f|ff|fff|ffff|o|0)?$/;
const METER = /^(?:(\d+)[×x])?(\d+)\/(\d+)$/;
const TIME = /^(\d+(?:\.\d+)?)(?:-(\d+(?:\.\d+)?))?$/;

/** Split on spaces, keeping "quoted text" as one token (quotes removed, flagged by a leading \u0001). */
export function tokens(line: string): string[] {
  const out: string[] = [];
  for (const m of line.matchAll(/"([^"]*)"|(\S+)/g)) out.push(m[1] !== undefined ? '\u0001' + m[1] : m[2]);
  return out;
}
const isQuoted = (t: string) => t.startsWith('\u0001');
const unquote = (t: string) => t.slice(1);

/** One sounding note of a realized syNo fragment: onset and length in seconds, MIDI pitch (may be fractional). */
export interface RealizedNote {t: number; dur: number; midi: number}
/**
 * Turns a syNo pitch/time fragment ([n4 c d e]'8, [pc4 0 4 7]'t…, [m 60 67]:1 …) into notes.
 * Injected by the host (syNo's own compiler), so sco reads every clef and every time form
 * syNo has, and the two never diverge. `span` is the item's length when it gives one.
 */
export type Realize = (fragment: string, span?: number, tempo?: number) => {notes: RealizedNote[]} | {error: string};
export interface ParseOptions {
  /** Document line of the first source line (a sco[ block's body starts mid-document). */
  line?: number;
  realize?: Realize;
}

export function parseSco(source: string, options: ParseOptions = {}): Score {
  const score: Score = {
    meta: {paper: 'A3', orientation: 'landscape', cover: 'zz'},
    instruments: [], systems: [], diagnostics: [],
  };
  const fail = (line: number, message: string) => score.diagnostics.push({line, message});
  let system: System | undefined;

  // A line with an open [ continues on the next lines (long syNo fragments); the joined text keeps its first line number.
  const rows: [number, string][] = [];
  let open = 0;
  source.split('\n').forEach((raw, index) => {
    if (open > 0) rows.at(-1)![1] += ' ' + raw.trim(); else rows.push([index, raw]);
    if (!/^\s*#(\s|$)/.test(raw)) for (const c of raw) open = Math.max(0, open + (c === '[' ? 1 : c === ']' ? -1 : 0));
  });
  rows.forEach(([index, raw]) => {
    const line = index + (options.line ?? 1);
    let text = raw.trim();
    if (!text || /^#(\s|$)/.test(text)) return;

    if (text.startsWith('!')) {
      const [, key, rest = ''] = text.match(/^!(\w+)\s*(.*)$/) ?? [];
      const value = rest.trim();
      if (/^hairpin\d?$/.test(key ?? '')) {
        const n = Number(key.slice(7) || value);
        if (!(Number.isInteger(n) && n >= 1 && n <= 9)) return fail(line, 'hairpin is the line weight 1–9, e.g. !hairpin5.');
        score.meta.hairpin = n; return;
      }
      switch (key) {
        case 't': score.meta.title = value; return;
        case 'composer': score.meta.composer = value; return;
        case 'year': score.meta.year = value; return;
        case 'for': score.meta.for = value; return;
        case 'to': score.meta.to = value; return;
        case 'cover': score.meta.cover = value || 'zz'; return;
        case 'staffsize': {
          const mm = Number(value);
          if (!(mm > 0)) return fail(line, 'staffsize is the staff height in mm, e.g. !staffsize 6.');
          score.meta.staffsize = mm; return;
        }
        case 'separation': {
          const [staves, systems, ...rest] = value.split(/\s+/).map(Number);
          if (!(staves >= 0) || rest.length || (systems !== undefined && !(systems >= 0))) return fail(line, 'separation is staff spaces between staves, then optionally between systems, e.g. !separation 5 12.');
          score.meta.separation = staves;
          if (systems !== undefined) score.meta.systemGap = systems;
          return;
        }
        case 'paper': {
          const [paper, orientation] = value.split(/\s+/);
          if (!['A3', 'A4', 'tablet'].includes(paper)) return fail(line, `Unknown paper "${paper}". Use A3, A4 or tablet.`);
          score.meta.paper = paper as Paper;
          if (orientation) {
            if (orientation !== 'landscape' && orientation !== 'portrait') return fail(line, 'Orientation is landscape or portrait.');
            score.meta.orientation = orientation as Orientation;
          }
          return;
        }
        default: return fail(line, `Unknown directive !${key ?? ''}.`);
      }
    }

    if (text.startsWith('@')) {
      const [alias, lib, ...rest] = tokens(text.slice(1));
      const def = INSTRUMENTS[lib ?? ''];
      if (!alias || !def) return fail(line, `Unknown instrument "${lib ?? ''}". Known: ${Object.keys(INSTRUMENTS).join(', ')}.`);
      if (score.instruments.some(i => i.alias === alias)) return fail(line, `Alias @${alias} is already defined.`);
      if (rest.some(t => !isQuoted(t))) return fail(line, 'After @alias and the library id, only a "Name" for the staff.');
      const label = rest.map(unquote).join(' ') || def.short;
      score.instruments.push({...def, alias, ...(label ? {label} : {})});
      return;
    }

    let parts = tokens(text);
    if (parts[0] === '§' || parts[0].startsWith('§')) {
      const head = parts[0] === '§' ? parts.slice(1) : [parts[0].slice(1), ...parts.slice(1)];
      // Metric system: bars instead of seconds, e.g. § 2×4/4 3/8 5/4 =50.
      const meters: Meter[] = [];
      while (head.length && METER.test(head[0])) {
        const [, times, num, den] = head.shift()!.match(METER)!;
        if (![1, 2, 4, 8, 16, 32].includes(Number(den))) return fail(line, `A time signature's lower number is 1, 2, 4, 8, 16 or 32, not ${den}.`);
        for (let k = 0; k < Number(times ?? 1); k++) meters.push({num: Number(num), den: Number(den)});
      }
      const duration = meters.length ? 0 : Number(head.shift());
      if (!meters.length && !(duration > 0)) return fail(line, 'A system starts with § and its length in seconds (§ 60) or its bars (§ 4/4 3/4 =60).');
      system = {duration, marks: [], sync: [], below: [], items: [], line, ...(meters.length ? {meters} : {})};
      for (const t of head) {
        if (isQuoted(t)) system.note = unquote(t);
        else if (/^=\d+(\.\d+)?$/.test(t)) system.tempo = Number(t.slice(1));
        else if (/^n\S+$/.test(t)) system.label = t.slice(1);
        else fail(line, `Unexpected "${t}" in the system line.`);
      }
      if (meters.length) system.duration = meters.reduce((s, m) => s + (m.num * 4) / m.den, 0) * 60 / (system.tempo ?? 60);
      score.systems.push(system);
      return;
    }
    if (!system) return fail(line, 'Write a system line (§ seconds) before its content.');

    // syNo form: [shift]target[fragment]… — 0.5bcl[…] starts at second 0.5, m10bcl[…] at bar 10
    // (bars count across systems). It is read as the spaced form bcl 0.5 […], which stays valid.
    const syno = text.match(/^(m\d+|\d+(?:\.\d+)?)?([A-Za-z][\w.,]*)\[/);
    if (syno) {
      let t = Number(syno[1] ?? 0);
      if (syno[1]?.startsWith('m')) {
        const before = score.systems.slice(0, -1).reduce((n, s) => n + (s.meters?.length ?? 0), 0), bar = Number(syno[1].slice(1)) - 1 - before;
        if (!system.meters || bar < 0 || bar >= system.meters.length) return fail(line, `Bar ${syno[1].slice(1)} is not in this system${system.meters ? ` (bars ${before + 1}–${before + system.meters.length})` : ': it has no bars'}.`);
        t = system.meters.slice(0, bar).reduce((s, m) => s + (m.num * 4) / m.den, 0) * 60 / (system.tempo ?? 60);
      }
      text = `${syno[2]} ${t} ${text.slice(syno[0].length - 1)}`;
      parts = tokens(text);
    }

    const times = (list: string[]) => list.map(Number).filter(n => Number.isFinite(n));
    if (parts[0] === 'mark') { system.marks.push(...times(parts.slice(1))); return; }
    if (parts[0] === '|') { system.sync.push(...times(parts.slice(1))); return; }
    if (parts[0] === 'below') {
      const t = Number(parts[1]), words = parts.slice(2).filter(isQuoted).map(unquote);
      if (!Number.isFinite(t) || !words.length) return fail(line, 'below takes a time and "text".');
      system.below.push({t, text: words.join(' '), line});
      return;
    }

    // Lane line: target[,target…] item ; item ; …  — a target is alias.lane, an alias
    // (its staff, else its first lane) or, with one instrument, a bare lane.
    const target = parts[0];
    const targets: {alias: string; lane: string}[] = [];
    for (const part of target.split(',')) {
      const [aliasPart, lanePart] = part.includes('.') ? part.split('.') : [undefined, part];
      const named = score.instruments.find(i => i.alias === (aliasPart ?? part));
      const instrument = aliasPart ? named : named ?? (score.instruments.length === 1 ? score.instruments[0] : undefined);
      if (!instrument) return fail(line, aliasPart ? `Unknown alias "${aliasPart}".` : `"${part}" is not an alias; name the instrument (alias.lane) when more than one is defined.`);
      const lane = !aliasPart && named ? (instrument.lanes.find(l => l.kind === 'staff' || l.kind === 'grand') ?? instrument.lanes[0]).id : lanePart;
      if (!instrument.lanes.some(l => l.id === lane)) return fail(line, `${instrument.lib} has no lane "${lane}". Lanes: ${instrument.lanes.map(l => l.id).join(' ')}.`);
      targets.push({alias: instrument.alias, lane});
    }

    const body = text.slice(text.indexOf(target) + target.length);
    for (const chunk of body.split(';')) {
      const words = tokens(chunk);
      if (!words.length) continue;
      const lib = score.instruments.find(i => i.alias === targets[0]?.alias)?.lib;
      // A system without =tempo is quarter = 60 for syNo too (its own default is 120), so n2 is a half note in both.
      for (const item of parseItem(chunk, words, line, fail, options.realize, system.tempo ?? 60, lib)) for (const {alias, lane} of targets) system.items.push({...item, instrument: alias, lane});
    }
  });
  return score;
}

type Partial = Omit<Item, 'instrument' | 'lane'>;
const SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
/** shortcut: rounds to the semitone; spells with flats when asked (the fragment wrote flats), else sharps. */
export const midiName = (midi: number, flats = false) => { const m = Math.round(midi); return (flats ? FLATS : SHARPS)[(m % 12 + 12) % 12] + (Math.floor(m / 12) - 1); };

function parseItem(chunk: string, words: string[], line: number, fail: (line: number, message: string) => void, realize?: Realize, tempo?: number, lib?: string): Partial[] {
  const time = words[0].match(TIME);
  if (!time) { fail(line, `An item starts with a time or span, e.g. 12 or 12-20, not "${words[0]}".`); return []; }
  const t0 = Number(time[1]), t1 = time[2] !== undefined ? Number(time[2]) : undefined;
  if (t1 !== undefined && t1 < t0) { fail(line, 'A span ends after it starts.'); return []; }

  // A syNo fragment: a bracketed list or group plus its attached time suffix ('8, :1, 't…).
  if (/^[[(]/.test(words[1] ?? '')) {
    const open = chunk.indexOf(words[1][0], chunk.indexOf(words[0]) + words[0].length);
    let depth = 0, end = open;
    for (; end < chunk.length; end++) { if ('[('.includes(chunk[end])) depth++; else if (')]'.includes(chunk[end]) && --depth === 0) { end++; break; } }
    while (end < chunk.length && !/\s/.test(chunk[end])) end++;
    const fragment = chunk.slice(open, end);
    if (depth > 0) { fail(line, `Close the syNo list ${fragment}.`); return []; }
    if (!realize) { fail(line, 'Pitch lists are read by syNo: open the score in the SCO pod or with scripts/sco-pdf.ts.'); return []; }
    const result = realize(fragment, t1 !== undefined ? t1 - t0 : undefined, tempo);
    if ('error' in result) { fail(line, `syNo: ${result.error}`); return []; }
    const template: Partial = {shape: 'note', t0, line};
    if (!applyModifiers(template, tokens(chunk.slice(end)), line, fail)) return [];
    const flats = /\[n-?\d*\s[^\]]*\b[a-g]b/.test(fragment) || /(^|[\s,\[])[a-g]b-?\d/.test(fragment);
    // The item's dynamic, text and hairpin belong to its first note; the hairpin spans the whole item.
    const itemEnd = Math.max(...result.notes.map(n => t0 + n.t + n.dur));
    const first = result.notes.findIndex(n => n.t === Math.min(...result.notes.map(m => m.t)));
    return result.notes.map((n, i) => ({...template, ...(i === first ? (template.hairpin ? {hairpin: {...template.hairpin, t1: itemEnd}} : {}) : {dyn: undefined, text: undefined, hairpin: undefined}),
      t0: t0 + n.t, ...(n.dur > 0 ? {t1: t0 + n.t + n.dur} : {}), pitch: midiName(n.midi, flats)}));
  }

  // A multiphonic: M2 from the instrument's catalog, M[c#5 f#5] described by its pitches, k[…] its fingering.
  if (/^M(\d+$|\[)/.test(words[1] ?? '')) return parseMulti(chunk.slice(chunk.indexOf(words[0]) + words[0].length), {shape: 'multi', t0, line, ...(t1 !== undefined ? {t1} : {})}, lib, fail);

  const shape = words[1] as Shape;
  if (!SHAPES.has(shape)) { fail(line, `Unknown shape "${words[1] ?? ''}". Shapes: ${[...SHAPES].join(' ')}, or a syNo list like [n4 c d e]'8.`); return []; }
  const item: Partial = {shape, t0, line, ...(t1 !== undefined ? {t1} : {})};
  if (!applyModifiers(item, words.slice(2), line, fail)) return [];
  if (shape === 'curve' && (item.points?.length ?? 0) < 2) { fail(line, 'A curve needs at least two t:v points.'); return []; }
  if (shape === 'note' && !item.pitch) { fail(line, "A note needs a pitch, e.g. Bb2, or a syNo list like [n4 c d e]'8."); return []; }
  return [item];
}

const WRITTEN = /^[A-Ga-g](#|b|n)?-?\d[+-]?$/;

function parseMulti(rest: string, base: Partial, lib: string | undefined, fail: (line: number, message: string) => void): Partial[] {
  const line = base.line;
  const id = rest.match(/^\s*(M\d+)\b/)?.[1], list = rest.match(/^\s*M\[([^\]]*)\]/)?.[1], tab = rest.match(/\bk\[([^\]]*)\]/)?.[1];
  const after = rest.replace(/^\s*M(\d+|\[[^\]]*\])/, '').replace(/\bk\[[^\]]*\]/, '');
  const written = list?.trim().split(/\s+/).filter(Boolean);
  const badPitch = written?.find(p => !WRITTEN.test(p));
  if (badPitch) { fail(line, `"${badPitch}" is not a written pitch: use e.g. C#5, Bb3, E4+ (+/- for higher/lower).`); return []; }
  const known = findMultiphonic(lib, id ?? written!);
  if (id && !known) { fail(line, `${id} is not in the ${lib ?? 'instrument'} catalog: ${(MULTIPHONICS[lib ?? ''] ?? []).map(m => m.id).join(' ') || 'it has no multiphonics yet'}.`); return []; }
  let fingering = known?.fingering;
  if (tab !== undefined) { const parsed = parseFingering(tab); if (typeof parsed === 'string') { fail(line, parsed); return []; } fingering = parsed; }
  if (!fingering) fail(line, `M[${list}] is not in the ${lib ?? 'instrument'} catalog: write its fingering with k[T R 1 2 3 | lh keys | rh keys].`);
  const item: Partial = {...base, shape: 'multi', pitches: (written ?? known!.pitches).map(normPitch), ...(fingering ? {fingering} : {})};
  return applyModifiers(item, tokens(after), line, fail) ? [item] : [];
}

function applyModifiers(item: Partial, words: string[], line: number, fail: (line: number, message: string) => void): boolean {
  for (const w of words) {
    if (isQuoted(w)) item.text = unquote(w);
    else if (/^\d+(\.\d+)?:\d*(\.\d+)?$/.test(w)) { const [t, v] = w.split(':').map(Number); (item.points ??= []).push([t, v]); }
    else if (w.startsWith('#')) item.color = COLORS[w.slice(1)] ?? w;
    else if (DYNAMICS.test(w)) item.dyn = w;
    else if (HAIRPIN.test(w)) {
      const [, from, dir, to] = w.match(HAIRPIN)!, nil = (d?: string) => d === 'o' || d === '0';
      if (from && !nil(from)) item.dyn = from;
      item.hairpin = {dir: dir as '<' | '>', ...(to && !nil(to) ? {to} : {}), ...(nil(from) || nil(to) ? {niente: true} : {})};
    }
    else if (PITCH.test(w)) item.pitch = w;
    else if (w === '^') item.accent = true;
    else if (w === '8va') item.ottava = 8;
    else if (w === '<>' || w === '<o>' || w === 'o') item.head = ({'<>': 'diamond', '<o>': 'diamondWhite', o: 'white'} as Record<string, Head>)[w];
    else { fail(line, `Unexpected "${w}" in a ${item.shape}.`); return false; }
  }
  return true;
}
