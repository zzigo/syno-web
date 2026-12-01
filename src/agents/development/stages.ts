import type { CompiledScoreAnalysis, ComplexityProfile, ComplexityVector } from '../context/score-analysis';
import type { MutationRegion } from '../../core/mutation';

export type DevelopmentStage = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export const STAGE_NAMES: Record<DevelopmentStage, string> = {
  0: 'Germination',
  1: 'Differentiation',
  2: 'Articulation',
  3: 'Organogenesis',
  4: 'Morphogenesis',
  5: 'Semiosis',
  6: 'Macroformation',
};

export type DevelopmentOperation =
  | 'append'
  | 'differentiate'
  | 'process'
  | 'develop'
  | 'branch'
  | 'recall'
  | 'suspend'
  | 'extend'
  | 'visual'
  | 'lyric'
  | 'slot';

export const DEFAULT_COMPLEXITY_PROFILE: ComplexityProfile = {
  spectral: 8,
  rhythmic: 8,
  organological: 9,
  spatial: 5,
  formal: 9,
  audiovisual: 6,
};

export interface GenealogyEntry {
  generation: number;
  stage: DevelopmentStage;
  stageName: string;
  operation: DevelopmentOperation;
  intent: string;
  capabilities: string[];
  beforeVector: ComplexityVector;
  afterVector: ComplexityVector;
  accepted: boolean;
  reason: string;
}

export interface DevelopmentPlanDecision {
  stage: DevelopmentStage;
  stageName: string;
  operation: DevelopmentOperation;
  focusDimension: keyof ComplexityProfile;
  rationale: string;
  targetCapabilities: string[];
}

