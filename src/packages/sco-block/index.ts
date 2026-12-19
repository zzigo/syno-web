/**
 * sco[ … ] blocks inside a syNo document. Shared by syNo (the block is silence for the
 * sound compiler and has its own highlight) and the sco bridge (the block is a score).
 * Pure, no dependencies; ships in syNo builds, unlike the sco package itself.
 */
export interface ScoBlock {
  /** Offset of `s` in `sco[` and one past the closing `]` (or the document end). */
  from: number; to: number;
  /** The text between the brackets. */
  bodyFrom: number; bodyTo: number;
  /** 1-based line of bodyFrom, so the score's diagnostics name document lines. */
  line: number;
  closed: boolean;
}

/** Inside a score a comment is a whole line starting with `# ` (f# is a pitch, #green a colour). */
const commentAt = (source: string, i: number) => source[i] === '#' && (i + 1 >= source.length || /\s/.test(source[i + 1]))
  && /^[ \t]*$/.test(source.slice(source.lastIndexOf('\n', i - 1) + 1, i));

export function scoBlocks(source: string): ScoBlock[] {
  const blocks: ScoBlock[] = [];
  const head = /(^|[^A-Za-z0-9_$])sco\[/g;
  for (let match = head.exec(source); match; match = head.exec(source)) {
    const from = match.index + match[1].length;
    const lineStart = source.lastIndexOf('\n', from - 1) + 1;
    if (/(^|\s)#/.test(source.slice(lineStart, from))) continue; // commented out
    let depth = 1, i = from + 4, close = -1;
    for (; i < source.length; i++) {
      const c = source[i];
      if (c === '"') { const end = source.indexOf('"', i + 1); if (end < 0 || source.slice(i, end).includes('\n')) continue; i = end; continue; }
      if (commentAt(source, i)) { const end = source.indexOf('\n', i); if (end < 0) break; i = end; continue; }
      if (c === '[') depth++;
      else if (c === ']' && --depth === 0) { close = i; break; }
    }
    const bodyTo = close < 0 ? source.length : close;
    blocks.push({from, to: close < 0 ? source.length : close + 1, bodyFrom: from + 4, bodyTo, line: source.slice(0, from + 4).split('\n').length, closed: close >= 0});
    head.lastIndex = close < 0 ? source.length : close + 1;
  }
  return blocks;
}

type Voice = (body: string, line: number) => string;
let voice: Voice | undefined;
/** Lets a block sound: the SCO pod (dev only) turns its score into syNo lines. syNo builds never set it, so blocks stay silent there. */
export function setScoVoice(fn?: Voice) { voice = fn; }

/** The document with every block blanked (newlines kept), so offsets and lines stay put; a voice's lines follow the document. */
export function maskScoBlocks(source: string): string {
  let out = '', at = 0, sound = '';
  for (const block of scoBlocks(source)) {
    out += source.slice(at, block.from) + source.slice(block.from, block.to).replace(/[^\n]/g, ' ');
    at = block.to;
    if (voice && block.closed) sound += '\n' + voice(source.slice(block.bodyFrom, block.bodyTo), block.line);
  }
  return out + source.slice(at) + sound;
}

export interface ScoSpan {from: number; to: number; cls: string}

/**
 * Highlight of a block body with syNo's own token classes, so the sco palette (CSS
 * .syno-sco) tints the same vocabulary. Bracketed syNo fragments ([n4 c d e]'8, ([pc4 0 4 7]))
 * are returned in `fragments`: the host highlights them as syNo code.
 */
export function scoSpans(source: string, block: ScoBlock): {spans: ScoSpan[]; fragments: {from: number; to: number}[]} {
  const spans: ScoSpan[] = [], fragments: {from: number; to: number}[] = [];
  const push = (from: number, to: number, cls: string) => spans.push({from, to, cls: 'syno-' + cls});
  push(block.from, block.bodyFrom, 'message');
  if (block.closed) push(block.to - 1, block.to, 'message');
  const lineRe = /[^\n]*/g;
  for (let at = block.bodyFrom; at < block.bodyTo;) {
    lineRe.lastIndex = at;
    const line = lineRe.exec(source)![0].slice(0, block.bodyTo - at);
    let afterTime = false, afterAlias = false;
    for (const m of line.matchAll(/^\s*#(?:\s.*)?$|"[^"]*"?|[[(]|[^\s;,"[(]+|[;,]/g)) {
      const from = at + m.index!, w = m[0];
      if (w === '[' || w === '(') {
        let depth = 0, end = from;
        for (; end < at + line.length; end++) { if ('[('.includes(source[end])) depth++; else if (')]'.includes(source[end]) && --depth === 0) { end++; break; } }
        while (end < at + line.length && !/[\s;]/.test(source[end])) end++;
        fragments.push({from, to: end});
        // matchAll cannot skip ahead: tokens inside the fragment are dropped below
        afterTime = false; continue;
      }
      if (fragments.some(f => from >= f.from && from < f.to)) continue;
      const lib = afterAlias && /^[a-z]/.test(w); afterAlias = w[0] === '@';
      const cls = lib ? 'atom' : /^\s*#(\s|$)/.test(w) ? 'comment'
        : w[0] === '"' ? 'text'
        : w === '§' ? 'message'
        : /^[!@]/.test(w) ? 'directive'
        : /^[;,|]$/.test(w) ? 'punctuation'
        : w[0] === '#' || w[0] === '=' ? 'param'
        : /^\d+(\.\d+)?(-\d+(\.\d+)?)?$/.test(w) ? (afterTime = true, 'timeshift')
        : /^\d*(\.\d+)?:\d*(\.\d+)?$/.test(w) ? 'number'
        : /^(pppp|ppp|pp|p|mp|mf|f|ff|fff|ffff)$/.test(w) ? 'intensity'
        : /^[A-G](#|b|n)?-?\d$/.test(w) ? 'pitch'
        : /^(\^|8va|<>|<o>|o)$/.test(w) ? 'modifier'
        : afterTime ? (afterTime = false, 'process')
        : 'name';
      push(from, from + w.length, cls);
    }
    at += line.length + 1;
  }
  return {spans, fragments};
}
