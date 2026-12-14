// SPDX-License-Identifier: 0BSD
// Combinatorial catalogue: inspect the state of a score, list the synthesis and
// behaviour combinations it can grow into from simplest to most complex, and
// mix them into seeded complex timbres. The catalogue is data, not prose: every
// entry is compiled before it is offered, so a model cannot invent impossible
// syntax. This is the grammar of timbre and behaviour beside form.
import {compile} from './parser';

export interface CombiContext {
  hz: number;
  gate: string;
  seed?: number;
  sample?: {repo: string; name: string};
}

export interface CombiEntry {
  id: string;
  level: number;
  family: 'source' | 'spectrum' | 'body' | 'behaviour' | 'temporal' | 'composite';
  label: string;
  syntax: string;
  requires?: 'sample';
  used?: boolean;
  valid?: boolean;
  error?: string;
}

const n = (value: number) => String(Math.round(value * 10) / 10);
const hz = (ctx: CombiContext, ratio = 1) => n(ctx.hz * ratio);
const gate = (ctx: CombiContext) => ctx.gate || "'1";

function fm(carrier: string, modulator: string, index = 3, ctx: CombiContext) {
  return `${carrier}${hz(ctx)}:${modulator}${hz(ctx, .5)}i${index}${gate(ctx)}`;
}

/** Static incremental ladder. Lower levels are composable cells; higher levels
 *  are already-validated combinations. `used` is filled from the current source. */
