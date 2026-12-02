#!/usr/bin/env node
/**
 * import-csound.mjs — emit native syNo section scores from Kevin Dahan's Csound
 * reconstruction of John Chowning, *Stria* (1977).
 *
 * Usage:
 *   node tools/import-csound.mjs /tmp/stria/stria-reference.csd --write
 *   node tools/import-csound.mjs --fetch --write
 *   node tools/import-csound.mjs /tmp/stria/stria-reference.csd --stdout T466
 *   node tools/import-csound.mjs /tmp/stria/stria-reference.csd --verify
 *   node tools/import-csound.mjs /tmp/stria/stria-reference.csd --write --precision 6
 *   node tools/import-csound.mjs /tmp/stria/stria-reference.csd --write --exact
 *
 * Display precision: every emitted number is rounded to --precision decimals
 * (default 3, so 0.0557108233095435 prints as 0.056). --precision 12 or
 * --exact disables rounding and reproduces the original full-precision files.
 *
 * Output (default: sections/):
 *   T0.syn T286.syn T466.syn T610.syn T754G.syn END.syn   (self-contained, local time)
 *   Stria-CCRMA.syn                                      (all 383 events, absolute time)
 *
 * Interpretation decisions (documented in RECONSTRUCTION.md):
 *   p4 amp × p15 distance / 100        -> v (a calibration constant; ratios preserved)
 *   p5/p6/p9                           -> carrier / modulator A / modulator B Hz
 *   p7..p11 + p30/p31 GEN              -> index A/B as an affine map of the GEN shape
 *   p12/p13                            -> [function;attack,decay] time warp
 *   p14 + p29 GEN                      -> %skew
 *   p16                                -> r = 9 × p16 (send amount, approximate)
 *   p22..p25                           -> p[o ...] raw gains ×9 (9 = unity)
 *   p28/p30                            -> instrument variant (amp / index-A GEN)
 *
 * No third-party dependency. The complete Csound source is NOT copied into the
 * repository; only this interpreter and the generated native scores are written.
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PIECE = resolve(HERE, '..');
const DEFAULT_OUT = join(PIECE, 'sections');
const REFERENCE_URL = 'https://raw.githubusercontent.com/TheSoundofAIOSR/csound-web/main/stria.csd';
const REFERENCE_SHA256 = 'd11c41cf9333ca336e479af26a8e5291e448e3674fefdad151d37859c4f36be8';
const SECTION_ORDER = ['T0', 'T286', 'T466', 'T610', 'T754G', 'END'];

// (ampFunction, indexAFunction) -> syNo definition name (letters only)
const VARIANTS = [
  { amp: 2, ia: 2, name: 'vlaa' },
  { amp: 2, ia: 3, name: 'vlab' },
  { amp: 2, ia: 5, name: 'vlac' },
  { amp: 7, ia: 2, name: 'vlba' },
  { amp: 7, ia: 3, name: 'vlbb' },
];

// ---- display precision -----------------------------------------------------
// The extraction keeps full double precision in data/. The emitted native scores
// are display-rounded for legibility; 12 or more decimals is exact mode, which
// reproduces the pre-precision output byte-for-byte.
export const DEFAULT_PRECISION = 3;
export const EXACT_PRECISION = 12;
let displayPrecision = DEFAULT_PRECISION;

export function setPrecision(value = DEFAULT_PRECISION) {
  if (value === 'exact' || value === Infinity) {
    displayPrecision = EXACT_PRECISION;
    return displayPrecision;
  }
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw Error(`--precision needs a non-negative integer, got ${value}`);
  }
  displayPrecision = parsed;
  return displayPrecision;
}

export const getPrecision = () => displayPrecision;

export const n = (value) => {
  if (!Number.isFinite(value)) throw Error(`Not a number: ${value}`);
  if (displayPrecision < EXACT_PRECISION) {
    // Round, trim trailing zeros, print integers without .0 and normalise -0.
    const rounded = Number(value.toFixed(displayPrecision));
    return String(rounded === 0 ? 0 : rounded);
  }
  const text = String(value).replace('e+', 'e');
  return text === '-0' ? '0' : text;
};

function parseGenTables(lines) {
  const tables = new Map();
  for (const raw of lines) {
    const s = raw.trim();
    if (!/^f\d+\s/.test(s)) continue;
    const tokens = s.split(/\s+/);
    const id = Number(tokens[0].slice(1));
    const size = Number(tokens[2]);
    const gen = Number(tokens[3]);
    const args = tokens.slice(4).map(Number);
    let points;
    if (gen === 7) {
      points = [{ t: 0, v: args[0] }];
      let t = 0;
      for (let i = 1; i + 1 < args.length; i += 2) {
        t += args[i];
        points.push({ t, v: args[i + 1] });
      }
      // Csound post-normalises a positive-numbered GEN table to max|v| = 1.
      const peak = Math.max(...points.map((point) => Math.abs(point.v)));
      if (peak > 0) points = points.map((point) => ({ t: point.t, v: point.v / peak }));
      // GEN 7 zero-fills when the durations stop short of the usable table length.
      if (t < size - 1) points.push({ t: size - 1, v: 0 });
    } else if (gen === 27) {
      points = [];
      for (let i = 0; i + 1 < args.length; i += 2) points.push({ t: args[i], v: args[i + 1] });
    } else if (gen === 10) {
      // a single sine harmonic: two points are enough for a normalized shape
      points = [{ t: 0, v: 0 }, { t: 0.25 * (size - 1), v: 1 }, { t: 0.5 * (size - 1), v: 0 }, { t: 0.75 * (size - 1), v: -1 }, { t: size - 1, v: 0 }];
    } else {
      throw Error(`Unsupported GEN ${gen} in f${id}`);
    }
    points.sort((a, b) => a.t - b.t);
    const usable = size - 1;
    if (points.at(-1).t > usable) throw Error(`f${id} exceeds its usable length`);
    tables.set(id, { id, gen, size, points: points.map((p) => ({ t: p.t / usable, v: p.v })) });
  }
  return tables;
}

export function parseScore(text) {
  const lines = text.split('\n');
  const scoreStart = lines.findIndex((line) => line.includes('<CsScore>'));
  const scoreEnd = lines.findIndex((line) => line.includes('</CsScore>'));
  if (scoreStart < 0 || scoreEnd < 0) throw Error('No <CsScore> block');
  const block = lines.slice(scoreStart + 1, scoreEnd);
  const tables = parseGenTables(block);
  const sections = [];
  const events = [];
  let section = null;
  let reverb = null;
  for (const raw of block) {
    const s = raw.trim();
    const marker = s.match(/^;\s*HERE BEGINS (\w+)/);
    if (marker) {
      section = marker[1];
      sections.push({ name: section, line: raw, start: null });
      continue;
    }
    if (/^i99\s/.test(s)) {
      const tokens = s.split(/\s+/);
      reverb = { p2: Number(tokens[1]), p3: Number(tokens[2]) };
      if (section) sections.find((item) => item.name === section).start = reverb.p2;
      continue;
    }
    if (!/^i1\s/.test(s)) continue;
    const tokens = s.split(/\s+/);
    const p = (k) => Number(tokens[k - 1]); // p2 -> tokens[1]
    events.push({
      section,
      onset: p(2), duration: p(3), amp: p(4), carrier: p(5), fmA: p(6), ia1: p(7), ia2: p(8),
      fmB: p(9), ib1: p(10), ib2: p(11), attack: p(12), decay: p(13), skew: p(14), distance: p(15),
      reverb: p(16), channels: [p(22), p(23), p(24), p(25)], ampFunc: p(28), skewFunc: p(29), iaFunc: p(30), ibFunc: p(31),
    });
  }
  for (const item of sections) if (item.start === null) throw Error(`Section ${item.name} has no i99 reverb call`);
  if (events.length !== 383) throw Error(`Expected 383 i1 events, found ${events.length}`);
  if (events.some((event) => event.ibFunc !== 4)) throw Error('Unexpected index-B GEN id (expected f4 everywhere)');
  if (events.some((event) => event.skewFunc !== 6)) throw Error('Unexpected skew GEN id (expected f6 everywhere)');
  return { tables, sections, events, reverb };
}

const usedTableIds = (events) => [...new Set(events.flatMap((event) => [event.ampFunc, event.skewFunc, event.iaFunc, event.ibFunc]))].sort((a, b) => a - b);
// Definition names are letters only (syNo identifiers), so map the Csound ids.
const GEN_NAMES = { 2: 'gena', 3: 'genb', 4: 'genc', 5: 'gend', 6: 'gene', 7: 'genf' };
const tableName = (id) => { const name = GEN_NAMES[id]; if (!name) throw Error(`No syNo function name for Csound f${id}`); return name; };

function emitFunctions(tables, ids) {
  const lines = ['# GEN functions recovered from the Csound f-tables (shape only: syNo fits them to each gate).'];
  for (const id of ids) {
    const table = tables.get(id);
    if (!table) throw Error(`Missing Csound f${id}`);
    const points = table.points.map((point) => `${n(+point.t.toFixed(9))}:${n(point.v)}`).join(' ');
    lines.push(`${tableName(id)}=[${points}]`);
  }
  return lines.join('\n');
}

const variantFor = (event) => VARIANTS.find((variant) => variant.amp === event.ampFunc && variant.ia === event.iaFunc) ?? (() => { throw Error(`No instrument for amp f${event.ampFunc} / index-A f${event.iaFunc} (event at ${event.onset}s)`); })();

function emitInstruments() {
  const lines = ['# vlna: one carrier, two parallel modulators, affine GEN indices, graph skew, four raw gains.', '# Arguments: Fc FmA ia1 ia2 attack decay FmB ib1 ib2 skew amp ch1 ch2 ch3 ch4 gate reverb'];
  for (const variant of VARIANTS) {
    lines.push(`${variant.name}=s*:[s*i*>*[${tableName(variant.ia)};*,*] s*i*>*[${tableName(4)};*5,*6]]%*[${tableName(6)};*5,*6]v*[${tableName(variant.amp)};*5,*6]p[o* * * *]'*r*`);
  }
  return lines.join('\n');
}

function eventArgs(event) {
  const volume = (event.amp * event.distance) / 100;
  return [
    event.carrier, event.fmA, event.ia1, event.ia2, event.attack, event.decay,
    event.fmB, event.ib1, event.ib2, event.skew, volume,
    ...event.channels.map((gain) => gain * 9),
    event.duration, event.reverb * 9,
  ].map(n);
}

function emitEvent(event, origin) {
  const onset = event.onset - origin;
  if (onset < 0) throw Error(`Negative onset ${onset} in ${event.section}`);
  return `${n(+onset.toFixed(12))}${variantFor(event).name}${eventArgs(event).join(',')}`;
}

function header({ section, source, sha, start, tables, events }) {
  return [
    `# AUTO-GENERATED by tools/import-csound.mjs — do not edit by hand.`,
    `# Source: ${source}`,
    `# SHA-256: ${sha}`,
    `# Section: ${section}${start ? ` · section origin ${n(start)} s` : ''}`,
    `# Mapping: see the header of tools/import-csound.mjs, PROVENANCE.md and RECONSTRUCTION.md.`,
    `# The musical work is John Chowning's; this is a research reconstruction of`,
    `# Kevin Dahan's Csound realisation (2007/2009/2010), not a copy of the recording.`,
    `!spk[[1 -1 0 -1] [2 1 0 -1] [3 1 0 1] [4 -1 0 1]]`,
    `!t[Stria · ${section} · reconstruction]`,
    '',
    emitFunctions(tables, usedTableIds(events)),
    '',
    emitInstruments(),
    '',
    `# ${section} events`,
  ].join('\n');
}

export function buildSection({ section, tables, events, source = sections_source, sha = sections_sha }) {
  const start = section.start;
  const own = events.filter((event) => event.section === section.name);
  const body = own.map((event) => emitEvent(event, start)).join('\n');
  const text = `${header({ section: section.name, source, sha, start, tables, events })}\n${body}\n`;
  return { name: section.name, text, count: own.length };
}

export function buildFull({ tables, sections, events, source = sections_source, sha = sections_sha }) {
  const lines = [
    '# AUTO-GENERATED by tools/import-csound.mjs — do not edit by hand.',
    `# Source: ${source}`,
    `# SHA-256: ${sha}`,
    '# Complete arrangement: 383 instrumental elements, timestamped in seconds.',
    '# GEN functions and the five vlna variants are defined once; every element',
    '# names its own onset in absolute seconds (sections overlap, so no ; waits).',
    '# The musical work is John Chowning\'s; this is a research reconstruction of',
    '# Kevin Dahan\'s Csound realisation (2007/2009/2010). Rights pending;',
    '# see PROVENANCE.md. Replace the single !spk line to change the output.',
    '!spk[[1 -1 0 -1] [2 1 0 -1] [3 1 0 1] [4 -1 0 1]]',
    '!t[Stria · complete reconstruction · 383 elements]',
    '',
    emitFunctions(tables, usedTableIds(events)),
    '',
    emitInstruments(),
    '',
  ];
  for (const section of sections) {
    lines.push(`# ${section.name} · origin ${n(section.start)} s`);
    for (const event of events.filter((item) => item.section === section.name)) lines.push(emitEvent(event, 0));
  }
  return lines.join('\n') + '\n';
}

// ---------------------------------------------------------------------------
let sections_source = REFERENCE_URL;
let sections_sha = REFERENCE_SHA256;

function main() {
  const args = process.argv.slice(2);
  const option = (name) => { const index = args.indexOf(name); return index >= 0 ? args[index + 1] : null; };
  const valueOptions = new Set(['--precision', '--stdout', '--dir']);
  const fetchMode = args.includes('--fetch');
  const write = args.includes('--write');
  const verify = args.includes('--verify');
  const stdoutSection = option('--stdout');
  const outDir = option('--dir') ?? DEFAULT_OUT;
  if (args.includes('--exact')) setPrecision('exact');
  else if (option('--precision') !== null) setPrecision(option('--precision'));
  const pathArg = args.find((arg, index) => !arg.startsWith('--') && !valueOptions.has(args[index - 1]));

  let text;
  if (fetchMode) {
    throw Error('--fetch must be run through `node --experimental-fetch`; download the reference with curl or pass its path instead.');
  } else if (pathArg) {
    text = readFileSync(pathArg, 'utf8');
    sections_source = pathArg;
  } else if (existsSync('/tmp/stria/stria-reference.csd')) {
    text = readFileSync('/tmp/stria/stria-reference.csd', 'utf8');
    sections_source = '/tmp/stria/stria-reference.csd';
  } else {
    throw Error('Pass the Csound reference path, e.g. node tools/import-csound.mjs /path/to/stria.csd --write');
  }
  sections_sha = createHash('sha256').update(text).digest('hex');
  if (sections_sha !== REFERENCE_SHA256) console.warn(`warning: reference SHA-256 ${sections_sha} differs from the pinned ${REFERENCE_SHA256}`);

  const score = parseScore(text);
  const built = SECTION_ORDER.map((name) => buildSection({ section: score.sections.find((item) => item.name === name), tables: score.tables, events: score.events }));
  const full = buildFull({ tables: score.tables, sections: score.sections, events: score.events });

  const summary = built.map((item) => `${item.name}: ${item.count} events, ${item.text.length} chars`);
  console.log(`Reference: ${sections_source}\nSHA-256: ${sections_sha}`);
  console.log(getPrecision() >= EXACT_PRECISION ? 'Display precision: exact (unrounded)' : `Display precision: ${getPrecision()} decimals`);
  console.log(summary.join('\n'));
  console.log(`Stria-CCRMA.syn: ${score.events.length} events, ${full.length} chars`);
  if (verify) {
    const total = built.reduce((sum, item) => sum + item.count, 0);
    console.log(`Verify: ${total === 383 ? 'OK' : 'MISMATCH'} — ${total}/383 events, ${built.length}/6 sections, full score ${full.length} chars`);
    if (total !== 383) process.exitCode = 1;
  }
  if (stdoutSection) {
    const item = built.find((candidate) => candidate.name === stdoutSection);
    if (!item) throw Error(`Unknown section ${stdoutSection}`);
    process.stdout.write(item.text);
    return;
  }
  if (write) {
    mkdirSync(outDir, { recursive: true });
    for (const item of built) writeFileSync(join(outDir, `${item.name}.syn`), item.text);
    writeFileSync(join(PIECE, 'Stria-CCRMA.syn'), full);
    console.log(`Wrote ${built.length} section files to ${outDir} and Stria-CCRMA.syn to the piece root`);
  } else {
    console.log('Dry run. Add --write to generate the section scores.');
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
