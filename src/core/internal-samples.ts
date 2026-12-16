import {LIBRARY_INSTRUMENTS} from './library-instruments.generated';

/** A bank in a sample instrument: the vowel/voice/layer/mode coordinates of its audio. */
export interface SampleBankFacets { voice?: string; vowel?: string; layer?: string; mode?: string }
/** One timecoded region of an audio file. */
export interface SampleSliceSpec { midi?: number; start: number; duration: number; id?: string }
export interface SampleBankSpec extends SampleBankFacets {
  slices?: Record<string, SampleSliceSpec>;
  variants?: SampleSliceSpec[];
  unpitched?: boolean;
}
export interface SampleInstrumentSpec {
  id: string;
  name: string;
  aliases: string[];
  catalogue: string;
  kind: string;
  manifest: string;
  defaultBank: string;
  defaultVolume: number;
  defaultFacets: SampleBankFacets;
  facets: { voice?: string[]; vowel?: string[]; layer?: string[]; mode?: string[] };
  layerAnchors: Record<string, number>;
  dynamics: Record<string, number>;
  banks: Record<string, SampleBankSpec>;
}
/** A generator head resolved from an instrument folder. */
export interface SampleVoice {
  instrument: string;
  voice?: string;
  fixedLayer?: string;
  preferredBank?: string;
  scoreMark?: boolean;
  initialVowel?: string;
  initialWildcard?: boolean;
  initialMode?: string;
  defaultVolume: number;
  from?: number;
  offset?: number;
}
export interface SampleSelectorState { vowel?: string; wildcard?: boolean; mode?: string }
export interface ResolvedSampleBank { repo: string; name: string; slice?: {start: number; duration: number}; unpitched?: boolean }

const SPECS = LIBRARY_INSTRUMENTS as unknown as SampleInstrumentSpec[];
const SPEC_BY_ID = new Map(SPECS.map(spec => [spec.id, spec]));

const familyHead = (spec: SampleInstrumentSpec): SampleVoice => ({
  instrument: spec.id,
  ...(spec.defaultFacets.voice !== undefined ? { voice: spec.defaultFacets.voice } : {}),
  ...(spec.defaultFacets.vowel !== undefined ? { initialVowel: spec.defaultFacets.vowel } : {}),
  ...(spec.defaultFacets.mode !== undefined ? { initialMode: spec.defaultFacets.mode } : {}),
  defaultVolume: spec.defaultVolume
});

const bankHead = (spec: SampleInstrumentSpec, facets: SampleBankFacets, name: string): SampleVoice => ({
  instrument: spec.id,
  preferredBank: name,
  ...(facets.voice !== undefined ? { voice: facets.voice } : {}),
  ...(facets.layer !== undefined ? { fixedLayer: facets.layer } : {}),
  ...(facets.vowel !== undefined ? { initialVowel: facets.vowel } : {}),
  ...(facets.mode !== undefined ? { initialMode: facets.mode } : {}),
  defaultVolume: facets.layer !== undefined ? (spec.layerAnchors[facets.layer] ?? spec.defaultVolume) : spec.defaultVolume
});

/** Every accepted generator head: family name + aliases, then explicit bank names. */
const HEADS = new Map<string, SampleVoice>();
for (const spec of SPECS) {
  const family = familyHead(spec);
  HEADS.set(spec.name, family);
  for (const alias of spec.aliases) HEADS.set(alias, family);
}
for (const spec of SPECS) {
  for (const [name, facets] of Object.entries(spec.banks)) {
    if (!HEADS.has(name)) HEADS.set(name, bankHead(spec, facets, name));
  }
}
export const SAMPLE_INSTRUMENT_HEADS: ReadonlySet<string> = new Set(HEADS.keys());

const SAMPLE_HEAD_SUFFIX_START = new Set(['v','p','f','d','r','h','i','e','w','x','o','m']);
/**
 * A bare head may be followed immediately by an ordinary sound suffix:
 * `choirv3`, `pianof300>1200`. Only accept a short suffix start so a longer
 * user name that merely begins with a head remains a normal identifier.
 */
export function instrumentHeadPrefix(name: string): {name: string; head: SampleVoice; length: number} | undefined {
  let match: string | undefined;
  for (const candidate of HEADS.keys()) {
    if (candidate.length >= name.length || !name.startsWith(candidate)) continue;
    const rest = name.slice(candidate.length);
    if (!SAMPLE_HEAD_SUFFIX_START.has(rest[0])) continue;
    const two = rest.slice(0,2);
    if (rest.length > 1 && two !== 'fh' && two !== 'fb' && !/^d[nb]$/.test(rest) && /^[A-Za-z_]/.test(rest[1])) continue;
    if ((two === 'fh' || two === 'fb') && rest.length > 2 && /^[A-Za-z_]/.test(rest[2])) continue;
    if (!match || candidate.length > match.length) match = candidate;
  }
  if (!match) return undefined;
  const head = HEADS.get(match);
  return head ? {name: match, head: {...head}, length: match.length} : undefined;
}