export function chooseNextDevelopment(
  analysis: CompiledScoreAnalysis,
  profile: ComplexityProfile,
  history: GenealogyEntry[],
  hasHydra: boolean,
  region?: MutationRegion
): DevelopmentPlanDecision {
  const vec = analysis.analysis.complexityVector;
  const lastOp = history.filter(h => h.accepted).at(-1)?.operation;
  const dirNote = region?.directive ? `Fine-tuning directive: ${region.directive}. ` : '';

  if (region?.target === 'lyrics') {
    const stage: DevelopmentStage = 5;
    return {
      stage,
      stageName: STAGE_NAMES[stage],
      operation: 'lyric',
      focusDimension: 'audiovisual',
      rationale: `${dirNote}Realize or evolve the lyric text${region.seedText ? ` starting from seed "${region.seedText}"` : ''}.`,
      targetCapabilities: ['lyrics.vocoder', 'rhythm.talea'],
    };
  }

  if (region?.target === 'form') {
    const stage: DevelopmentStage = 6;
    const op: DevelopmentOperation = history.some(h => h.accepted && h.operation === 'branch') && lastOp !== 'recall' ? 'recall' : 'branch';
    return {
      stage,
      stageName: STAGE_NAMES[stage],
      operation: op,
      focusDimension: 'formal',
      rationale: `${dirNote}${op === 'recall' ? 'Recall and transform earlier material in a contrasting section.' : 'Develop longitudinal macroform by branching a contrasting formal section.'}`,
      targetCapabilities: ['macroform.sections', 'feedback.nonlinear', 'fm.cascade', 'recurrence.motif'],
    };
  }

  if (region?.target === 'hydra') {
    const stage: DevelopmentStage = 5;
    return {
      stage,
      stageName: STAGE_NAMES[stage],
      operation: 'visual',
      focusDimension: 'audiovisual',
      rationale: `${dirNote}Evolve Hydra visual memory and reactivity ($o, $a, $f0..7, $x/$y/$z, src(fold)).`,
      targetCapabilities: ['hydra.visual'],
    };
  }

  if (region?.target && region.target !== 'free' && region.target !== 'section') {
    const t = region.target;
    const stage: DevelopmentStage = t === 'time' ? 2 : ['freq', 'filter', 'index', 'wet'].includes(t) ? 1 : 3;
    const focusDimension: keyof ComplexityProfile = t === 'time' ? 'rhythmic' : t === 'pan' ? 'spatial' : ['freq', 'filter', 'index', 'wet'].includes(t) ? 'spectral' : 'organological';
    const targetCapabilities =
      t === 'time' ? ['rhythm.talea', 'rhythm.euclid', 'contour.ramp'] :
      ['freq', 'filter', 'index', 'wet'].includes(t) ? ['gen.table', 'fm.cascade', 'filter.advanced', 'local.cell_fx'] :
      ['contour.ramp', 'bus.ordered', 'local.cell_fx'];
    return {
      stage,
      stageName: STAGE_NAMES[stage],
      operation: 'slot',
      focusDimension,
      rationale: `${dirNote}Realize or mutate the & parameter locus "${t}" on this sound.`,
      targetCapabilities,
    };
  }

  if (region?.target === 'section') {
    const d = (region.directive ?? '').toLowerCase();
    const wantsDrums = /\b(drum|drums|beat|perc|kick|snare|hat|talea|rhythm)\b/.test(d);
    const wantsPad = /\b(pad|pads|chord|chords|drone|wash|ambient)\b/.test(d);
    const stage: DevelopmentStage = wantsDrums ? 2 : wantsPad ? 3 : 1;
    const op: DevelopmentOperation = wantsDrums ? 'develop' : wantsPad ? 'process' : 'differentiate';
    return {
      stage,
      stageName: STAGE_NAMES[stage],
      operation: op,
      focusDimension: wantsDrums ? 'rhythmic' : wantsPad ? 'organological' : 'spectral',
      rationale: `${dirNote}Compose inside section${region.sectionName ? ` ";${region.sectionName}"` : ''} in dialogue with its existing and preceding events.`,
      targetCapabilities: [
        ...(wantsDrums ? ['rhythm.drums', 'rhythm.talea', 'rhythm.euclid'] : []),
        ...(wantsPad ? ['bus.ordered', 'filter.advanced', 'contour.ramp'] : []),
        'fm.cascade',
        'gen.table',
      ].slice(0, 5),
    };
  }

  // Non-linear ontogenetic path: allow regression, silence or formal branching when already dense
  if ((analysis.region.expressions >= 6 || analysis.score.eventCount > 120) && lastOp !== 'suspend' && lastOp !== 'branch') {
    const op: DevelopmentOperation = analysis.score.sections.length >= 2 ? 'suspend' : 'branch';
    const stage: DevelopmentStage = 6;
    return {
      stage,
      stageName: STAGE_NAMES[stage],
      operation: op,
      focusDimension: 'formal',
      rationale:
        dirNote + (op === 'suspend'
          ? 'Texture is already dense; introduce negative space, subtraction or sparse suspension for perceptual contrast.'
          : 'Region is sufficiently developed vertically; branch into a contrasting formal section.'),
      targetCapabilities: op === 'suspend' ? ['macroform.silence', 'filter.advanced'] : ['macroform.sections', 'feedback.nonlinear', 'fm.cascade'],
    };
  }

  const candidates: { dim: keyof ComplexityProfile; deficit: number; stage: DevelopmentStage; op: DevelopmentOperation; caps: string[]; why: string }[] = [
    {
      dim: 'organological',
      deficit: profile.organological - vec.organological,
      stage: 3,
      op: 'process',
      caps: ['bus.ordered', 'feedback.nonlinear', 'sample.vocoder', 'filter.advanced'],
      why: 'Construct a shared processing topology, nonlinear feedback circuit or resonant formant body.',
    },
    {
      dim: 'spectral',
      deficit: profile.spectral - vec.spectral,
      stage: 1,
      op: 'differentiate',
      caps: ['gen.table', 'fm.cascade', 'filter.advanced', 'local.cell_fx'],
      why: 'Differentiate intra-instrumental timbre via GEN tables, cascade FM or resonant formants.',
    },
    {
      dim: 'rhythmic',
      deficit: profile.rhythmic - vec.rhythmic,
      stage: 2,
      op: 'develop',
      caps: ['rhythm.talea', 'rhythm.polymeter', 'rhythm.euclid', 'rhythm.future', 'recurrence.motif'],
      why: 'Transform temporal structure using Talea isorhythm, polymeter or phase rotation.',
    },
    {
      dim: 'formal',
      deficit: profile.formal - vec.formal,
      stage: 6,
      op: analysis.score.sections.length >= 2 && lastOp !== 'recall' ? 'recall' : 'branch',
      caps: ['macroform.sections', 'recurrence.motif', 'feedback.nonlinear'],
      why:
        analysis.score.sections.length >= 2
          ? 'Recall earlier material in transformed form across sections.'
          : 'Develop longitudinal macroform by branching a new section.',
    },
    {
      dim: 'audiovisual',
      deficit: profile.audiovisual - vec.audiovisual,
      stage: 5,
      op: hasHydra ? 'visual' : 'differentiate',
      caps: hasHydra ? ['hydra.visual'] : ['lyrics.vocoder', 'rhythm.talea'],
      why: hasHydra
        ? 'Evolve score-level Hydra visual memory, spectral transduction or anticipation.'
        : 'Introduce linguistic/vocoder articulation.',
    },
    {
      dim: 'spatial',
      deficit: profile.spatial - vec.spatial,
      stage: 3,
      op: 'process',
      caps: ['bus.ordered', 'contour.ramp', 'growth.boids_dynamic'],
      why: 'Develop stereo or spatial trajectory differentiation.',
    },
  ];

  // Sort by highest deficit; gently penalize repeating the exact same operation twice in a row
  candidates.sort((a, b) => {
    const scoreA = a.deficit - (a.op === lastOp ? 1.5 : 0);
    const scoreB = b.deficit - (b.op === lastOp ? 1.5 : 0);
    return scoreB - scoreA;
  });

  const chosen = candidates[0];
  return {
    stage: chosen.stage,
    stageName: STAGE_NAMES[chosen.stage],
    operation: chosen.op,
    focusDimension: chosen.dim,
    rationale: dirNote + chosen.why,
    targetCapabilities: chosen.caps,
  };
}
