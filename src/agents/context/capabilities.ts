/** Versioned syNo capability registry with compositional effects and timing semantics. 0BSD. */
export const CAPABILITY_REGISTRY_VERSION = 1;

export interface CapabilityEntry {
  id: string;
  category:
    | 'oscillation'
    | 'spectral-topology'
    | 'temporal-structure'
    | 'organology'
    | 'morphogenesis'
    | 'semiosis'
    | 'macroform'
    | 'spatial';
  stage: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  syntax: string;
  example: string;
  semantics?: Record<string, string>;
  musicalEffects: string[];
  constraints?: Record<string, string | number | boolean>;
}

export const TIMING_RULES = [
  'TIMING & DURATION PRECISION (read carefully):',
  '- On a sequence list, the trailing apostrophe sets the duration of EACH top-level cell, NOT the whole list!',
  '  Example: s[165 220 330 220]\'0.8 has 4 cells => total duration is 4 * 0.8 = 3.2 seconds (NOT 0.8s!).',
  '  To fit 4 notes inside 0.8s, write s[165 220 330 220]\'0.2 or subdivide: s[[165 220 330 220]]\'0.8.',
  '- Polymeter period = lcm(listLengths) * cellDuration (max 128 steps).',
  '- On a Talea transform \'[...]\'dur, the trailing apostrophe IS the modulor (total span of the whole rhythm pattern):',
  '  Example: s[165 220 330]\'[x . X _]\'1.6 occupies 1.6 seconds total.',
  '- Named section boundaries (;section or ;wait) advance the top-level clock after the longest preceding event.',
].join('\n');

