import {chordRanges,chordTokens,parseChord} from '../core/chords';
import {lyricRanges} from '../core/lyrics';
import {numberRoles} from '../core/number-roles';
import {STANDARD_DRUMS,extractLocalCellModifiers} from '../core/parser';
import type {Range} from '@codemirror/state';
import {EditorView,Decoration,ViewPlugin,type DecorationSet} from '@codemirror/view';

export interface SyntaxSpan {
  from: number;
  to: number;
  cls: string;
}

export function sequenceTokens(source: string): SyntaxSpan[] {
  const spans: SyntaxSpan[] = [];
  let depth = 0, start = -1;
  for (let i = 0; i < source.length; i++) {
    if (source[i] === '#') {
      const end = source.indexOf('\n', i);
      if (end < 0) break;
      i = end;
      continue;
    }
    const literal = source.slice(i).match(/^(?:l_?|!t(?:itle)?)\[/)?.[0];
    if (literal) {
      const end = source.indexOf(']', i + literal.length);
      i = end < 0 ? source.length : end;
      continue;
    }
    if (source[i] === '[') {
      if (depth === 0) start = i;
      depth++;
    } else if (source[i] === ']') {
      depth--;
      if (depth === 0 && start >= 0) {
        const body = source.slice(start + 1, i);
        let hasRepo = false;
        for (const m of body.matchAll(/[^\s,\[\]()]+/g)) {
          if (/^[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+$/.test(m[0])) {
            hasRepo = true;
            break;
          }
        }
        for (const m of body.matchAll(/[^\s,\[\]()]+/g)) {
          const raw = m[0];
          const tokenAt = start + 1 + m.index!;
          if (/^[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+$/.test(raw) || /^https?:\/\//.test(raw)) {
            let isChord = false;
            try { parseChord(raw); isChord = true; } catch {}
            spans.push({ from: tokenAt, to: tokenAt + raw.length, cls: isChord ? 'syno-pitch' : 'syno-repo' });
            continue;
          }
          if (raw.startsWith('@')) {
            spans.push({ from: tokenAt, to: tokenAt + raw.length, cls: 'syno-name' });
            continue;
          }
          if (raw === '~') {
            spans.push({ from: tokenAt, to: tokenAt + 1, cls: 'syno-punctuation' });
            continue;
          }
          const { base, modsList } = extractLocalCellModifiers(raw);
          const baseAt = tokenAt;
          const sweepMatch = base.match(/^(.+?)([><])(.+)$/);
          if (sweepMatch) {
            const p1 = sweepMatch[1], arrow = sweepMatch[2], p2 = sweepMatch[3];
            let c1 = 'syno-frequency', c2 = 'syno-frequency';
            try { parseChord(p1); c1 = 'syno-pitch'; } catch {}
            try { parseChord(p2); c2 = 'syno-pitch'; } catch {}
            spans.push({ from: baseAt, to: baseAt + p1.length, cls: c1 });
            spans.push({ from: baseAt + p1.length, to: baseAt + p1.length + arrow.length, cls: 'syno-punctuation' });
            spans.push({ from: baseAt + p1.length + arrow.length, to: baseAt + base.length, cls: c2 });
          } else {
            let isChord = false;
            try { parseChord(base); isChord = true; } catch {}
            if (isChord) {
              spans.push({ from: baseAt, to: baseAt + base.length, cls: 'syno-pitch' });
            } else if (hasRepo || STANDARD_DRUMS.has(base.split(':')[0].toLowerCase()) || base.includes(':')) {
              spans.push({ from: baseAt, to: baseAt + base.length, cls: 'syno-atom' });
            } else if (/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(base)) {
              spans.push({ from: baseAt, to: baseAt + base.length, cls: 'syno-frequency' });
            } else {
              spans.push({ from: baseAt, to: baseAt + base.length, cls: 'syno-atom' });
            }
          }
          for (const item of modsList) {
            const modFrom = tokenAt + item.offset;
            const valFrom = modFrom + 1;
            spans.push({ from: modFrom, to: valFrom, cls: item.mod === 'v' ? 'syno-intensity' : 'syno-modifier' });
            spans.push({ from: valFrom, to: tokenAt + raw.length, cls: 'syno-number' });
          }
        }
        start = -1;
      }
    }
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

export function syntaxSpans(source: string, fromOffset = 0, toOffset = source.length): SyntaxSpan[] {
  const spans: SyntaxSpan[] = [];
  const literals = lyricRanges(source), roles = numberRoles(source);
  const seqSpans = sequenceTokens(source);
  const articSpans = unbracketedArticTokens(source);
  const customSpans = [...seqSpans, ...articSpans];

  // h[] material: Hydra functions, $signals and numbers inside a literal visual range.
  for (const range of literals) {
    if (range.kind !== 'hydra' || range.to <= fromOffset || range.from >= toOffset) continue;
    const body = source.slice(range.from, range.to);
    for (const m of body.matchAll(/^h\[|\]$|(?:#|\/\/)[^\n]*|\$(?:f[0-7]|[a-z_][A-Za-z_]+(?:\.[oa])?|[a-z])|-?(?:\d+(?:\.\d*)?|\.\d+)|[A-Za-z_][A-Za-z0-9_]*/g)) {
      const at = range.from + m.index!, token = m[0];
      if (at + token.length <= fromOffset || at >= toOffset) continue;
      const cls = token === 'h[' || token === ']' ? 'message' : token[0] === '#' || token[0] === '/' ? 'comment' : token[0] === '$' ? 'hydra-signal' : /^[-.\d]/.test(token) ? 'number' : 'hydra';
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
  const regex = new RegExp(`§|#.*$|!stocky|!st|!title|!t|!speakers|!spk|!room|!r(?=\\[)|!v[pclsfth]|!mon|!s[cax]|![bf]|;(?:<[^>]*>|(?![bn]\\d)[A-Za-z_][A-Za-z_0-9-]*)|!?spk(?:\\d+(?:\\.\\d+){0,2}|[A-Z]{3})|${varAlt}|\\b[a-z_][A-Za-z_]+(?=[ \\t]*=)|\\*\\d*|[A-Z]|[staqn](?=[\\d*?\\[])|[vpefrihdgxbqkow]|-?(?:\\d+(?:\\.\\d*)?|\\.\\d+)|[?\\[\\]:;<>'*^=(),{}+/\\-]`, 'gm');
  const slice = source.slice(fromOffset, toOffset);
  const text = slice.split('').map((c, i) => (customSpans.some(r => fromOffset + i >= r.from && fromOffset + i < r.to)) ? ' ' : c).join('');
  for (const m of text.matchAll(regex)) {
    const s = m[0], at = fromOffset + m.index!;
    if (literals.some(r => at >= r.from && at < r.to) || customSpans.some(r => at >= r.from && at < r.to)) continue;
    const role = roles.find(r => at >= r.from && at < r.to);
    const cls = role && role.kind !== 'value' ? role.kind : s[0] === '@' ? 'variable' : s[0] === '§' ? 'soli' : s[0] === '#' ? 'comment' : s[0] === '!' || s.startsWith('spk') ? 'message' : s[0] === ';' ? 'name' : /^[A-Z]$/.test(s) ? 'process' : /^[staqn]$/.test(s) ? 'atom' : /^[-.\d]/.test(s) ? 'number' : /^[a-z_][A-Za-z_]+$/.test(s) ? 'name' : s === 'v' ? 'intensity' : /^[pefrihdgxbqkow]$/.test(s) ? 'modifier' : 'punctuation';
    spans.push({ from: at, to: at + s.length, cls: `syno-${cls}` });
  }
  return spans.sort((a, b) => a.from - b.from || a.to - b.to);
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
    const cls = isSounding ? `${span.cls} syno-sounding` : span.cls;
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
  for (const visible of view.visibleRanges) {
    const spans = syntaxSpans(source, visible.from, visible.to);
    for (const span of spans) {
      marks.push(Decoration.mark({ class: span.cls }).range(span.from, span.to));
    }
  }
  return Decoration.set(marks, true);
}

export const scoreColors = ViewPlugin.fromClass(class {
  decorations: DecorationSet;
  constructor(view: EditorView) { this.decorations = colorize(view); }
  update(update: { docChanged: boolean; viewportChanged: boolean; view: EditorView }) {
    if (update.docChanged || update.viewportChanged) this.decorations = colorize(update.view);
  }
}, { decorations: p => p.decorations });