export function instrumentHead(name: string): SampleVoice | undefined {
  const head = HEADS.get(name);
  return head ? { ...head } : undefined;
}

/** Every bank name, family name and alias usable as a low-level sample name. */
export const INTERNAL_SAMPLES: Readonly<Record<string, string>> = Object.freeze(
  Object.fromEntries(SPECS.flatMap(spec => [
    [spec.name, spec.manifest],
    ...spec.aliases.map(alias => [alias, spec.manifest] as const),
    ...Object.keys(spec.banks).map(bank => [bank, spec.manifest] as const)
  ]))
);

/** Aliases and family names map to their default bank inside s[…]. */
export const INTERNAL_SAMPLE_ALIASES: Readonly<Record<string, string>> = Object.freeze(
  Object.fromEntries(SPECS.flatMap(spec => [
    [spec.name, spec.defaultBank] as const,
    ...spec.aliases.map(alias => [alias, spec.defaultBank] as const)
  ]))
);

/** Compatibility view of the old hand-written registries. */
export const INTERNAL_SAMPLE_LIBRARIES = SPECS.map(spec => ({
  name: spec.name,
  path: spec.manifest,
  sounds: Object.keys(spec.banks)
}));

/** Vowels available on an instrument, optionally narrowed by voice and layer. */
export function sampleVowelOptions(instrument: string, voice?: string, fixedLayer?: string): string[] {
  const spec = SPEC_BY_ID.get(instrument);
  if (!spec) return [];
  const available = new Set<string>();
  for (const bank of Object.values(spec.banks)) {
    if (!bank.vowel) continue;
    if (voice !== undefined && bank.voice !== voice) continue;
    if (fixedLayer !== undefined && bank.layer !== fixedLayer) continue;
    available.add(bank.vowel);
  }
  const ordered = (spec.facets.vowel ?? []).filter(vowel => available.has(vowel));
  for (const vowel of available) if (!ordered.includes(vowel)) ordered.push(vowel);
  return ordered;
}

/** Modes available on an instrument, optionally narrowed by voice and layer. */
export function sampleModeOptions(instrument: string, voice?: string, fixedLayer?: string): string[] {
  const spec = SPEC_BY_ID.get(instrument);
  if (!spec) return [];
  const available = new Set<string>();
  for (const bank of Object.values(spec.banks)) {
    if (!bank.mode) continue;
    if (voice !== undefined && bank.voice !== voice) continue;
    if (fixedLayer !== undefined && bank.layer !== fixedLayer) continue;
    available.add(bank.mode);
  }
  const ordered = (spec.facets.mode ?? []).filter(mode => available.has(mode));
  for (const mode of available) if (!ordered.includes(mode)) ordered.push(mode);
  return ordered;
}

const SELECTOR_FACETS = new Map<string, Map<string, 'vowel' | 'mode'>>();

/** Which bank facet a dot selector addresses. Vowels win on a hypothetical collision. */
export function sampleSelectorFacet(instrument: string, selector: string): 'vowel' | 'mode' | undefined {
  const spec = SPEC_BY_ID.get(instrument);
  if (!spec) return undefined;
  let facets = SELECTOR_FACETS.get(instrument);
  if (!facets) {
    facets = new Map();
    for (const bank of Object.values(spec.banks)) {
      if (bank.vowel !== undefined && !facets.has(bank.vowel)) facets.set(bank.vowel, 'vowel');
    }
    for (const bank of Object.values(spec.banks)) {
      if (bank.mode !== undefined && !facets.has(bank.mode)) facets.set(bank.mode, 'mode');
    }
    SELECTOR_FACETS.set(instrument, facets);
  }
  return facets.get(selector);
}

export function sampleSelectorTokens(instrument: string): Set<string> {
  const vowels = sampleVowelOptions(instrument);
  const tokens = new Set([...vowels, ...sampleModeOptions(instrument)]);
  if (vowels.length) tokens.add('?');
  return tokens;
}

/** Union of every vowel or mode selector known to the current instrument folders. */
export const SAMPLE_ARTICULATION_TOKENS: ReadonlySet<string> = new Set(
  SPECS.flatMap(spec => Object.values(spec.banks).flatMap(bank => [
    ...(bank.vowel !== undefined ? [bank.vowel] : []),
    ...(bank.mode !== undefined ? [bank.mode] : [])
  ]))
);

