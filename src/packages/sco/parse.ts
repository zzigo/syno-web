/**
 * .sco text → Score IR. Pure and total: bad lines become diagnostics, never throws.
 * Grammar: docs/SYNTAX.md (keep the two in step).
 */
import type {Score, System, Item, Shape, Head, Paper, Orientation} from './ir';
import {INSTRUMENTS} from './instruments';
import {DYNAMICS} from './smufl';

const SHAPES = new Set<Shape>(['bar', 'dash', 'curve', 'wedge', 'arrow', 'dot', 'ring', 'note', 'text', 'haze']);
const COLORS: Record<string, string> = {
  green: '#1fa34a', blue: '#1e90ff', orange: '#ff6a3d', magenta: '#ff00e6',
  lavender: '#d9c9f2', grey: '#9a9a9a', black: '#000000',
};
const PITCH = /^[A-G](#|b|n)?-?\d$/;
const TIME = /^(\d+(?:\.\d+)?)(?:-(\d+(?:\.\d+)?))?$/;

/** Split on spaces, keeping "quoted text" as one token (quotes removed, flagged by a leading \u0001). */
export function tokens(line: string): string[] {
  const out: string[] = [];
  for (const m of line.matchAll(/"([^"]*)"|(\S+)/g)) out.push(m[1] !== undefined ? '\u0001' + m[1] : m[2]);
  return out;
}
const isQuoted = (t: string) => t.startsWith('\u0001');
const unquote = (t: string) => t.slice(1);

export function parseSco(source: string): Score {
  const score: Score = {
    meta: {paper: 'A3', orientation: 'landscape', cover: 'zz'},
    instruments: [], systems: [], diagnostics: [],
  };
  const fail = (line: number, message: string) => score.diagnostics.push({line, message});
  let system: System | undefined;

  source.split('\n').forEach((raw, index) => {
    const line = index + 1;
    const text = raw.trim();
    if (!text || /^#(\s|$)/.test(text)) return;

    if (text.startsWith('!')) {
      const [, key, rest = ''] = text.match(/^!(\w+)\s*(.*)$/) ?? [];
      const value = rest.trim();
      switch (key) {
        case 'sco': return;
        case 't': score.meta.title = value; return;
        case 'composer': score.meta.composer = value; return;
        case 'year': score.meta.year = value; return;
        case 'for': score.meta.for = value; return;
        case 'to': score.meta.to = value; return;
        case 'cover': score.meta.cover = value || 'zz'; return;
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
      const [alias, lib] = text.slice(1).split(/\s+/);
      const def = INSTRUMENTS[lib ?? ''];
      if (!alias || !def) return fail(line, `Unknown instrument "${lib ?? ''}". Known: ${Object.keys(INSTRUMENTS).join(', ')}.`);
      if (score.instruments.some(i => i.alias === alias)) return fail(line, `Alias @${alias} is already defined.`);
      score.instruments.push({...def, alias});
      return;
    }

    const parts = tokens(text);
    if (parts[0] === '§' || parts[0].startsWith('§')) {
      const head = parts[0] === '§' ? parts.slice(1) : [parts[0].slice(1), ...parts.slice(1)];
      const duration = Number(head[0]);
      if (!(duration > 0)) return fail(line, 'A system starts with § and its length in seconds, e.g. § 60.');
      system = {duration, marks: [], sync: [], below: [], items: [], line};
      for (const t of head.slice(1)) {
        if (isQuoted(t)) system.note = unquote(t);
        else if (/^=\d+(\.\d+)?$/.test(t)) system.tempo = Number(t.slice(1));
        else if (/^n\S+$/.test(t)) system.label = t.slice(1);
        else fail(line, `Unexpected "${t}" in the system line.`);
      }
      score.systems.push(system);
      return;
    }
    if (!system) return fail(line, 'Write a system line (§ seconds) before its content.');

    const times = (list: string[]) => list.map(Number).filter(n => Number.isFinite(n));
    if (parts[0] === 'mark') { system.marks.push(...times(parts.slice(1))); return; }
    if (parts[0] === '|') { system.sync.push(...times(parts.slice(1))); return; }
    if (parts[0] === 'below') {
      const t = Number(parts[1]), words = parts.slice(2).filter(isQuoted).map(unquote);
      if (!Number.isFinite(t) || !words.length) return fail(line, 'below takes a time and "text".');
      system.below.push({t, text: words.join(' '), line});
      return;
    }

    // Lane line: [alias.]lane[,lane…] item ; item ; …
    const target = parts[0];
    const [aliasPart, lanePart] = target.includes('.') ? target.split('.') : [undefined, target];
    const instrument = aliasPart ? score.instruments.find(i => i.alias === aliasPart) : score.instruments.length === 1 ? score.instruments[0] : undefined;
    if (!instrument) return fail(line, aliasPart ? `Unknown alias "${aliasPart}".` : 'Name the instrument (alias.lane) when more than one is defined.');
    const lanes = lanePart.split(',');
    for (const lane of lanes) if (!instrument.lanes.some(l => l.id === lane)) return fail(line, `${instrument.lib} has no lane "${lane}". Lanes: ${instrument.lanes.map(l => l.id).join(' ')}.`);

    const body = text.slice(text.indexOf(target) + target.length);
    for (const chunk of body.split(';')) {
      const words = tokens(chunk);
      if (!words.length) continue;
      const item = parseItem(words, line, fail);
      if (item) for (const lane of lanes) system.items.push({...item, instrument: instrument.alias, lane});
    }
  });
  return score;
}

function parseItem(words: string[], line: number, fail: (line: number, message: string) => void): Omit<Item, 'instrument' | 'lane'> | undefined {
  const time = words[0].match(TIME);
  if (!time) { fail(line, `An item starts with a time or span, e.g. 12 or 12-20, not "${words[0]}".`); return; }
  const shape = words[1] as Shape;
  if (!SHAPES.has(shape)) { fail(line, `Unknown shape "${words[1] ?? ''}". Shapes: ${[...SHAPES].join(' ')}.`); return; }
  const item: Omit<Item, 'instrument' | 'lane'> = {shape, t0: Number(time[1]), line};
  if (time[2] !== undefined) item.t1 = Number(time[2]);
  if (item.t1 !== undefined && item.t1 < item.t0) { fail(line, 'A span ends after it starts.'); return; }
  for (const w of words.slice(2)) {
    if (isQuoted(w)) item.text = unquote(w);
    else if (/^\d+(\.\d+)?:\d*(\.\d+)?$/.test(w)) { const [t, v] = w.split(':').map(Number); (item.points ??= []).push([t, v]); }
    else if (w.startsWith('#')) item.color = COLORS[w.slice(1)] ?? w;
    else if (DYNAMICS.test(w)) item.dyn = w;
    else if (PITCH.test(w)) item.pitch = w;
    else if (w === '^') item.accent = true;
    else if (w === '8va') item.ottava = 8;
    else if (w === '<>' || w === '<o>' || w === 'o') item.head = ({'<>': 'diamond', '<o>': 'diamondWhite', o: 'white'} as Record<string, Head>)[w];
    else { fail(line, `Unexpected "${w}" in a ${shape}.`); return; }
  }
  if (shape === 'curve' && (item.points?.length ?? 0) < 2) { fail(line, 'A curve needs at least two t:v points.'); return; }
  if (shape === 'note' && !item.pitch) { fail(line, 'A note needs a pitch, e.g. Bb2.'); return; }
  return item;
}
