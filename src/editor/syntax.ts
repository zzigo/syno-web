import {CONTROL_FUNCTION_NAMES} from '../core/control-functions';
import {visualControlRanges} from '../visuals/control-ranges';
import {SIGNAL_FUNCTION_NAMES} from '../core/signal-functions';
import {hydraSceneRanges} from '../core/hydra-scenes';
import {chordRanges,chordTokens,parseChord,isMusicalSharp} from '../core/chords';
import {worldRanges} from '../packages/world/ranges';
import {visualRanges} from '../visuals/visual-ranges';
import {hydraRanges} from '../core/hydra';
import {scoBlocks, scoSpans} from '../packages/sco-block';
import {quiltRanges} from '../core/quilt';
import {lyricRanges,scanLyricLiteral,AGENT_DIRECTIVE_HEAD_RE} from '../core/lyrics';
import {numberRoles} from '../core/number-roles';
import {STANDARD_DRUMS,extractLocalCellModifiers,isCellDurationListBody} from '../core/parser';
import {instrumentHead,SAMPLE_INSTRUMENT_HEADS,SAMPLE_ARTICULATION_TOKENS,SAMPLE_VOWEL_TOKENS} from '../core/internal-samples';
import type {Range} from '@codemirror/state';
import {EditorView,Decoration,ViewPlugin,type DecorationSet} from '@codemirror/view';

export interface SyntaxSpan {
  from: number;
  to: number;
  cls: string;
}

const SAMPLE_INSTRUMENT_HEADS_SORTED=[...SAMPLE_INSTRUMENT_HEADS].sort((a,b)=>b.length-a.length);
const SAMPLE_INSTRUMENT_HEAD_PATTERN=SAMPLE_INSTRUMENT_HEADS_SORTED.join('|');
const SAMPLE_INSTRUMENT_HEAD_TOKEN=SAMPLE_INSTRUMENT_HEAD_PATTERN
  ? `(?<![A-Za-z0-9_/@:.])(?:${SAMPLE_INSTRUMENT_HEAD_PATTERN})(?:(?![A-Za-z_])|(?=_(?![A-Za-z_]))|(?=(?:[vpfdrhiexwom](?![A-Za-z_])|f[hb](?![A-Za-z_])|d[nb](?![A-Za-z_]))))`
  : '';
const SAMPLE_ARTICULATION_PATTERN=[...SAMPLE_ARTICULATION_TOKENS,...(SAMPLE_VOWEL_TOKENS.size?['?']:[])].sort((a,b)=>b.length-a.length).map(escapeRegExp).join('|');
const MIDI_FIELD_TOKEN='m\\d{1,2}(?:\\.(?:cc\\d{1,3}|[nNvVgcbBAp])|(?:[nvg]))!?';
const MIDI_FIELD_FULL=new RegExp(`^${MIDI_FIELD_TOKEN}$`);
const SAMPLE_ARTICULATION_RE=new RegExp(`\\.(?:${SAMPLE_ARTICULATION_PATTERN})`);
const SAMPLE_ARTICULATION_TOKEN=SAMPLE_ARTICULATION_RE.source;
const SAMPLE_ARTICULATION_FULL=new RegExp(`^\\.(?:${SAMPLE_ARTICULATION_PATTERN})$`);
const SAMPLE_ARTICULATION_GLOBAL=new RegExp(`\\.(?:${SAMPLE_ARTICULATION_PATTERN})`,'g');

function maskBracketComments(body: string): string {
  let out = '';
  for (let j = 0; j < body.length; j++) {
    if (body[j] === '#' && !(j >= 1 && /[a-gA-G.]/.test(body[j - 1]))) {
      const nl = body.indexOf('\n', j);
      const end = nl < 0 ? body.length : nl;
      out += ' '.repeat(end - j);
      j = end - 1;
      continue;
    }
    out += body[j];
  }
  return out;
}

/** Amber family for a per-cell arp: the operator, its interval values and its
 *  subfunctions (loop, unit, count, random) each keep a distinct shade. */
function cellArpSpans(from: number, text: string): SyntaxSpan[] {
  const spans: SyntaxSpan[] = [];
  if (!/^'arp/i.test(text)) return spans;
  const push = (a: number, b: number, cls: string) => { if (b > a) spans.push({ from: from + a, to: from + b, cls }); };
  push(0, 4, 'syno-arp');
  let i = 4;
  if (text[i] === 'l') { push(i, i + 1, 'syno-arp-mode'); i++; }
  if (text[i] === '[') {
    push(i, i + 1, 'syno-punctuation'); i++;
    while (i < text.length && text[i] !== ']') {
      if (/[0-9-]/.test(text[i])) {
        const start = i; if (text[i] === '-') i++;
        while (i < text.length && /[0-9]/.test(text[i])) i++;
        push(start, i, 'syno-arp-number');
      } else i++;
    }
    if (text[i] === ']') { push(i, i + 1, 'syno-punctuation'); i++; }
  } else {
    const start = i; if (text[i] === '-') i++;
    while (i < text.length && /[0-9]/.test(text[i])) i++;
    push(start, i, 'syno-arp-number');
  }
  if (text[i] === 'l') { push(i, i + 1, 'syno-arp-mode'); i++; }
  if (text[i] === "'") {
    const start = i; i++;
    if (text[i] === '/') { i++; while (i < text.length && /[0-9]/.test(text[i])) i++; }
    else if (text[i] === 'n' || text[i] === 'b') { i++; while (i < text.length && /[0-9.]/.test(text[i])) i++; }
    else { while (i < text.length && /[0-9.]/.test(text[i])) i++; }
    push(start, i, 'syno-arp-unit');
  }
  if (text[i] === ')') { const start = i; i++; while (i < text.length && /[0-9]/.test(text[i])) i++; push(start, i, 'syno-arp-count'); }
  if (text[i] === '?') { push(i, i + 1, 'syno-arp-random'); i++; }
  return spans;
}

/** Talea: `'` switches back to seconds; `n` alone starts figure mode. */
function taleaBodySpans(from: number, body: string): SyntaxSpan[] {
  const spans: SyntaxSpan[] = [];
  let figure = false;
  for (let i = 0; i < body.length;) {
    const ch = body[i];
    if (/[\s,]/.test(ch)) { i++; continue; }
    if (ch === "'") {
      spans.push({ from: from + i, to: from + i + 1, cls: 'syno-talea' });
      figure = false;
      i++;
      continue;
    }
    if (ch === 'n' && !/[0-9.]/.test(body[i + 1] ?? '')) {
      spans.push({ from: from + i, to: from + i + 1, cls: 'syno-talea-unit' });
      figure = true;
      i++;
      continue;
    }
    if (ch === ')') {
      spans.push({ from: from + i, to: from + i + 1, cls: 'syno-talea' });
      let j = i + 1;
      while (j < body.length && /[0-9]/.test(body[j])) j++;
      if (j > i + 1) spans.push({ from: from + i + 1, to: from + j, cls: 'syno-talea-number' });
      i = j;
      continue;
    }
    const m = body.slice(i).match(/^(?:([nb]))?((?:\d+(?:\.\d+)?|\.\d+)(?:\/(?:\d+(?:\.\d+)?|\.\d+))?(?:\.*)?(?:\*(?:(?:\d+(?:\.\d+)?|\.\d+)(?:\+(?:\d+(?:\.\d+)?|\.\d+))*))?)/);
    if (!m) { i++; continue; }
    if (m[1]) {
      spans.push({ from: from + i, to: from + i + 1, cls: 'syno-talea-unit' });
      if (m[2].length) spans.push({ from: from + i + 1, to: from + i + 1 + m[2].length, cls: 'syno-talea-number' });
    } else {
      spans.push({ from: from + i, to: from + i + m[2].length, cls: figure ? 'syno-talea-number' : 'syno-talea-time' });
    }
    i += m[0].length;
  }
  return spans;
}

/** A per-note duration suffix such as `'n8` in a sample-instrument list. */
function durationSuffixSpans(from: number, suffix: string): SyntaxSpan[] {
  const spans: SyntaxSpan[] = [{ from, to: from + 1, cls: 'syno-talea' }];
  let i = 1;
  if (suffix[i] === 'n' || suffix[i] === 'b') {
    spans.push({ from: from + i, to: from + i + 1, cls: 'syno-talea-unit' });
    i++;
  }
  if (i < suffix.length) spans.push({ from: from + i, to: from + suffix.length, cls: 'syno-talea-number' });
  return spans;
}

const TIME_AMOUNT = /^(?:\d+(?:\.\d*)?|\.\d+)/;

/** End index of a written time expression starting at `start`, mirroring the
 *  parser's `time()`: n/b figures, ratios, trailing dots, `*`/`+` meter groups
 *  and `>` / `<` time paths. Returns `undefined` when no written time follows. */
function writtenTimeEnd(source: string, start: number, allowPath = true): number | undefined {
  let i = start;
  let hasUnit = false;
  if (source[i] === 'n' || source[i] === 'b') { hasUnit = true; i++; }
  const amount = source.slice(i).match(TIME_AMOUNT);
  if (!amount) return undefined;
  i += amount[0].length;
  if (source[i] === '/') {
    const denominator = source.slice(i + 1).match(TIME_AMOUNT);
    if (!denominator) return undefined;
    i += 1 + denominator[0].length;
  }
  if (hasUnit) while (source[i] === '.') i++;
  if (source[i] === '*') {
    let j = i + 1;
    const first = source.slice(j).match(TIME_AMOUNT);
    if (!first) return undefined;
    j += first[0].length;
    while (source[j] === '+') {
      const next = source.slice(j + 1).match(TIME_AMOUNT);
      if (!next) return undefined;
      j += 1 + next[0].length;
    }
    i = j;
  }
  if (allowPath) {
    while (source[i] === '>' || source[i] === '<' || source[i] === '^') {
      const segment = writtenTimeEnd(source, i + 1, false);
      if (segment === undefined) break;
      i = segment;
    }
  }
  return i;
}

/** Index of the `]` that balances `source[open] === '['`, or undefined. */
function matchingBracketEnd(source: string, open: number): number | undefined {
  if (source[open] !== '[') return undefined;
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    const ch = source[i];
    if (ch === '[') depth++;
    else if (ch === ']' && --depth === 0) return i;
  }
  return undefined;
}

/** Colour every non-whitespace character of a duration body with the talea hues,
 *  falling back to `syno-talea` for operators and separators the body lexer skips. */
function durationBodySpans(source: string, start: number, end: number): SyntaxSpan[] {
  const body = source.slice(start, end);
  const sorted = taleaBodySpans(start, body).sort((a, b) => a.from - b.from || a.to - b.to);
  const out: SyntaxSpan[] = [];
  let cursor = start;
  const fill = (from: number, to: number) => {
    for (const m of source.slice(from, to).matchAll(/\S+/g)) {
      out.push({ from: from + m.index!, to: from + m.index! + m[0].length, cls: 'syno-talea' });
    }
  };
  for (const span of sorted) {
    if (span.from > cursor) fill(cursor, span.from);
    out.push(span);
    cursor = Math.max(cursor, span.to);
  }
  if (cursor < end) fill(cursor, end);
  return out;
}

interface DurationRange { from: number; to: number; kind: 'time' | 'list'; marker: "'" | ':' | ';' | null; }

