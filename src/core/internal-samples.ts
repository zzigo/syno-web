import {LIBRARY_INSTRUMENTS} from './library-instruments.generated';

/** A bank in a sample instrument: the vowel/voice/layer coordinates of its audio. */
export interface SampleBankFacets { voice?: string; vowel?: string; layer?: string }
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
  facets: { voice?: string[]; vowel?: string[]; layer?: string[] };
  layerAnchors: Record<string, number>;
  dynamics: Record<string, number>;
  banks: Record<string, SampleBankFacets>;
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
  defaultVolume: number;
  from?: number;
  offset?: number;
}
export interface SampleSelectorState { vowel?: string; wildcard?: boolean }
export interface ResolvedSampleBank { repo: string; name: string }

const SPECS = LIBRARY_INSTRUMENTS as unknown as SampleInstrumentSpec[];
const SPEC_BY_ID = new Map(SPECS.map(spec => [spec.id, spec]));

const familyHead = (spec: SampleInstrumentSpec): SampleVoice => ({
  instrument: spec.id,
  ...(spec.defaultFacets.voice !== undefined ? { voice: spec.defaultFacets.voice } : {}),
  ...(spec.defaultFacets.vowel !== undefined ? { initialVowel: spec.defaultFacets.vowel } : {}),
  defaultVolume: spec.defaultVolume
});

const bankHead = (spec: SampleInstrumentSpec, facets: SampleBankFacets, name: string): SampleVoice => ({
  instrument: spec.id,
  preferredBank: name,
  ...(facets.voice !== undefined ? { voice: facets.voice } : {}),
  ...(facets.layer !== undefined ? { fixedLayer: facets.layer } : {}),
  ...(facets.vowel !== undefined ? { initialVowel: facets.vowel } : {}),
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

const SAMPLE_HEAD_SUFFIX_START = new Set(['v','p','f','d','r','h','i','e','w','x','o']);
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
    if (rest.length > 1 && two !== 'fh' && two !== 'fb' && /^[A-Za-z_]/.test(rest[1])) continue;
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

export function sampleSelectorTokens(instrument: string): Set<string> {
  const tokens = new Set(sampleVowelOptions(instrument));
  if (tokens.size) tokens.add('?');
  return tokens;
}

/** Union of every vowel layer known to the current instrument folders. */
export const SAMPLE_ARTICULATION_TOKENS: ReadonlySet<string> = new Set(
  SPECS.flatMap(spec => Object.values(spec.banks).map(bank => bank.vowel).filter((vowel): vowel is string => vowel !== undefined))
);

export function sampleInitialState(head: SampleVoice): SampleSelectorState {
  if (head.initialWildcard) return {wildcard: true};
  return head.initialVowel !== undefined ? {vowel: head.initialVowel} : {};
}

export function applySampleSelectors(state: SampleSelectorState, selectors: readonly string[]): SampleSelectorState {
  let next = {...state};
  for (const selector of selectors) next = selector === '?' ? {wildcard: true} : {vowel: selector, wildcard: false};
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
  preferredBank?: string
): ResolvedSampleBank | undefined {
  const spec = SPEC_BY_ID.get(instrument);
  if (!spec) return undefined;
  if (voice === undefined && vowel === undefined && fixedLayer === undefined) {
    const bank = spec.banks[spec.defaultBank] ? spec.defaultBank : Object.keys(spec.banks)[0];
    return bank ? {repo: spec.manifest, name: bank} : undefined;
  }
  const effectiveVoice = voice ?? spec.defaultFacets.voice;
  const effectiveVowel = vowel ?? spec.defaultFacets.vowel;
  let candidates = Object.entries(spec.banks).filter(([, facets]) =>
    (effectiveVoice === undefined || facets.voice === effectiveVoice) &&
    (effectiveVowel === undefined || facets.vowel === effectiveVowel) &&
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
  return preferred ? {repo: spec.manifest, name: preferred[0]} : undefined;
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
  let hash = (seed ^ Math.imul(id + 1, 0x9e3779b9) ^ Math.imul(cycle + 1, 0x85ebca6b)) >>> 0;
  hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d);
  hash = Math.imul(hash ^ (hash >>> 15), 0x846ca68b);
  hash ^= hash >>> 16;
  return options[(hash >>> 0) % options.length];
}