/** Vowel selectors alone; the syntax highlighter reserves `.?` for these. */
export const SAMPLE_VOWEL_TOKENS: ReadonlySet<string> = new Set(
  SPECS.flatMap(spec => Object.values(spec.banks).map(bank => bank.vowel).filter((vowel): vowel is string => vowel !== undefined))
);

export function sampleInitialState(head: SampleVoice): SampleSelectorState {
  const state: SampleSelectorState = {};
  if (head.initialWildcard) state.wildcard = true;
  else if (head.initialVowel !== undefined) state.vowel = head.initialVowel;
  if (head.initialMode !== undefined) state.mode = head.initialMode;
  return state;
}

export function applySampleSelectors(
  state: SampleSelectorState,
  selectors: readonly string[],
  instrument?: string
): SampleSelectorState {
  let next = {...state};
  for (const selector of selectors) {
    if (selector === '?') { next = {...next, wildcard: true}; continue; }
    const facet = instrument !== undefined ? sampleSelectorFacet(instrument, selector) : 'vowel';
    next = facet === 'mode'
      ? {...next, mode: selector}
      : {...next, vowel: selector, wildcard: false};
  }
  return next;
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function selectorPattern(tokens: Set<string>) {
  return [...tokens].sort((a, b) => b.length - a.length).map(escapeRegExp).join('|');
}

export function stripSampleSelectors(token: string, tokens: Set<string>): {base: string; selectors: string[]} {
  if (!token.includes('.') || !tokens.size) return {base: token, selectors: []};
  const pattern = selectorPattern(tokens);
  const selectors: string[] = [];
  const base = token.replace(new RegExp(`\\.(${pattern})(?![A-Za-z0-9])`, 'g'), (_match, selector: string) => {
    selectors.push(selector);
    return '';
  });
  return {base, selectors};
}

export function matchSampleSelector(text: string, pos: number, tokens: Set<string>): {selector: string; length: number} | undefined {
  if (text[pos] !== '.' || !tokens.size) return undefined;
  const match = text.slice(pos).match(new RegExp(`^\\.(${selectorPattern(tokens)})`));
  return match ? {selector: match[1], length: match[0].length} : undefined;
}

/**
 * Resolve voice, vowel and volume to one bank. The nearest recorded layer is
 * selected when no layer is explicitly named; v is always the output gain, so
 * missing layers are covered by the volume rather than faked in the samples.
 */
export function resolveSampleInstrumentBank(
  instrument: string,
  voice: string | undefined,
  fixedLayer: string | undefined,
  vowel: string | undefined,
  volume: number,
  preferredBank?: string,
  mode?: string,
  targetHz?: number,
  seed = 0,
  eventId = 0,
  cycle = 0
): ResolvedSampleBank | undefined {
  const spec = SPEC_BY_ID.get(instrument);
  if (!spec) return undefined;
  const effectiveMode = mode ?? spec.defaultFacets.mode;
  if (voice === undefined && vowel === undefined && fixedLayer === undefined && effectiveMode === undefined) {
    const bank = spec.banks[spec.defaultBank] ? spec.defaultBank : Object.keys(spec.banks)[0];
    return bank ? {repo: spec.manifest, name: bank} : undefined;
  }
  const effectiveVoice = voice ?? spec.defaultFacets.voice;
  const effectiveVowel = vowel ?? spec.defaultFacets.vowel;
  let candidates = Object.entries(spec.banks).filter(([, facets]) =>
    (effectiveVoice === undefined || facets.voice === effectiveVoice) &&
    (effectiveVowel === undefined || facets.vowel === effectiveVowel) &&
    (effectiveMode === undefined || facets.mode === effectiveMode) &&
    (fixedLayer === undefined || facets.layer === fixedLayer)
  );
  if (!candidates.length) return undefined;
  if (fixedLayer === undefined) {
    const layers = [...new Set(candidates.map(([, facets]) => facets.layer).filter((layer): layer is string => layer !== undefined))];
    if (layers.length > 1) {
      const target = Number.isFinite(volume) ? volume : spec.defaultVolume;
      let chosen = layers[0], distance = Infinity;
      for (const layer of layers) {
        const anchor = spec.layerAnchors[layer] ?? spec.defaultVolume;
        const nextDistance = Math.abs(anchor - target);
        if (nextDistance < distance) { chosen = layer; distance = nextDistance; }
      }
      candidates = candidates.filter(([, facets]) => facets.layer === chosen);
    }
  }
  const preferred = (preferredBank !== undefined ? candidates.find(([name]) => name === preferredBank) : undefined)
    ?? candidates.find(([name]) => name === spec.defaultBank)
    ?? candidates[0];
  if (!preferred) return undefined;
  const [name, meta] = preferred;
  const timecode = timecodeForBank(meta, targetHz, seed, eventId, cycle);
  return {
    repo: spec.manifest,
    name,
    ...(timecode?.slice ? {slice: timecode.slice} : {}),
    ...(meta.unpitched ? {unpitched: true} : {})
  };
}

function timecodeForBank(
  meta: SampleBankSpec,
  targetHz: number | undefined,
  seed: number,
  id: number,
  cycle: number
): {slice?: {start: number; duration: number}} | undefined {
  if (meta.variants?.length) {
    const variant = meta.variants[seededIndex(meta.variants.length, seed, id, cycle)] ?? meta.variants[0];
    return {slice: {start: variant.start, duration: variant.duration}};
  }
  if (!meta.slices) return undefined;
  const targetMidi = targetHz && targetHz > 0 ? 69 + 12 * Math.log2(targetHz / 440) : 69 + 12 * Math.log2(220 / 440);
  const candidatesByRoot = Object.entries(meta.slices)
    .filter(([, entry]) => Number.isFinite(entry.midi))
    .sort(([, left], [, right]) => left.midi! - right.midi!);
  let chosen: SampleSliceSpec | undefined;
  let best = Infinity;
  for (const [, entry] of candidatesByRoot) {
    const distance = Math.abs(entry.midi! - targetMidi);
    if (distance < best) { chosen = entry; best = distance; }
  }
  return chosen ? {slice: {start: chosen.start, duration: chosen.duration}} : undefined;
}

/**
 * Timecode a raw Strudel-style sample name that names an internal instrument
 * bank. This keeps `s[ban]` and full-bank low-level compatibility on the same
 * slice metadata as the generator heads.
 */
export function sampleBankTimecode(
  repo: string | undefined,
  name: string,
  targetHz: number | undefined,
  seed = 0,
  id = 0,
  cycle = 0
): {slice?: {start: number; duration: number}; unpitched?: boolean} | undefined {
  if (!repo) return undefined;
  const spec = SPECS.find(candidate => candidate.manifest === repo);
  const meta = spec?.banks[name];
  if (!meta) return undefined;
  const timecode = timecodeForBank(meta, targetHz, seed, id, cycle);
  return timecode || meta.unpitched ? {...timecode, ...(meta.unpitched ? {unpitched: true} : {})} : undefined;
}

/**
 * Re-resolve a live MIDI template's sample bank for the incoming key and
 * velocity. `currentBank` supplies the selected voice/vowel/mode facets;
 * a full-bank head keeps its fixed layer, while a family head re-chooses the
 * nearest dynamic layer from the live velocity. The new bank also carries the
 * nearest-root timecode for the incoming note.
 */
export function resolveMidiSampleBank(
  repo: string | undefined,
  currentBank: string,
  fixedLayer: string | undefined,
  preferredBank: string | undefined,
  volume: number,
  targetHz: number,
  seed = 0,
  eventId = 0,
  cycle = 0
): ResolvedSampleBank | undefined {
  if (!repo) return undefined;
  const spec = SPECS.find(candidate => candidate.manifest === repo);
  const meta = spec?.banks[currentBank];
  if (!spec || !meta) return undefined;
  return resolveSampleInstrumentBank(
    spec.id, meta.voice, fixedLayer, meta.vowel, volume, preferredBank, meta.mode,
    targetHz, seed, eventId, cycle
  );
}

/**
 * Banks that a live MIDI sample template may select for any incoming velocity.
 * Family heads keep every dynamic layer of their current voice/vowel/mode;
 * full bank heads keep the single selected layer.
 */
export function midiSampleBankCandidates(
  repo: string | undefined,
  currentBank: string,
  fixedLayer: string | undefined
): string[] {
  if (!repo) return [];
  const spec = SPECS.find(candidate => candidate.manifest === repo);
  const meta = spec?.banks[currentBank];
  if (!spec || !meta) return [];
  if (fixedLayer !== undefined) return [currentBank];
  return Object.entries(spec.banks)
    .filter(([, bank]) => bank.voice === meta.voice && bank.vowel === meta.vowel && bank.mode === meta.mode)
    .map(([name]) => name);
}

function seededIndex(count: number, seed: number, id: number, cycle: number): number {
  if (count <= 1) return 0;
  let hash = (seed ^ Math.imul(id + 1, 0x9e3779b9) ^ Math.imul(cycle + 1, 0x85ebca6b)) >>> 0;
  hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d);
  hash = Math.imul(hash ^ (hash >>> 15), 0x846ca68b);
  hash ^= hash >>> 16;
  return (hash >>> 0) % count;
}

export function sampleWildcardVowel(
  instrument: string,
  voice: string | undefined,
  fixedLayer: string | undefined,
  seed: number,
  id: number,
  cycle: number
): string | undefined {
  const options = sampleVowelOptions(instrument, voice, fixedLayer);
  if (!options.length) return undefined;
  return options[seededIndex(options.length, seed, id, cycle)];
}
