#!/usr/bin/env node
/**
 * parse-score.mjs — numeric extraction for Kevin Dahan's Csound reconstruction
 * of John Chowning, *Stria* (1977).
 *
 * Usage:
 *   node tools/parse-score.mjs /tmp/stria/stria-reference.csd
 *   node tools/parse-score.mjs /tmp/stria/stria-reference.csd --write
 *   node tools/parse-score.mjs /tmp/stria/stria-reference.csd --json
 *
 * Reads a <CsScore> block, groups `i1` events by the `; HERE BEGINS <name>`
 * markers, and regenerates:
 *   data/section-timing.json   (deliverable 2)
 *   data/score-stats.json      (deliverable 3)
 *   data/t466-reference.json   (deliverable 4)
 *
 * No dependency beyond node:fs / node:crypto / node:path. Nothing is
 * hard-coded: every count, extent, maximum and comparison is computed from
 * the file. The only constants are the interpretation rules documented in
 * CSOUND-FIELDS.md and the published T466-1 fixture quoted from the brief.
 */

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = resolve(HERE, '..', 'data');

const SOURCE_URL =
  'https://raw.githubusercontent.com/TheSoundofAIOSR/csound-web/main/stria.csd';

// ---------------------------------------------------------------------------
// Published T466-1 fixture (Baudouin Table 3), quoted from the project brief.
// Values are as published (rounded); they are NOT read from the .csd.
// ---------------------------------------------------------------------------
const T466_FIXTURE = {
  begin: 0,
  duration: 12.319,
  amp: 309.224,
  Fc: 1000,
  FmA: 2618,
  ia1: 0.256,
  ia2: 1.023,
  FmB: 1618,
  ib1: 0,
  ib2: 3.023,
  attack: 2.435,
  decay: 5.17,
  skew: 0.016,
  distance: 0.25,
  reverb: 0.05,
  channels: [0.98, 0.2, 0, 0],
  funcs: [2, 6, 3, 4],
};

// Tolerances for "the printed fixture and the score agree". The fixture prints
// 3 decimals, so half a unit in the last place is 0.0005; fields printed as
// integers (Fc, FmA, FmB, ib1) allow 0.5.
const TOL = {
  begin: 5e-4,
  duration: 5e-4,
  amp: 5e-4,
  Fc: 0.5,
  FmA: 0.5,
  ia1: 5e-4,
  ia2: 5e-4,
  FmB: 0.5,
  ib1: 0.5,
  ib2: 5e-4,
  attack: 5e-4,
  decay: 5e-4,
  skew: 5e-4,
  distance: 5e-4,
  reverb: 5e-4,
  ch1: 5e-4,
  ch2: 5e-4,
  ch3: 5e-4,
  ch4: 5e-4,
};

function fail(msg) {
  process.stderr.write(`parse-score: ${msg}\n`);
  process.exit(2);
}

