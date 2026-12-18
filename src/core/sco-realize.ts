/**
 * syNo realizes sco's pitch/time fragments with its own compiler, so a score reads every
 * clef ([n], [n4], [pc4], [m]) and time form (' : talea …) exactly as sound does.
 * Imported only by the SCO pod, scripts/sco-pdf.ts and tests: never part of a build.
 */
import {compile} from './parser';
import type {Realize} from '../packages/sco/index';

/** The fragment's own time suffix, after its closing bracket, decides; else the item's span divides it ('). */
function ownsTime(fragment: string): boolean {
  let depth = 0, end = 0;
  for (; end < fragment.length; end++) { if ('[('.includes(fragment[end])) depth++; else if (')]'.includes(fragment[end]) && --depth === 0) break; }
  return /['':]/.test(fragment.slice(end + 1));
}

export function synoRealizer(seed = 3181): Realize {
  return (fragment, span, tempo) => {
    // The system tempo is syNo's !b, so n-values (:n4, :n8, n3 tuplets) follow the score.
    const source = (tempo ? `!b${tempo}\n` : '') + 's' + fragment + (!ownsTime(fragment) && span !== undefined ? `'${span}` : '');
    const score = compile(source, seed, 0, 0, true);
    if (score.diagnostics.length) return {error: score.diagnostics[0].message};
    return {notes: score.events.map(e => ({t: e.t, dur: e.dur, midi: 69 + 12 * Math.log2(e.freq.start / 440)}))};
  };
}