function durationRangeSpans(source: string, range: DurationRange): SyntaxSpan[] {
  const out: SyntaxSpan[] = [];
  if (range.kind === 'list') {
    out.push({ from: range.from, to: range.from + 1, cls: 'syno-talea' });
    out.push({ from: range.from + 1, to: range.from + 2, cls: 'syno-talea' });
    out.push(...durationBodySpans(source, range.from + 2, range.to - 1));
    out.push({ from: range.to - 1, to: range.to, cls: 'syno-talea' });
    return out;
  }
  if (range.marker) out.push({ from: range.from, to: range.from + 1, cls: 'syno-talea' });
  out.push(...durationBodySpans(source, range.marker ? range.from + 1 : range.from, range.to));
  return out;
}

/** Section labels `;<name>` must stay prose, not duration highlights. */
function sectionLabelRanges(source: string): { from: number; to: number }[] {
  return [...source.matchAll(/;\s*<[^>]*>/g)].map(m => ({ from: m.index!, to: m.index! + m[0].length }));
}

/** A colon opens per-cell durations only after a sequence bracket or an `'arp…` operator. */
function colonDurationContext(source: string, at: number): boolean {
  if (at > 0 && source[at - 1] === ']') return true;
  return /'arp[^\s:]*$/.test(source.slice(Math.max(0, at - 120), at));
}