export function catalogue(ctx: CombiContext, source = ''): CombiEntry[] {
  const sample = ctx.sample ?? {repo: 'github:yaxu/clean-breaks', name: 'amen'};
  const entries: CombiEntry[] = [
    {id: 's', level: 0, family: 'source', label: 'sine carrier', syntax: `s${hz(ctx)}${gate(ctx)}`},
    {id: 't', level: 0, family: 'source', label: 'triangle carrier', syntax: `t${hz(ctx)}${gate(ctx)}`},
    {id: 'a', level: 0, family: 'source', label: 'saw carrier', syntax: `a${hz(ctx)}${gate(ctx)}`},
    {id: 'q', level: 0, family: 'source', label: 'square carrier', syntax: `q${hz(ctx)}${gate(ctx)}`},
    {id: 'n1', level: 0, family: 'source', label: 'white noise', syntax: `n1v0.2${gate(ctx)}`},
    {id: 'k', level: 0, family: 'body', label: 'physical modal body (nylon, 12 modes)', syntax: `k${hz(ctx)},12,0.2,n${gate(ctx)}`},

    {id: 'a:s 1:1', level: 1, family: 'spectrum', label: 'saw ⇒ sine FM, 1:1', syntax: `a${hz(ctx)}:s${hz(ctx)}i3${gate(ctx)}`},
    {id: 'a:s 2:1', level: 1, family: 'spectrum', label: 'saw ⇒ sine FM, 2:1', syntax: `a${hz(ctx)}:s${hz(ctx, 2)}i3${gate(ctx)}`},
    {id: 'a:s 3:2', level: 1, family: 'spectrum', label: 'saw ⇒ sine FM, 3:2', syntax: `a${hz(ctx)}:s${hz(ctx, 1.5)}i3${gate(ctx)}`},
    {id: 'a:s 5:4', level: 1, family: 'spectrum', label: 'saw ⇒ sine FM, 5:4', syntax: `a${hz(ctx)}:s${hz(ctx, 1.25)}i3${gate(ctx)}`},
    {id: 's:t 3:2', level: 1, family: 'spectrum', label: 'sine ⇒ triangle FM, 3:2', syntax: `s${hz(ctx)}:t${hz(ctx, 1.5)}i3${gate(ctx)}`},
    {id: 's:q 3:1', level: 1, family: 'spectrum', label: 'sine ⇒ square FM, 3:1', syntax: `s${hz(ctx)}:q${hz(ctx, 3)}i3${gate(ctx)}`},
    {id: 'mix', level: 1, family: 'source', label: 'sine + saw mix (group)', syntax: `(s${hz(ctx)}${gate(ctx)} a${hz(ctx, 1.5)}${gate(ctx)})`},
    {id: 'bus', level: 1, family: 'body', label: 'sine + saw shared bus', syntax: `{s${hz(ctx)} a${hz(ctx, 1.5)}}${gate(ctx)}`},
    {id: 'filter', level: 1, family: 'spectrum', label: 'saw through low-pass f6', syntax: `a${hz(ctx)}f6${gate(ctx)}`},
    {id: 'dist-soft', level: 1, family: 'spectrum', label: 'soft distortion x6', syntax: `s${hz(ctx)}x6${gate(ctx)}`},
    {id: 'dist-hard', level: 1, family: 'spectrum', label: 'hard clip x6,2', syntax: `s${hz(ctx)}x6,2${gate(ctx)}`},
    {id: 'dist-fold', level: 1, family: 'spectrum', label: 'wavefold x6,3', syntax: `s${hz(ctx)}x6,3${gate(ctx)}`},
    {id: 'dist-octave', level: 1, family: 'spectrum', label: 'octave fuzz x8,7', syntax: `s${hz(ctx)}x8,7${gate(ctx)}`},
    {id: 'dist-fuzz', level: 1, family: 'spectrum', label: 'fuzz x6,6', syntax: `s${hz(ctx)}x6,6${gate(ctx)}`},
    {id: 'dist-wrap', level: 1, family: 'spectrum', label: 'wrap x6,4', syntax: `s${hz(ctx)}x6,4${gate(ctx)}`},
    {id: 'am', level: 1, family: 'behaviour', label: 'audio-rate AM / tremolo', syntax: `s${hz(ctx)}v4:s5i2${gate(ctx)}`},
    {id: 'pan-motion', level: 1, family: 'behaviour', label: 'pan sweep −0.8 → 0.8', syntax: `s${hz(ctx)}p-0.8>0.8${gate(ctx)}`},
    {id: 'delay', level: 1, family: 'behaviour', label: 'echo d0.25', syntax: `s${hz(ctx)}d0.25${gate(ctx)}`},
    {id: 'reverb', level: 1, family: 'behaviour', label: 'reverb r4', syntax: `s${hz(ctx)}r4${gate(ctx)}`},
    {id: 'chopper', level: 1, family: 'behaviour', label: 'chopper h4', syntax: `s${hz(ctx)}h4${gate(ctx)}`},
    {id: 'pan', level: 1, family: 'behaviour', label: 'hard-left pan p-0.5', syntax: `s${hz(ctx)}p-0.5${gate(ctx)}`},
    {id: 'fx-chain', level: 1, family: 'behaviour', label: 'distortion + filter + delay + reverb + pan + chopper', syntax: `s${hz(ctx)}x6f5d0.25r3p-0.5h4${gate(ctx)}`},

    {id: 'cascade', level: 2, family: 'spectrum', label: 'three-operator FM cascade', syntax: `a${hz(ctx)}:s${hz(ctx, .5)}i4:s${hz(ctx, .25)}i2${gate(ctx)}`},
    {id: 'parallel-fm', level: 2, family: 'spectrum', label: 'parallel FM pair', syntax: `s${hz(ctx)}:[s${hz(ctx, 2)}i2 s${hz(ctx, 3)}i1]${gate(ctx)}`},
    {id: 'sample-hold', level: 2, family: 'behaviour', label: 'sample & hold on filter (noise held at 4 Hz)', syntax: `s${hz(ctx)}f5:n1:q4i2${gate(ctx)}`},
    {id: 'resonator', level: 2, family: 'body', label: 'modal resonator body', syntax: `s${hz(ctx)}j[${hz(ctx)}:1 ${hz(ctx, 2)}:0.5]${gate(ctx)}`},
    {id: 'physical-filter', level: 2, family: 'body', label: 'physical body through filter', syntax: `k${hz(ctx)},12,0.2,nf6${gate(ctx)}`},
    {id: 'filter-seq', level: 2, family: 'spectrum', label: 'cutoff sequence 300→600→1200', syntax: `s${hz(ctx)}f[300 600 1200]${gate(ctx)}`},
    {id: 'measured-repeat', level: 2, family: 'temporal', label: 'metric diminution: quarter → eighth → sixteenth', syntax: `(s${hz(ctx)}'1)n4 n8 n16`},
    {id: 'bus-filter', level: 2, family: 'body', label: 'one filter on a two-voice bus', syntax: `{s${hz(ctx)} a${hz(ctx, 1.5)}}f5${gate(ctx)}`},
    {id: 'bus-filter-sh', level: 2, family: 'body', label: 'bus filter with sample & hold', syntax: `{s${hz(ctx)} a${hz(ctx, 1.5)}}f5:n1:q4${gate(ctx)}`},
    {id: 'scrub-forward', level: 2, family: 'temporal', label: 'sample scrub, forward + reverse', syntax: `s[${sample.repo} ${sample.name}:0[.2:1 .6:-.5]]${gate(ctx)}`, requires: 'sample'},
    {id: 'scrub-hold', level: 2, family: 'temporal', label: 'scrub with held positions and speed', syntax: `s[${sample.repo} ${sample.name}:0[(0.1)2 .25'3 (0.7)2 0.8:1.5]]'8`, requires: 'sample'},
    {id: 'scrub-stretch', level: 2, family: 'temporal', label: 'Paulstretch scrub grain', syntax: `s[${sample.repo} ${sample.name}:0[0.2~p24'4]]'6`, requires: 'sample'},
    {id: 'feedback-band', level: 2, family: 'behaviour', label: 'two-band feedback with drive', syntax: `{s${hz(ctx)}v0.1'0.05}b145,620q0.25,0.2k4g0.8,0.75${gate(ctx)}`},

    {id: 'fm-resonator', level: 3, family: 'composite', label: 'FM cascade into modal body', syntax: `a${hz(ctx)}:s${hz(ctx, 1.5)}i4j[${hz(ctx)}:1 ${hz(ctx, 2)}:0.5]${gate(ctx)}`},
    {id: 'fm-sample-hold', level: 3, family: 'composite', label: 'FM with sample & hold filter and body', syntax: `a${hz(ctx)}:s${hz(ctx, 1.5)}i4j[${hz(ctx)}:1 ${hz(ctx, 3)}:0.4]f5:n1:q8i2${gate(ctx)}`},
    {id: 'feedback', level: 3, family: 'behaviour', label: 'nonlinear feedback waveguide', syntax: `{s${hz(ctx)}:s${hz(ctx, .5)}i3v0.2'0.1}d0.2g0.8${gate(ctx)}`},
    {id: 'random-pitch', level: 3, family: 'temporal', label: 'seeded random frequency choices', syntax: `s?[${hz(ctx)} ${hz(ctx, 1.5)} ${hz(ctx, 2)}]${gate(ctx)}`},
    {id: 'talea', level: 3, family: 'temporal', label: 'pitch list through a talea', syntax: `s[n c e]'[x . x]'1`},

    {id: 'fm-sh-feedback', level: 4, family: 'composite', label: 'FM + S&H + filter + feedback', syntax: `{a${hz(ctx)}:s${hz(ctx, 1.5)}i4f5:n1:q8i2v0.15'0.08}d0.2g0.8${gate(ctx)}`},
    {id: 'parallel-fm-resonator', level: 4, family: 'composite', label: 'parallel FM + modal body + S&H', syntax: `s${hz(ctx)}:[s${hz(ctx, 2)}i2 s${hz(ctx, 3)}i1]j[${hz(ctx)}:1 ${hz(ctx, 2)}:0.5]f5:n1:q4${gate(ctx)}`},
  ];
  entries.push(
    {id: 'convolution', level: 2, family: 'body', label: 'sine convolved with a sample IR', syntax: `s${hz(ctx)}${gate(ctx)}:[${sample.repo} ${sample.name}]`, requires: 'sample'},
    {id: 'vocoder', level: 2, family: 'composite', label: 'sample vocoded by a sine carrier', syntax: `s[${sample.repo} ${sample.name}]:s${hz(ctx)}${gate(ctx)}`, requires: 'sample'},
    {id: 'fm-distortion', level: 3, family: 'composite', label: 'FM into soft distortion', syntax: `a${hz(ctx)}:s${hz(ctx, 1.5)}i4x6${gate(ctx)}`},
    {id: 'am-distortion', level: 3, family: 'composite', label: 'audio-rate AM into fuzz', syntax: `s${hz(ctx)}v4:s5i2x6,6${gate(ctx)}`},
    {id: 'convolution-vocoder', level: 3, family: 'composite', label: 'sample × sample convolution', syntax: `s[${sample.repo} ${sample.name}]:[${sample.repo} ${sample.name}]${gate(ctx)}`, requires: 'sample'},
    {id: 'fm-convolution', level: 3, family: 'composite', label: 'FM convolved with a sample IR', syntax: `a${hz(ctx)}:s${hz(ctx, 1.5)}i4'1:[${sample.repo} ${sample.name}]`, requires: 'sample'},
    {id: 'scrub-distortion', level: 3, family: 'composite', label: 'scrub + reverse scrub through distortion', syntax: `s[${sample.repo} ${sample.name}:0[.2:1 .6:-.5]]x6${gate(ctx)}`, requires: 'sample'},
    {id: 'convolution-distortion', level: 3, family: 'composite', label: 'convolved tone into distortion', syntax: `s${hz(ctx)}x6${gate(ctx)}:[${sample.repo} ${sample.name}]`, requires: 'sample'},
    {id: 'vocoder-filter', level: 3, family: 'composite', label: 'vocoder into a vowel filter', syntax: `s[${sample.repo} ${sample.name}]:s${hz(ctx)}f[a o u]${gate(ctx)}`, requires: 'sample'},
    {id: 'feedback-drive', level: 3, family: 'behaviour', label: 'feedback with internal distortion and x-routing', syntax: `{n1v0.03'0.02e0}d0.012g1.12f6.6x0.35v2'16`},
    {id: 'physical-distortion', level: 3, family: 'composite', label: 'physical body into wavefold distortion', syntax: `k${hz(ctx)},12,0.2,nx6,3${gate(ctx)}`},
    {id: 'fm-sh-feedback', level: 4, family: 'composite', label: 'FM + S&H + filter + feedback', syntax: `{a${hz(ctx)}:s${hz(ctx, 1.5)}i4f5:n1:q8i2v0.15'0.08}d0.2g0.8${gate(ctx)}`},
    {id: 'parallel-fm-resonator', level: 4, family: 'composite', label: 'parallel FM + modal body + S&H', syntax: `s${hz(ctx)}:[s${hz(ctx, 2)}i2 s${hz(ctx, 3)}i1]j[${hz(ctx)}:1 ${hz(ctx, 2)}:0.5]f5:n1:q4${gate(ctx)}`},
    {id: 'fm-conv-dist-sh', level: 4, family: 'composite', label: 'FM + convolution + distortion + S&H', syntax: `a${hz(ctx)}:s${hz(ctx, 1.5)}i4x6'1:[${sample.repo} ${sample.name}]f5:n1:q8${gate(ctx)}`, requires: 'sample'},
    {id: 'scrub-conv-feedback', level: 4, family: 'composite', label: 'scrub + convolution + feedback', syntax: `{s[${sample.repo} ${sample.name}:0[.2:1 .6:-.5]]x6v0.12'0.08}d0.2g0.8${gate(ctx)}`, requires: 'sample'},
    {id: 'scrub-convolution', level: 4, family: 'composite', label: 'scrub through convolution, then distortion', syntax: `s[${sample.repo} ${sample.name}:0[.2:1 .6:-.5]]x6'4:[${sample.repo} ${sample.name}]`, requires: 'sample'},
    {id: 'physical-feedback', level: 4, family: 'composite', label: 'physical body into feedback', syntax: `{k${hz(ctx)},12,0.2,nv0.1'0.05}d0.2g0.8${gate(ctx)}`},
    {id: 'am-feedback', level: 4, family: 'composite', label: 'AM into feedback', syntax: `{s${hz(ctx)}v4:s5i2v0.1'0.05}d0.2g0.8${gate(ctx)}`},
    {id: 'vocoder-conv-feedback', level: 4, family: 'composite', label: 'vocoder + feedback + internal distortion', syntax: `{s[${sample.repo} ${sample.name}]:s${hz(ctx)}v0.12'0.08}d0.2g0.8x0.2${gate(ctx)}`, requires: 'sample'},
  );
  const markers: [string, RegExp][] = [
    ['a:s 2:1', /:[staq]\d/],
    ['cascade', /:[staq][^:]*:[staq]/],
    ['parallel-fm', /:\[/],
    ['sample-hold', /:n[123]:q/],
    ['resonator', /j\[/],
    ['k', /(^|[\s(])k\d/],
    ['feedback', /\}g/],
    ['random-pitch', /\?\[/],
    ['talea', /'\[[xX._ ]+\]/],
    ['filter', /(^|[^A-Za-z])f[0-9]/],
    ['vocoder', /\]\s*:\s*[staq]\d/],
    ['convolution', /\]\s*$|:\[[^\]]+\]/],
  ];
  for (const entry of entries) {
    entry.used = markers.some(([id, re]) => id === entry.id && re.test(source))
      || (entry.id === 's' && /\bs\d/.test(source));
    const result = compile(entry.syntax, 3181);
    entry.valid = result.diagnostics.length === 0;
    if (!entry.valid) entry.error = result.diagnostics[0]?.message;
  }
  const unique = entries.filter((entry, index) => entries.findIndex(candidate => candidate.id === entry.id) === index);
  return unique.sort((a, b) => a.level - b.level || a.syntax.length - b.syntax.length);
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Mix the families into a seeded complex timbre. It only returns a candidate
 *  that compiles; the caller can still reject it musically. */
export function randomCombination(ctx: CombiContext, level = 4, seed = 3181): CombiEntry | undefined {
  const rng = mulberry32(seed);
  const sources = ['s', 't', 'a', 'q'];
  const spectral = [
    (base: string) => `${base}${hz(ctx)}`,
    (base: string) => `${base}${hz(ctx)}:s${hz(ctx, 1.5)}i${2 + Math.floor(rng() * 6)}`,
    (base: string) => `${base}${hz(ctx)}:s${hz(ctx, 1.25)}i${2 + Math.floor(rng() * 5)}:s${hz(ctx, .75)}i${1 + Math.floor(rng() * 3)}`,
    (base: string) => `${base}${hz(ctx)}:[s${hz(ctx, 2)}i${1 + Math.floor(rng() * 3)} s${hz(ctx, 3)}i${1 + Math.floor(rng() * 2)}]`,
  ];
  const bodies = [
    () => `j[${hz(ctx)}:1 ${hz(ctx, 2)}:0.5 ${hz(ctx, 3)}:0.3]`,
    () => `f${3 + Math.floor(rng() * 5)}`,
    () => `f${3 + Math.floor(rng() * 5)}:n1:q${2 + Math.floor(rng() * 6)}i${1 + Math.floor(rng() * 3)}`,
    () => `x${3 + Math.floor(rng() * 6)}`,
    () => `x${3 + Math.floor(rng() * 6)},${1 + Math.floor(rng() * 7)}`,
    () => `p-0.8>0.8`,
    () => `v4:s5i2`,
    () => `f[300 600 1200]`,
    () => ctx.sample ? `:[${ctx.sample.repo} ${ctx.sample.name}]` : '',
    () => '',
  ];
  const tails = [
    () => gate(ctx),
    () => `'[x . X .]'1`,
    () => `?[${hz(ctx)} ${hz(ctx, 1.5)} ${hz(ctx, 2)}]${gate(ctx)}`,
  ];
  const sample = ctx.sample ?? {repo: 'github:yaxu/clean-breaks', name: 'amen'};
  const scrub = [
    () => `s[${sample.repo} ${sample.name}:0[.2:1 .6:-.5]]x${3 + Math.floor(rng() * 6)}${gate(ctx)}`,
    () => `s[${sample.repo} ${sample.name}:0[(0.1)2 .25'3 (0.7)2 0.8:1.5]]${gate(ctx)}`,
    () => `s[${sample.repo} ${sample.name}:0[0.2~p24'4]]x${3 + Math.floor(rng() * 6)}${gate(ctx)}`,
  ];
  for (let attempt = 0; attempt < 64; attempt++) {
    if (level >= 3 && ctx.sample && rng() > .68) {
      const code = scrub[Math.floor(rng() * scrub.length)]();
      const result = compile(code, 3181);
      if (!result.diagnostics.length && result.events.length) {
        return {id: `random-scrub-${seed}-${attempt}`, level, family: 'composite', label: 'seeded sample-scrub timbre', syntax: code, valid: true};
      }
    }
    const base = sources[Math.floor(rng() * sources.length)];
    const body = bodies[Math.floor(rng() * bodies.length)];
    let code = spectral[Math.floor(rng() * spectral.length)](base) + body();
    if (level >= 4 && rng() > .55) code += bodies[Math.floor(rng() * bodies.length)]();
    code += tails[Math.floor(rng() * tails.length)]();
    if (level >= 4 && rng() > .45) code = `{${code.replace(gate(ctx), "'0.08")}v0.15}d0.2g0.8${gate(ctx)}`;
    if (level >= 4 && rng() > .5) code = code.replace(gate(ctx), '').replace(/f\d+/, '') + `f${3 + Math.floor(rng() * 5)}${gate(ctx)}`;
    const result = compile(code, 3181);
    if (!result.diagnostics.length && result.events.length) {
      return {id: `random-${seed}-${attempt}`, level, family: 'composite', label: 'seeded mixed timbre', syntax: code, valid: true};
    }
  }
  return undefined;
}
