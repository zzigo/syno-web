import { isMusicalSharp } from './chords';
import { lyricRanges } from './lyrics';
import { compile, STANDARD_DRUMS } from './parser';

export interface MixerParam {
  kind: 'volume' | 'pan' | 'filter' | 'delay' | 'reverb' | 'chop' | 'wet' | 'gain' | 'cross';
  tag: string;
  from: number;
  to: number;
  text: string;
  value: number;
  min: number;
  max: number;
  log: boolean;
  allSpans: { from: number; to: number }[];
}

export interface MixerChannel {
  id: string;
  label: string;
  kind: 'sound' | 'bus' | 'feedback';
  /** Instrument fader: one channel shared by every call of a parameterised named definition. */
  group?: boolean;
  from: number;
  to: number;
  stmtFrom: number;
  lineFrom: number;
  lineTo: number;
  defName?: string;
  muted: boolean;
  solo: boolean;
  volume: MixerParam;
  pan?: MixerParam;
  effects: MixerParam[];
  meterKeys: string[];
}

const NUM_RE = /^-?(?:\d+(?:\.\d*)?|\.\d+)/;

function skipBalanced(text: string, openIdx: number, openCh: string, closeCh: string): number {
  let depth = 0;
  for (let i = openIdx; i < text.length; i++) {
    if (text[i] === openCh) depth++;
    else if (text[i] === closeCh && --depth === 0) return i + 1;
  }
  return text.length;
}

/** Read a scalar or ramp numeric clause starting at `pos`, returning all numeric spans and primary handle. */
function readNumericClause(
  rawSource: string,
  scanText: string,
  pos: number,
  preferPeakOnZeroStart = false
): { end: number; primary?: { from: number; to: number; text: string; value: number }; allSpans: { from: number; to: number }[] } {
  let p = pos;
  const spans: { from: number; to: number; text: string; value: number }[] = [];
  if (scanText[p] === '[' || scanText[p] === '&' || scanText[p] === '*') {
    if (scanText[p] === '[') p = skipBalanced(scanText, p, '[', ']');
    else if (scanText[p] === '*') { p++; const r = scanText.slice(p).match(/^\d+/); if (r) p += r[0].length; }
    else p++;
    return { end: p, allSpans: [] };
  }
  const readOne = () => {
    if (scanText[p] === '?') {
      p++;
      if (scanText[p] === '[') p = skipBalanced(scanText, p, '[', ']');
      return;
    }
    if (scanText[p] === '*') {
      p++;
      const r = scanText.slice(p).match(/^\d+/);
      if (r) p += r[0].length;
      return;
    }
    const m = scanText.slice(p).match(NUM_RE);
    if (m) {
      const from = p, to = p + m[0].length, txt = rawSource.slice(from, to), val = Number(txt);
      if (Number.isFinite(val)) spans.push({ from, to, text: txt, value: val });
      p = to;
    }
  };
  readOne();
  // Optional inline gate 'T before > or function [fn]
  while (p < scanText.length) {
    if (scanText[p] === "'" && /^(?:[nb])?(?:\d|\.\d)/.test(scanText.slice(p + 1))) {
      p++;
      if (scanText[p] === 'n' || scanText[p] === 'b') p++;
      const tm = scanText.slice(p).match(/^\d+(?:\.\d*)?(?:\/\d+(?:\.\d*)?)?|\.\d+/);
      if (tm) p += tm[0].length;
    }
    if (scanText[p] === '>' || scanText[p] === '<' || scanText[p] === '^') {
      p++;
      readOne();
    } else break;
  }
  if (scanText[p] === '[' && !/^\[\s*c(?=[\s,\]])/.test(scanText.slice(p))) {
    // GEN function application like v4[amp] — only skip if identifier inside [...]
    const close = skipBalanced(scanText, p, '[', ']');
    const inner = rawSource.slice(p + 1, close - 1).trim();
    if (/^[a-z_][A-Za-z_]+$/.test(inner)) p = close;
  }
  if (!spans.length) return { end: p, allSpans: [] };
  let primary = spans[0];
  if (preferPeakOnZeroStart && primary.value === 0 && spans.length > 1) {
    const nonZero = spans.find(s => s.value > 0);
    if (nonZero) primary = nonZero;
  }
  return { end: p, primary, allSpans: spans.map(s => ({ from: s.from, to: s.to })) };
}

