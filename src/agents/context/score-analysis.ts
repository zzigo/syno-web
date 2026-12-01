import { compile } from '../../core/parser';
import type { MutationRegion } from '../../core/mutation';

export interface ComplexityVector {
  spectral: number;
  rhythmic: number;
  organological: number;
  spatial: number;
  formal: number;
  audiovisual: number;
}

export type ComplexityProfile = ComplexityVector;

export interface CompiledScoreAnalysis {
  score: {
    duration: number;
    bpm: number;
    sections: string[];
    hasHydra: boolean;
    definitions: string[];
    eventCount: number;
    feedbackCount: number;
    busCount: number;
  };
  region: {
    algorithm: string;
    from: number;
    to: number;
    expressions: number;
    eventCount: number;
    onsetMin: number;
    endMax: number;
  };
  analysis: {
    registerHz: [number, number];
    spectralTopology: {
      oscillators: number;
      fmOperators: number;
      cascadeFm: number;
      filters: number;
      formants: number;
      genTables: number;
    };
    rhythmicStructure: {
      distinctOnsets: number;
      distinctDurations: number;
      polymetricOrTalea: boolean;
      restGates: number;
    };
    spatialStructure: {
      panRange: [number, number];
      spatialEvents: number;
    };
    usedCapabilities: string[];
    unusedCapabilities: string[];
    complexityVector: ComplexityVector;
  };
  eventsSummary: {
    id: number;
    t: number;
    dur: number;
    wave: string;
    hz: number;
    vol: number;
    pan: number;
    fm?: number;
    filter?: number;
  }[];
}

const clamp10 = (v: number) => Math.max(0, Math.min(10, Math.round(v * 10) / 10));

