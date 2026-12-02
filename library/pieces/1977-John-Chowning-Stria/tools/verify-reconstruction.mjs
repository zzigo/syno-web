#!/usr/bin/env node
/**
 * verify-reconstruction.mjs — check the generated native scores against the
 * numeric extraction of Kevin Dahan's Csound reference.
 *
 * Usage:
 *   node tools/verify-reconstruction.mjs /tmp/stria/stria-reference.csd
 *   node tools/verify-reconstruction.mjs --offline     (data JSON + files only)
 *   node tools/verify-reconstruction.mjs /tmp/stria/stria-reference.csd --precision 6
 *   node tools/verify-reconstruction.mjs /tmp/stria/stria-reference.csd --exact
 *
 * The default display precision is 3 decimals, matching import-csound.mjs; the
 * comparison tolerances below absorb that rounding.
 *
 * Checks, without compiling syNo:
 *   1. Six section files and Stria-CCRMA.syn exist and hold 383 call events.
 *   2. Per-section counts and extents agree with data/section-timing.json.
 *   3. Every call carries exactly 17 arguments and a supported vlna variant.
 *   4. The generated text is byte-identical to a fresh build from the reference
 *      (when the reference path is given).
 *   5. The complete score spans 0–949 s and the maximum polyphony is 26 voices
 *      (78 synthesis oscillators).
 * Exit code 0 on success, 1 on any mismatch.
 */

import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseScore, buildSection, buildFull, setPrecision } from './import-csound.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const PIECE = resolve(HERE, '..');
const SECTIONS = ['T0', 'T286', 'T466', 'T610', 'T754G', 'END'];
const problems = [];
const check = (condition, message) => { if (!condition) problems.push(message); };

const argv = process.argv.slice(2);
const option = (name) => { const index = argv.indexOf(name); return index >= 0 ? argv[index + 1] : null; };
const valueOptions = new Set(['--precision', '--stdout']);
if (argv.includes('--exact')) setPrecision('exact');
else if (option('--precision') !== null) setPrecision(option('--precision'));
const reference = argv.find((arg, index) => !arg.startsWith('--') && !valueOptions.has(argv[index - 1]));
// Rounded display values can move an onset+duration end by up to 0.001 s.
const DISPLAY_EPSILON = 0.002;

const timing = JSON.parse(readFileSync(join(PIECE, 'data/section-timing.json'), 'utf8'));
const stats = JSON.parse(readFileSync(join(PIECE, 'data/score-stats.json'), 'utf8'));

const callPattern = /^(?:\d+(?:\.\d+)?)?(vlaa|vlab|vlac|vlba|vlbb)([0-9.,eE+-]+)$/;
function readEvents(text) {
  const events = [];
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const match = trimmed.match(callPattern);
    if (!match) continue;
    const args = match[2].split(',').map(Number);
    const onset = Number(trimmed.slice(0, trimmed.indexOf(match[1])) || 0);
    events.push({ onset, args, variant: match[1], duration: args[15] });
    if (args.length !== 17) problems.push(`${match[1]} call at ${onset}s has ${args.length} arguments`);
    if (args.some((value) => !Number.isFinite(value))) problems.push(`${match[1]} call at ${onset}s has a non-numeric argument`);
  }
  return events;
}

const all = [];
for (const name of SECTIONS) {
  const path = join(PIECE, 'sections', `${name}.syn`);
  check(existsSync(path), `missing sections/${name}.syn`);
  if (!existsSync(path)) continue;
  const text = readFileSync(path, 'utf8');
  const events = readEvents(text);
  const expected = timing.sections.find((section) => section.name === name);
  check(events.length === expected.voices.count, `${name}: ${events.length} events, expected ${expected.voices.count}`);
  const ends = events.map((event) => event.onset + event.args[15]);
  if (events.length) check(Math.abs(Math.max(...ends) - (expected.voices.latestEnd - expected.reverb.p2_start)) < DISPLAY_EPSILON, `${name}: end ${Math.max(...ends)} does not match the reference extent`);
  all.push(...events.map((event) => ({ ...event, section: name, absolute: event.onset + expected.reverb.p2_start })));
  check(text.includes('!spk[[1 -1 0 -1] [2 1 0 -1] [3 1 0 1] [4 -1 0 1]]'), `${name}: missing four-speaker layout`);
}

const fullPath = join(PIECE, 'Stria-CCRMA.syn');
check(existsSync(fullPath), 'missing Stria-CCRMA.syn');
if (existsSync(fullPath)) {
  const full = readFileSync(fullPath, 'utf8');
  const events = readEvents(full);
  check(events.length === 383, `Stria-CCRMA.syn: ${events.length} events, expected 383`);
  const end = Math.max(...events.map((event) => event.onset + event.args[15]));
  check(Math.abs(end - 949) < DISPLAY_EPSILON, `Stria-CCRMA.syn: end ${end}, expected 949`);
  // Maximum polyphony: half-open [onset, onset+duration), ends before starts.
  const edges = events.flatMap((event) => [[event.onset, 1], [event.onset + event.args[15], -1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let voices = 0, peak = 0;
  for (const [, delta] of edges) { voices += delta; peak = Math.max(peak, voices); }
  check(peak === stats.maxSimultaneousVoices.value, `polyphony ${peak}, expected ${stats.maxSimultaneousVoices.value}`);
  const oscillatorValue = typeof stats.maxSimultaneousSynthesisOscillators === 'object' ? stats.maxSimultaneousSynthesisOscillators.value : stats.maxSimultaneousSynthesisOscillators;
  check(peak * 3 === oscillatorValue, `oscillators ${peak * 3}, expected ${oscillatorValue}`);
  check(Math.max(...events.map((event) => event.onset)) > 900, 'last onset should be late in END');
}

if (reference) {
  const text = readFileSync(reference, 'utf8');
  const score = parseScore(text);
  for (const name of SECTIONS) {
    const fresh = buildSection({ section: score.sections.find((section) => section.name === name), tables: score.tables, events: score.events, source: reference });
    const onDisk = readFileSync(join(PIECE, 'sections', `${name}.syn`), 'utf8');
    check(onDisk === fresh.text, `${name}.syn differs from a fresh build of ${reference}`);
  }
  const full = buildFull({ tables: score.tables, sections: score.sections, events: score.events, source: reference });
  check(readFileSync(fullPath, 'utf8') === full, 'Stria-CCRMA.syn differs from a fresh build');
}

const total = all.length;
check(total === 383, `section files hold ${total} events, expected 383`);
console.log(`Events: ${total} · sections: ${SECTIONS.length} · full score: ${existsSync(fullPath) ? 'present' : 'missing'}`);
if (problems.length) {
  console.error(`\n${problems.length} problem(s):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exitCode = 1;
} else {
  console.log('OK — generated native scores agree with the reference extraction.');
}
