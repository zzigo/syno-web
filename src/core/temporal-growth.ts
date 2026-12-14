// SPDX-License-Identifier: 0BSD
// Temporal growth for weighted &k scopes: when the region has no span, a new
// section is added instead of another simultaneous layer. The human phrase stays
// untouched; the new section is a transposed, re-timbred continuation separated by
// `;`, so the score can grow 1 s -> 2 s -> 3 s without thickening the first second.
import {compile, eventData} from './parser';

const stripAgents = (text: string) => text
  .replace(/&(?:\d+)?(?::\d+)?(?:'[^[]*)?\[[^\]]*\]/g, '')
  .replace(/&(?:\d+)?(?::\d+)?/g, '');

/** The first written phrase, without headers or comments. */
function firstPhrase(source: string): string | undefined {
  const kept: string[] = [];
  for (const line of source.split('\n')) {
    if (/^\s*;/.test(line)) break;
    if (/^\s*!/.test(line)) continue;
    if (/^\s*#/.test(line)) continue;
    kept.push(line);
  }
  const text = stripAgents(kept.join('\n')).trim();
  return text || undefined;
}

const NEXT_WAVE: Record<string, string> = {s: 't', t: 'a', a: 'q', q: 's'};

/** Transpose the tonal carrier and its modulators together; optionally change the wave. */
function vary(text: string, semitones: number, swap: boolean): string {
  const ratio = 2 ** (semitones / 12);
  let out = text.replace(/([staq])(\d+(?:\.\d*)?|\.\d+)/g, (m, wave, n) =>
    `${wave}${String(Math.round(Number(n) * ratio * 10) / 10)}`);
  if (swap) out = out.replace(/(^|[^A-Za-z_])([staq])(?=\d)/g, (m, pre, wave) => pre + NEXT_WAVE[wave]);
  return out;
}

export interface TemporalGrowth { source: string; duration: number; added: number }

/**
 * Append one varied section to a short score. `current` is the live source;
 * `seedSource` is the human phrase used as the section's material (so earlier
 * agent layers do not get copied). Returns undefined when the score already has
 * span, the phrase is too long, or the result does not compile.
 */
export function temporalSection(current: string, seedSource: string, seed = 3181, level = 3): TemporalGrowth | undefined {
  const base = compile(current, seed);
  if (base.diagnostics.length || base.duration >= 6) return undefined;
  const phrase = firstPhrase(seedSource);
  if (!phrase) return undefined;
  const phraseScore = compile(phrase, seed);
  if (phraseScore.diagnostics.length || phraseScore.duration <= 0 || phraseScore.duration > 8) return undefined;

  const sections = (current.match(/^\s*;/gm) ?? []).length;
  const intervals = [7, 5, 3, 2, 9, 10, 1, 6, 11];
  const copy = vary(phrase, intervals[(level - 1 + sections + intervals.length) % intervals.length], (level + sections) % 2 === 0);
  const next = `${current.trimEnd()}\n;\n# temporal growth · new section\n${copy}\n`;
  const after = compile(next, seed);
  if (after.diagnostics.length || after.duration <= base.duration + 0.05) return undefined;

  // The old sentence must remain exactly the old sentence; the new section is after it.
  const beforeData = eventData(base), afterData = eventData(after);
  for (let i = 0; i < beforeData.length; i++) {
    if (JSON.stringify(beforeData[i]) !== JSON.stringify(afterData[i])) return undefined;
  }
  if (after.events.length > 512 || after.duration > 120) return undefined;
  return {source: next, duration: after.duration, added: after.events.length - base.events.length};
}