function parseModifierChain(
  rawSource: string,
  scanText: string,
  startPos: number,
  endPos: number,
  allowFeedbackOps = false
): { volume?: MixerParam; pan?: MixerParam; effects: MixerParam[]; hasFeedbackG: boolean } {
  let p = startPos;
  let volume: MixerParam | undefined;
  let pan: MixerParam | undefined;
  const effects: MixerParam[] = [];
  let hasFeedbackG = false;

  while (p < endPos) {
    const ch = scanText[p];
    if (!ch || /\s|#|~|[)}]/.test(ch)) break;
    if (ch === '[') {
      p = skipBalanced(scanText, p, '[', ']');
      continue;
    }
    if (ch === '&') {
      p++;
      const dm = scanText.slice(p).match(/^(?:\d+)?(?:'(?:[nb])?(?:\d+(?:\.\d*)?|\.\d+))?[dae]?/);
      if (dm) p += dm[0].length;
      if (scanText[p] === '[') p = skipBalanced(scanText, p, '[', ']');
      continue;
    }
    if (ch === '?') {
      p++;
      const pm = scanText.slice(p).match(/^(?:\d+(?:\.\d*)?|\.\d+)?/);
      if (pm) p += pm[0].length;
      if (scanText[p] === '[') p = skipBalanced(scanText, p, '[', ']');
      continue;
    }
    if (ch === ':') {
      p++;
      if (scanText[p] === '[') {
        p = skipBalanced(scanText, p, '[', ']');
      } else if ('staq'.includes(scanText[p] || '')) {
        p++;
        const mod = readNumericClause(rawSource, scanText, p);
        p = Math.max(p, mod.end);
        if (scanText[p] === '[') p = skipBalanced(scanText, p, '[', ']');
      }
      continue;
    }
    if (ch === "'") {
      p++;
      if (scanText[p] === '[') {
        p = skipBalanced(scanText, p, '[', ']');
        if (scanText[p] === "'") {
          p++;
          if (scanText[p] === 'n' || scanText[p] === 'b') p++;
          const mm = scanText.slice(p).match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[nb])?/);
          if (mm) p += mm[0].length;
        }
        continue;
      }
      const wm = scanText.slice(p).match(/^(?:pad|block|alberti|strum(?:\s*(?:\d+(?:\.\d*)?|\.\d+))?|up|down|rev(?:erse)?|pal(?:indrome)?)(?![a-zA-Z])/i);
      if (wm) { p += wm[0].length; continue; }
      if (scanText[p] === 'n' || scanText[p] === 'b') p++;
      const clause = readNumericClause(rawSource, scanText, p);
      if (scanText[clause.end] === '/') {
        let q = clause.end + 1;
        const dm = scanText.slice(q).match(/^\d+(?:\.\d*)?/);
        if (dm) q += dm[0].length;
        p = q;
      } else {
        p = Math.max(p, clause.end);
      }
      continue;
    }
    if (ch === 'e') {
      p++;
      if (scanText[p] === '0' && !/\d/.test(scanText[p + 1] || '')) p++;
      else {
        const em = scanText.slice(p).match(/^\d{4}/);
        if (em) p += 4;
      }
      continue;
    }
    if (ch === 'o') {
      p++;
      const nm = scanText.slice(p).match(/^[a-gA-G][#b]?(?:-?\d+(?:\.\d+)?)?/);
      if (nm) p += nm[0].length;
      else p = Math.max(p, readNumericClause(rawSource, scanText, p).end);
      continue;
    }
    if (ch === 'i') {
      p++;
      p = Math.max(p, readNumericClause(rawSource, scanText, p).end);
      continue;
    }
    if (ch === 'v') {
      p++;
      const clause = readNumericClause(rawSource, scanText, p, true);
      p = Math.max(p, clause.end);
      if (clause.primary) {
        volume = {
          kind: 'volume',
          tag: 'v',
          from: clause.primary.from,
          to: clause.primary.to,
          text: clause.primary.text,
          value: clause.primary.value,
          min: 0,
          max: 9,
          log: false,
          allSpans: clause.allSpans,
        };
      }
      continue;
    }
    if (ch === 'p') {
      p++;
      if (scanText[p] === '[') {
        p = skipBalanced(scanText, p, '[', ']');
        if (scanText[p] === '>' || scanText[p] === '<') {
          p++;
          if (scanText[p] === '[') p = skipBalanced(scanText, p, '[', ']');
        }
        continue;
      }
      const clause = readNumericClause(rawSource, scanText, p);
      p = Math.max(p, clause.end);
      if (clause.primary) {
        pan = {
          kind: 'pan',
          tag: 'p',
          from: clause.primary.from,
          to: clause.primary.to,
          text: clause.primary.text,
          value: clause.primary.value,
          min: -1,
          max: 1,
          log: false,
          allSpans: clause.allSpans,
        };
      }
      continue;
    }
    if (ch === 'f') {
      p++;
      let tag = 'f';
      if (scanText[p] === 'h' || scanText[p] === 'b') {
        tag = 'f' + scanText[p];
        p++;
      }
      if (scanText[p] === '[') {
        p = skipBalanced(scanText, p, '[', ']');
        continue;
      }
      const clause = readNumericClause(rawSource, scanText, p);
      p = Math.max(p, clause.end);
      if (tag === 'fb' && scanText[p] === ',') {
        p++;
        const qm = scanText.slice(p).match(NUM_RE);
        if (qm) p += qm[0].length;
      }
      if (clause.primary) {
        const isHz = clause.primary.value >= 20;
        effects.push({
          kind: 'filter',
          tag,
          from: clause.primary.from,
          to: clause.primary.to,
          text: clause.primary.text,
          value: clause.primary.value,
          min: isHz ? 20 : 0,
          max: isHz ? 20000 : 9,
          log: isHz,
          allSpans: clause.allSpans,
        });
      }
      continue;
    }
    if (ch === 'd') {
      p++;
      const clause = readNumericClause(rawSource, scanText, p);
      p = Math.max(p, clause.end);
      if (allowFeedbackOps && scanText[p] === ',') {
        p++;
        p = Math.max(p, readNumericClause(rawSource, scanText, p).end);
      }
      if (clause.primary) {
        effects.push({
          kind: 'delay',
          tag: 'd',
          from: clause.primary.from,
          to: clause.primary.to,
          text: clause.primary.text,
          value: clause.primary.value,
          min: 0.001,
          max: 9,
          log: true,
          allSpans: clause.allSpans,
        });
      }
      continue;
    }
    if (ch === 'r') {
      p++;
      let clause: ReturnType<typeof readNumericClause>;
      if (scanText[p] === '[') {
        const close = skipBalanced(scanText, p, '[', ']');
        clause = readNumericClause(rawSource, scanText, p + 1);
        p = close;
      } else {
        clause = readNumericClause(rawSource, scanText, p);
        p = Math.max(p, clause.end);
        if (scanText[p] === ',') {
          p++;
          const rm = scanText.slice(p).match(NUM_RE);
          if (rm) p += rm[0].length;
        }
      }
      if (clause.primary) {
        effects.push({
          kind: 'reverb',
          tag: 'r',
          from: clause.primary.from,
          to: clause.primary.to,
          text: clause.primary.text,
          value: clause.primary.value,
          min: 0,
          max: 9,
          log: false,
          allSpans: clause.allSpans,
        });
      }
      continue;
    }
    if (ch === 'h') {
      p++;
      const clause = readNumericClause(rawSource, scanText, p);
      p = Math.max(p, clause.end);
      if (clause.primary) {
        effects.push({
          kind: 'chop',
          tag: 'h',
          from: clause.primary.from,
          to: clause.primary.to,
          text: clause.primary.text,
          value: clause.primary.value,
          min: 0,
          max: 9,
          log: false,
          allSpans: clause.allSpans,
        });
      }
      continue;
    }
    if (ch === 'w') {
      p++;
      const clause = readNumericClause(rawSource, scanText, p);
      p = Math.max(p, clause.end);
      if (clause.primary) {
        effects.push({
          kind: 'wet',
          tag: 'w',
          from: clause.primary.from,
          to: clause.primary.to,
          text: clause.primary.text,
          value: clause.primary.value,
          min: 0,
          max: 9,
          log: false,
          allSpans: clause.allSpans,
        });
      }
      continue;
    }
    if (allowFeedbackOps && (ch === 'g' || ch === 'x' || ch === 'b' || ch === 'q' || ch === 'k')) {
      p++;
      if (ch === 'g') hasFeedbackG = true;
      const clause = readNumericClause(rawSource, scanText, p);
      p = Math.max(p, clause.end);
      if (scanText[p] === ',') {
        p++;
        p = Math.max(p, readNumericClause(rawSource, scanText, p).end);
      }
      if (clause.primary && (ch === 'g' || ch === 'x')) {
        effects.push({
          kind: ch === 'g' ? 'gain' : 'cross',
          tag: ch,
          from: clause.primary.from,
          to: clause.primary.to,
          text: clause.primary.text,
          value: clause.primary.value,
          min: 0,
          max: ch === 'g' ? 1.5 : 1,
          log: false,
          allSpans: clause.allSpans,
        });
      }
      continue;
    }
    p++;
  }

  return { volume, pan, effects, hasFeedbackG };
}

function deriveSoundLabel(raw: string, defName?: string): string {
  if (defName) return defName.slice(0, 8);
  const clean = raw.replace(/^(?:\d+(?:\.\d*)?|\.\d+)/, '');
  if (/^l_?(?:\[|&)/.test(clean)) return 'vox';
  const bracketMatch = clean.match(/^([staqnk?])(?:\[[staq\s,]+\])?\[([^\]]*)\]/);
  if (bracketMatch) {
    const wave = bracketMatch[1];
    const inner = bracketMatch[2].trim();
    const tokens = inner.split(/[\s,()]+/).filter(t => t && t !== '~' && t !== '.');
    const drums = tokens
      .map(t => t.replace(/[').:\d_-]+.*$/, '').toLowerCase())
      .filter(t => STANDARD_DRUMS.has(t));
    if (drums.length) {
      const uniq = [...new Set(drums)].slice(0, 2);
      return uniq.join('·').slice(0, 7);
    }
    if (/^c(?:\s|$)/.test(inner) || tokens.some(t => t.includes('/'))) return `${wave}·chd`;
    if (/^n-?\d*(?:\s|$)/.test(inner)) return `${wave}[${tokens.slice(0, 2).join(' ')}]`.slice(0, 7);
    return `${wave}[${tokens[0] ?? ''}]`.slice(0, 7);
  }
  const head = clean.match(/^(?:\?\[[staq\s,]+\]|[staqnik?])(?:\d+(?:\.\d*)?)?/)?.[0] ?? clean.slice(0, 5);
  return head.replace(/\s+/g, '').slice(0, 7);
}

function lineBoundsAt(source: string, pos: number): { lineFrom: number; lineTo: number } {
  const lineFrom = source.lastIndexOf('\n', Math.max(0, pos - 1)) + 1;
  const nl = source.indexOf('\n', pos);
  return { lineFrom, lineTo: nl < 0 ? source.length : nl };
}

interface MixerDefinition {
  name: string;
  /** Start of the `name = …` statement. */
  stmtFrom: number;
  bodyFrom: number;
  bodyTo: number;
  /** Number of plain `*` placeholders opened by the body, i.e. the definition's arity. */
  parameterCount: number;
  /** 1-based argument index written as the volume by `v*` / `v*N[fn]`, when present. */
  volumeArg?: number;
}

/** All `*` placeholders in a definition body in textual order; plain `*` opens the next argument, `*N` reuses one. */
function mixerBodyStars(text: string, from: number, to: number): { pos: number; arg: number; plain: boolean }[] {
  const stars: { pos: number; arg: number; plain: boolean }[] = [];
  let opened = 0;
  for (let i = from; i < to; i++) {
    if (text[i] !== '*') continue;
    const reference = text.slice(i + 1, to).match(/^\d+/);
    if (reference) stars.push({ pos: i, arg: Number(reference[0]), plain: false });
    else {
      opened++;
      stars.push({ pos: i, arg: opened, plain: true });
    }
  }
  return stars;
}

/** Skip a group/bus processor tail such as `(…)v*` or `{…}v3r2` without crossing the next statement. */
function skipDefinitionTail(text: string, pos: number): number {
  let p = pos;
  while (p < text.length && !/[\s;)}]/.test(text[p])) {
    if (text[p] === '[') p = skipBalanced(text, p, '[', ']');
    else p++;
  }
  return p;
}

/** Prepass: top-level `name = <body>` definitions with their body range and parameter arity. */
function collectMixerDefinitions(scanText: string): MixerDefinition[] {
  const defs: MixerDefinition[] = [];
  const len = scanText.length;
  let depth = 0;
  for (let i = 0; i < len; i++) {
    const ch = scanText[i];
    if (ch === '(' || ch === '{' || ch === '[') {
      depth++;
      continue;
    }
    if (ch === ')' || ch === '}' || ch === ']') {
      if (depth > 0) depth--;
      continue;
    }
    if (depth !== 0 || !/[a-z_]/.test(ch)) continue;
    // A definition must start a token: not the tail of an identifier, onset number, or @variable.
    if (i > 0 && /[A-Za-z0-9_@]/.test(scanText[i - 1])) continue;
    const ident = scanText.slice(i).match(/^[a-z_][A-Za-z_]+/);
    if (!ident) continue;
    const name = ident[0];
    const afterName = i + name.length;
    const assignment = scanText.slice(afterName).match(/^[ \t]*=/);
    if (!assignment) continue;
    let p = afterName + assignment[0].length;
    while (p < len && /\s/.test(scanText[p])) p++;
    const bodyFrom = p;
    let scanStars = false;
    if (p < len && scanText[p] === '[') {
      // Pitch collection or GEN time table: no parameters.
      p = skipBalanced(scanText, p, '[', ']');
    } else if (p < len && scanText[p] === '"') {
      // Sample alias: one or more quoted URLs, no parameters.
      while (p < len && scanText[p] === '"') {
        const close = scanText.indexOf('"', p + 1);
        p = close < 0 ? len : close + 1;
        while (p < len && /[ \t]/.test(scanText[p])) p++;
        if (scanText[p] === ',') {
          p++;
          while (p < len && /[ \t]/.test(scanText[p])) p++;
        }
      }
    } else if (p < len && (scanText[p] === '(' || scanText[p] === '{')) {
      const close = scanText[p] === '(' ? ')' : '}';
      p = skipBalanced(scanText, p, scanText[p] as '(' | '{', close);
      p = skipDefinitionTail(scanText, p);
      scanStars = true;
    } else if (p < len) {
      const repo = scanText.slice(p).match(/^[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+(?=[\s;\n)]|$)/);
      if (repo) p += repo[0].length;
      else {
        // Single-expression body (`s*:s*i*[amp]v*`).
        while (p < len && !/[\s;)}]/.test(scanText[p])) {
          if (scanText[p] === '[' || scanText[p] === '{' || scanText[p] === '(') {
            const open = scanText[p] as '[' | '{' | '(';
            p = skipBalanced(scanText, p, open, open === '[' ? ']' : open === '{' ? '}' : ')');
          } else p++;
        }
        scanStars = true;
      }
    }
    const bodyTo = p;
    let parameterCount = 0;
    let volumeArg: number | undefined;
    if (scanStars && bodyTo > bodyFrom) {
      const stars = mixerBodyStars(scanText, bodyFrom, bodyTo);
      parameterCount = stars.reduce((total, star) => total + (star.plain ? 1 : 0), 0);
      if (parameterCount > 0) {
        for (let k = bodyFrom; k < bodyTo - 1; k++) {
          if (scanText[k] !== 'v' || scanText[k + 1] !== '*') continue;
          // `v` must be a modifier, not the tail of an identifier (e.g. a sample name).
          if (k > bodyFrom && /[A-Za-z_]/.test(scanText[k - 1])) continue;
          const reference = scanText.slice(k + 2, bodyTo).match(/^\d+/);
          const arg = reference ? Number(reference[0]) : stars.find(star => star.pos === k + 1)?.arg;
          if (arg && arg >= 1 && arg <= parameterCount) volumeArg = arg;
          break;
        }
      }
    }
    defs.push({ name, stmtFrom: i, bodyFrom, bodyTo, parameterCount, volumeArg });
    if (bodyTo > i) i = bodyTo - 1;
  }
  return defs;
}

/** Read a call's comma-separated arguments, keeping bracket/paren/brace groups balanced. */
function scanMixerCallArgs(text: string, start: number): { from: number; to: number; text: string }[] | undefined {
  const len = text.length;
  let p = start;
  while (p < len && (text[p] === ' ' || text[p] === '\t')) p++;
  const args: { from: number; to: number; text: string }[] = [];
  for (;;) {
    const from = p;
    let depth = 0;
    while (p < len) {
      const c = text[p];
      if (c === '[' || c === '(' || c === '{') depth++;
      else if (c === ']' || c === ')' || c === '}') {
        if (depth === 0) break;
        depth--;
      } else if (depth === 0 && (c === ',' || c === ';' || c === '#' || /\s/.test(c))) break;
      p++;
    }
    if (p === from || depth !== 0) return undefined;
    args.push({ from, to: p, text: text.slice(from, p) });
    let q = p;
    while (q < len && (text[q] === ' ' || text[q] === '\t')) q++;
    if (text[q] !== ',') break;
    p = q + 1;
  }
  return args;
}

const MIXER_ARG_NUMBER_RE = /^-?(?:\d+(?:\.\d*)?|\.\d+)$/;

/** Every literal-argument call of a definition, with the span of the argument written as its volume. */
function findMixerDefinitionCalls(scanText: string, def: MixerDefinition): { from: number; to: number; text: string; value: number }[] {
  const calls: { from: number; to: number; text: string; value: number }[] = [];
  if (!def.volumeArg) return calls;
  const len = scanText.length;
  let at = 0;
  while (at < len) {
    const idx = scanText.indexOf(def.name, at);
    if (idx < 0) break;
    at = idx + def.name.length;
    // Skip section labels, config words, @variables and longer identifiers.
    if (idx > 0 && /[A-Za-z_@;!]/.test(scanText[idx - 1])) continue;
    if (at < len && /[A-Za-z_]/.test(scanText[at])) continue;
    if (/^[ \t]*=/.test(scanText.slice(at))) continue;
    const args = scanMixerCallArgs(scanText, at);
    if (!args || args.length !== def.parameterCount) continue;
    if (!args.every(arg => MIXER_ARG_NUMBER_RE.test(arg.text))) continue;
    const volume = args[def.volumeArg - 1];
    if (!volume) continue;
    const value = Number(volume.text);
    if (!Number.isFinite(value)) continue;
    calls.push({ from: volume.from, to: volume.to, text: volume.text, value });
  }
  return calls;
}

/** Compact 0–9 volume text for instrument faders: at most three decimals, no trailing zeros. */
function formatMixerGroupVolume(value: number): string {
  const clamped = Math.max(0, Math.min(9, value));
  const rounded = Number(clamped.toFixed(3));
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

/**
 * Scale every call argument of a parameterised instrument by the same ratio.
 * Written as one right-to-left pass so earlier spans stay valid.
 */
export function updateMixerGroupVolume(source: string, channel: MixerChannel, nextValue: number): { source: string; text: string } {
  if (!Number.isFinite(nextValue)) return { source, text: channel.volume.text };
  const text = formatMixerGroupVolume(nextValue);
  const current = channel.volume.value;
  const target = Math.max(0, Math.min(9, nextValue));
  const ratio = current === 0 ? undefined : target / current;
  const spans = [...channel.volume.allSpans].sort((a, b) => b.from - a.from);
  let updated = source;
  for (const span of spans) {
    const raw = source.slice(span.from, span.to);
    if (!MIXER_ARG_NUMBER_RE.test(raw)) continue;
    const existing = Number(raw);
    if (!Number.isFinite(existing) || existing < 0 || existing > 9) continue;
    const value = ratio === undefined ? target : existing * ratio;
    if (!Number.isFinite(value)) continue;
    updated = updated.slice(0, span.from) + formatMixerGroupVolume(value) + updated.slice(span.to);
  }
  return { source: updated, text };
}

export function parseMixerChannels(source: string): MixerChannel[] {
  if (!source.trim()) return [];
  const literals = lyricRanges(source);
  const chars = source.split('');

  // Mask literal interiors (keep outer l[ / ] markers for l[...] detection, blank interiors)
  for (const lit of literals) {
    const openB = source.indexOf('[', lit.from);
    const bodyStart = openB >= lit.from ? openB + 1 : lit.from + 1;
    const bodyEnd = source[lit.to - 1] === ']' ? lit.to - 1 : lit.to;
    for (let i = bodyStart; i < bodyEnd; i++) {
      if (chars[i] !== '\n') chars[i] = ' ';
    }
  }

  // Detect commented lines: valid muted syNo lines keep their body for mixer scanning; prose comments are blanked
  const mutedLineRanges: { from: number; to: number }[] = [];
  let lineStart = 0;
  while (lineStart <= source.length) {
    const nl = source.indexOf('\n', lineStart);
    const lineEnd = nl < 0 ? source.length : nl;
    const lineStr = source.slice(lineStart, lineEnd);
    const leadHash = lineStr.match(/^(\s*)#(.*)$/);
    if (leadHash) {
      const hashIdx = lineStart + leadHash[1].length;
      const candidateBody = leadHash[2].trim();
      let isMutedCode = false;
      if (candidateBody && /v(?:\d|\.\d)/.test(candidateBody)) {
        const standaloneOk =
          compile(candidateBody, 3181, 0, 0, true).diagnostics.length === 0 &&
          /^(?:§\s*)*(?:[a-z_][A-Za-z_]*\s*=|[({]|[GASHRKBNUD]|\d*(?:l_?(?:\[|&)|[staqni?]))/.test(candidateBody);
        const inContextOk =
          !standaloneOk &&
          compile(source.slice(0, hashIdx) + ' ' + source.slice(hashIdx + 1), 3181, 0, 0, true).diagnostics.length === 0;
        isMutedCode = standaloneOk || inContextOk;
      }
      if (isMutedCode) {
        chars[hashIdx] = ' ';
        mutedLineRanges.push({ from: lineStart, to: lineEnd });
      } else {
        for (let i = hashIdx; i < lineEnd; i++) chars[i] = ' ';
      }
    } else {
      // Mask any trailing non-musical '#' comment on active lines
      let bDepth = 0;
      for (let i = lineStart; i < lineEnd; i++) {
        if (literals.some(r => i >= r.from && i < r.to)) continue;
        if (chars[i] === '[') bDepth++;
        else if (chars[i] === ']' && bDepth > 0) bDepth--;
        else if (chars[i] === '#' && !isMusicalSharp(source, i, bDepth > 0)) {
          for (let k = i; k < lineEnd; k++) chars[k] = ' ';
          break;
        }
      }
    }
    if (nl < 0) break;
    lineStart = nl + 1;
  }

  const scanText = chars.join('');
  const channels: MixerChannel[] = [];
  const isMutedAt = (pos: number) => mutedLineRanges.some(r => pos >= r.from && pos <= r.to);

  const scanRegion = (regionFrom: number, regionTo: number, inheritedSolo: boolean, defName?: string, outerStmtFrom?: number) => {
    let p = regionFrom;
    while (p < regionTo) {
      while (p < regionTo && /[\s,]/.test(scanText[p])) p++;
      if (p >= regionTo) break;

      let stmtFrom = outerStmtFrom ?? p;
      let localSolo = false;
      while (scanText[p] === '§') {
        localSolo = true;
        p++;
        while (p < regionTo && /[ \t]/.test(scanText[p])) p++;
      }
      const solo = inheritedSolo || localSolo;
      if (p >= regionTo) break;

      const ch = scanText[p];
      // Config !..., section ;..., L-system, @routing/@var, u tuning, spk preset, growth controls
      if (ch === '!') {
        const m = scanText.slice(p).match(/^![A-Za-z]+/);
        p += m ? m[0].length : 1;
        if (scanText[p] === '=') { p++; while (p < regionTo && !/[\s#;)}]/.test(scanText[p])) p++; }
        else if (scanText[p] === '[') p = skipBalanced(scanText, p, '[', ']');
        else { while (p < regionTo && !/\s|;|\)|}/.test(scanText[p])) p++; }
        continue;
      }
      if (ch === ';') {
        p++;
        const lbl = scanText.slice(p).match(/^(?:<[^>]*>|[A-Za-z_][A-Za-z_0-9-]*)/);
        if (lbl) p += lbl[0].length;
        while (p < regionTo && /[&\d.'bn\[\]]/.test(scanText[p])) {
          if (scanText[p] === '[') p = skipBalanced(scanText, p, '[', ']');
          else p++;
        }
        continue;
      }
      if (ch === '&') {
        p++;
        const dm = scanText.slice(p).match(/^(?:\d+)?(?:'(?:[nb])?(?:\d+(?:\.\d*)?|\.\d+))?[dae]?/);
        if (dm) p += dm[0].length;
        if (scanText[p] === '[') p = skipBalanced(scanText, p, '[', ']');
        if (scanText[p] === '(') {
          const close = skipBalanced(scanText, p, '(', ')');
          scanRegion(p + 1, close - 1, solo, defName);
          p = close;
        }
        continue;
      }
      if (ch === 'u' && (scanText[p + 1] === '[' || /^[A-Z]{3}/.test(scanText.slice(p + 1)) || /^\d/.test(scanText[p + 1] || ''))) {
        p++;
        if (scanText[p] === '[') p = skipBalanced(scanText, p, '[', ']');
        while (p < regionTo && !/\s|;|\)|}/.test(scanText[p])) p++;
        continue;
      }
      if (ch === '@') {
        const assign = scanText.slice(p).match(/^@[A-Za-z0-9_-]+[ \t]*=/);
        if (assign) {
          p += assign[0].length;
          while (p < regionTo && /[ \t]/.test(scanText[p])) p++;
          while (p < regionTo && !/\s|;|\)|}/.test(scanText[p])) p++;
          continue;
        }
        while (p < regionTo && !/\s|;|\)|}/.test(scanText[p])) p++;
        continue;
      }
      if (ch === 'L') {
        while (p < regionTo && scanText[p] !== '\n' && scanText[p] !== ';') p++;
        continue;
      }
      if (/[GASHRKBNUD]/.test(ch)) {
        p++;
        if (scanText[p] === '(') p = skipBalanced(scanText, p, '(', ')');
        else { while (p < regionTo && /[\d.&]/.test(scanText[p])) p++; }
        if (scanText[p] === '[') p = skipBalanced(scanText, p, '[', ']');
        continue;
      }

      // Optional onset prefix before ( / { / call / sound
      const onsetMatch = scanText.slice(p).match(/^(?:\d+(?:\.\d*)?|\.\d+)(?=[({a-z_?])/);
      const exprFrom = p;
      if (onsetMatch) p += onsetMatch[0].length;

      if (scanText[p] === '(') {
        const close = skipBalanced(scanText, p, '(', ')');
        scanRegion(p + 1, close - 1, solo, defName);
        p = close;
        // Skip repeat count / period / agent / group effects
        let postEnd = p;
        while (postEnd < regionTo && !/\s|;|\)|}/.test(scanText[postEnd])) {
          if (scanText[postEnd] === '[') postEnd = skipBalanced(scanText, postEnd, '[', ']');
          else postEnd++;
        }
        const groupMods = parseModifierChain(source, scanText, p, postEnd, false);
        if (groupMods.volume) {
          const { lineFrom, lineTo } = lineBoundsAt(source, exprFrom);
          channels.push({
            id: `ch-${channels.length}-${exprFrom}`,
            label: defName ?? 'grp',
            kind: 'bus',
            from: exprFrom,
            to: postEnd,
            stmtFrom,
            lineFrom,
            lineTo,
            defName,
            muted: isMutedAt(exprFrom),
            solo,
            volume: groupMods.volume,
            pan: groupMods.pan,
            effects: groupMods.effects,
            meterKeys: [`${exprFrom}:${postEnd}`, ...(defName ? [`voice:${defName}`] : [])],
          });
        }
        p = postEnd;
        continue;
      }

      if (scanText[p] === '{') {
        const close = skipBalanced(scanText, p, '{', '}');
        let postEnd = close;
        while (postEnd < regionTo && !/\s|;|\)|}/.test(scanText[postEnd])) {
          if (scanText[postEnd] === '[') postEnd = skipBalanced(scanText, postEnd, '[', ']');
          else postEnd++;
        }
        const busMods = parseModifierChain(source, scanText, close, postEnd, true);
        // Scan inner sounds first unless this is a self-contained Karplus/feedback body where inner sound has tiny excitation
        scanRegion(p + 1, close - 1, solo);
        if (busMods.volume) {
          const { lineFrom, lineTo } = lineBoundsAt(source, exprFrom);
          const kind = busMods.hasFeedbackG ? 'feedback' : 'bus';
          channels.push({
            id: `ch-${channels.length}-${exprFrom}`,
            label: defName ?? (kind === 'feedback' ? 'fb' : 'bus'),
            kind,
            from: exprFrom,
            to: postEnd,
            stmtFrom,
            lineFrom,
            lineTo,
            defName,
            muted: isMutedAt(exprFrom),
            solo,
            volume: busMods.volume,
            pan: busMods.pan,
            effects: busMods.effects,
            meterKeys: [`${exprFrom}:${postEnd}`, ...(defName ? [`voice:${defName}`] : [])],
          });
        }
        p = postEnd;
        continue;
      }

      // Named definition `name = ...` or named call `name`
      const ident = scanText.slice(p).match(/^[a-z_][A-Za-z_]+/)?.[0];
      if (
        ident &&
        !/^[staqn][^\s=]*\[\s*c(?=[\s,\]])/.test(scanText.slice(p)) &&
        !/^l_(?:\[|&)/.test(scanText.slice(p)) &&
        !/^i[vpfhrde][\d.?&]/.test(scanText.slice(p))
      ) {
        if (/^spk(?:\d|[A-Z]{3})/.test(ident)) {
          p += ident.length;
          while (p < regionTo && !/\s|;|\)|}/.test(scanText[p])) p++;
          continue;
        }
        const afterIdent = p + ident.length;
        const eq = scanText.slice(afterIdent).match(/^[ \t]*=/);
        if (eq) {
          p = afterIdent + eq[0].length;
          while (p < regionTo && /[ \t]/.test(scanText[p])) p++;
          if (scanText[p] === '[') {
            p = skipBalanced(scanText, p, '[', ']');
            continue;
          }
          if (scanText[p] === '"') {
            while (p < regionTo && (scanText[p] === '"' || scanText[p] === ',' || scanText[p] === ' ')) {
              if (scanText[p] === '"') { const qEnd = source.indexOf('"', p + 1); p = qEnd < 0 ? regionTo : qEnd + 1; }
              else p++;
            }
            continue;
          }
          if (scanText[p] === '(') {
            const close = skipBalanced(scanText, p, '(', ')');
            scanRegion(p + 1, close - 1, solo, ident, stmtFrom);
            p = close;
            continue;
          }
          // Single-expression definition `kick = s60v4'0.25`
          let rhsEnd = p;
          while (rhsEnd < regionTo && !/\s|;|\)|}/.test(scanText[rhsEnd])) {
            if (scanText[rhsEnd] === '[') rhsEnd = skipBalanced(scanText, rhsEnd, '[', ']');
            else if (scanText[rhsEnd] === '{') rhsEnd = skipBalanced(scanText, rhsEnd, '{', '}');
            else rhsEnd++;
          }
          scanRegion(p, rhsEnd, solo, ident, stmtFrom);
          p = rhsEnd;
          continue;
        }
        // Plain macro call. Current grammar has no call-level processors, but a call
        // that does carry an explicit v/pan/effect chain must still expose a channel
        // instead of being silently skipped. Leave plain argument calls untouched.
        p = afterIdent;
        while (p < regionTo && !/\s|;|\)|}/.test(scanText[p])) {
          if (scanText[p] === '[') p = skipBalanced(scanText, p, '[', ']');
          else p++;
        }
        if (p > afterIdent) {
          let argsEnd = afterIdent;
          for (;;) {
            const variable = scanText.slice(argsEnd).match(/^@[A-Za-z0-9_-]+/);
            const numeric = scanText.slice(argsEnd).match(NUM_RE);
            const token = variable ?? numeric;
            if (!token) break;
            argsEnd += token[0].length;
            if (scanText[argsEnd] !== ',') break;
            argsEnd++;
          }
          // Only a real argument list followed by a processor chain can be a call channel;
          // this keeps stray identifiers inside agent/group bodies out of the mixer.
          const callMods = argsEnd > afterIdent ? parseModifierChain(source, scanText, argsEnd, p, false) : undefined;
          if (callMods?.volume) {
            const { lineFrom, lineTo } = lineBoundsAt(source, exprFrom);
            channels.push({
              id: `ch-${channels.length}-${exprFrom}`,
              label: deriveSoundLabel(source.slice(exprFrom, p), ident),
              kind: 'sound',
              from: exprFrom,
              to: p,
              stmtFrom,
              lineFrom,
              lineTo,
              muted: isMutedAt(exprFrom),
              solo,
              volume: callMods.volume,
              pan: callMods.pan,
              effects: callMods.effects,
              meterKeys: [`${exprFrom}:${p}`],
            });
          }
        }
        continue;
      }

      // Sound / Lyric generator token `exprFrom .. tokEnd`
      let tokEnd = p;
      while (tokEnd < regionTo && !/\s|;|\)|}/.test(scanText[tokEnd])) {
        if (scanText[tokEnd] === '[') tokEnd = skipBalanced(scanText, tokEnd, '[', ']');
        else tokEnd++;
      }
      if (tokEnd <= exprFrom) {
        p++;
        continue;
      }

      // Advance `headP` past wave/lyric + initial frequency argument so `parseModifierChain` sees only modifiers
      let headP = p;
      if (/^l_?(?:\[|&)/.test(scanText.slice(headP))) {
        headP += scanText[headP + 1] === '_' ? 2 : 1;
        if (scanText[headP] === '&') {
          headP++;
          if (scanText[headP] === '[') headP = skipBalanced(scanText, headP, '[', ']');
        } else if (scanText[headP] === '[') {
          headP = skipBalanced(scanText, headP, '[', ']');
        }
        if (scanText[headP] === ':') {
          headP++;
          if ('staq'.includes(scanText[headP] || '')) {
            headP++;
            if (scanText[headP] === '[') headP = skipBalanced(scanText, headP, '[', ']');
            else headP = Math.max(headP, readNumericClause(source, scanText, headP).end);
          }
        }
      } else if (scanText[headP] === '?' || 'staqnik'.includes(scanText[headP] || '')) {
        if (scanText[headP] === '?') {
          headP++;
          if (scanText[headP] === '[' && /^\[\s*[staq](?:[\s,]|\])/.test(source.slice(headP))) {
            headP = skipBalanced(scanText, headP, '[', ']');
          }
        } else {
          headP++;
        }
        const struckBody = scanText[headP - 1] === 'k';
        if (scanText[headP] === '[') {
          headP = skipBalanced(scanText, headP, '[', ']');
        } else if (scanText[headP] === '&') {
          headP++;
          if (scanText[headP] === '[') headP = skipBalanced(scanText, headP, '[', ']');
        } else {
          headP = Math.max(headP, readNumericClause(source, scanText, headP).end);
        }
        // A struck body carries k<f0>[,<modes>][,<strike>][,<material>].
        while (struckBody && scanText[headP] === ',') {
          headP++;
          if ('bsgw'.includes(scanText[headP] || '')) headP++;
          else headP = Math.max(headP, readNumericClause(source, scanText, headP).end);
        }
      } else {
        p = tokEnd;
        continue;
      }

      // Strip trailing ~? rest gate from tokEnd for clean exprRange matching
      let cleanEnd = tokEnd;
      const restSuffix = scanText.slice(headP, tokEnd).match(/~(?:\?\d?)?$/);
      if (restSuffix) cleanEnd = tokEnd - restSuffix[0].length;

      const soundMods = parseModifierChain(source, scanText, headP, cleanEnd, false);
      if (soundMods.volume) {
        const { lineFrom, lineTo } = lineBoundsAt(source, exprFrom);
        channels.push({
          id: `ch-${channels.length}-${exprFrom}`,
          label: deriveSoundLabel(source.slice(exprFrom, cleanEnd), defName),
          kind: 'sound',
          from: exprFrom,
          to: cleanEnd,
          stmtFrom,
          lineFrom,
          lineTo,
          defName,
          muted: isMutedAt(exprFrom),
          solo,
          volume: soundMods.volume,
          pan: soundMods.pan,
          effects: soundMods.effects,
          meterKeys: [
            `${exprFrom}:${cleanEnd}`,
            `${p}:${cleanEnd}`,
            ...(defName ? [`voice:${defName}`] : []),
          ],
        });
      }
      p = tokEnd;
    }
  };

  scanRegion(0, scanText.length, false);

  // Instrument faders: one shared channel per parameterised definition, ordered by its
  // first call. Existing channels keep their order and their literal-v semantics.
  const definitions = collectMixerDefinitions(scanText);
  if (definitions.length) {
    const grouped: { orderPos: number; channel: MixerChannel }[] = [];
    for (const def of definitions) {
      if (!def.volumeArg || def.parameterCount < 1) continue;
      if (channels.some(channel => channel.defName === def.name)) continue;
      const calls = findMixerDefinitionCalls(scanText, def);
      if (!calls.length) continue;
      const first = calls[0];
      const { lineFrom, lineTo } = lineBoundsAt(source, def.stmtFrom);
      grouped.push({
        orderPos: first.from,
        channel: {
          id: `def-${def.name}`,
          label: `${def.name} · inst`,
          kind: 'sound',
          group: true,
          from: def.bodyFrom,
          to: def.bodyTo,
          stmtFrom: def.stmtFrom,
          lineFrom,
          lineTo,
          defName: def.name,
          muted: isMutedAt(def.stmtFrom),
          solo: false,
          volume: {
            kind: 'volume',
            tag: 'v',
            from: first.from,
            to: first.to,
            text: first.text,
            value: first.value,
            min: 0,
            max: 9,
            log: false,
            allSpans: calls.map(call => ({ from: call.from, to: call.to })),
          },
          effects: [],
          meterKeys: [],
        },
      });
    }
    grouped.sort((a, b) => a.orderPos - b.orderPos);
    for (const { orderPos, channel } of grouped) {
      const at = channels.findIndex(existing => existing.from > orderPos);
      if (at < 0) channels.push(channel);
      else channels.splice(at, 0, channel);
    }
  }
  return channels;
}