function durationRanges(source: string, blocked: { from: number; to: number }[]): DurationRange[] {
  const ranges: DurationRange[] = [];
  const blockedAt = (at: number) => blocked.some(r => at >= r.from && at < r.to);
  const controlNames = new Set([...source.matchAll(/(?:^|[\s;])([a-z_][A-Za-z_0-9]*)\s*=\s*\[=/g)].map(m => m[1]));
  for (const m of source.matchAll(/[':;]/g)) {
    const at = m.index!;
    if (blockedAt(at) || inCommentAt(source, at)) continue;
    const ch = source[at];
    if (ch === "'") {
      const end = writtenTimeEnd(source, at + 1);
      if (end !== undefined) ranges.push({ from: at, to: end, kind: 'time', marker: "'" });
    } else if (ch === ':') {
      if (!colonDurationContext(source, at)) continue;
      if (source[at + 1] === '[') {
        const close = matchingBracketEnd(source, at + 1);
        if (close !== undefined && isCellDurationListBody(source.slice(at + 2, close))) {
          ranges.push({ from: at, to: close + 1, kind: 'list', marker: ':' });
        }
      } else {
        const end = writtenTimeEnd(source, at + 1);
        if (end !== undefined) ranges.push({ from: at, to: end, kind: 'time', marker: ':' });
      }
    } else {
      const end = writtenTimeEnd(source, at + 1);
      if (end !== undefined) ranges.push({ from: at, to: end, kind: 'time', marker: ';' });
    }
  }
  // Compact modulor without the second apostrophe: `'[…]n4`, only after a rhythm operator.
  for (const m of source.matchAll(/'\[/g)) {
    const open = m.index! + 1;
    if (blockedAt(m.index!) || inCommentAt(source, m.index!)) continue;
    const close = matchingBracketEnd(source, open);
    if (close === undefined) continue;
    const body = source.slice(open + 1, close);
    if (body.startsWith('=')) continue;
    const name = body.trim();
    if (/^[a-z_][A-Za-z_0-9]*$/.test(name) && controlNames.has(name)) continue;
    if (!/^[nb](?:\d|\.\d)/.test(source.slice(close + 1))) continue;
    const end = writtenTimeEnd(source, close + 1);
    if (end !== undefined) ranges.push({ from: close + 1, to: end, kind: 'time', marker: null });
  }
  ranges.sort((a, b) => a.from - b.from || b.to - a.to);
  const merged: DurationRange[] = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (!last || r.from >= last.to) { merged.push(r); continue; }
    if (r.to <= last.to) continue;
  }
  return merged;
}

/** True when `at` lies inside a sample scrub list: the nearest open [ follows name:index. */
function inScrubList(source: string, at: number): boolean {
  let depth = 0;
  for (let i = at - 1; i >= 0; i--) {
    const ch = source[i];
    if (ch === '\n') return false;
    if (ch === ']') depth++;
    else if (ch === '[') {
      if (depth === 0) return /[A-Za-z0-9_.-]+:\d+$/.test(source.slice(Math.max(0, i - 64), i));
      depth--;
    }
  }
  return false;
}

/** Scrub lists (name:index[...]) get their own lexer: positions, holds, ~ stretch with p/w,
 * : speed with > / ^ glides, and seeded ?[...] brackets for any of those parts. */
function scrubRegions(source: string): { from: number; to: number }[] {
  const regions: { from: number; to: number }[] = [];
  for (const m of source.matchAll(/[A-Za-z0-9_.-]+:\d+\[/g)) {
    const open = m.index! + m[0].length - 1;
    let depth = 0;
    for (let i = open; i < source.length; i++) {
      if (source[i] === '\n') break;
      if (source[i] === '[') depth++;
      else if (source[i] === ']' && --depth === 0) { regions.push({ from: open + 1, to: i }); break; }
    }
  }
  return regions;
}
function scrubSpans(source: string, from: number, to: number): SyntaxSpan[] {
  const spans: SyntaxSpan[] = [];
  const text = source.slice(from, to);
  for (const m of text.matchAll(/(~)([pw])(?=[\d.?])|('[nb]?)|(-?(?:\d+(?:\.\d*)?|\.\d+))|([?])|([~:>^()\[\],])/g)) {
    const at = from + m.index!;
    const cls = m[2] ? 'syno-process' : m[3] ? 'syno-modifier' : m[4] ? 'syno-number' : m[5] ? 'syno-modifier' : 'syno-punctuation';
    if (m[1]) { spans.push({ from: at, to: at + 1, cls: 'syno-punctuation' }); spans.push({ from: at + 1, to: at + 2, cls }); continue; }
    spans.push({ from: at, to: at + m[0].length, cls });
  }
  return spans;
}
export function sequenceTokens(source: string): SyntaxSpan[] {
  const regions = scrubRegions(source);
  const base = sequenceTokensRaw(source);
  if (!regions.length) return base;
  const inside = (span: SyntaxSpan) => regions.some(r => span.from >= r.from && span.to <= r.to);
  return [...base.filter(span => !inside(span)), ...regions.flatMap(r => scrubSpans(source, r.from, r.to))].sort((a, b) => a.from - b.from);
}
const formulaBuiltins=new Set(SIGNAL_FUNCTION_NAMES);
function sequenceTokensRaw(source: string): SyntaxSpan[] {
  const spans: SyntaxSpan[] = [];
  const hydras = [...hydraRanges(source),...quiltRanges(source),...worldRanges(source),...visualRanges(source)];
  const userNames=new Set([...source.matchAll(/(?:^|[\s;])([a-z_][A-Za-z_0-9]*)[ \t]*=/g)].map(m=>m[1]));
  const controlNames=new Set([...source.matchAll(/(?:^|[\s;])([a-z_][A-Za-z_0-9]*)\s*=\s*\[=/g)].map(m=>m[1]));
  let depth = 0, start = -1;
  const processBracket = (bStart: number, bEnd: number, hasClosingBracket: boolean) => {
    const isMorph = /\$(?:x|y|z|depth|len|heading|path|order|rand)$/.test(source.slice(0, bStart));
    const isRhythm = bStart > 0 && source[bStart - 1] === '\'';
    const beforeBracket = source.slice(0, bStart);
    const condHead = beforeBracket.match(/\?((?:\d+(?:\.\d*)?|\.\d+)?)$/);
    const rawBody = source.slice(bStart + 1, bEnd);
    const body = maskBracketComments(rawBody);
    const isControl=rawBody.startsWith('=')||controlNames.has(rawBody.trim())||!!condHead&&(source[bEnd+1]==='['||beforeBracket.endsWith('~?'));
    if(isControl){
      spans.push({from:bStart,to:bStart+1,cls:'syno-punctuation'});
      for(const m of rawBody.matchAll(/\$[a-z][A-Za-z_0-9]*|[a-z_][A-Za-z_0-9]*|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[^\s]/g)){
        const from=bStart+1+m.index!,token=m[0];
        const builtin=formulaBuiltins.has(token)&&!userNames.has(token)&&/^\s*\(/.test(rawBody.slice(m.index!+token.length));
        const cls=token[0]==='$'?'syno-hydra-signal':builtin?'syno-builtin':/^[+*/^|\-]$/.test(token)?'syno-math-operator':token==='pi'||token==='tau'?'syno-number':/^[a-z_]/.test(token)?'syno-name':/^[\d.]/.test(token)?'syno-number':'syno-punctuation';
        spans.push({from,to:from+token.length,cls});
      }
      if(hasClosingBracket)spans.push({from:bEnd,to:bEnd+1,cls:'syno-punctuation'});
      return;
    }

    // A duration list after `:` is a talea: its numbers are figures or seconds,
    // never note names or a note clef. `n` alone opens figure mode, and `'`
    // returns to seconds. This check runs before the generic note/degree clef.
    if (bStart > 0 && source[bStart - 1] === ':' && isCellDurationListBody(body)) {
      spans.push({ from: bStart - 1, to: bStart, cls: 'syno-talea' });
      spans.push({ from: bStart, to: bStart + 1, cls: 'syno-talea' });
      spans.push(...taleaBodySpans(bStart + 1, body));
      if (hasClosingBracket) spans.push({ from: bEnd, to: bEnd + 1, cls: 'syno-talea' });
      return;
    }

    const isCondMod = !!condHead && (
      condHead[1].length > 0 ||
      (!(/(?:^|[\s(=])(?:\d+(?:\.\d*)?)?\?$/).test(beforeBracket) &&
        !/^\s*(?:[-+]?(?:\d|\.\d)|:)/.test(body) &&
        /^\s*[~.X'o:ivpfdrehwstaqk]/.test(body))
    );
    if (isMorph) {
      for (const m of body.matchAll(/-?(?:\d+(?:\.\d*)?|\.\d+)|:/g)) {
        const tokenAt = bStart + 1 + m.index!;
        spans.push({ from: tokenAt, to: tokenAt + m[0].length, cls: m[0] === ':' ? 'syno-punctuation' : 'syno-number' });
      }
      return;
    }
    if (isCondMod && condHead) {
      const qAt = bStart - condHead[0].length;
      spans.push({ from: qAt, to: qAt + 1, cls: 'syno-clef' });
      if (condHead[1].length > 0) {
        spans.push({ from: qAt + 1, to: bStart, cls: 'syno-number' });
      }
      spans.push({ from: bStart, to: bStart + 1, cls: 'syno-clef' });
      const arpAt = body.indexOf("'");
      if (arpAt >= 0 && /^'arp/i.test(body.slice(arpAt).trimStart())) {
        const start = bStart + 1 + arpAt;
        const text = rawBody.slice(arpAt);
        const hasClose = text.endsWith("'");
        const arpText = hasClose ? text.slice(0, -1) : text;
        spans.push(...cellArpSpans(start, arpText));
        if (hasClose) spans.push({ from: start + arpText.length, to: start + arpText.length + 1, cls: 'syno-punctuation' });
        return;
      }
      for (const m of body.matchAll(/(f\[[aeiou\s,]+\]|fh|fb)|((?<=o)[a-gA-G][#b]?-?\d+(?:\.\d+)?)|(-?(?:\d+(?:\.\d*)?|\.\d+))|([vX])|(~)|(\.(?!\d))|([opfdrihwe'])|([staqk])|([:*/+><,\[\]-])/g)) {
        const tok = m[0];
        const at = bStart + 1 + m.index!;
        if (m[1]) {
          if (tok.startsWith('f[')) {
            spans.push({ from: at, to: at + 1, cls: 'syno-modifier' });
            spans.push({ from: at + 1, to: at + tok.length, cls: 'syno-pitch' });
          } else {
            spans.push({ from: at, to: at + tok.length, cls: 'syno-modifier' });
          }
        } else if (m[2]) {
          spans.push({ from: at, to: at + tok.length, cls: 'syno-note' });
        } else if (m[3]) {
          spans.push({ from: at, to: at + tok.length, cls: 'syno-number' });
        } else if (m[4]) {
          spans.push({ from: at, to: at + tok.length, cls: 'syno-intensity' });
        } else if (m[5] || m[6]) {
          spans.push({ from: at, to: at + tok.length, cls: 'syno-timeshift' });
        } else if (m[7]) {
          spans.push({ from: at, to: at + tok.length, cls: 'syno-modifier' });
        } else if (m[8]) {
          spans.push({ from: at, to: at + tok.length, cls: 'syno-atom' });
        } else {
          spans.push({ from: at, to: at + tok.length, cls: 'syno-punctuation' });
        }
      }
      if (hasClosingBracket) spans.push({ from: bEnd, to: bEnd + 1, cls: 'syno-clef' });
      return;
    }
    if (isRhythm) {
      for (const m of body.matchAll(/(pad|block|alberti|strum|up|down|rev(?:erse)?|pal(?:indrome)?)|([xX]\.|[xX]_|\?\d?|[xX10._~-])|(\d+(?:\.\d*)?|\.\d+)|(['()\[\]])/gi)) {
        const token = m[0];
        const tokenAt = bStart + 1 + m.index!;
        if (m[1]) {
          spans.push({ from: tokenAt, to: tokenAt + token.length, cls: 'syno-modifier' });
        } else if (m[2]) {
          if (token === 'x.' || token === 'X.') {
            spans.push({ from: tokenAt, to: tokenAt + 1, cls: token[0] === 'X' ? 'syno-intensity' : 'syno-atom' });
            spans.push({ from: tokenAt + 1, to: tokenAt + 2, cls: 'syno-timeshift' });
          } else if (token === 'x_' || token === 'X_') {
            spans.push({ from: tokenAt, to: tokenAt + 1, cls: token[0] === 'X' ? 'syno-intensity' : 'syno-atom' });
            spans.push({ from: tokenAt + 1, to: tokenAt + 2, cls: 'syno-modifier' });
          } else if (token[0] === '?') {
            spans.push({ from: tokenAt, to: tokenAt + 1, cls: 'syno-clef' });
            if (token.length > 1) {
              spans.push({ from: tokenAt + 1, to: tokenAt + token.length, cls: 'syno-number' });
            }
          } else if (token === 'X') {
            spans.push({ from: tokenAt, to: tokenAt + 1, cls: 'syno-intensity' });
          } else if (token === 'x' || token === '1') {
            spans.push({ from: tokenAt, to: tokenAt + 1, cls: 'syno-atom' });
          } else if (token === '.' || token === '0' || token === '~') {
            spans.push({ from: tokenAt, to: tokenAt + 1, cls: 'syno-punctuation' });
          } else if (token === '_' || token === '-') {
            spans.push({ from: tokenAt, to: tokenAt + 1, cls: 'syno-modifier' });
          }
        } else if (m[3]) {
          spans.push({ from: tokenAt, to: tokenAt + token.length, cls: 'syno-number' });
        } else if (m[4]) {
          spans.push({ from: tokenAt, to: tokenAt + token.length, cls: token === '\'' ? 'syno-modifier' : 'syno-punctuation' });
        }
      }
      return;
    }
    let hasRepo = false;
    let clef: 'auto' | 'chord' | 'note' | 'midi' | 'degree' = 'auto';
    let tokenIdx = 0;
    for (const m of body.matchAll(/(?:[^\s,\[\]()|]|\)\d+)+/g)) {
      const raw = m[0];
      const tokenAt = bStart + 1 + m.index!;
      const afterBody = body.slice(m.index! + raw.length);
      const currentIdx = tokenIdx++;
      const arpSplit = raw.search(/'arp/i);
      if (arpSplit === 0) {
        const quoted = raw.endsWith("'");
        const text = quoted ? raw.slice(0, -1) : raw;
        spans.push(...cellArpSpans(tokenAt, text));
        if (quoted) spans.push({ from: tokenAt + text.length, to: tokenAt + raw.length, cls: 'syno-punctuation' });
        continue;
      }

      // Leading chord-list clef [c ...]
      if (currentIdx === 0 && raw === 'c' && /^\s+\S/.test(afterBody)) {
        spans.push({ from: tokenAt, to: tokenAt + 1, cls: 'syno-clef' });
        clef = 'chord';
        continue;
      }
      // Mid-sequence or leading MIDI clef [m 60 62]
      if (raw === 'm') {
        spans.push({ from: tokenAt, to: tokenAt + 1, cls: 'syno-clef' });
        clef = 'midi';
        continue;
      }
      // Switch back to chord clef [m 60 c dm]
      if (raw === 'c' && clef === 'midi' && /^\s+[^\s,\]]/.test(afterBody)) {
        spans.push({ from: tokenAt, to: tokenAt + 1, cls: 'syno-clef' });
        clef = 'chord';
        continue;
      }
      // Note clef [n c4 d4], LilyPond octave clef [n4 c d], or scale-degree clef [n 1 3 5] / [n1 3 5]
      if (/^n(-?\d+)?$/.test(raw)) {
        if (/^\s+(?:[\[(~]\s*)*[+-]*[a-gA-G](?![a-z_]*\/)/.test(afterBody)) {
          spans.push({ from: tokenAt, to: tokenAt + raw.length, cls: 'syno-clef' });
          clef = 'note';
          continue;
        }
        if (raw === 'n' && /^\s+(?:[\[(~]\s*)*[\d+-?*]/.test(afterBody)) {
          spans.push({ from: tokenAt, to: tokenAt + 1, cls: 'syno-clef' });
          clef = 'degree';
          continue;
        }
        if (currentIdx === 0 && /^n\d+$/.test(raw)) {
          spans.push({ from: tokenAt, to: tokenAt + 1, cls: 'syno-clef' });
          spans.push({ from: tokenAt + 1, to: tokenAt + raw.length, cls: 'syno-pitch' });
          clef = 'degree';
          continue;
        }
      }

      if (/^github:[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+$/.test(raw) || /^https?:\/\//.test(raw)) {
        hasRepo = true;
        spans.push({ from: tokenAt, to: tokenAt + raw.length, cls: 'syno-repo' });
        continue;
      }
      if (raw.startsWith('@')) {
        hasRepo = true;
        spans.push({ from: tokenAt, to: tokenAt + raw.length, cls: 'syno-name' });
        continue;
      }
      if (raw === '~') {
        spans.push({ from: tokenAt, to: tokenAt + 1, cls: 'syno-punctuation' });
        continue;
      }
      // Scrub step inside sample:index[...]: position, ~ stretch (optional p/w algorithm) or : speed, ' hold.
      if (inScrubList(source, tokenAt)) {
        const step = raw.match(/^(\d*\.?\d+)(?:(~)([pw])?(\d*\.?\d+))?(?:(:)(-?\d*\.?\d+)(?:([>^])(-?\d*\.?\d+))?)?(?:(')(\S+))?$/);
        if (step) {
          let at = tokenAt;
          const put = (text: string | undefined, cls: string) => { if (!text) return; spans.push({ from: at, to: at + text.length, cls }); at += text.length; };
          put(step[1], 'syno-number');
          put(step[2], 'syno-punctuation'); put(step[3], 'syno-process'); put(step[4], 'syno-number');
          put(step[5], 'syno-punctuation'); put(step[6], 'syno-number');
          put(step[7], 'syno-punctuation'); put(step[8], 'syno-number');
          put(step[9], 'syno-modifier'); put(step[10], 'syno-number');
          continue;
        }
      }
      const condArp = raw.match(/^(.+?)(\?\d*)$/);
      const condBase = condArp && /^\s*\[\s*'arp/i.test(afterBody) ? condArp[1] : undefined;
      const cellRaw = arpSplit > 0 ? raw.slice(0, arpSplit) : condBase ?? raw;
      let workingRaw = cellRaw;
      const repMatch = workingRaw.match(/\)(\d+)$/);
      if (repMatch) {
        workingRaw = workingRaw.slice(0, repMatch.index!);
      }
      const musicalWeightMatch = workingRaw.match(/'(?:[nb])(?:(?:\d+(?:\.\d+)?|\.\d+)(?:\/(?:\d+(?:\.\d+)?|\.\d+))?)(?:\.*)?(?:\*(?:(?:\d+(?:\.\d+)?|\.\d+)(?:\+(?:\d+(?:\.\d+)?|\.\d+))*))?$/);
      if (musicalWeightMatch) workingRaw = workingRaw.slice(0, musicalWeightMatch.index!);
      const weightMatch = workingRaw.match(/'(\d+(?:\.\d*)?|\.\d+)$/);
      if (weightMatch) {
        workingRaw = workingRaw.slice(0, weightMatch.index!);
      }

      // Check pure chord BEFORE stripping local modifiers (e.g. eb/f, g/f#, c.#9), then check chord + modifiers (e.g. db/f.d.3, cd.3)
      let pureChord = false;
      if (!hasRepo && !STANDARD_DRUMS.has(workingRaw.split(':')[0].toLowerCase()) && !workingRaw.includes(':')) {
        try { parseChord(workingRaw); pureChord = true; } catch {}
      }
      const extracted = pureChord
        ? { base: workingRaw, modsList: [] as ReturnType<typeof extractLocalCellModifiers>['modsList'] }
        : extractLocalCellModifiers(workingRaw);
      const { base, modsList } = extracted;

      // Distinguish owner/repo (yaxu/clean-breaks) from slash chords with or without local FX (db/f.d.3, g/f#, ab/g'3)
      if (!pureChord && workingRaw.includes('/')) {
        let baseIsChord = false;
        try { parseChord(base); baseIsChord = true; } catch {}
        if (!baseIsChord && clef !== 'chord' && /^[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+$/.test(workingRaw)) {
          hasRepo = true;
          spans.push({ from: tokenAt, to: tokenAt + raw.length, cls: 'syno-repo' });
          continue;
        }
      }
          const baseAt = tokenAt;
          const midiInline = base.match(/^m(-?\d+(?:\.\d+)?)$/);
          const noteInline = !STANDARD_DRUMS.has(base.toLowerCase()) ? base.match(/^n([+-]*[a-gA-G][#b]?(?:-?\d+(?:\.\d+)?)?)$/) : null;

          if (!hasRepo && clef !== 'chord' && /^(?:[xX][._]?|\.|_)$/.test(base)) {
            if (base === '.') {
              spans.push({ from: baseAt, to: baseAt + 1, cls: 'syno-punctuation' });
            } else if (base === '_') {
              spans.push({ from: baseAt, to: baseAt + 1, cls: 'syno-modifier' });
            } else {
              spans.push({ from: baseAt, to: baseAt + 1, cls: base[0] === 'X' ? 'syno-intensity' : 'syno-atom' });
              if (base.length === 2) {
                spans.push({ from: baseAt + 1, to: baseAt + 2, cls: base[1] === '.' ? 'syno-timeshift' : 'syno-modifier' });
              }
            }
          } else if (midiInline) {
            spans.push({ from: baseAt, to: baseAt + 1, cls: 'syno-clef' });
            spans.push({ from: baseAt + 1, to: baseAt + base.length, cls: 'syno-midi' });
            clef = 'midi';
          } else if (noteInline && (clef !== 'chord' || /\d|[#b]|[+-]/.test(noteInline[1]))) {
            spans.push({ from: baseAt, to: baseAt + 1, cls: 'syno-clef' });
            spans.push({ from: baseAt + 1, to: baseAt + base.length, cls: 'syno-note' });
            clef = 'note';
          } else {
            const sweepMatch = base.match(/^(.+?)([><])(.+)$/);
            if (sweepMatch) {
              const p1 = sweepMatch[1], arrow = sweepMatch[2], p2 = sweepMatch[3];
              const partCls = (part: string) => {
                if (clef === 'note') return 'syno-note';
                if (clef === 'midi') return 'syno-midi';
                if (clef === 'degree') return 'syno-pitch';
                try { parseChord(part); return 'syno-pitch'; } catch {}
                return 'syno-frequency';
              };
              spans.push({ from: baseAt, to: baseAt + p1.length, cls: partCls(p1) });
              spans.push({ from: baseAt + p1.length, to: baseAt + p1.length + arrow.length, cls: 'syno-punctuation' });
              spans.push({ from: baseAt + p1.length + arrow.length, to: baseAt + base.length, cls: partCls(p2) });
            } else if (clef === 'note') {
              if (!STANDARD_DRUMS.has(base.split(':')[0].toLowerCase()) && /^[+-]*[a-gA-G][#b]?(?:-?\d+(?:\.\d+)?)?$/.test(base)) {
                spans.push({ from: baseAt, to: baseAt + base.length, cls: 'syno-note' });
              } else {
                let isChord = false;
                try { parseChord(base); isChord = true; } catch {}
                if (isChord) {
                  spans.push({ from: baseAt, to: baseAt + base.length, cls: 'syno-pitch' });
                  clef = 'chord';
                } else {
                  spans.push({ from: baseAt, to: baseAt + base.length, cls: 'syno-atom' });
                }
              }
            } else if (clef === 'midi') {
              if (/^-?\d+(?:\.\d+)?$/.test(base)) {
                spans.push({ from: baseAt, to: baseAt + base.length, cls: 'syno-midi' });
              } else {
                let isChord = false;
                try { parseChord(base); isChord = true; } catch {}
                if (isChord) {
                  spans.push({ from: baseAt, to: baseAt + base.length, cls: 'syno-pitch' });
                  clef = 'chord';
                } else {
                  spans.push({ from: baseAt, to: baseAt + base.length, cls: 'syno-atom' });
                }
              }
            } else if (clef === 'degree') {
              spans.push({ from: baseAt, to: baseAt + base.length, cls: /^(?:[+]+|[-]+)?\d+$/.test(base) ? 'syno-pitch' : 'syno-atom' });
            } else {
              let isChord = false;
              if (!hasRepo && !STANDARD_DRUMS.has(base.split(':')[0].toLowerCase()) && !base.includes(':')) {
                try { parseChord(base); isChord = true; } catch {}
              }
              if (isChord) {
                spans.push({ from: baseAt, to: baseAt + base.length, cls: 'syno-pitch' });
              } else if (hasRepo || STANDARD_DRUMS.has(base.split(':')[0].toLowerCase()) || base.includes(':')) {
                spans.push({ from: baseAt, to: baseAt + base.length, cls: 'syno-atom' });
              } else if (/^n\d+$/.test(base)) {
                spans.push({ from: baseAt, to: baseAt + 1, cls: 'syno-clef' });
                spans.push({ from: baseAt + 1, to: baseAt + base.length, cls: 'syno-pitch' });
              } else if (/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(base)) {
                spans.push({ from: baseAt, to: baseAt + base.length, cls: 'syno-frequency' });
              } else {
                spans.push({ from: baseAt, to: baseAt + base.length, cls: 'syno-atom' });
              }
            }
          }
          for (const item of modsList) {
            if (item.dotOffset !== undefined) {
              spans.push({ from: tokenAt + item.dotOffset, to: tokenAt + item.dotOffset + 1, cls: 'syno-timeshift' });
            }
            const modFrom = tokenAt + item.offset;
            const valFrom = tokenAt + item.valOffset;
            const valEnd = tokenAt + item.endOffset;
            spans.push({ from: modFrom, to: valFrom, cls: item.mod === 'v' ? 'syno-intensity' : 'syno-modifier' });
            spans.push({ from: valFrom, to: valEnd, cls: 'syno-number' });
          }
          if (weightMatch) {
            const wAt = tokenAt + weightMatch.index!;
            spans.push({ from: wAt, to: wAt + 1, cls: 'syno-modifier' });
            spans.push({ from: wAt + 1, to: wAt + weightMatch[0].length, cls: 'syno-number' });
          }
          if (musicalWeightMatch) {
            spans.push(...durationSuffixSpans(tokenAt + musicalWeightMatch.index!, musicalWeightMatch[0]));
          }
          if (repMatch) {
            const rAt = tokenAt + repMatch.index!;
            spans.push({ from: rAt, to: rAt + 1, cls: 'syno-punctuation' });
            spans.push({ from: rAt + 1, to: rAt + repMatch[0].length, cls: 'syno-number' });
          }
          if (condBase !== undefined && condArp) {
            const qAt = tokenAt + condBase.length;
            const head = condArp[2];
            spans.push({ from: qAt, to: qAt + 1, cls: 'syno-clef' });
            if (head.length > 1) spans.push({ from: qAt + 1, to: qAt + head.length, cls: 'syno-number' });
          }
          if (arpSplit > 0) spans.push(...cellArpSpans(tokenAt + arpSplit, raw.slice(arpSplit)));
    }
    // Alternation bars; a number immediately after a bracket group stays a number.
    for (const m of body.matchAll(/\|/g)) {
      const at = bStart + 1 + m.index!;
      if (!spans.some((span) => span.from <= at && span.to > at)) spans.push({ from: at, to: at + 1, cls: 'syno-alternation' });
    }
    for (const m of body.matchAll(/\](\d+)/g)) {
      const at = bStart + 1 + m.index! + 1;
      const to = at + m[1].length;
      for (let i = spans.length - 1; i >= 0; i--) if (spans[i].from >= at && spans[i].to <= to) spans.splice(i, 1);
      spans.push({ from: at, to, cls: 'syno-number' });
    }
    // Interval lists after a cell arp keep the amber values instead of the
    // generic atom colour the nested bracket would otherwise receive.
    for (const m of body.matchAll(/'arp\s*(\[[^\]]*\])/gi)) {
      const bracketStart = bStart + 1 + m.index! + m[0].indexOf('[');
      const bracketEnd = bracketStart + m[1].length;
      for (let i = spans.length - 1; i >= 0; i--) if (spans[i].from >= bracketStart && spans[i].to <= bracketEnd) spans.splice(i, 1);
      spans.push({ from: bracketStart, to: bracketStart + 1, cls: 'syno-punctuation' });
      for (const n of m[1].matchAll(/-?\d+/g)) spans.push({ from: bracketStart + n.index!, to: bracketStart + n.index! + n[0].length, cls: 'syno-arp-number' });
      spans.push({ from: bracketEnd - 1, to: bracketEnd, cls: 'syno-punctuation' });
    }
  };

  for (let i = 0; i < source.length; i++) {
    const h = hydras.find(r => i >= r.from && i < r.to);
    if (h) {
      i = h.to - 1;
      continue;
    }
    if (source[i] === '#' && !isMusicalSharp(source, i, depth > 0)) {
      const end = source.indexOf('\n', i);
      if (end < 0) break;
      i = end;
      continue;
    }
    const literal = source.slice(i).match(/^(?:l_?|!t(?:itle)?)\[/)?.[0];
    if (literal) {
      const end = literal[0] === 'l' ? scanLyricLiteral(source, i + literal.length - 1).end : source.indexOf(']', i + literal.length);
      i = end < 0 ? source.length : end;
      continue;
    }
    const dirHead = source[i] === '&' ? source.slice(i).match(AGENT_DIRECTIVE_HEAD_RE)?.[0] : undefined;
    if (dirHead) {
      let d = 1, j = i + dirHead.length;
      while (j < source.length && d > 0) {
        if (source[j] === '[') d++;
        else if (source[j] === ']') d--;
        if (d > 0) j++;
      }
      i = d === 0 ? j : source.length;
      continue;
    }
    if (source[i] === '[') {
      if (depth === 0) start = i;
      depth++;
    } else if (source[i] === ']') {
      depth--;
      if (depth <= 0) {
        if (depth === 0 && start >= 0) processBracket(start, i, true);
        depth = 0;
        start = -1;
      }
    }
  }
  if (depth > 0 && start >= 0) {
    processBracket(start, source.length, false);
  }
  return spans;
}

export function unbracketedArticTokens(source: string): SyntaxSpan[] {
  const spans: SyntaxSpan[] = [];
  const regex = /'([a-zA-Z]+(?:\s*(?:\d+(?:\.\d*)?|\.\d+))?)/g;
  for (const m of source.matchAll(regex)) {
    const raw = m[1];
    const wordMatch = raw.match(/^(pad|block|alberti|strum(?:\s*(?:\d+(?:\.\d*)?|\.\d+))?|up|down|rev(?:erse)?|pal(?:indrome)?)(?![a-zA-Z])/i);
    if (wordMatch) {
      const fullWord = wordMatch[0];
      const wordFrom = m.index! + 1;
      if (fullWord.toLowerCase().startsWith('strum')) {
        const numPartMatch = fullWord.slice(5).match(/^(?:\s*(?:\d+(?:\.\d*)?|\.\d+))/);
        if (numPartMatch) {
          const numStr = numPartMatch[0];
          const numOffset = fullWord.length - numStr.length;
          spans.push({ from: wordFrom, to: wordFrom + 5, cls: 'syno-modifier' });
          spans.push({ from: wordFrom + numOffset, to: wordFrom + fullWord.length, cls: 'syno-number' });
        } else {
          spans.push({ from: wordFrom, to: wordFrom + fullWord.length, cls: 'syno-modifier' });
        }
      } else {
        spans.push({ from: wordFrom, to: wordFrom + fullWord.length, cls: 'syno-modifier' });
      }
    }
  }
  return spans;
}

export function sampleTokens(source: string): {from: number; to: number}[] {
  return sequenceTokens(source).filter(s => s.cls === 'syno-atom');
}

function inCommentAt(source: string, at: number): boolean {
  const start = source.lastIndexOf('\n', Math.max(0, at - 1)) + 1;
  for (let i = start; i < at; i++) {
    if (source[i] === '#' && !isMusicalSharp(source, i, false)) return true;
  }
  return false;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** sco[ … ] blocks: their own tokens, syNo spans only inside bracketed pitch/time fragments. */
export function syntaxSpans(source: string, fromOffset = 0, toOffset = source.length): SyntaxSpan[] {
  const spans = synoSpans(source, fromOffset, toOffset);
  if (!source.includes('sco[')) return spans;
  const blocks = scoBlocks(source), sco: SyntaxSpan[] = [], keep: {from: number; to: number}[] = [];
  for (const block of blocks) { const r = scoSpans(source, block); sco.push(...r.spans); keep.push(...r.fragments); }
  const inBlock = (s: SyntaxSpan) => blocks.some(b => s.from < b.to && s.to > b.from);
  const inFragment = (s: SyntaxSpan) => keep.some(f => s.from >= f.from && s.to <= f.to);
  const clipped = sco.filter(s => s.to > fromOffset && s.from < toOffset).map(s => ({...s, from: Math.max(s.from, fromOffset), to: Math.min(s.to, toOffset)}));
  return [...spans.filter(s => !inBlock(s) || inFragment(s)), ...clipped].sort((a, b) => a.from - b.from || a.to - b.to);
}

function synoSpans(source: string, fromOffset: number, toOffset: number): SyntaxSpan[] {
  const spans: SyntaxSpan[] = [];
  const worlds=worldRanges(source);
  const visuals=visualRanges(source);
  const inVisual=(range:{from:number;to:number})=>visuals.some(v=>range.from<v.to&&range.to>v.from);
  const literals = lyricRanges(source).filter(r=>!inVisual(r)), roles = numberRoles(source);
  const seqSpans = sequenceTokens(source);
  const articSpans = unbracketedArticTokens(source);
  // Named expressions: definitions (bare names, not the @ scalars) and every
  // call/reference site get the same colour, including calls with arguments.
  const expressionNames = [...new Set([...source.matchAll(/(?:^|[\s;])([a-z_][A-Za-z_]+)[ \t]*=/g)].map(m => m[1]))]
    .sort((a, b) => b.length - a.length);
  const expressionSpans: SyntaxSpan[] = [];
  for (const name of expressionNames) {
    const pattern = new RegExp(`(?<![A-Za-z_])${escapeRegExp(name)}(?=(?:h(?:\\d|\\[))|(?![A-Za-z_]))`, 'g');
    for (const match of source.matchAll(pattern)) {
      const at = match.index!;
      if (literals.some(range => at >= range.from && at < range.to)) continue;
      if (inCommentAt(source, at)) continue;
      expressionSpans.push({ from: at, to: at + name.length, cls: 'syno-name' });
    }
    // A tonal atom can be followed directly by the value name: afreqOut.
    const atomPattern = new RegExp(`(?<![A-Za-z0-9_])([staq])${escapeRegExp(name)}(?![A-Za-z_])`, 'g');
    for (const match of source.matchAll(atomPattern)) {
      const at = match.index!;
      if (literals.some(range => at >= range.from && at < range.to)) continue;
      if (inCommentAt(source, at)) continue;
      expressionSpans.push({ from: at, to: at + 1, cls: 'syno-atom' });
      expressionSpans.push({ from: at + 1, to: at + 1 + name.length, cls: 'syno-name' });
    }
  }
  const spatialSpans:SyntaxSpan[]=[];
  for(const world of worlds){
    // Inside x[] every identifier is a 3D-world command or the name of a
    // sound/asset/room: room0, sphere, player, hear, spk, place, link, asset,
    // sims, sound, clip, seed, evolve, L, x …
    for(const match of source.slice(world.from,world.to).matchAll(/#[^\n]*|[A-Za-z_][A-Za-z_0-9]*|[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[\[\],:<>+\-*/]/g)){
      const from=world.from+match.index!,to=from+match[0].length;
      const text=match[0];
      if(to>fromOffset&&from<toOffset)spatialSpans.push({from:Math.max(from,fromOffset),to:Math.min(to,toOffset),cls:text[0]==='#'?'syno-comment':text==='x'?'syno-message':/^[A-Za-z_]/.test(text)?'syno-name':/^[-+\d.]/.test(text)?'syno-size':'syno-punctuation'});
    }
  }
  const visualSpans:SyntaxSpan[]=[],visualMath=new Set(CONTROL_FUNCTION_NAMES),visualNames=new Set([...source.matchAll(/(?:^|[\s;])([a-z_][A-Za-z_0-9]*)[ \t]*=/g)].map(m=>m[1]));
  for(const visual of visuals){
    const controls=visualControlRanges(source,visual);
    for(const control of controls)for(const match of source.slice(control.from,control.to).matchAll(/\$[a-z][A-Za-z_0-9]*|[a-z_][A-Za-z_0-9]*|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[^\s]/g)){
      const from=control.from+match.index!,to=from+match[0].length,token=match[0];if(to<=fromOffset||from>=toOffset)continue;
      const builtin=visualMath.has(token)&&!visualNames.has(token)&&/^\s*\(/.test(source.slice(to,control.to));
      const cls=token[0]==='$'?'hydra-signal':builtin?'builtin':/^[+*/^|\-]$/.test(token)?'math-operator':token==='pi'||token==='tau'||/^[\d.]/.test(token)?'number':/^[a-z_]/.test(token)?'name':'punctuation';
      visualSpans.push({from:Math.max(from,fromOffset),to:Math.min(to,toOffset),cls:'syno-'+cls});
    }
    // Numbers are visual values, never audio frequencies or MIDI notes. The
    // palette identifies the domain; the token shade identifies its role.
    for(const match of source.slice(visual.from,visual.to).matchAll(/#[^\n]*|\$[A-Za-z_][A-Za-z_0-9]*|[a-z_][A-Za-z_]+[0-9]*|[A-Za-z]|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[^\s]/g)){
      const from=visual.from+match.index!,to=from+match[0].length,token=match[0];
      if(to<=fromOffset||from>=toOffset)continue;
      if(controls.some(c=>from>=c.from&&from<c.to))continue;
      const cls=from===visual.from?'message':token[0]==='#'?'comment':token[0]==='$'?'hydra-signal':token==='!'?'audio-send':token===':'?'phase-modulation':token==='q'&&source[from+1]==='['?'message':token==='p'&&/(?:^|[\s([;])(?:\d+(?:\.\d*)?|\.\d+)?[sn]!?[^\s()[\];]*$/.test(source.slice(visual.from+2,from))?'modifier':token==="'"?'timeshift':/^[\d.]/.test(token)?'number':/^[A-Z]$/.test(token)?'process':/^[staqnpb]$/.test(token)?'atom':token==='v'?'intensity':/^[a-z]$/.test(token)?'modifier':/^[a-z_]/.test(token)?'name':'punctuation';
      visualSpans.push({from:Math.max(from,fromOffset),to:Math.min(to,toOffset),cls:'syno-'+cls});
    }
  }
  const sceneSpans:SyntaxSpan[]=[];
  for(const scene of hydraSceneRanges(source))if(scene.duration)for(const match of source.slice(scene.bodyTo,scene.to).matchAll(/(?:\d+(?:\.\d*)?|\.\d+)|[A-Za-z_]+|[^\s]/g)){
    const from=scene.bodyTo+match.index!,to=from+match[0].length;if(to<=fromOffset||from>=toOffset)continue;
    sceneSpans.push({from:Math.max(from,fromOffset),to:Math.min(to,toOffset),cls:/^[\d.]/.test(match[0])||match[0]==="'"?'syno-timeshift':'syno-hydra'});
  }
  // j[220 607:0.5 1189:0.3:2],4 · jc[110 165],3 · j[n1 3 5]: resonator modes, freq:amp:ring.
  const resonatorRanges:{from:number;to:number}[]=[];
  for(const match of source.matchAll(/(?<![A-Za-z])(jc?)\[((?:[^\[\]\n]|\[[^\]\n]*\])*)\]/g)){
    const at=match.index!;if(inCommentAt(source,at))continue;
    resonatorRanges.push({from:at,to:at+match[0].length});
    expressionSpans.push({from:at,to:at+match[1].length,cls:'syno-modifier'});
    const body=match[2],start=at+match[1].length+1,degrees=/^\s*n(?=[\s\d?])/.test(body);
    let level=0,colons=0;
    for(const t of body.matchAll(/\?|\[|\]|:|n(?=[\s\d?])|\s+|[^\s:\[\]?]+/g)){
      const text=t[0],from=start+t.index!,to=from+text.length;
      if(/^\s+$/.test(text)){if(!level)colons=0;continue;}
      if(text==='?'){expressionSpans.push({from,to,cls:'syno-modifier'});continue;}
      if(text==='['){level++;expressionSpans.push({from,to,cls:'syno-punctuation'});continue;}
      if(text===']'){level--;expressionSpans.push({from,to,cls:'syno-punctuation'});continue;}
      if(text===':'){if(!level)colons++;expressionSpans.push({from,to,cls:'syno-punctuation'});continue;}
      if(text==='n'){expressionSpans.push({from,to,cls:'syno-clef'});continue;}
      expressionSpans.push({from,to,cls:colons>0&&!level?'syno-number':degrees?'syno-pitch':'syno-frequency'});
    }
  }
  // W345<!?(…)3/2~?3:s[1 2 3]%50: waveset genome head (N U D, flags) and its mutation tail.
  for(const match of source.matchAll(/(?<![A-Za-z0-9_])W([\d<!\-?]*)\(/g)){
    const at=match.index!;if(inCommentAt(source,at))continue;
    expressionSpans.push({from:at,to:at+1,cls:'syno-process'});
    [...match[1]].forEach((c,i)=>expressionSpans.push({from:at+1+i,to:at+2+i,cls:/\d/.test(c)?'syno-number':'syno-modifier'}));
    let level=0,close=-1;for(let k=at+match[0].length-1;k<source.length;k++){const c=source[k];if(c==='(')level++;else if(c===')'){level--;if(!level){close=k;break;}}else if(c==='\n')break;}
    if(close<0)continue;
    const tail=source.slice(close+1).match(/^(?:\d+|\/\d+|~\?\d*|:[staq](?![\d.?&])|\[[\d\s,]*\]|%\d+(?:\.\d*)?)*/)![0];let x=close+1;resonatorRanges.push({from:close+1,to:close+1+tail.length});
    for(const t of tail.matchAll(/\d+(?:\.\d*)?|\/|~\?|:|[staq]|\[|\]|%|[\s,]+/g)){const text=t[0],from=close+1+t.index!;
      const cls=/^[\s,]+$/.test(text)?'':/^\d/.test(text)?'syno-number':text==='~?'||text==='%'?'syno-modifier':/^[staq]$/.test(text)?'syno-atom':'syno-punctuation';
      if(cls)expressionSpans.push({from,to:from+text.length,cls});x=from+text.length;}
  }
  // [pc 4 5 7 …] · konzert<!+7: pitch-class rows (0–11, t e), row names and their forms.
  for(const match of source.matchAll(/\[(\s*)(pc\d?)(?=[\s\[\]])/g)){
    const at=match.index!;if(inCommentAt(source,at))continue;
    let level=0,close=-1;for(let k=at;k<source.length;k++){const c=source[k];if(c==='[')level++;else if(c===']'&&!--level){close=k;break;}}
    if(close<0)continue;
    resonatorRanges.push({from:at,to:close+1});
    const head=at+1+match[1].length;
    expressionSpans.push({from:at,to:at+1,cls:'syno-punctuation'},{from:head,to:head+match[2].length,cls:'syno-clef'},{from:close,to:close+1,cls:'syno-punctuation'});
    const body=source.slice(head+match[2].length,close),offset=head+match[2].length;
    for(const t of body.matchAll(/([+-]+)?([a-z_][A-Za-z_]+)(<!|!<|<|!)?([+-](?:\d{1,2}|[te]))?|([+-]+)?([0-9te]+)(?![A-Za-z_\d])|[?~\[\]]|'[\d.]+|\)\d+/g)){
      const from=offset+t.index!;let x=from;
      const push=(text:string|undefined,cls:string)=>{if(!text)return;expressionSpans.push({from:x,to:x+text.length,cls});x+=text.length;};
      if(t[2]){push(t[1],'syno-punctuation');push(t[2],/^[te]+$/i.test(t[2])?'syno-pitch':'syno-name');push(t[3],'syno-modifier');push(t[4],'syno-number');}
      else if(t[6]){push(t[5],'syno-punctuation');push(t[6],'syno-pitch');}
      else push(t[0],t[0]==='?'?'syno-clef':/^['\)]/.test(t[0])?'syno-number':'syno-punctuation');
    }
  }
  // M40(…) · M?40>200'8(…): cloud density in grains per second; 'o20: a gate counted in periods.
  for(const match of source.matchAll(/(?<![A-Za-z0-9_])M\??((?:\d+(?:\.\d*)?|\.\d+)(?:[>^](?:\d+(?:\.\d*)?|\.\d+))*)/g)){if(inCommentAt(source,match.index!))continue;let at=match.index!+match[0].length-match[1].length;for(const part of match[1].split(/([>^])/)){if(part)expressionSpans.push({from:at,to:at+part.length,cls:/[>^]/.test(part)?'syno-punctuation':'syno-number'});at+=part.length;}}
  for(const match of source.matchAll(/'o((?:\d+(?:\.\d*)?|\.\d+))/g)){const at=match.index!+2;if(!inCommentAt(source,at))expressionSpans.push({from:at,to:at+match[1].length,cls:'syno-number'});}
  // v:i1 · f5:i1,2 — an input after a control's colon is a source atom, not the FM index i.
  for(const match of source.matchAll(/[vpfdr][hb]?[-\d.>^']*:(i)(?=[1-8])/g)){const at=match.index!+match[0].length-1;if(!inCommentAt(source,at))expressionSpans.push({from:at,to:at+1,cls:'syno-atom'});}
  // Named Forms: `child = base[f6 r2]` — the bracket body is a suffix, so its
  // letters are modifiers and its values are numbers, not a sequence or a name.
  const formSpans: SyntaxSpan[] = [], formBodies: {from:number;to:number}[] = [];
  for (const m of source.matchAll(/(?:^|[\n;])[ \t]*[a-z_][A-Za-z_]+[ \t]*=[ \t]*[a-z_][A-Za-z_]+[ \t]*\[([^\]\n]*)\]/g)) {
    const open = m.index! + m[0].lastIndexOf('['), close = open + 1 + m[1].length;
    formBodies.push({from:open,to:close+1});
    formSpans.push({from:open,to:open+1,cls:'syno-punctuation'});
    for (const t of m[1].matchAll(/@[A-Za-z_][A-Za-z0-9_]*|'|[A-Za-z]|\d+(?:\.\d*)?|\.\d+|[><^%]|\s+/g)) {
      const text=t[0], from=open+1+t.index!;
      if (/^\s+$/.test(text)) continue;
      const cls = text[0] === '@' ? 'syno-variable' : text === 'v' ? 'syno-intensity' : /^[A-Za-z]$/.test(text) ? 'syno-modifier' : /^[\d.]/.test(text) ? 'syno-number' : 'syno-punctuation';
      formSpans.push({from,to:from+text.length,cls});
    }
    formSpans.push({from:close,to:close+1,cls:'syno-punctuation'});
  }
  const outsideForms = (span:SyntaxSpan) => !formBodies.some(r => span.from >= r.from && span.to <= r.to);
  // TABLE modulator domain: [T …] is a local signal language, not a sequence.
  const tableBodies: {from:number;to:number}[] = [], tableSpans: SyntaxSpan[] = [];
  for (const m of source.matchAll(/(:{1,2})\[\s*T/g)) {
    const open = m.index! + m[1].length;
    if (inCommentAt(source, open)) continue;
    let depth = 0, close = -1;
    for (let i = open; i < source.length; i++) {
      if (source[i] === '[') depth++;
      else if (source[i] === ']' && !--depth) { close = i; break; }
    }
    if (close < 0) continue;
    const tAt = open + 1 + (source.slice(open + 1, close).match(/^\s*/)?.[0].length ?? 0);
    tableBodies.push({from:open,to:close+1});
    tableSpans.push({from:open,to:close+1,cls:'syno-table-body'});
    if (source[tAt] === 'T') tableSpans.push({from:tAt,to:tAt+1,cls:'syno-table'});
    for (const op of source.slice(open+1,close).matchAll(/[o%]/g)) tableSpans.push({from:open+1+op.index!,to:open+2+op.index!,cls:'syno-table-op'});
  }
  const outsideTable = (span:SyntaxSpan) => !tableBodies.some(r => span.from >= r.from && span.to <= r.to);
  const customSpans = [...[...seqSpans.filter(span=>!resonatorRanges.some(r=>span.from>=r.from&&span.to<=r.to)&&outsideForms(span)&&outsideTable(span)), ...articSpans.filter(outsideForms).filter(outsideTable), ...expressionSpans.filter(outsideForms).filter(outsideTable), ...formSpans, ...spatialSpans,...camSpans(source)].filter(s=>!inVisual(s)),...sceneSpans,...visualSpans,...tableSpans];

  // h[] / h&[] material, &[directive] prompts, and inline lyric &[directive] highlighting.
  for (const range of literals) {
    if (range.to <= fromOffset || range.from >= toOffset) continue;
    if (range.kind === 'directive') {
      const bOpen = range.bracketFrom ?? source.indexOf('[', range.from);
      const openEnd = bOpen >= range.from ? Math.min(range.to, bOpen + 1) : Math.min(range.to, range.from + 2);
      // Highlight & as syno-agent, optional modifiers (3, '5) as number/modifier, and [ as syno-agent
      if (bOpen > range.from + 1) {
        if (range.from + 1 > fromOffset && range.from < toOffset) spans.push({ from: Math.max(fromOffset, range.from), to: Math.min(toOffset, range.from + 1), cls: 'syno-agent' });
        const mods = source.slice(range.from + 1, bOpen);
        for (const mm of mods.matchAll(/(')|(:)|([bn])|(\d+(?:\.\d*)?|\.\d+)|([dae])/g)) {
          const mAt = range.from + 1 + mm.index!, mEnd = mAt + mm[0].length;
          if (mEnd > fromOffset && mAt < toOffset) {
            spans.push({ from: Math.max(fromOffset, mAt), to: Math.min(toOffset, mEnd), cls: mm[4] ? 'syno-number' : 'syno-modifier' });
          }
        }
        if (bOpen + 1 > fromOffset && bOpen < toOffset) spans.push({ from: Math.max(fromOffset, bOpen), to: Math.min(toOffset, bOpen + 1), cls: 'syno-agent' });
      } else if (openEnd > fromOffset && range.from < toOffset) {
        spans.push({ from: Math.max(fromOffset, range.from), to: Math.min(toOffset, openEnd), cls: 'syno-agent' });
      }
      const hasClose = source[range.to - 1] === ']';
      const innerEnd = hasClose ? range.to - 1 : range.to;
      if (innerEnd > openEnd && innerEnd > fromOffset && openEnd < toOffset) spans.push({ from: Math.max(fromOffset, openEnd), to: Math.min(toOffset, innerEnd), cls: 'syno-directive' });
      if (hasClose && range.to > fromOffset && innerEnd < toOffset) spans.push({ from: Math.max(fromOffset, innerEnd), to: Math.min(toOffset, range.to), cls: 'syno-agent' });
      continue;
    }
    if (range.kind !== 'hydra' && range.kind !== 'quilt') {
      if (source[range.from] === 'l') {
        const openAt = source.indexOf('[', range.from);
        if (openAt >= 0 && openAt < range.to) {
          for (const d of scanLyricLiteral(source, openAt).directives) {
            if (d.to <= fromOffset || d.from >= toOffset) continue;
            spans.push({ from: Math.max(fromOffset, d.from), to: Math.min(toOffset, d.from + 2), cls: 'syno-agent' });
            if (d.to - 1 > d.from + 2) spans.push({ from: Math.max(fromOffset, d.from + 2), to: Math.min(toOffset, d.to - 1), cls: 'syno-directive' });
            spans.push({ from: Math.max(fromOffset, d.to - 1), to: Math.min(toOffset, d.to), cls: 'syno-agent' });
          }
        }
      }
      continue;
    }
    const body = source.slice(range.from, range.to);
    const twoBracket = body.match(/^h&(\[[^\]]*\])(\[)/);
    let bodyStart = 0;
    if (twoBracket) {
      const ampAt = range.from + 1, dirEnd = range.from + 2 + twoBracket[1].length;
      if (ampAt + 2 > fromOffset && range.from < toOffset) spans.push({ from: Math.max(fromOffset, range.from), to: Math.min(toOffset, range.from + 1), cls: 'syno-message' });
      if (dirEnd > fromOffset && ampAt < toOffset) {
        spans.push({ from: Math.max(fromOffset, ampAt), to: Math.min(toOffset, ampAt + 2), cls: 'syno-agent' });
        if (dirEnd - 1 > ampAt + 2) spans.push({ from: Math.max(fromOffset, ampAt + 2), to: Math.min(toOffset, dirEnd - 1), cls: 'syno-directive' });
        spans.push({ from: Math.max(fromOffset, dirEnd - 1), to: Math.min(toOffset, dirEnd), cls: 'syno-agent' });
      }
      bodyStart = 2 + twoBracket[1].length;
    }
    for (const m of body.slice(bodyStart).matchAll(/^h&?\[|^q\[|^\[|\]$|(?:#|\/\/)[^\n]*|\$(?:f[0-7]|[a-z_][A-Za-z_]+(?:\.[oa])?|[a-z])|-?(?:\d+(?:\.\d*)?|\.\d+)|[A-Za-z_][A-Za-z0-9_]*|>/g)) {
      const at = range.from + bodyStart + m.index!, token = m[0];
      if (at + token.length <= fromOffset || at >= toOffset) continue;
      if (token === 'h&[') {
        spans.push({ from: Math.max(fromOffset, at), to: Math.min(toOffset, at + 1), cls: 'syno-message' });
        spans.push({ from: Math.max(fromOffset, at + 1), to: Math.min(toOffset, at + 2), cls: 'syno-agent' });
        spans.push({ from: Math.max(fromOffset, at + 2), to: Math.min(toOffset, at + 3), cls: 'syno-message' });
        continue;
      }
      const cls = token === '>' ? 'punctuation' : token === 'h[' || token === 'q[' || token === '[' || token === ']' ? 'message' : token[0] === '#' || token[0] === '/' ? 'comment' : token[0] === '$' ? 'hydra-signal' : /^[-.\d]/.test(token) ? 'number' : 'hydra';
      spans.push({ from: Math.max(fromOffset, at), to: Math.min(toOffset, at + token.length), cls: `syno-${cls}` });
    }
  }
  for (const span of customSpans) {
    if (span.to > fromOffset && span.from < toOffset) {
      spans.push({
        from: Math.max(fromOffset, span.from),
        to: Math.min(toOffset, span.to),
        cls: span.cls
      });
    }
  }

  const varNames = [...new Set([...source.matchAll(/@([A-Za-z0-9_-]+)[ \t]*=/g)].map(m => m[1]))]
    .sort((a, b) => b.length - a.length).map(n => n.replace(/[-]/g, '\\$&'));
  const varAlt = varNames.length ? `@(?:${varNames.join('|')})` : '@(?![A-Za-z0-9_-])';
  const regex = new RegExp(`§|\\$(?=\\()|\\$\\d+|(?<![A-Za-z0-9_])\\$(?=[\\s:)\\]',;])|o[a-gA-G][#b]?(?:-?\\d+(?:\\.\\d+)?)?|#.*$|!&(?:exp|int|prompt)=(?:\\[[^\\]]*\\]|[^\\s#;)}\\]]+)|!&(?:dpsk|deepseek|ollama|local)(?::[a-z0-9_.-]+)?|!&(?:dir|directed|accu|accumulate|dev|development)\\b|!api(?:=[^\\s#;)}\\]]+|\\[[^\\]]*\\])?|!(?:tts|lang|voice|mood)(?![A-Za-z])|(?<dval>(?<=!(?:tts|lang|voice|mood)(?:[ \\t]*=[ \\t]*|[ \\t]+))[A-Za-z_][A-Za-z_/-]*)|!stretch(?:[ \t]*=[ \t]*(?:wsola|paul))?|!stocky|!st|!title|!t|!speakers|!spk|!room|!r(?=\\[)|!vsystems|!vplot|!v[pclsfthg]|!mon|!mlist|!mdev(?:=(?:\"[^\"]*\"|\d+))?|!s[cax]|![bf]|;(?:<[^>]*>|(?![bn]\\d)[A-Za-z_][A-Za-z_0-9-]*)|!?spk(?:\\d+(?:\\.\\d+){0,2}|[A-Z]{3})|\\$(?:x|y|z|depth|len|heading|path|order|rand)(?=\\[)|(?<=@[A-Z]=)[a-z_][A-Za-z_]+|${varAlt}|\\b[a-z_][A-Za-z_]+(?=[ \\t]*=)|${SAMPLE_INSTRUMENT_HEAD_TOKEN?SAMPLE_INSTRUMENT_HEAD_TOKEN+'|':''}${SAMPLE_ARTICULATION_TOKEN}|${MIDI_FIELD_TOKEN}|\\*\\d*|[A-Z]|[staqn](?=[\\d*?\\[&_]|m\\d)|dc(?=[0-9.*?\\[])|[vpefrihdgxbqkow]|-?(?:\\d+(?:\\.\\d*)?|\\.\\d+)|[?\\[\\]:;<>'*^=(),{}+/\\-&|]`, 'gm');
  const slice = source.slice(fromOffset, toOffset);
  const text = slice.split('').map((c, i) => (customSpans.some(r => fromOffset + i >= r.from && fromOffset + i < r.to)) ? ' ' : c).join('');
  for (const m of text.matchAll(regex)) {
    const s = m[0], at = fromOffset + m.index!;
    if (literals.some(r => at >= r.from && at < r.to) || customSpans.some(r => at >= r.from && at < r.to) || inVisual({from:at,to:at+s.length})) continue;
    if (/^o[a-gA-G]/.test(s)) {
      spans.push({ from: at, to: at + 1, cls: 'syno-modifier' });
      spans.push({ from: at + 1, to: at + s.length, cls: 'syno-note' });
      continue;
    }
    if (s[0] === '#' && isMusicalSharp(source, at)) continue;
    const role = roles.find(r => at >= r.from && at < r.to);
    const headName=SAMPLE_INSTRUMENT_HEADS.has(s)&&!/^[ \t]*=/.test(source.slice(at+s.length));
    const cls = m.groups?.dval ? 'name' : MIDI_FIELD_FULL.test(s) ? 'midi' : SAMPLE_ARTICULATION_FULL.test(s) ? 'modifier' : headName ? 'atom' : role && role.kind !== 'value' ? role.kind : /^\$(?:\(|\d|$)/.test(s) ? 'param' : s === '&' ? 'agent' : s[0] === '$' ? 'hydra-signal' : s[0] === '@' ? 'variable' : s[0] === '§' ? 'soli' : s[0] === '#' ? 'comment' : s[0] === '!' || s.startsWith('spk') ? 'message' : s[0] === ';' ? 'name' : /^[A-Z]$/.test(s) ? 'process' : /^[staqnk]$/.test(s) ? 'atom' : /^[-.\d]/.test(s) ? 'number' : s === 'dc' ? 'modifier' : /^[a-z_][A-Za-z_]+$/.test(s) ? 'name' : s === 'v' ? 'intensity' : /^[pefrihdgxbqkow]$/.test(s) ? 'modifier' : 'punctuation';
    spans.push({ from: at, to: at + s.length, cls: `syno-${cls}` });
  }
  // Repository links on the right of = (alias definitions such as
  // @br = yaxu/clean-breaks, quoted URLs and github:owner/repo shorthands).
  // The generic tokenizer would otherwise paint them as a string of modifiers
  // and atoms; one syno-repo span makes them read as a link.
  // Root-relative manifests served by syNo itself (@v = /samples) are links too, but only in alias definitions.
  for (const m of [...source.matchAll(/(?:=\s*"?)((?:https?:\/\/|github:)[^\s"'`]+|[A-Za-z][A-Za-z0-9_.-]*\/[A-Za-z0-9_.-]{2,}(?:\/[A-Za-z0-9_.-]+)*)/g), ...source.matchAll(/@[A-Za-z0-9_-]+[ \t]*=[ \t]*"?(\/[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*)/g)]) {
    const start = m.index! + m[0].length - m[1].length, end = start + m[1].length;
    if (end <= fromOffset || start >= toOffset) continue;
    const from = Math.max(fromOffset, start), to = Math.min(toOffset, end);
    for (let i = spans.length - 1; i >= 0; i--) if (spans[i].from < to && spans[i].to > from) spans.splice(i, 1);
    spans.push({ from, to, cls: 'syno-repo' });
  }
  const musical=arpeggioSpans(source, splitByAxis(spans.filter(s=>!inVisual(s)).sort((a, b) => a.from - b.from || a.to - b.to), axisColours(source, worlds)));
  const sampleBases=new Set(['syno-atom','syno-pitch','syno-note']);
  const articulations=[...source.matchAll(SAMPLE_ARTICULATION_GLOBAL)]
    .map(match=>({from:match.index!,to:match.index!+match[0].length}))
    .filter(articulation=>!literals.some(range=>articulation.from>=range.from&&articulation.from<range.to)&&!inVisual(articulation));
  const withArticulations=articulations.length?musical.flatMap(span=>{
    if(!sampleBases.has(span.cls))return [span];
    const inside=articulations.filter(articulation=>articulation.from>=span.from&&articulation.to<=span.to);
    if(!inside.length)return [span];
    const pieces:SyntaxSpan[]=[];
    let cursor=span.from;
    for(const articulation of inside){
      if(articulation.from>cursor)pieces.push({from:cursor,to:articulation.from,cls:span.cls});
      pieces.push({from:articulation.from,to:articulation.to,cls:'syno-modifier'});
      cursor=articulation.to;
    }
    if(cursor<span.to)pieces.push({from:cursor,to:span.to,cls:span.cls});
    return pieces;
  }):musical;
  // Written durations after `'`, `:`, `;` (and the compact `'[…]n4` modulor)
  // keep the talea hues end-to-end so n/b figures never read as noise atoms.
  const durationBlocked: { from: number; to: number }[] = [
    ...literals,
    ...scrubRegions(source),
    ...worlds,
    ...visuals,
    ...hydraRanges(source),
    ...quiltRanges(source),
    ...formBodies,
    ...tableBodies,
    ...sectionLabelRanges(source),
  ];
  const delayHeads:SyntaxSpan[]=[];
  const delayRanges:DurationRange[]=withArticulations.flatMap(span=>{
    if(source[span.from]!=='d'||!(span.cls==='syno-modifier'||span.cls==='syno-name'&&/[0-9teTE]/.test(source[span.from-1]??'')))return [];
    const start=span.from+(source[span.from+1]==='c'?2:1);
    if(!/^[nb](?=\d|\.\d)/.test(source.slice(start))||durationBlocked.some(r=>start>=r.from&&start<r.to))return [];
    const end=writtenTimeEnd(source,start);
    if(end===undefined)return [];
    delayHeads.push({from:span.from,to:start,cls:'syno-modifier'});
    const ranges:DurationRange[]=[{from:start,to:end,kind:'time',marker:null}];
    if(source[end]===','&&/^[nb](?=\d|\.\d)/.test(source.slice(end+1))){
      const right=writtenTimeEnd(source,end+1);
      if(right!==undefined)ranges.push({from:end+1,to:right,kind:'time',marker:null});
    }
    return ranges;
  });
  const durRanges = [...durationRanges(source, durationBlocked),...delayRanges];
  const durationSpans = durRanges
    .flatMap(range => durationRangeSpans(source, range))
    .map(span => ({ from: Math.max(fromOffset, span.from), to: Math.min(toOffset, span.to), cls: span.cls }))
    .filter(span => span.to > span.from);
  const overlapsDuration = (span: SyntaxSpan) => durationSpans.some(d => span.from < d.to && span.to > d.from);
  return retintVariants(source, [...withArticulations.filter(s=>!inVisual(s)&&!overlapsDuration(s)),...durationSpans,...delayHeads.filter(head=>!withArticulations.some(s=>s.from===head.from&&s.to===head.to&&s.cls===head.cls)),...visualSpans].sort((a,b)=>a.from-b.from||a.to-b.to));
}

/** `pno = pno*r5` keeps the instrument green, a step darker, so a modified instrument stays an instrument. */
function retintVariants(source: string, spans: SyntaxSpan[]): SyntaxSpan[] {
  const names = new Set<string>();
  const waves = new Set<string>();
  for (const match of source.matchAll(/(?:^|[\s;])([a-z_][A-Za-z_]*|[staqn])[ \t]*=[ \t]*([a-z_][A-Za-z_]*|[staqn])\*/g)) {
    const at = match.index! + match[0].lastIndexOf(match[1]);
    if (inCommentAt(source, at)) continue;
    // Match the parser's instrument variants. A named oscillator recipe such as
    // soundA=s* keeps its frequency parameter and ordinary name highlighting.
    const base=match[2];
    if(!instrumentHead(base)&&!names.has(base)&&!(base.length===1&&base===match[1]&&'staqn'.includes(base)))continue;
    names.add(match[1]);
    if (match[1].length === 1 && 'staqn'.includes(match[1])) waves.add(match[1]);
  }
  if (!names.size) return spans;
  const out = spans.map(span => {
    const text = source.slice(span.from, span.to);
    if (span.cls === 'syno-atom' && waves.has(text)) return { ...span, cls: 'syno-variant' };
    if ((span.cls === 'syno-name' || span.cls === 'syno-atom') && names.has(text)) return { ...span, cls: 'syno-variant' };
    return span;
  });
  for (const match of source.matchAll(/(?:^|[\s;])([staqn])(?=[ \t]*=)/g)) {
    const at = match.index! + match[0].length - 1;
    if (!waves.has(match[1]) || inCommentAt(source, at) || out.some(span => span.from <= at && span.to > at)) continue;
    out.push({ from: at, to: at + 1, cls: 'syno-variant' });
  }
  return out.sort((a, b) => a.from - b.from || a.to - b.to);
}

/** Camera → sound: @cam.speed[2>8] / @shot.near:3[0>1] / @pelota.hit[2>8]. The source glows
 *  (cam: performed, live; shot: written; an entity: its own flight), the signal and its range follow. */
function camSpans(source: string): { from: number; to: number; cls: string }[] {
  const out: { from: number; to: number; cls: string }[] = [];
  const re = /@(cam|shot|[A-Za-z_][A-Za-z0-9_]*)(\.)(speed|turn|yaw|pitch|near|facing|cut|hit|ground|slope|above|[xyz])(?![A-Za-z])(?::(\d+))?(?:(\[)(-?[\d.]+)(>)(-?[\d.]+)(\]))?/g;
  for (const m of source.matchAll(re)) {
    const at = m.index!, lineStart = source.lastIndexOf('\n', at) + 1;
    if (source.slice(lineStart, at).includes('#')) continue; // a comment shows it plainly
    let x = at;
    const push = (text: string | undefined, cls: string) => { if (text === undefined) return; out.push({ from: x, to: x + text.length, cls }); x += text.length; };
    push('@' + m[1], m[1] === 'cam' ? 'syno-cam-source' : m[1] === 'shot' ? 'syno-shot-source' : 'syno-entity-source');
    push(m[2], 'syno-cam-dot'); push(m[3], 'syno-cam-signal');
    if (m[4] !== undefined) push(':' + m[4], 'syno-cam-signal');
    push(m[5], 'syno-cam-bracket'); push(m[6], 'syno-cam-range'); push(m[7], 'syno-cam-bracket'); push(m[8], 'syno-cam-range'); push(m[9], 'syno-cam-bracket');
  }
  return out;
}

/** Subtle X/Y/Z colouring: the usual red/green/blue axis association.
 *  It marks the first three numbers of a world position (inside roomN[…]), the
 *  literal xyz marker of a spatial p[…] setting, $x/$y/$z signals, and the packed
 *  p[423>111] digit groups (digit 1 = X, 2 = Y, 3 = Z). */
function axisColours(source: string, worlds: { from: number; to: number }[]): Map<number, string> {
  const map = new Map<number, string>();
  const axis = (index: number) => ['syno-axis-x', 'syno-axis-y', 'syno-axis-z'][index];
  const mark = (from: number, to: number, cls: string) => { for (let i = from; i < to; i++) map.set(i, cls); };
  // World position triples: the first three numbers inside a roomN[...] bracket.
  for (const world of worlds) {
    const text = source.slice(world.from, world.to);
    for (const match of text.matchAll(/\broom\d*\s*\[/g)) {
      const open = world.from + match.index! + match[0].length - 1;
      let depth = 0, close = -1;
      for (let i = open; i < world.to; i++) {
        if (source[i] === '[') depth++;
        else if (source[i] === ']' && --depth === 0) { close = i; break; }
      }
      if (close < 0) continue;
      let start = open + 1, count = 0, inner = 0;
      for (let i = open + 1; i <= close; i++) {
        if (i < close) {
          const ch = source[i];
          if (ch === '[') { inner++; continue; }
          if (ch === ']') { inner--; continue; }
          if (inner > 0 || (ch !== ',' && ch !== ' ')) continue;
        }
        // A real comma/space, or the closing bracket itself, ends a segment.
        const value = source.slice(start, i).trim();
        const at = start + source.slice(start, i).indexOf(value);
        if (count < 3 && /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)) { mark(at, at + value.length, axis(count)); count++; }
        start = i + 1;
      }
    }
  }
  // The literal XYZ marker of p[xyz …].
  for (const match of source.matchAll(/(?<![A-Za-z_])p\[\s*(xyz)(?![A-Za-z0-9_])/g)) {
    const at = match.index! + match[0].length - 3;
    for (let i = 0; i < 3; i++) mark(at + i, at + i + 1, axis(i));
  }
  // Packed XYZ rays: p[423>111] is x y z … per three-digit group.
  for (const match of source.matchAll(/(?<![A-Za-z_])p\[\s*(\d{3}(?:[><]\d{3})*)\s*\]/g)) {
    const at = match.index! + match[0].indexOf(match[1]);
    for (let group = 0; group * 4 < match[1].length; group++) {
      const base = at + group * 4;
      if (!/^\d{3}$/.test(source.slice(base, base + 3))) continue;
      for (let i = 0; i < 3; i++) mark(base + i, base + i + 1, axis(i));
    }
  }
  // Room dimensions are measures, not positions or frequencies: !room[w h d] and !r[…].
  for (const match of source.matchAll(/!(?:room|r)(?![A-Za-z0-9_])[^\n\[]*\[/g)) {
    const open = match.index! + match[0].length - 1;
    let depth = 0, close = -1;
    for (let i = open; i < source.length; i++) {
      if (source[i] === '[') depth++;
      else if (source[i] === ']' && --depth === 0) { close = i; break; }
    }
    if (close < 0) continue;
    for (let i = open + 1; i < close; i++) if (/[0-9.]/.test(source[i])) mark(i, i + 1, 'syno-size');
  }
  // $x / $y / $z signals read the sounding FOLD centre axes.
  for (let i = 1; i < source.length; i++) {
    const char = source[i];
    if (source[i - 1] === '$' && (char === 'x' || char === 'y' || char === 'z')) mark(i, i + 1, axis('xyz'.indexOf(char)));
  }
  return map;
}

/** Split spans where an axis tint starts or ends, keeping the rest untouched. */
function splitByAxis(spans: SyntaxSpan[], axis: Map<number, string>): SyntaxSpan[] {
  if (!axis.size) return spans;
  const out: SyntaxSpan[] = [];
  for (const span of spans) {
    let start = span.from;
    let cls = axis.get(span.from) ?? span.cls;
    for (let i = span.from + 1; i <= span.to; i++) {
      const next = i < span.to ? axis.get(i) ?? span.cls : undefined;
      if (next !== cls) {
        out.push({ from: start, to: i, cls });
        start = i;
        cls = next!;
      }
    }
  }
  return out.sort((a, b) => a.from - b.from || a.to - b.to);
}

/** Amber highlight for the arpeggio family: 'arp… and 'bass, with the parts of the
 *  operator tinted by hue inside that amber (span number, mode letter, order, ?). */
function arpeggioSpans(source: string, spans: SyntaxSpan[]): SyntaxSpan[] {
  const tokens: { from: number; to: number; parts: { from: number; to: number; cls: string }[] }[] = [];
  const add = (apostrophe: number, tokenStart: number, token: string, bracket = false) => {
    const arp = token.startsWith('arp');
    const parts: { from: number; to: number; cls: string }[] = [{ from: bracket ? tokenStart : apostrophe, to: tokenStart + (arp ? 3 : 4), cls: arp ? 'syno-arp' : 'syno-arp-bass' }];
    if (arp) {
      let i = 3;
      const digits = (cls: string) => { const start = i; while (i < token.length && token[i] >= '0' && token[i] <= '9') i++; if (i > start) parts.push({ from: tokenStart + start, to: tokenStart + i, cls }); };
      digits('syno-arp-number');
      if (i < token.length && /[sdl]/.test(token[i])) { parts.push({ from: tokenStart + i, to: tokenStart + i + 1, cls: 'syno-arp-mode' }); i++; }
      digits('syno-arp-order');
      if (i < token.length && token[i] === '?') { parts.push({ from: tokenStart + i, to: tokenStart + i + 1, cls: 'syno-arp-random' }); i++; }
      if (i < token.length) parts.push({ from: tokenStart + i, to: tokenStart + token.length, cls: 'syno-arp' });
    }
    tokens.push({ from: apostrophe, to: tokenStart + token.length, parts });
  };
  // Only colour real operators: the apostrophe must already be a punctuation span,
  // which excludes comments, lyrics and titles that happen to contain the text.
  const punctuation = new Set(spans.filter(span => span.cls === 'syno-punctuation' && source[span.from] === "'").map(span => span.from));
  for (const match of source.matchAll(/'arp[a-z0-9?]*/gi)) {
    const at = match.index!;
    if (!punctuation.has(at)) continue;
    add(at, at + 1, match[0].slice(1).toLowerCase());
  }
  for (const match of source.matchAll(/'\[\s*(arp[a-z0-9?]*)\s*\]/gi)) {
    const at = match.index!;
    if (!punctuation.has(at)) continue;
    add(at, at + match[0].indexOf(match[1]), match[1].toLowerCase(), true);
  }
  for (const match of source.matchAll(/'bass(?![a-z])/gi)) {
    const at = match.index!;
    if (!punctuation.has(at)) continue;
    add(at, at + 1, 'bass');
  }
  if (!tokens.length) return spans;
  const out = spans.filter(span => !tokens.some(token => span.from < token.to && span.to > token.from));
  for (const token of tokens) for (const part of token.parts) out.push({ from: part.from, to: part.to, cls: part.cls });
  return out.sort((a, b) => a.from - b.from || a.to - b.to);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function highlightScoreHtml(source: string, activeRanges: {from: number; to: number}[] = []): string {
  if (!source) return '';
  const spans = syntaxSpans(source);
  const worlds = worldRanges(source);
  const visuals = visualRanges(source);
  const scos = scoBlocks(source);
  let html = '';
  let cursor = 0;
  for (const span of spans) {
    if (span.from < cursor) continue;
    if (span.from > cursor) {
      const text = source.slice(cursor, span.from);
      const isSounding = activeRanges.some(r => r.from < span.from && r.to > cursor);
      html += isSounding ? `<span class="syno-sounding">${escapeHtml(text)}</span>` : escapeHtml(text);
    }
    const isSounding = activeRanges.some(r => span.from < r.to && span.to > r.from);
    const inWorld = worlds.some(world => span.from < world.to && span.to > world.from);
    const inVisual = visuals.some(visual => span.from < visual.to && span.to > visual.from);
    const inSco = scos.some(b => span.from < b.to && span.to > b.from);
    const cls = `${span.cls}${isSounding ? ' syno-sounding' : ''}${inWorld ? ' syno-world' : ''}${inVisual ? ' syno-visual syno-visual-region' : ''}${inSco ? ' syno-sco syno-sco-region' : ''}`;
    html += `<span class="${cls}">${escapeHtml(source.slice(span.from, span.to))}</span>`;
    cursor = span.to;
  }
  if (cursor < source.length) {
    const text = source.slice(cursor);
    const isSounding = activeRanges.some(r => r.from < source.length && r.to > cursor);
    html += isSounding ? `<span class="syno-sounding">${escapeHtml(text)}</span>` : escapeHtml(text);
  }
  return html;
}

function colorize(view: EditorView) {
  const marks: Range<Decoration>[] = [];
  const source = view.state.doc.toString();
  const worlds = worldRanges(source);
  const visuals = visualRanges(source);
  const scos = scoBlocks(source);
  for (const visible of view.visibleRanges) {
    for (const block of scos) {
      const from=Math.max(block.from,visible.from),to=Math.min(block.to,visible.to);
      if(to>from)marks.push(Decoration.mark({class:'syno-sco-region'}).range(from,to));
    }
    // The x[] block carries a dark world theme; the audio-coloured tokens inside
    // overlap it and take the world palette (they are 3D-world commands there).
    for (const world of worlds) {
      const from = Math.max(world.from, visible.from);
      const to = Math.min(world.to, visible.to);
      if (to > from) marks.push(Decoration.mark({ class: 'syno-world-region' }).range(from, to));
    }
    for (const visual of visuals) {
      const from=Math.max(visual.from,visible.from),to=Math.min(visual.to,visible.to);
      if(to>from)marks.push(Decoration.mark({class:'syno-visual-region'}).range(from,to));
    }
    const spans = syntaxSpans(source, visible.from, visible.to);
    for (const span of spans) {
      const inWorld = worlds.some(world => span.from < world.to && span.to > world.from);
      const inVisual = visuals.some(visual => span.from < visual.to && span.to > visual.from);
      const inSco = scos.some(b => span.from < b.to && span.to > b.from);
      marks.push(Decoration.mark({ class: `${span.cls}${inWorld?' syno-world':''}${inVisual?' syno-visual':''}${inSco?' syno-sco':''}` }).range(span.from, span.to));
    }
  }
  return Decoration.set(marks, true);
}

export const scoreColors = ViewPlugin.fromClass(class {
  decorations: DecorationSet;
  constructor(view: EditorView) { try { this.decorations = colorize(view); } catch { this.decorations = Decoration.none; } }
  update(update: { docChanged: boolean; viewportChanged: boolean; view: EditorView }) {
    // A malformed draft must not kill the highlighter: keep the last good
    // decorations until the next parseable state, instead of flashing white.
    if(update.docChanged || update.viewportChanged){ try { this.decorations = colorize(update.view); } catch {} }
  }
}, { decorations: p => p.decorations });
