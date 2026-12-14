// SPDX-License-Identifier: 0BSD
// Temporal growth prototype: a vertical 1 s seed becomes sections of 1 s each.
// The human phrase stays untouched; every new section is a varied copy (transposed,
// re-timbred), separated by `;`. This is the host-side answer to the form budget:
// 1 s -> 2 s -> 3 s -> 4 s, not another layer at t=0.
//
// Run: npx tsx tools/laws/temporal.ts [score.syn]
import {compile} from '../../src/core/parser.ts';
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';

const file = process.argv[2] ?? new URL('../../library/autocode/agentic-laws/09-Host-law-1-keep-making-music.syn', import.meta.url).pathname;
const source = readFileSync(file, 'utf8');

const stripAgents = (text: string) => text
  .replace(/&(?:\d+)?(?::\d+)?(?:'[^[]*)?\[[^\]]*\]/g, '')
  .replace(/&(?:\d+)?(?::\d+)?/g, '');

const firstPhrase = (text: string) => {
  const kept: string[] = [];
  for (const line of text.split('\n')) {
    if (/^\s*;/.test(line)) break;
    if (/^\s*!/.test(line)) continue; // no duplicate title/tempo headers
    kept.push(line);
  }
  return stripAgents(kept.join('\n')).trim();
};

const transform = (text: string, semitones: number, swap: boolean) => {
  const ratio = 2 ** (semitones / 12);
  const next: Record<string, string> = {s: 't', t: 'a', a: 'q', q: 's'};
  let out = text.replace(/([staq])(\d+(?:\.\d*)?|\.\d+)/g, (m, wave, n) =>
    `${wave}${String(Math.round(Number(n) * ratio * 10) / 10)}`);
  if (swap) out = out.replace(/(^|[^A-Za-z_])([staq])(?=\d)/g, (m, pre, wave) => pre + next[wave]);
  return out;
};

const phrase = firstPhrase(source);
if (!phrase) { console.error('No phrase found.'); process.exit(1); }
mkdirSync(new URL('../../output/laws/', import.meta.url), {recursive: true});

const intervals = [7, 5, 3];
let current = source.trimEnd();
for (let i = 0; i < intervals.length; i++) {
  const copy = transform(phrase, intervals[i], i % 2 === 0);
  current = `${current}\n;\n${copy}\n`;
  const score = compile(current, 3181);
  if (score.diagnostics.length) { console.error(`section ${i + 1}:`, score.diagnostics[0].message); process.exit(1); }
  const path = new URL(`../../output/laws/temporal-0${i + 1}.syn`, import.meta.url).pathname;
  writeFileSync(path, current);
  console.log(`section ${i + 1} · total ${score.duration.toFixed(2)} s · ${score.events.length} events · ${score.sections?.length ?? 0} named section(s) · ${path.replace(process.cwd() + '/', '')}`);
}