/** Collects every numeric source range controlled by the Audio Mixer (volume, pan, effects) so Ctrl+E omits them. */
export function mixerRepresentedSpans(source: string): { from: number; to: number }[] {
  const out: { from: number; to: number }[] = [];
  for (const ch of parseMixerChannels(source)) {
    if (ch.muted) continue;
    out.push(...ch.volume.allSpans);
    if (ch.pan) out.push(...ch.pan.allSpans);
    for (const fx of ch.effects) out.push(...fx.allSpans);
  }
  return out;
}

export function mixerParamPosition(param: MixerParam): number {
  const v = Math.max(param.min, Math.min(param.max, param.value));
  if (param.log) {
    return Math.log(v / param.min) / Math.log(param.max / param.min);
  }
  return (v - param.min) / (param.max - param.min);
}

export function mixerParamValueAt(param: MixerParam, unit: number): number {
  const t = Math.max(0, Math.min(1, unit));
  if (param.log) {
    return param.min * (param.max / param.min) ** t;
  }
  return param.min + (param.max - param.min) * t;
}

export function formatMixerParam(param: MixerParam, rawValue: number): string {
  const bounded = Math.max(param.min, Math.min(param.max, rawValue));
  if (param.kind === 'filter' && param.log) {
    return String(Math.round(bounded));
  }
  if (param.kind === 'delay') {
    const decimals = bounded < 0.1 ? 3 : 2;
    return Number(bounded.toFixed(decimals)).toString();
  }
  const decimals = param.kind === 'gain' || param.kind === 'cross' || param.kind === 'pan' ? 2 : 2;
  const rounded = Number(bounded.toFixed(decimals));
  if (Object.is(rounded, -0)) return '0';
  return rounded.toString();
}