export function analyzeCompiledScore(source: string, region: MutationRegion, seed: number): CompiledScoreAnalysis {
  const score = compile(source, seed);
  const events = score.events;
  const regionEvents = events.filter(e => {
    const r = e.exprRange ?? e.soundRange ?? e;
    return r.from >= region.from && r.to <= region.to;
  });
  const expressions = new Set(regionEvents.map(e => {
    const r = e.exprRange ?? e.soundRange ?? e;
    return `${r.from}:${r.to}`;
  })).size;

  const pitched = events.filter(e => e.wave !== 'n' && !e.inputChannel);
  const freqs = pitched.map(e => e.freq.start);
  const minHz = freqs.length ? Math.round(Math.min(...freqs) * 10) / 10 : 0;
  const maxHz = freqs.length ? Math.round(Math.max(...freqs) * 10) / 10 : 0;

  const fmEvents = events.filter(e => e.modulation);
  const cascadeEvents = events.filter(e => (e.subModulators?.length ?? 0) > 0);
  const filterEvents = events.filter(e => e.filter);
  const formantEvents = events.filter(e => (e.vowels?.length ?? 0) > 0);
  const sampleEvents = events.filter(e => e.sample);
  const convEvents = events.filter(e => e.conv);
  const lyricEvents = events.filter(e => e.lyrics);
  const genTables = (source.match(/\b[a-z_][A-Za-z_]+\s*=\s*\[[^\]]*\d\s*:/g) ?? []).length;

  const onsets = new Set(events.map(e => e.t.toFixed(3)));
  const durs = new Set(events.map(e => e.dur.toFixed(3)));
  const restGates = events.filter(e => (e.restGates?.length ?? 0) > 0).length;
  const pans = events.map(e => e.pan.start);
  const panMin = pans.length ? Math.round(Math.min(...pans) * 100) / 100 : 0;
  const panMax = pans.length ? Math.round(Math.max(...pans) * 100) / 100 : 0;
  const spatialEvents = events.filter(e => e.spatial || Math.abs(e.pan.start - e.pan.end) > 0.05 || (e.pan.points?.length ?? 0) > 1).length;

  const hasTalea = /'\[[^\]]*[xX._]/.test(source);
  const hasHydra = (score.hydra?.length ?? 0) > 0 || source.includes('h[');
  const sections = (score.sections ?? []).map(s => s.name);
  const definitions = [...source.matchAll(/\b([a-z_][A-Za-z_]+)\s*=/g)].map(m => m[1]);

  const usedCapabilities: string[] = [];
  if (genTables > 0) usedCapabilities.push('gen.table');
  if (fmEvents.length > 0) usedCapabilities.push('fm.basic');
  if (cascadeEvents.length > 0) usedCapabilities.push('fm.cascade');
  if (formantEvents.length > 0) usedCapabilities.push('filter.formants');
  else if (filterEvents.length > 0) usedCapabilities.push('filter');
  if (hasTalea) usedCapabilities.push('rhythm.talea');
  if (restGates > 0) usedCapabilities.push('rhythm.rests');
  if (score.feedback.length > 0) usedCapabilities.push('feedback');
  if (score.outputBuses.length > 0) usedCapabilities.push('bus.ordered');
  if (sampleEvents.length > 0) usedCapabilities.push('samples');
  if (convEvents.length > 0) usedCapabilities.push('convolution');
  if (lyricEvents.length > 0) usedCapabilities.push('lyrics');
  if (score.lSystems.length > 0) usedCapabilities.push('lsystem');
  if (score.generator === 'boids') usedCapabilities.push('boids');
  if (hasHydra) usedCapabilities.push('hydra');
  if (sections.length > 1) usedCapabilities.push('macroform.sections');

  const allWanted = [
    'gen.table',
    'fm.cascade',
    'filter.formants',
    'rhythm.talea',
    'feedback',
    'bus.ordered',
    'convolution',
    'lyrics',
    'hydra',
    'macroform.sections',
  ];
  const unusedCapabilities = allWanted.filter(c => !usedCapabilities.includes(c));

  const complexityVector: ComplexityVector = {
    spectral: clamp10(
      (fmEvents.length ? 2.5 : 0.5) +
      (cascadeEvents.length ? 2.5 : 0) +
      (filterEvents.length ? 1.5 : 0) +
      (formantEvents.length ? 2 : 0) +
      Math.min(1.5, genTables * 0.8)
    ),
    rhythmic: clamp10(
      Math.min(3.5, onsets.size * 0.4) +
      Math.min(2.5, durs.size * 0.6) +
      (hasTalea ? 2.5 : 0) +
      (restGates ? 1.5 : 0)
    ),
    organological: clamp10(
      (score.feedback.length ? 3.5 : 0) +
      (score.outputBuses.length ? 2 : 0) +
      (sampleEvents.length ? 1.5 : 0) +
      (convEvents.length ? 1.5 : 0) +
      (score.lSystems.length || score.generator === 'boids' ? 1.5 : 0.5)
    ),
    spatial: clamp10(
      Math.min(4, (panMax - panMin) * 2) +
      Math.min(4, spatialEvents * 0.6) +
      (score.speakers?.length ? 2 : 0)
    ),
    formal: clamp10(
      Math.min(4, sections.length * 1.3) +
      Math.min(3, score.duration / 10) +
      Math.min(3, definitions.length * 0.75)
    ),
    audiovisual: clamp10(
      (hasHydra ? 5 : 0) +
      (lyricEvents.length ? 3 : 0) +
      Math.min(2, (score.hydra?.[0]?.program.signals.length ?? 0) * 0.5)
    ),
  };

  return {
    score: {
      duration: Math.round(score.duration * 10000) / 10000,
      bpm: score.tempos?.[0]?.bpm ?? 120,
      sections,
      hasHydra,
      definitions: [...new Set(definitions)],
      eventCount: events.length,
      feedbackCount: score.feedback.length,
      busCount: score.outputBuses.length,
    },
    region: {
      algorithm: region.algorithm,
      from: region.from,
      to: region.to,
      expressions,
      eventCount: regionEvents.length,
      onsetMin: regionEvents.length ? Math.round(Math.min(...regionEvents.map(e => e.t)) * 1000) / 1000 : 0,
      endMax: regionEvents.length ? Math.round(Math.max(...regionEvents.map(e => e.t + e.dur)) * 1000) / 1000 : 0,
    },
    analysis: {
      registerHz: [minHz, maxHz],
      spectralTopology: {
        oscillators: events.length,
        fmOperators: fmEvents.length,
        cascadeFm: cascadeEvents.length,
        filters: filterEvents.length,
        formants: formantEvents.length,
        genTables,
      },
      rhythmicStructure: {
        distinctOnsets: onsets.size,
        distinctDurations: durs.size,
        polymetricOrTalea: hasTalea || durs.size > 2,
        restGates,
      },
      spatialStructure: {
        panRange: [panMin, panMax],
        spatialEvents,
      },
      usedCapabilities,
      unusedCapabilities,
      complexityVector,
    },
    eventsSummary: regionEvents.slice(0, 32).map(e => ({
      id: e.id,
      t: Math.round(e.t * 1000) / 1000,
      dur: Math.round(e.dur * 1000) / 1000,
      wave: e.wave,
      hz: Math.round(e.freq.start * 10) / 10,
      vol: Math.round(Math.max(e.volume.start, e.volume.end) * 100) / 100,
      pan: Math.round(e.pan.start * 100) / 100,
      ...(e.modulation ? { fm: Math.round(e.modulation.start * 10) / 10 } : {}),
      ...(e.filter ? { filter: Math.round(e.filter.start * 10) / 10 } : {}),
    })),
  };
}