export const CAPABILITY_REGISTRY: readonly CapabilityEntry[] = [
  {
    id: 'osc.basic',
    category: 'oscillation',
    stage: 0,
    syntax: '[onset]waveFreq[v][e][p]\'dur',
    example: "s220v0.6e0254'0.4p-0.3",
    musicalEffects: ['fundamental pitch', 'pure harmonic identity', 'envelope articulation'],
    constraints: { minHz: 20, maxHz: 20000, maxVol: 9 },
  },
  {
    id: 'contour.ramp',
    category: 'oscillation',
    stage: 0,
    syntax: 'val0>val1>val2\'dur',
    example: "t330>440'0.8v0>0.6>0'0.8p-0.7>0.7'0.8",
    musicalEffects: ['glissando', 'continuous spatial sweep', 'dynamic swell'],
  },
  {
    id: 'gen.table',
    category: 'spectral-topology',
    stage: 1,
    syntax: 'name=[t0:v0 t1:v1 ...], apply as op[name]',
    example: "amp=[0:0 40:1 511:0] bite=[0:6 200:1 511:0.2]\ns165:s55i8[bite]v1.2[amp]'1.2",
    semantics: { interpolation: 'piecewise linear LUT mapped over sound gate' },
    musicalEffects: ['MUSIC V GEN control curves', 'nonlinear envelope shaping', 'reusable timbre tables'],
    constraints: { maxPoints: 64 },
  },
  {
    id: 'fm.cascade',
    category: 'spectral-topology',
    stage: 1,
    syntax: 'carrier:mod1[i]:mod2[i]',
    example: "s220:s55i4:t82.5i2v0.8e0253'0.8",
    musicalEffects: ['spectral proliferation', 'inharmonicity', 'nested sideband evolution'],
    constraints: { maxOperators: 4, maxIndex: 20 },
  },
  {
    id: 'filter.advanced',
    category: 'spectral-topology',
    stage: 1,
    syntax: 'fh (highpass) | fbHz,Q (bandpass) | f[a e i o u] (formants)',
    example: "a110fb440,6v0.8'0.8\nq165f[a e i o u]v0.5'1.2",
    musicalEffects: ['vocal formant vowels', 'resonant spectral isolation', 'highpass thinning'],
  },
  {
    id: 'local.cell_fx',
    category: 'spectral-topology',
    stage: 1,
    syntax: 's[bd sn.d.3 hhp-1d.3] | s[n c4d.3 e4r5] | s[c/d dm m60 62 nd5]',
    example: "s[bd sn.d.3 hh.p-1 hhp0.7d0.2]'n8v2.5\ns[n c4d.3 e4r5 g4p0.7]'n3v0.8",
    musicalEffects: ['per-cell delay/reverb/filter/pan on drums and notes', 'syNo clefs: chords default, n notes, n4 LilyPond octave, m MIDI'],
  },
  {
    id: 'rhythm.drums',
    category: 'temporal-structure',
    stage: 2,
    syntax: "s[bd ~ sn ~]'n4v1.8 | s[hh hh oh hh]'n8v0.9 | t[c/d f g]'[x . X _]v1.1r4",
    example: "s[bd ~ sn.d.25 ~]'n4v1.6\ns[hh hh oh.p-0.6 hh]'n8v0.8\nt[c cm7 fm7]'[x . X _]v0.9f5r4",
    musicalEffects: ['synthesized drum kit (bd sd/sn hh oh cp rim lt mt ht cy cb)', 'intact pad chords over Talea'],
  },
  {
    id: 'rhythm.polymeter',
    category: 'temporal-structure',
    stage: 2,
    syntax: '!sa s[a b c]v[1 0 2 0 1]\'cellDur',
    example: "!sa s[110 165 220 247 330]v[2 0 1 0 3 1 0 2]'0.1",
    semantics: { period: 'lcm(len1, len2)', totalDuration: 'period * cellDuration' },
    musicalEffects: ['phase displacement', 'noncoincident accent cycles', 'classical isorhythm'],
    constraints: { maxSteps: 128 },
  },
  {
    id: 'rhythm.talea',
    category: 'temporal-structure',
    stage: 2,
    syntax: 's[color...]\'[talea...][\'modulor] | \'n3 triplet \'n5 quintuplet \'n7 septuplet',
    example: "s[n4 c e g]'[(x [x. . ?])2]v0.8",
    semantics: { tokens: 'x hit, X accent, x. staccato, . rest, _ tie, ? / ?1..9 random hit, [...] subdivide, (..)N repeat; full cyclic Color x Talea isorhythm' },
    musicalEffects: ['true cyclic isorhythm', 'accents, staccato, ties, and stochastic hits'],
  },
  {
    id: 'rhythm.euclid',
    category: 'temporal-structure',
    stage: 2,
    syntax: '\'[k, n[, rot]] | \'[1 0 1 ...] | \'pad | \'strum.02',
    example: "s[bd sd cb]'[5, 8]'0.2v1.5",
    musicalEffects: ['Bjorklund Euclidean distribution', 'binary trigger masks', 'chord strumming'],
  },
  {
    id: 'rhythm.conditional',
    category: 'temporal-structure',
    stage: 2,
    syntax: '?[mods] (50% sometimes) | ?1..9[mods] / ?0.25[mods] (sometimesBy) | (…)?4[mods] (someCyclesBy)',
    example: "s[(hh)8]'n8?[o-1]?3[d0.2p-0.7]v1.8\ns[c/d fm7 bb7+]'[x . X _]?4[o+1r6]v1.1",
    semantics: { tokens: 'o-1/o+1/o*0.5 pitch & sample speed, ~ silence, . staccato, X accent, s/t/a/q wave, :s110 i8 FM/vocoder, f/fh/fb/f[a o u], d, r, p, h, v' },
    musicalEffects: ['probabilistic per-step variations', 'intact conditional chord blooms', 'cycle-level group transformations'],
  },
  {
    id: 'rhythm.future',
    category: 'temporal-structure',
    stage: 2,
    syntax: 'name=(...) !fEvery:count name shift',
    example: "cell=(t[n1 2 5 6]'n16v0.6) !f2:16 cell 1\ncell",
    musicalEffects: ['gradual phase rotation across cycles'],
  },
  {
    id: 'bus.ordered',
    category: 'organology',
    stage: 3,
    syntax: '{voices}stage1stage2...',
    example: "{s165v0.8'0.4 t247.5v0.6'0.4}f3>8'0.8r5p-0.7>0.7'0.8",
    musicalEffects: ['ordered shared processing chain', 'collective spatialization and filtering'],
  },
  {
    id: 'feedback.nonlinear',
    category: 'organology',
    stage: 3,
    syntax: '{excitation}dDelaygGainfCutxCrossvOut\'dur | bLow,HighqQ1,Q2kDrive',
    example: "{n1v0.02'0.02e0}d0.013g0.92f6x0.35v0.9'1.5",
    semantics: { precision: 'Keep 3–4 decimals on dDelay (Karplus-Strong pitch = 1/delay!)' },
    musicalEffects: ['self-oscillating waveguide resonance', 'chaotic saturation', 'physical plucked/blown body'],
    constraints: { delayMin: 0.001, delayMax: 9, gainMax: 1.5 },
  },
  {
    id: 'sample.vocoder',
    category: 'organology',
    stage: 3,
    syntax: 's[drums...]:carrierHzwBlend',
    example: "s[bd sd hh cb]:s110w7v1.2'0.2",
    musicalEffects: ['cross-synthesis', 'percussive rhythmic spectral excitation'],
  },
  {
    id: 'growth.lsystem_morph',
    category: 'morphogenesis',
    stage: 4,
    syntax: 'L322:F rules @F=fn$len[a:b],$depth[c:d],$x[e:f]',
    example: "bark=s*:s55i*p*v0.6e0'*\nL225:F F>F[+F][-F] @F=bark$y[165:660],$depth[1:6],$x[-0.8:0.8],$len[0.08:0.25]",
    musicalEffects: ['morphogenetic synthesis', 'correlated depth/length acoustic contraction'],
  },
  {
    id: 'growth.boids_dynamic',
    category: 'morphogenesis',
    stage: 4,
    syntax: 'B<qty><sep><ali><coh><speed>@xyz',
    example: "B25456@pof s110v0.5e0253'0.5",
    musicalEffects: ['synchronous emergent flock trajectories driving pan/pitch/filter'],
  },
  {
    id: 'recurrence.motif',
    category: 'morphogenesis',
    stage: 4,
    syntax: 'name=(*1,*2 ...) calls or (expr)count',
    example: "organ=(s*:s*i2v0.6e0253'*) (organ165,41.25,0.25)3",
    musicalEffects: ['parameterized genealogical recursion', 'self-similar motif branching'],
  },
  {
    id: 'lyrics.vocoder',
    category: 'semiosis',
    stage: 5,
    syntax: 'l[text]:carrierwBlend | l_[text]\'[talea]\'dur',
    example: "l_[the signal sings]:s165w6v1.2'1.2",
    musicalEffects: ['16-band speech vocoder', 'syllabic Talea fragmentation'],
  },
  {
    id: 'hydra.visual',
    category: 'semiosis',
    stage: 5,
    syntax: '!vh h[osc(...).modulate(...).out(o0)]',
    example: "!vh h[osc(18 .04 $p).kaleid(4).modulate(noise(3+$n*8) $f2*.25).out(o0)]",
    musicalEffects: ['audiovisual anticipation', 'spectral deformation', 'visual memory feedback'],
  },
  {
    id: 'macroform.sections',
    category: 'macroform',
    stage: 6,
    syntax: ';sectionName (voices/calls)',
    example: ";resonance\n{n1v0.02'0.03e0}d0.009g0.94f6x0.4v0.8'4",
    musicalEffects: ['longitudinal sectional branching', 'transformed returns', 'formal contrast'],
  },
  {
    id: 'macroform.silence',
    category: 'macroform',
    stage: 6,
    syntax: 'rests ~, ~?prob, subtraction, sparse suspension',
    example: ";suspension\n(s110v0.3e0254'0.4)~?5 ;0.8 t220v0.25e0454'0.8",
    musicalEffects: ['negative space', 'probabilistic thinning', 'contrast by reduction'],
  },
];

export function capabilitiesForStage(stage: number, operation?: string): CapabilityEntry[] {
  const opMap: Record<string, string[]> = {
    append: ['osc.basic', 'contour.ramp', 'rhythm.polymeter'],
    differentiate: ['gen.table', 'fm.cascade', 'filter.advanced', 'local.cell_fx'],
    develop: ['rhythm.talea', 'rhythm.polymeter', 'rhythm.euclid', 'rhythm.future', 'recurrence.motif'],
    process: ['bus.ordered', 'feedback.nonlinear', 'sample.vocoder', 'filter.advanced'],
    branch: ['macroform.sections', 'fm.cascade', 'feedback.nonlinear', 'growth.lsystem_morph', 'lyrics.vocoder'],
    extend: ['macroform.sections', 'rhythm.talea', 'bus.ordered', 'growth.boids_dynamic'],
    recall: ['macroform.sections', 'recurrence.motif', 'rhythm.future'],
    suspend: ['macroform.silence', 'filter.advanced'],
    visual: ['hydra.visual'],
  };
  const wanted = operation && opMap[operation] ? new Set(opMap[operation]) : undefined;
  return CAPABILITY_REGISTRY.filter(c => (wanted ? wanted.has(c.id) : c.stage <= stage));
}