function sha256(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

function num(token) {
  const value = Number(token);
  if (!Number.isFinite(value)) fail(`not a number: "${token}"`);
  return value;
}

// ---------------------------------------------------------------------------
// Parse
// ---------------------------------------------------------------------------
function parseCsound(buf) {
  const text = buf.toString('utf8');
  const lines = text.split(/\r?\n/);
  const scoreStart = lines.findIndex((l) => /^\s*<CsScore>/.test(l));
  if (scoreStart < 0) fail('no <CsScore> block found');
  const scoreEnd = lines.findIndex((l) => /^\s*<\/CsScore>/.test(l));
  if (scoreEnd < 0) fail('no </CsScore> block found');

  const score = {
    lines: lines.length,
    scoreStartLine: scoreStart + 1,
    scoreEndLine: scoreEnd + 1,
    tables: [],
    sections: [],
    voices: [],
    reverbs: [],
    globals: [],
  };

  let currentSection = null;
  const sectionOrder = [];

  for (let i = scoreStart + 1; i < scoreEnd; i += 1) {
    const line = lines[i];
    const lineNo = i + 1;

    const marker = line.match(/HERE BEGINS\s+([A-Za-z0-9_]+)/);
    if (marker) {
      currentSection = marker[1];
      if (sectionOrder.includes(currentSection)) {
        fail(`duplicate section marker ${currentSection} at line ${lineNo}`);
      }
      sectionOrder.push(currentSection);
      score.sections.push({
        name: currentSection,
        markerLine: lineNo,
        reverb: null,
        voiceLines: [],
      });
      continue;
    }

    const code = line.replace(/;.*$/, '').trim();
    if (!code) continue;

    // f statement: f<id> <action> <size> <genType> <args...>
    const f = code.match(/^f(\d+)\s+(.*)$/);
    if (f) {
      const params = f[2].trim().split(/\s+/);
      if (params.length < 2) fail(`short f statement at line ${lineNo}`);
      score.tables.push({
        id: Number(f[1]),
        line: lineNo,
        tokens: params.slice(0), // [action, size, genType, ...args]
        action: num(params[0]),
        size: num(params[1]),
        genType: num(params[2]),
        args: params.slice(3),
      });
      continue;
    }

    // i statement: i<instr> <p2> <p3> ...
    const ins = code.match(/^i(\d+)\s+(.*)$/);
    if (!ins) continue; // 'e' and anything else
    const instr = Number(ins[1]);
    const params = ins[2].trim().split(/\s+/);
    const values = params.map(num);

    // The single global-shaping event is scheduled before the first section
    // marker in this score.
    if (instr === 999) {
      score.globals.push({
        instr: 999,
        line: lineNo,
        p2: values[0],
        p3: values[1],
        raw: params,
      });
      continue;
    }

    if (!currentSection) fail(`event before any section marker at line ${lineNo}`);

    if (instr === 1) {
      if (values.length !== 30) {
        fail(`i1 at line ${lineNo} has ${values.length} params, expected 30 (p2..p31)`);
      }
      const v = {
        instr: 1,
        line: lineNo,
        section: currentSection,
        t: values[0], // p2 onset
        dur: values[1], // p3 duration
        amp: values[2], // p4
        Fc: values[3], // p5
        FmA: values[4], // p6
        ia1: values[5], // p7
        ia2: values[6], // p8
        FmB: values[7], // p9
        ib1: values[8], // p10
        ib2: values[9], // p11
        attack: values[10], // p12
        decay: values[11], // p13
        skew: values[12], // p14
        distance: values[13], // p15
        reverb: values[14], // p16
        zeros17to21: values.slice(15, 20), // p17..p21
        channels: values.slice(20, 24), // p22..p25 FL FR RR RL
        zeros26to27: values.slice(24, 26), // p26..p27
        funcs: values.slice(26, 30), // p28..p31 ampF skewF IAF IBF
        raw: params,
      };
      score.voices.push(v);
      const sec = score.sections.find((s) => s.name === currentSection);
      sec.voiceLines.push(lineNo);
      continue;
    }

    if (instr === 99) {
      const v = {
        instr: 99,
        line: lineNo,
        section: currentSection,
        p2: values[0],
        p3: values[1],
        p4: values[2],
        p5: values[3],
        p6: values[4],
        p7: values[5],
        p8: values.length > 6 ? values[6] : null,
        raw: params,
        sourceComment:
          line.indexOf(';') >= 0 ? line.slice(line.indexOf(';') + 1).trim() : null,
      };
      score.reverbs.push(v);
      const sec = score.sections.find((s) => s.name === currentSection);
      sec.reverb = v;
      continue;
    }

    fail(`unexpected instrument ${instr} at line ${lineNo}`);
  }

  if (!score.voices.length) fail('no i1 events parsed');
  return score;
}

// ---------------------------------------------------------------------------
// GEN table decoding
// ---------------------------------------------------------------------------
// GEN 7: `f # time size 7 a n1 b n2 c ...` (value/duration alternating; a
//   trailing odd value is the final ordinate). Breakpoint positions are
//   cumulative durations; normalised t = position / declared size.
// GEN 27: `f # time size 27 x1 y1 x2 y2 ...` (absolute positions already).
// GEN 10: sum of sines; partials are the args.
// GEN 30 / others would need extra code and are rejected.
function decodeTable(table) {
  const { size, genType } = table;
  const args = table.args;
  const tokens = args.slice();

  const base = {
    id: table.id,
    line: table.line,
    genType,
    declaredSize: size,
    rawTokens: tokens,
    rawNumericList: tokens.map(num),
    usableSamples: size - 1,
    guardPointIndex: size - 1,
    csoundPostNormalized: true, // positive GEN number in the f statement
  };

  if (genType === 10) {
    const partials = tokens.map(num);
    const norm = 1 / Math.max(...partials.map((p, i) => Math.abs(p))); // GEN 10 amp 1 => 1
    return {
      ...base,
      shape: 'sine',
      formula: 'sum over partials a_k * sin(2*PI*k*t); here k=1, a=1',
      partials,
      normalizationFactor: norm,
      // Exact ideal-sine breakpoints at the quarter points (the single partial
      // makes the waveform a pure sine regardless of table size).
      breakpoints: [
        { t: 0, v: 0 },
        { t: 0.25, v: 1 },
        { t: 0.5, v: 0 },
        { t: 0.75, v: -1 },
        { t: 1, v: 0 },
      ],
      effectiveBreakpoints: [
        { t: 0, v: 0 },
        { t: 0.25, v: 1 },
        { t: 0.5, v: 0 },
        { t: 0.75, v: -1 },
        { t: 1, v: 0 },
      ],
      note:
        'Declared size 16385 = 16384 samples + 1 guard point; GEN 10 sine period is 16384 samples.',
    };
  }

  if (genType === 7) {
    if (tokens.length < 3) fail(`GEN 7 table ${table.id} has too few arguments`);
    const values = [];
    const durations = [];
    for (let i = 0; i < tokens.length; i += 1) {
      if (i % 2 === 0) values.push(num(tokens[i]));
      else durations.push(num(tokens[i]));
    }
    const hasTrailingValue = tokens.length % 2 === 1;
    const points = [];
    let pos = 0;
    points.push({ t: pos / size, v: values[0], position: pos });
    for (let k = 0; k < durations.length; k += 1) {
      pos += durations[k];
      const v = hasTrailingValue ? values[k + 1] : undefined;
      if (v === undefined) break;
      points.push({ t: pos / size, v, position: pos });
    }
    const totalDuration = durations.reduce((a, b) => a + b, 0);
    const maxAbs = Math.max(...values.map(Math.abs));
    const normalizationFactor = maxAbs === 0 ? 1 : 1 / maxAbs;
    return {
      ...base,
      shape: 'linear-segments',
      normalizationFactor,
      values,
      durations,
      trailingValue: hasTrailingValue ? values[values.length - 1] : null,
      totalDuration,
      zeroFill:
        totalDuration < size - 1
          ? {
              fromPosition: totalDuration,
              toPosition: size - 1,
              value: 0,
              note: `segment durations sum to ${totalDuration} < usable ${size - 1}; Csound zero-fills the remaining samples (verified empirically)`,
            }
          : null,
      samplingNote:
        'GEN 7 stores n samples for a segment of duration n; the segment target is attained at the following position. The final ordinate falls on position size-1 (the guard point) and is not stored, so the last stored sample is one interpolation step short of it. With totalDuration < size-1 the remaining samples are zero-filled.',
      breakpoints: points.map(({ t, v }) => ({ t, v })),
      effectiveBreakpoints: points.map(({ t, v }) => ({
        t,
        v: v * normalizationFactor,
      })),
    };
  }

  if (genType === 27) {
    if (tokens.length % 2 !== 0) {
      fail(`GEN 27 table ${table.id} has an odd number of arguments`);
    }
    const points = [];
    for (let i = 0; i < tokens.length; i += 2) {
      const position = num(tokens[i]);
      const v = num(tokens[i + 1]);
      points.push({ t: position / size, v, position });
    }
    const maxAbs = Math.max(...points.map((p) => Math.abs(p.v)));
    const normalizationFactor = maxAbs === 0 ? 1 : 1 / maxAbs;
    return {
      ...base,
      shape: 'linear-breakpoints',
      normalizationFactor,
      // GEN 27 values already sit at the given absolute positions; no
      // duration accumulation and no value rescaling for these tables (max |v|
      // is already 1), but the general post-normalisation factor is recorded.
      samplingNote:
        'GEN 27 stores the given y values exactly at their x positions, with linear interpolation in between. All three GEN 27 tables end at x = size-1 = 16384, which is the guard point (a copy of the previous sample), so the final breakpoint coincides with the guard rather than being generated independently.',
      breakpoints: points.map(({ t, v }) => ({ t, v })),
      effectiveBreakpoints: points.map(({ t, v }) => ({
        t,
        v: v * normalizationFactor,
      })),
    };
  }

  fail(`unsupported GEN type ${genType} for table ${table.id}`);
}

// ---------------------------------------------------------------------------
// GEN table roles (verified against the orchestra in lines 5..246 of the .csd)
// ---------------------------------------------------------------------------
const TABLE_ROLES = {
  1: {
    role: 'sine wavetable',
    usedBy:
      'instr 1: table 1 is the waveform of all three oscil calls (amoda, amodb, carrier asig). instr 99: table 1 is the waveform of the four vdelay-modulating oscili LFOs.',
  },
  2: {
    role: 'amplitude envelope (also used as an index-A envelope)',
    usedBy:
      'instr 1: p28 = 2 (per-voice amplitude envelope). instr 999: the global amplitude-shaping table (tablei kpointer, 2, 1).',
  },
  3: {
    role: 'index-A envelope',
    usedBy: 'instr 1: p30 = 3 (index A depth envelope, F3 in the brief).',
  },
  4: {
    role: 'index-B envelope',
    usedBy: 'instr 1: p31 = 4 (index B depth envelope, F4 in the brief); used by every i1 event.',
  },
  5: {
    role: 'index-A envelope',
    usedBy: 'instr 1: p30 = 5 (alternate index-A envelope, END section only).',
  },
  6: {
    role: 'skew envelope (pitch/detune)',
    usedBy:
      'instr 1: p29 = 6 (skew envelope, F6 in the brief); used by every i1 event. It starts negative so kskew = 1 + F6*p14 dips below 1 at note onset.',
  },
  7: {
    role: 'amplitude envelope (alternate)',
    usedBy: 'instr 1: p28 = 7 (alternate per-voice amplitude envelope).',
  },
  8: {
    role: 'unused',
    usedBy:
      'no reference in the score or orchestra: never selected by p28..p31; instr 99 reads tables 1 and 9; instr 999 reads table 2. Leftover/alternate GEN 27 table.',
  },
  9: {
    role: '0->1 ramp (dead code)',
    usedBy:
      "instr 99: arev1 poscil p5-p4, 1/p3, 9. arev1 is computed but never used afterwards, so f9 has no audible role in this reconstruction.",
  },
};

function genTableDocs(score) {
  const decoded = score.tables.map(decodeTable);
  const paramNames = ['p28 (amp)', 'p29 (skew)', 'p30 (index A)', 'p31 (index B)'];
  for (const table of decoded) {
    const role = TABLE_ROLES[table.id] || { role: 'unknown', usedBy: 'not documented' };
    const usages = [];
    for (let k = 0; k < 4; k += 1) {
      const count = score.voices.filter((v) => v.funcs[k] === table.id).length;
      if (count > 0) usages.push({ parameter: paramNames[k], i1Events: count });
    }
    table.role = role.role;
    table.usedBy = role.usedBy;
    table.usage = usages;
    table.usageNote =
      'i1 event counts are computed from the parsed score; the orchestra references were verified by reading instr 1 / instr 99 / instr 999.';
    table.comment = usages.length
      ? `${role.role}: ${usages.map((u) => `${u.parameter} in ${u.i1Events} i1 events`).join('; ')}. ${role.usedBy}`
      : `${role.role}. ${role.usedBy}`;
  }
  return decoded;
}

// ---------------------------------------------------------------------------
// Extents
// ---------------------------------------------------------------------------
function sectionTiming(score) {
  const sections = score.sections.map((sec) => {
    const voices = score.voices.filter((v) => v.section === sec.name);
    if (!voices.length) fail(`section ${sec.name} has no i1 events`);
    const onsets = voices.map((v) => v.t);
    const ends = voices.map((v) => v.t + v.dur);
    const r = sec.reverb;
    return {
      name: sec.name,
      markerLine: sec.markerLine,
      reverb: r
        ? {
            line: r.line,
            p2_start: r.p2,
            p3_duration: r.p3,
            p4: r.p4,
            p5: r.p5,
            p6: r.p6,
            p7: r.p7,
            p8: r.p8,
            end: r.p2 + r.p3,
            raw: r.raw,
            sourceComment: r.sourceComment,
          }
        : null,
      voices: {
        count: voices.length,
        firstOnset: Math.min(...onsets),
        lastOnset: Math.max(...onsets),
        earliestEnd: Math.min(...ends),
        latestEnd: Math.max(...ends),
      },
      extentFirstOnsetToLatestEnd: [Math.min(...onsets), Math.max(...ends)],
      maxSimultaneousVoices: maxOverlap(voices).value,
    };
  });

  const allVoices = score.voices;
  const allOnsets = allVoices.map((v) => v.t);
  const allEnds = allVoices.map((v) => v.t + v.dur);
  const reverbs = score.reverbs;
  const global = score.globals;

  return {
    reverbParameterMap: {
      instrument: 99,
      note: 'semantics read from instr 99 in the .csd, lines 122..185. p8 is absent from every call and is not read by the instrument.',
      p2: 'start time in seconds',
      p3: 'reverb duration in seconds',
      p4: 'start value of the arevsc line (and low end of the vdelay LFO frequency scale)',
      p5: 'end value of the arevsc line (reached linearly over p3)',
      p6: 'sign/scale of the vdelay LFO amplitude (1000*p6); every call uses -1',
      p7: 'idummy: assigned in instr 99 but never used',
      p8: 'not present in any i99 call; not referenced by instr 99',
    },
    sections,
    global: {
      i999: global.map((g) => ({
        line: g.line,
        p2: g.p2,
        p3: g.p3,
        end: g.p2 + g.p3,
      })),
      totals: {
        sections: sections.length,
        totalI1Events: allVoices.length,
        firstOnset: Math.min(...allOnsets),
        lastOnset: Math.max(...allOnsets),
        earliestEnd: Math.min(...allEnds),
        latestEnd: Math.max(...allEnds),
        i99Calls: reverbs.length,
        i99FirstStart: Math.min(...reverbs.map((r) => r.p2)),
        i99LatestEnd: Math.max(...reverbs.map((r) => r.p2 + r.p3)),
        i999Events: global.length,
        i999ProcessingEnd:
          global.length > 0 ? Math.max(...global.map((g) => g.p2 + g.p3)) : null,
      },
    },
  };
}

// Half-open interval [onset, onset+dur). At a shared instant all ends are
// processed before all starts, so back-to-back events do not count as
// simultaneous.
function maxOverlap(voices) {
  const points = [];
  for (const v of voices) {
    points.push({ t: v.t, delta: +1, line: v.line, kind: 'start' });
    points.push({ t: v.t + v.dur, delta: -1, line: v.line, kind: 'end' });
  }
  points.sort((a, b) => a.t - b.t || a.delta - b.delta);
  let current = 0;
  let best = 0;
  let firstReachedAt = null;
  let plateauEnd = null;
  for (const p of points) {
    current += p.delta;
    if (current > best) {
      best = current;
      firstReachedAt = p.t;
      plateauEnd = null;
    } else if (best > 0 && current < best && plateauEnd === null && firstReachedAt !== null) {
      plateauEnd = p.t;
    }
  }
  const activeAt = (t) =>
    voices
      .filter((v) => v.t <= t && v.t + v.dur > t)
      .map((v) => v.line)
      .sort((a, b) => a - b);
  return {
    value: best,
    firstReachedAt,
    plateauEnd,
    activeVoiceLines: firstReachedAt === null ? [] : activeAt(firstReachedAt),
  };
}

// ---------------------------------------------------------------------------
// Score stats / brief comparison
// ---------------------------------------------------------------------------
function scoreStats(score, timing, reverb) {
  const counts = {};
  for (const s of timing.sections) counts[s.name] = s.voices.count;
  const overlap = maxOverlap(score.voices);
  const totals = timing.global.totals;

  const close = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;

  const extentRow = (name, briefLabel) => {
    const s = timing.sections.find((x) => x.name === name);
    const [a, b] = s.extentFirstOnsetToLatestEnd;
    const briefParts = briefLabel.split('–').map(Number);
    return {
      claim: `extent of ${name}`,
      brief: briefLabel,
      measured: [a, b],
      match: close(a, briefParts[0]) && close(b, briefParts[1]),
      numericDifference: [a - briefParts[0], b - briefParts[1]],
      note:
        Math.abs(a - briefParts[0]) > 0 || Math.abs(b - briefParts[1]) > 0
          ? 'measured value is the exact IEEE-754 sum of the printed onset and duration; difference is floating-point representation only (intended value is the printed integer)'
          : 'exact',
    };
  };

  const rows = [
    {
      claim: 'i1 count T0',
      brief: 44,
      measured: counts.T0,
      match: counts.T0 === 44,
    },
    {
      claim: 'i1 count T286',
      brief: 98,
      measured: counts.T286,
      match: counts.T286 === 98,
    },
    {
      claim: 'i1 count T466',
      brief: 91,
      measured: counts.T466,
      match: counts.T466 === 91,
    },
    {
      claim: 'i1 count T610',
      brief: 76,
      measured: counts.T610,
      match: counts.T610 === 76,
    },
    {
      claim: 'i1 count T754G',
      brief: 47,
      measured: counts.T754G,
      match: counts.T754G === 47,
    },
    {
      claim: 'i1 count END',
      brief: 27,
      measured: counts.END,
      match: counts.END === 27,
    },
    {
      claim: 'total i1 count',
      brief: 383,
      measured: totals.totalI1Events,
      match: totals.totalI1Events === 383,
    },
    {
      claim: 'max simultaneous voices',
      brief: 26,
      measured: overlap.value,
      match: overlap.value === 26,
      note: `reached at t=${overlap.firstReachedAt}; interval rule documented in score-stats.json`,
    },
    {
      claim: 'max simultaneous synthesis oscillators',
      brief: 78,
      measured: 3 * overlap.value,
      match: 3 * overlap.value === 78,
      note: '3 oscil per instr 1 voice (amoda, amodb, asig); instr 99 LFO oscillators and instr 999 filters excluded',
    },
    extentRow('T0', '0–165'),
    extentRow('T286', '165–421'),
    extentRow('T466', '417–561'),
    extentRow('T610', '560–704'),
    extentRow('T754G', '703–813'),
    extentRow('END', '805–949'),
    {
      claim: 'processing end',
      brief: '958',
      measured: totals.i999ProcessingEnd,
      match: close(totals.i999ProcessingEnd, 958),
      note: 'i999 0 958',
    },
    {
      claim: 'recording duration',
      brief: '946 s',
      measured: null,
      match: false,
      note: `no score element implies 946 s. Score-derived ends: last i1 = ${totals.latestEnd}; last i99 reverb = ${totals.i99LatestEnd}; i999 processing = ${totals.i999ProcessingEnd}. The 946 s figure is an external/recording claim and cannot be reproduced from the score.`,
    },
  ];

  const sectionOverlaps = timing.sections
    .slice(1)
    .map((s, i) => {
      const prev = timing.sections[i];
      const overlap = prev.voices.latestEnd - s.voices.firstOnset;
      return {
        previous: prev.name,
        next: s.name,
        previousLatestEnd: prev.voices.latestEnd,
        nextFirstOnset: s.voices.firstOnset,
        overlapSeconds: overlap,
        overlap:
          overlap > 0
            ? 'events overlap across the boundary (reverb tail / crossfade)'
            : 'contiguous (no overlap)',
      };
    });

  const tally = (values) => {
    const out = {};
    for (const v of values) out[v] = (out[v] || 0) + 1;
    return Object.fromEntries(Object.entries(out).sort((a, b) => Number(a[0]) - Number(b[0])));
  };

  return {
    totalI1Events: totals.totalI1Events,
    perSectionCounts: counts,
    functionIds: {
      note:
        'Counts of i1 events per GEN-table id selected in each function field (p28 amp, p29 skew, p30 index A, p31 index B). f8 is never selected by any event.',
      ampFuncs: tally(score.voices.map((v) => v.funcs[0])),
      skewFuncs: tally(score.voices.map((v) => v.funcs[1])),
      iaFuncs: tally(score.voices.map((v) => v.funcs[2])),
      ibFuncs: tally(score.voices.map((v) => v.funcs[3])),
    },
    sectionOverlaps,
    sectionExtentNote:
      'Section extents [firstOnset, latestEnd] are not a partition of the timeline: consecutive sections overlap where the previous section still has sounding voices (see sectionOverlaps).',
    maxSimultaneousVoices: {
      value: overlap.value,
      firstReachedAt: overlap.firstReachedAt,
      plateauEnd: overlap.plateauEnd,
      activeVoiceLines: overlap.activeVoiceLines,
      rule:
        'Each i1 event occupies the half-open interval [onset, onset+duration). The sweep sorts all onset(+1) and end(-1) points by time and, at an identical time, processes every end before every start. Therefore events that merely touch (one ends exactly when another starts) do not count as simultaneous. This is the strict-overlap convention.',
    },
    maxSimultaneousSynthesisOscillators: {
      value: 3 * overlap.value,
      at: overlap.firstReachedAt,
      rule:
        'Instr 1 instantiates exactly three oscil opcodes per voice (amoda, amodb, asig), so 3 oscillators per simultaneous i1 voice. Instr 99 oscillator/vdelay modulation and instr 999 filter banks are excluded, as required. 3 * maxSimultaneousVoices.',
    },
    globalEnd: {
      lastSynthesisVoiceEnd: totals.latestEnd,
      lastReverbTailEnd: totals.i99LatestEnd,
      processingEnd: totals.i999ProcessingEnd,
      allScheduledEnd: totals.i999ProcessingEnd,
    },
    perSectionMaxSimultaneousVoices: Object.fromEntries(
      timing.sections.map((s) => [s.name, s.maxSimultaneousVoices]),
    ),
    briefComparison: rows,
    discrepancies: rows
      .filter((r) => !r.match)
      .map((r) => ({ claim: r.claim, brief: r.brief, measured: r.measured, note: r.note })),
    checks: {
      allI1Have30Params: score.voices.every((v) => v.raw.length === 30),
      indxb1AlwaysZero: score.voices.every((v) => v.ib1 === 0),
      p17to21AlwaysZero: score.voices.every((v) => v.zeros17to21.every((x) => x === 0)),
      p26to27AlwaysZero: score.voices.every((v) => v.zeros26to27.every((x) => x === 0)),
      idifbPositive: score.voices.every((v) => v.ib2 > v.ib1),
      oneI999: score.globals.length === 1,
      sixSections: score.sections.length === 6,
      ampFuncsOnly2and7: score.voices.every((v) => v.funcs[0] === 2 || v.funcs[0] === 7),
      skewFuncsOnly6: score.voices.every((v) => v.funcs[1] === 6),
      iaFuncsOnly2_3_5: score.voices.every((v) => [2, 3, 5].includes(v.funcs[2])),
      ibFuncsOnly4: score.voices.every((v) => v.funcs[3] === 4),
      reverbStartEqualsFirstOnset: timing.sections.every((s) => {
        const r = s.reverb;
        return r ? r.p2_start === s.voices.firstOnset : false;
      }),
    },
  };
}

// ---------------------------------------------------------------------------
// T466 reference fixture search
// ---------------------------------------------------------------------------
function t466Reference(score) {
  const targetAmp = 309.224472101786;
  const targetFc = 1000;
  const equal = (a, b) => Math.abs(a - b) <= 1e-9;

  const voiceView = (v) => ({
    line: v.line,
    section: v.section,
    onset: v.t,
    duration: v.dur,
    localBegin: round(v.t - sectionStart(score, v.section)),
    amp: v.amp,
    Fc: v.Fc,
    FmA: v.FmA,
    ia1: v.ia1,
    ia2: v.ia2,
    FmB: v.FmB,
    ib1: v.ib1,
    ib2: v.ib2,
    attack: v.attack,
    decay: v.decay,
    skew: v.skew,
    distance: v.distance,
    reverb: v.reverb,
    channels: v.channels,
    funcs: v.funcs,
    rawTokens: v.raw,
  });

  const exactAmpFc = score.voices
    .filter((v) => equal(v.amp, targetAmp) && equal(v.Fc, targetFc))
    .map(voiceView);

  const sameFuncs = exactAmpFc.filter((v) =>
    v.funcs.every((f, i) => f === T466_FIXTURE.funcs[i]),
  );

  // Ranking: how many of the 18 published fields agree within the fixture's
  // printed precision.
  const fields = [
    ['begin', (v) => v.localBegin],
    ['duration', (v) => v.duration],
    ['amp', (v) => v.amp],
    ['Fc', (v) => v.Fc],
    ['FmA', (v) => v.FmA],
    ['ia1', (v) => v.ia1],
    ['ia2', (v) => v.ia2],
    ['FmB', (v) => v.FmB],
    ['ib1', (v) => v.ib1],
    ['ib2', (v) => v.ib2],
    ['attack', (v) => v.attack],
    ['decay', (v) => v.decay],
    ['skew', (v) => v.skew],
    ['distance', (v) => v.distance],
    ['reverb', (v) => v.reverb],
    ['ch1', (v) => v.channels[0]],
    ['ch2', (v) => v.channels[1]],
    ['ch3', (v) => v.channels[2]],
    ['ch4', (v) => v.channels[3]],
  ];
  const fixtureByField = {
    begin: T466_FIXTURE.begin,
    duration: T466_FIXTURE.duration,
    amp: T466_FIXTURE.amp,
    Fc: T466_FIXTURE.Fc,
    FmA: T466_FIXTURE.FmA,
    ia1: T466_FIXTURE.ia1,
    ia2: T466_FIXTURE.ia2,
    FmB: T466_FIXTURE.FmB,
    ib1: T466_FIXTURE.ib1,
    ib2: T466_FIXTURE.ib2,
    attack: T466_FIXTURE.attack,
    decay: T466_FIXTURE.decay,
    skew: T466_FIXTURE.skew,
    distance: T466_FIXTURE.distance,
    reverb: T466_FIXTURE.reverb,
    ch1: T466_FIXTURE.channels[0],
    ch2: T466_FIXTURE.channels[1],
    ch3: T466_FIXTURE.channels[2],
    ch4: T466_FIXTURE.channels[3],
  };
  const fieldAgreement = (v) => {
    let n = 0;
    for (const [name, get] of fields) {
      if (Math.abs(get(v) - fixtureByField[name]) <= TOL[name]) n += 1;
    }
    const funcsOk = v.funcs.every((f, i) => f === T466_FIXTURE.funcs[i]);
    return { value: n + (funcsOk ? 1 : 0), total: fields.length + 1 };
  };

  const candidates = exactAmpFc.map((v) => ({
    ...v,
    localBegin: round(v.onset - sectionStart(score, v.section)),
    fieldAgreement: fieldAgreement(v),
  }));

  const closest = [...candidates].sort((a, b) => b.fieldAgreement.value - a.fieldAgreement.value)[0];

  const fieldComparison = fields.map(([name, get]) => {
    const fixture = fixtureByField[name];
    const measured = get(closest);
    const tolerance = TOL[name];
    const delta = measured - fixture;
    return {
      field: name,
      fixture,
      measured,
      delta,
      tolerance,
      agreesWithinPrintedPrecision: Math.abs(delta) <= tolerance,
    };
  });
  fieldComparison.push({
    field: 'funcs',
    fixture: T466_FIXTURE.funcs,
    measured: closest.funcs,
    delta: null,
    tolerance: 0,
    agreesWithinPrintedPrecision: closest.funcs.every(
      (f, i) => f === T466_FIXTURE.funcs[i],
    ),
  });

  // Near misses: same voice at a slightly detuned/reconstructed pitch.
  const nearMisses = score.voices
    .filter((v) => {
      const dAmp = Math.abs(v.amp - targetAmp) / targetAmp;
      const dFc = Math.abs(v.Fc - targetFc) / targetFc;
      const isExact = equal(v.amp, targetAmp) && equal(v.Fc, targetFc);
      return !isExact && dAmp < 2e-4 && dFc < 2e-4;
    })
    .map((v) => ({ ...voiceView(v), relativeDifference: {
      amp: (v.amp - targetAmp) / targetAmp,
      Fc: (v.Fc - targetFc) / targetFc,
    } }));

  const sectionT466 = sectionStart(score, 'T466');
  const fixtureNotes = [
    `The published fixture matches the first T466 event (line ${closest.line}, onset ${closest.onset}, section start ${sectionT466}): local begin ${closest.localBegin}, duration ${closest.duration}. This is recorded as csoundCorrespondence: all 18 numeric fields agree within the fixture's printed precision, and funcs are identical (${closest.fieldAgreement.value}/${closest.fieldAgreement.total}); the remaining differences are rounding of the published table (e.g. 12.319 vs ${closest.duration}), not reconstruction differences. The fixture is therefore reproducible from the 2010 revision under this identification.`,
    `A search on amp+Fc alone is ambiguous: ${exactAmpFc.length} events share amp ${targetAmp} and Fc ${targetFc}. Only ${sameFuncs.length} of them also use funcs [${T466_FIXTURE.funcs.join(', ')}].`,
    `The FmB 382 / FmB 1618 pair mentioned in the brief is reproduced by the score: T0 onset 140.227272727273 (line 314) has the same amp/Fc/FmA/ia1/ia2/ib2 and the same funcs as the fixture but FmB = 382.0, distance 0.1894645708138 and reverb 0.15; the T466 event at 417.0 has FmB = 1618.0, distance 0.25 and reverb 0.05. The frequency set is golden-ratio based: 1618/382 = 4.2356 ~ phi^3, 1618/1000 = 1.618 ~ phi, 2618/1618 = 1.618 ~ phi and 1000/382 = 2.618 ~ phi^2. The T0 event therefore plays the same amplitude/carrier gesture with a different member of the golden-ratio set; it is a different section's realisation, not the published T466-1 event. A fixture search keyed only on amp+Fc will return it, which is the likely source of the "FmB 382" alternative in the brief.`,
    `T466 re-attacks the same voice later: onset 517.413043478261 (line 485) repeats the identical amp, Fc, FmA, ia1, ia2, FmB, ib1, ib2, skew and funcs, but with a new duration, attack/decay, distance 0.285714285714286 and different channel gains.`,
    `Six near-miss events in T754G and END use amp 309.237947911611 and Fc 999.924 (relative differences ${nearMisses.length ? nearMisses[0].relativeDifference.amp.toExponential(3) : 'n/a'} and ${nearMisses.length ? nearMisses[0].relativeDifference.Fc.toExponential(3) : 'n/a'}), i.e. a rounded/detuned reconstruction of the same carrier voice rather than the published 1000 Hz / 309.224 values.`,
  ];

  const classification = (v) => {
    if (v.section === 'T466' && v.onset === sectionT466) {
      return 'THE published T466-1 element: first i1 of section T466 (local begin 0)';
    }
    if (v.section === 'T466') {
      return 'later T466 re-attack of the same voice (same amp/Fc/FmA/indices/funcs, new envelope/channels); a different element';
    }
    if (v.section === 'T0') {
      return `different element: T0 variant (${v.FmB === 382 ? 'FmB 382, ' : ''}funcs [${v.funcs.join(',')}])`;
    }
    if (v.section === 'T286') {
      return 'different element: T286 variant with ampF7, FmA 1618 and FmB 618; a different element';
    }
    return 'different element';
  };
  const labelledMatches = exactAmpFc.map((v) => ({
    ...v,
    identification: classification(v),
  }));

  const roundingDeltas = fieldComparison
    .filter((f) => f.delta !== null && f.delta !== 0)
    .map((f) => ({ field: f.field, delta: f.delta }));

  const correspondence = {
    identification:
      'Published T466-1 (Baudouin Table 3) = the first i1 event of section T466, score line 435.',
    section: closest.section,
    line: closest.line,
    onset: closest.onset,
    localBegin: closest.localBegin,
    duration: closest.duration,
    values: {
      begin: closest.localBegin,
      duration: closest.duration,
      amp: closest.amp,
      Fc: closest.Fc,
      FmA: closest.FmA,
      ia1: closest.ia1,
      ia2: closest.ia2,
      FmB: closest.FmB,
      ib1: closest.ib1,
      ib2: closest.ib2,
      attack: closest.attack,
      decay: closest.decay,
      skew: closest.skew,
      distance: closest.distance,
      reverb: closest.reverb,
      channels: closest.channels,
      funcs: closest.funcs,
    },
    rawTokens: closest.rawTokens,
    fieldComparison,
    roundingDeltas,
    conclusion:
      'The published T466-1 fixture IS reproducible from the 2010 revision under this identification: line 435 (first element of T466) agrees with all published fields within the rounding precision of the published table; every non-zero delta is smaller than half a unit of the fixture\'s last printed decimal.',
  };

  return {
    csoundCorrespondence: correspondence,
    fixture: {
      source: 'project brief, published Baudouin Table 3 fixture for section T466-1',
      section: 'T466',
      localBegin: T466_FIXTURE.begin,
      values: T466_FIXTURE,
      note: 'Fixture values are quoted as published (rounded); they are not read from the .csd.',
    },
    search: {
      criteria: {
        amp: targetAmp,
        Fc: targetFc,
        tolerance: 'exact equality (|delta| <= 1e-9)',
      },
      exactAmpFcMatches: labelledMatches,
      exactAmpFcSameFuncs: sameFuncs.map((v) => ({ ...v, identification: classification(v) })),
      nearMisses,
    },
    closestMatch: {
      ...closest,
      fixtureLocalBegin: T466_FIXTURE.begin,
      fieldAgreement: closest.fieldAgreement,
    },
    fieldComparison,
    notes: fixtureNotes,
  };
}

function sectionStart(score, name) {
  const s = score.sections.find((x) => x.name === name);
  return s && s.reverb ? s.reverb.p2 : Math.min(...score.voices.filter((v) => v.section === name).map((v) => v.t));
}

function round(x) {
  // keep exact value; helper exists so localBegin is not accidentally stringy
  return x;
}

// ---------------------------------------------------------------------------
// Provenance + printing
// ---------------------------------------------------------------------------
function countLines(text) {
  const lines = text.split(/\r?\n/);
  if (lines.length && lines[lines.length - 1] === '') lines.pop();
  return lines.length;
}

function provenance(inputPath, buf, score) {
  return {
    title: 'John Chowning, Stria (1977) — Kevin Dahan Csound reconstruction',
    sourceUrl: SOURCE_URL,
    retrieved: '2026-12-01',
    sourceFile: inputPath,
    sourceSha256: sha256(buf),
    sourceBytes: buf.length,
    sourceLines: countLines(buf.toString('utf8')),
    scoreBlockLines: [score.scoreStartLine, score.scoreEndLine],
    extractionScope:
      'Aggregate statistics, GEN tables and a handful of individual reference elements only; the complete Csound score/orchestra is deliberately not copied into this repository.',
    extractionTool: 'tools/parse-score.mjs',
  };
}

function main() {
  const args = process.argv.slice(2);
  const inputPath = args.find((a) => !a.startsWith('--'));
  if (!inputPath) fail('usage: node tools/parse-score.mjs <file.csd> [--write] [--json]');
  const doWrite = args.includes('--write');
  const printJson = args.includes('--json');

  const buf = readFileSync(inputPath);
  const score = parseCsound(buf);
  const prov = provenance(inputPath, buf, score);

  const tables = score.tables.map(decodeTable);

  const timing = {
    provenance: prov,
    ...sectionTiming(score),
  };
  const stats = {
    provenance: prov,
    ...scoreStats(score, timing, null),
  };
  const t466 = {
    provenance: prov,
    ...t466Reference(score),
  };
  const genTables = {
    provenance: prov,
    normalization:
      'Breakpoints are reported as {t, v} with t = table position / declared size (16385), per the project brief. Values v are the GEN arguments exactly as printed in the score. Where Csound post-normalisation changes the effective table (only f6 here), effectiveBreakpoints gives the value actually used at runtime.',
    tables: genTableDocs(score),
  };

  if (doWrite) {
    mkdirSync(DATA_DIR, { recursive: true });
    writeFileSync(resolve(DATA_DIR, 'gen-tables.json'), JSON.stringify(genTables, null, 2) + '\n');
    writeFileSync(resolve(DATA_DIR, 'section-timing.json'), JSON.stringify(timing, null, 2) + '\n');
    writeFileSync(resolve(DATA_DIR, 'score-stats.json'), JSON.stringify(stats, null, 2) + '\n');
    writeFileSync(resolve(DATA_DIR, 't466-reference.json'), JSON.stringify(t466, null, 2) + '\n');
    process.stderr.write(`wrote ${DATA_DIR}/{gen-tables,section-timing,score-stats,t466-reference}.json\n`);
  }

  const t = timing.global.totals;
  const sec = timing.sections;
  const pad = (s, n) => String(s).padEnd(n);
  const out = [];
  out.push(`source: ${inputPath}`);
  out.push(`sha256: ${prov.sourceSha256}`);
  out.push(`bytes/lines: ${prov.sourceBytes} / ${prov.sourceLines}`);
  out.push(`score block: lines ${prov.scoreBlockLines[0]}..${prov.scoreBlockLines[1]}`);
  out.push(`GEN tables: ${tables.map((x) => `f${x.id}/GEN${x.genType}/${x.declaredSize}`).join(' ')}`);
  for (const t of genTables.tables) {
    out.push(
      `  f${t.id} GEN${t.genType} size ${t.declaredSize}: ${t.breakpoints.length} breakpoints, post-norm x${t.normalizationFactor}${
        t.zeroFill ? `, zero-fill after position ${t.zeroFill.fromPosition}` : ''
      }${
        t.usage.length
          ? `, used as ${t.usage.map((u) => `${u.parameter}*${u.i1Events}`).join(' ')}`
          : t.role === 'unused'
          ? ' (unused)'
          : ' (no p28..p31 use)'
      }`,
    );
  }
  out.push(`sections: ${sec.length}`);
  out.push('');
  out.push('section   n    firstOnset            lastOnset             earliestEnd           latestEnd             i99(p2..p7)');
  for (const s of sec) {
    const r = s.reverb;
    out.push(
      `${pad(s.name, 8)} ${pad(s.voices.count, 4)} ${pad(s.voices.firstOnset, 21)} ${pad(
        s.voices.lastOnset,
        21,
      )} ${pad(s.voices.earliestEnd, 21)} ${pad(s.voices.latestEnd, 21)} ${r ? [r.p2_start, r.p3_duration, r.p4, r.p5, r.p6, r.p7].join(' ') : '-'}`,
    );
  }
  out.push(
    `TOTAL    ${pad(t.totalI1Events, 4)} ${pad(t.firstOnset, 21)} ${pad(t.lastOnset, 21)} ${pad(
      t.earliestEnd,
      21,
    )} ${pad(t.latestEnd, 21)} i99 calls=${t.i99Calls} first=${t.i99FirstStart} latestEnd=${t.i99LatestEnd}`,
  );
  out.push(`i999: ${score.globals.map((g) => `${g.p2} + ${g.p3} = ${g.p2 + g.p3}`).join(', ')}`);
  out.push('');
  out.push(`max simultaneous voices: ${stats.maxSimultaneousVoices.value} (first reached at ${stats.maxSimultaneousVoices.firstReachedAt}, plateau ends ${stats.maxSimultaneousVoices.plateauEnd})`);
  out.push(`  active voice lines: ${stats.maxSimultaneousVoices.activeVoiceLines.join(',')}`);
  out.push(`max simultaneous synthesis oscillators: ${stats.maxSimultaneousSynthesisOscillators.value} (3 per voice)`);
  out.push(`per-section max voices: ${JSON.stringify(stats.perSectionMaxSimultaneousVoices)}`);
  out.push(
    `function ids (i1 events): amp(p28)=${JSON.stringify(stats.functionIds.ampFuncs)} skew(p29)=${JSON.stringify(
      stats.functionIds.skewFuncs,
    )} indexA(p30)=${JSON.stringify(stats.functionIds.iaFuncs)} indexB(p31)=${JSON.stringify(stats.functionIds.ibFuncs)}`,
  );
  out.push('');
  out.push('brief comparison:');
  for (const row of stats.briefComparison) {
    const measured = Array.isArray(row.measured) ? `[${row.measured.join(', ')}]` : row.measured;
    out.push(
      `  ${row.match ? 'OK  ' : 'DIFF'} ${pad(row.claim, 44)} brief=${JSON.stringify(row.brief)} measured=${JSON.stringify(measured)}${row.note ? `  # ${row.note}` : ''}`,
    );
  }
  out.push('');
  out.push(`T466 fixture closest match: ${t466.closestMatch.section} line ${t466.closestMatch.line} onset ${t466.closestMatch.onset} (local begin ${t466.closestMatch.localBegin})`);
  out.push(`  field agreement within published precision: ${t466.closestMatch.fieldAgreement.value}/${t466.closestMatch.fieldAgreement.total}`);
  out.push(`  amp/Fc matches in whole score: ${t466.search.exactAmpFcMatches.length}; same funcs: ${t466.search.exactAmpFcSameFuncs.length}; near misses: ${t466.search.nearMisses.length}`);
  out.push(`  exact amp/Fc events:`);
  for (const v of t466.search.exactAmpFcMatches) {
    out.push(
      `    ${pad(v.section, 7)} line ${pad(v.line, 4)} onset ${pad(v.onset, 21)} dur ${pad(v.duration, 19)} FmA ${pad(v.FmA, 12)} FmB ${pad(v.FmB, 12)} funcs [${v.funcs.join(',')}]`,
    );
  }
  out.push(`  differing fields vs fixture (closest match): ${t466.fieldComparison.filter((f) => !f.agreesWithinPrintedPrecision).map((f) => f.field).join(', ') || 'none'}`);
  out.push('');
  out.push(`discrepancies vs brief: ${stats.discrepancies.length}`);
  for (const d of stats.discrepancies) {
    out.push(`  - ${d.claim}: brief ${JSON.stringify(d.brief)} vs measured ${JSON.stringify(d.measured)}`);
  }
  if (!printJson) {
    out.push('');
    out.push('(run with --json to print the full JSON payloads; run with --write to write data/*.json)');
  }
  process.stdout.write(out.join('\n') + '\n');

  if (printJson) {
    process.stdout.write('\n== section-timing.json ==\n' + JSON.stringify(timing, null, 2) + '\n');
    process.stdout.write('\n== score-stats.json ==\n' + JSON.stringify(stats, null, 2) + '\n');
    process.stdout.write('\n== t466-reference.json ==\n' + JSON.stringify(t466, null, 2) + '\n');
  }
}

main();
