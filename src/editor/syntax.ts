import {chordRanges,chordTokens} from '../core/chords';
import {lyricRanges} from '../core/lyrics';
import {numberRoles} from '../core/number-roles';
import type {Range} from '@codemirror/state';
import {EditorView,Decoration,ViewPlugin,type DecorationSet} from '@codemirror/view';

export interface SyntaxSpan {
  from: number;
  to: number;
  cls: string;
}

export function syntaxSpans(source: string, fromOffset = 0, toOffset = source.length): SyntaxSpan[] {
  const spans: SyntaxSpan[] = [];
  const literals = lyricRanges(source), roles = numberRoles(source), chords = chordRanges(source);
  for (const token of chordTokens(source)) {
    if (token.to > fromOffset && token.from < toOffset) {
      spans.push({
        from: Math.max(fromOffset, token.from),
        to: Math.min(toOffset, token.to),
        cls: token.selector ? 'syno-modifier' : token.reference ? 'syno-name' : 'syno-pitch'
      });
    }
  }
  for (const literal of literals) {
    if (literal.to > fromOffset && literal.from < toOffset) {
      spans.push({
        from: Math.max(fromOffset, literal.from),
        to: Math.min(toOffset, literal.to),
        cls: 'syno-atom'
      });
    }
  }
  const regex = /#.*$|!stocky|!st|!title|!t|!speakers|!spk|!room|!r(?=\[)|!v[pclsft]|!s[cax]|![bf]|;(?:<[^>]*>|(?![bn]\d)[A-Za-z_][A-Za-z_0-9-]*)|!?spk(?:\d+(?:\.\d+){0,2}|[A-Z]{3})|\b[a-z_][A-Za-z_]+(?=[ \t]*=)|\*\d*|[A-Z]|[staqn](?=[\d*?\[])|[vpefrihdgxbqkow]|-?(?:\d+(?:\.\d*)?|\.\d+)|[?\[\]:;<>'*^=(),{}+/\-]/gm;
  const slice = source.slice(fromOffset, toOffset);
  const text = slice.split('').map((c, i) => chords.some(r => fromOffset + i >= r.from && fromOffset + i < r.to) ? ' ' : c).join('');
  for (const m of text.matchAll(regex)) {
    const s = m[0], at = fromOffset + m.index!;
    if (literals.some(r => at >= r.from && at < r.to) || chords.some(r => at >= r.from && at < r.to)) continue;
    const role = roles.find(r => at >= r.from && at < r.to);
    const cls = role && role.kind !== 'value' ? role.kind : s[0] === '#' ? 'comment' : s[0] === '!' || s.startsWith('spk') ? 'message' : s[0] === ';' ? 'name' : /^[A-Z]$/.test(s) ? 'process' : /^[staqn]$/.test(s) ? 'atom' : /^[-.\d]/.test(s) ? 'number' : /^[a-z_][A-Za-z_]+$/.test(s) ? 'name' : /^[vpefrihdgxbqkow]$/.test(s) ? 'modifier' : 'punctuation';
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

export function highlightScoreHtml(source: string): string {
  if (!source) return '';
  const spans = syntaxSpans(source);
  let html = '';
  let cursor = 0;
  for (const span of spans) {
    if (span.from < cursor) continue;
    if (span.from > cursor) {
      html += escapeHtml(source.slice(cursor, span.from));
    }
    html += `<span class="${span.cls}">${escapeHtml(source.slice(span.from, span.to))}</span>`;
    cursor = span.to;
  }
  if (cursor < source.length) {
    html += escapeHtml(source.slice(cursor));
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
