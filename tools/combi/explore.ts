// SPDX-License-Identifier: 0BSD
import {readFileSync} from 'node:fs';
import {basename} from 'node:path';
import {compile} from '../../src/core/parser';
import {catalogue, randomCombination, type CombiContext} from '../../src/core/combinatorics';

const args = process.argv.slice(2);
const file = args.find(a => !a.startsWith('--'));
const flag = (name: string) => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
};
if (!file) {
  console.error('usage: npx tsx tools/combi/explore.ts <score.syn> [--hz 220] [--gate "\'1"] [--max 4] [--random 8]');
  process.exit(1);
}
const source = readFileSync(file, 'utf8');
const score = compile(source, 3181);
if (score.diagnostics.length) {
  console.error(`${basename(file)} does not compile: ${score.diagnostics[0].message}`);
  process.exit(1);
}
const first = score.events.find(event => event.wave !== 'n');
const hz = Number(flag('--hz') ?? (first ? Math.round(first.freq.start * 10) / 10 : 220));
const gate = flag('--gate') ?? "'1";
const maxLevel = Number(flag('--max') ?? 4);
const sampleMatch = source.match(/\[\s*((?:github:)?[A-Za-z][A-Za-z0-9_.-]*\/[A-Za-z0-9_.-]+)\s+([A-Za-z0-9_.-]+)\s*\]/);
const context: CombiContext = {
  hz: Number.isFinite(hz) && hz > 0 ? hz : 220,
  gate,
  seed: 3181,
  ...(sampleMatch ? {sample: {repo: sampleMatch[1], name: sampleMatch[2]}} : {}),
};

const entries = catalogue(context, source).filter(entry => entry.level <= maxLevel);
const invalid = entries.filter(entry => !entry.valid);
console.log(`COMBINATORICS · ${basename(file)} · ${score.duration.toFixed(2)} s · ${score.events.length} events · ${score.sections?.length ?? 0} sections`);
console.log(`context: hz ${context.hz} · gate ${gate}${context.sample ? ` · sample ${context.sample.repo}/${context.sample.name}` : ''} · ${entries.length} combinations${invalid.length ? ` · ${invalid.length} invalid` : ''}`);

for (let level = 0; level <= maxLevel; level++) {
  const layer = entries.filter(entry => entry.level === level);
  if (!layer.length) continue;
  console.log(`\nL${level}`);
  for (const entry of layer) {
    const mark = entry.used ? '*' : ' ';
    console.log(`${mark} ${entry.id.padEnd(22)} ${entry.syntax}`);
    console.log(`  ${entry.label}${entry.requires === 'sample' && !context.sample ? ' · needs a sample' : ''}${entry.valid ? '' : ` · INVALID: ${entry.error}`}`);
  }
}

const count = Number(flag('--random') ?? 0);
if (count > 0) {
  console.log(`\nRANDOM MIXES · level ${maxLevel}`);
  for (let index = 0; index < count; index++) {
    const entry = randomCombination(context, maxLevel, 3181 + index);
    console.log(entry ? `${entry.syntax}\n  ${entry.id} · compiles` : `seed ${3181 + index}: no valid mix`);
  }
}