export function updateMixerParamInSource(source: string, param: MixerParam, nextValue: number): { source: string; text: string } {
  const text = formatMixerParam(param, nextValue);
  return {
    source: source.slice(0, param.from) + text + source.slice(param.to),
    text,
  };
}

export function toggleMixerMuteInSource(source: string, channel: MixerChannel): string {
  const line = source.slice(channel.lineFrom, channel.lineTo);
  const indent = line.match(/^\s*/)?.[0].length ?? 0;
  const lineStartContent = channel.lineFrom + indent;
  if (channel.muted) {
    const m = source.slice(lineStartContent, channel.lineTo).match(/^#\s?/);
    if (m) {
      return source.slice(0, lineStartContent) + source.slice(lineStartContent + m[0].length);
    }
    return source;
  }
  // Check if another active statement exists on the same line before or after this statement
  const beforeOnLine = source.slice(channel.lineFrom, channel.stmtFrom).trim();
  const afterOnLine = source.slice(channel.to, channel.lineTo).replace(/#.*$/, '').trim();
  if (!beforeOnLine && !afterOnLine) {
    return source.slice(0, lineStartContent) + '# ' + source.slice(lineStartContent);
  }
  // Isolate this channel onto its own commented line so sibling statements on the same line stay untouched
  const prefixSep = beforeOnLine ? '\n' : '';
  const suffixSep = afterOnLine ? '\n' : '';
  const sliceEnd = afterOnLine ? channel.to : channel.lineTo;
  const body = source.slice(channel.stmtFrom, sliceEnd).trim();
  const trimLeft = beforeOnLine ? source.slice(0, channel.stmtFrom).replace(/[ \t]+$/, '') : source.slice(0, channel.stmtFrom);
  const trimRight = afterOnLine ? source.slice(sliceEnd).replace(/^[ \t]+/, '') : source.slice(sliceEnd);
  return `${trimLeft}${prefixSep}# ${body}${suffixSep}${trimRight}`;
}

export function toggleMixerSoloInSource(source: string, channel: MixerChannel): string {
  // Check if § sits right at channel.stmtFrom (or right after leading '# ' if muted)
  const line = source.slice(channel.lineFrom, channel.lineTo);
  const soliAtStmt = source.slice(channel.stmtFrom, channel.from + 2).match(/^§\s*/);
  if (soliAtStmt) {
    return source.slice(0, channel.stmtFrom) + source.slice(channel.stmtFrom + soliAtStmt[0].length);
  }
  // Also check if line itself starts with § (when stmtFrom was inside a group on the line)
  const lineSoli = line.match(/^(\s*(?:#\s*)?)§\s*/);
  if (channel.solo && lineSoli) {
    const cutFrom = channel.lineFrom + lineSoli[1].length;
    const cutLen = lineSoli[0].length - lineSoli[1].length;
    return source.slice(0, cutFrom) + source.slice(cutFrom + cutLen);
  }
  return source.slice(0, channel.stmtFrom) + '§ ' + source.slice(channel.stmtFrom);
}

export function hasMonitorInSource(source: string): boolean {
  const literals = lyricRanges(source);
  let depth = 0;
  for (let i = 0; i < source.length; i++) {
    if (literals.some(r => i >= r.from && i < r.to)) continue;
    const c = source[i];
    if (c === '[') depth++;
    else if (c === ']' && depth > 0) depth--;
    else if (c === '#' && !isMusicalSharp(source, i, depth > 0)) {
      const nl = source.indexOf('\n', i);
      if (nl < 0) break;
      i = nl;
      continue;
    }
    if (c === '!' && /^!mon(?=$|[\s#;)}])/.test(source.slice(i)) && (i === 0 || /[\s(;{]/.test(source[i - 1]))) {
      return true;
    }
  }
  return false;
}

export function toggleMonitorInSource(source: string): string {
  const literals = lyricRanges(source);
  let depth = 0;
  for (let i = 0; i < source.length; i++) {
    if (literals.some(r => i >= r.from && i < r.to)) continue;
    const c = source[i];
    if (c === '[') depth++;
    else if (c === ']' && depth > 0) depth--;
    else if (c === '#' && !isMusicalSharp(source, i, depth > 0)) {
      const nl = source.indexOf('\n', i);
      if (nl < 0) break;
      i = nl;
      continue;
    }
    if (c === '!' && /^!mon(?=$|[\s#;)}])/.test(source.slice(i)) && (i === 0 || /[\s(;{]/.test(source[i - 1]))) {
      let cutFrom = i;
      let cutTo = i + 4;
      if (cutFrom > 0 && source[cutFrom - 1] === ' ') cutFrom--;
      else if (source[cutTo] === ' ') cutTo++;
      else if (
        (cutFrom === 0 || source[cutFrom - 1] === '\n') &&
        (cutTo === source.length || source[cutTo] === '\n')
      ) {
        if (source[cutTo] === '\n') cutTo++;
      }
      return source.slice(0, cutFrom) + source.slice(cutTo);
    }
  }
  // Insert !mon cleanly onto the first !config header line if present, else after leading # comment lines
  const lines = source.split('\n');
  for (let li = 0; li < lines.length; li++) {
    const trimmed = lines[li].trim();
    if (/^!(?:b\d|s[cax]\b|v[pclsfthg]\b)/.test(trimmed)) {
      const commentIdx = lines[li].indexOf('#');
      if (commentIdx > 0) {
        lines[li] = lines[li].slice(0, commentIdx).trimEnd() + ' !mon ' + lines[li].slice(commentIdx);
      } else {
        lines[li] = lines[li].trimEnd() + ' !mon';
      }
      return lines.join('\n');
    }
  }
  let insertLine = 0;
  while (insertLine < lines.length && /^\s*#/.test(lines[insertLine])) insertLine++;
  lines.splice(insertLine, 0, '!mon');
  return lines.join('\n');
}

export function mixerShortcut(e: Pick<KeyboardEvent, 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey' | 'code' | 'key'>): 'mixer' | 'visuals' | undefined {
  if (!e.ctrlKey || e.metaKey || e.altKey) return undefined;
  if (e.code === 'KeyM' || e.key.toLowerCase() === 'm') {
    return e.shiftKey ? 'visuals' : 'mixer';
  }
  return undefined;
}
