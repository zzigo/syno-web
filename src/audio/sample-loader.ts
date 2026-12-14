import type { SampleSpec } from '../core/sequences';

export type StrudelEntry = string | string[] | Record<string, string | string[]>;
export interface StrudelManifest {
  _base?: string;
  [sampleName: string]: StrudelEntry | undefined;
}

/** Cache of fetched manifests per repository */
const manifestCache = new Map<string, StrudelManifest>();

/** Cache of decoded AudioBuffers per resolved URL or synth key */
const bufferCache = new Map<string, AudioBuffer>();

/** In-flight fetch/decoding promises to avoid duplicate requests */
const inFlightPromises = new Map<string, Promise<AudioBuffer | null>>();

const NOTE_SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** A Strudel/GitHub note key: C4, C#4, Db4, or the Ds4 spelling used by dough-samples. */
export function noteNameMidi(name: string): number | undefined {
  const match = /^([A-Ga-g])([#sb]?)(-?\d+)$/.exec(name);
  if (!match) return undefined;
  const accidental = match[2].toLowerCase();
  const semitone = NOTE_SEMITONES[match[1].toUpperCase()] + (accidental === '#' || accidental === 's' ? 1 : accidental === 'b' ? -1 : 0);
  return (Number(match[3]) + 1) * 12 + semitone;
}

export function midiToHz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

export function isPitchedEntry(entry: StrudelEntry | undefined): entry is Record<string, string | string[]> {
  return !!entry && typeof entry === 'object' && !Array.isArray(entry);
}

export interface PitchedRoot { midi: number; urls: string[] }
export interface PitchedChoice { url: string; rootMidi: number; rootHz: number; rate: number }

function resolvePath(base: string, path: string): string {
  return encodeURI(/^https?:\/\//.test(path) ? path : `${base.replace(/\/$/, '')}/${path.replace(/^\//, '')}`);
}

/** Recorded roots of a Strudel pitched map, in note order. Non-note keys are ignored. */
export function pitchedRoots(entry: Record<string, string | string[]>, base: string): PitchedRoot[] {
  const roots: PitchedRoot[] = [];
  for (const [name, value] of Object.entries(entry)) {
    const midi = noteNameMidi(name);
    if (midi === undefined) continue;
    const paths = Array.isArray(value) ? value : [value];
    const urls = paths.filter((path): path is string => typeof path === 'string' && path.length > 0).map(path => resolvePath(base, path));
    if (urls.length) roots.push({ midi, urls });
  }
  return roots.sort((a, b) => a.midi - b.midi);
}

/** Nearest recorded root, then a playback-rate transposition. A missing target selects
 *  the root nearest 220 Hz and leaves it untransposed. No time-stretch is involved. */
export function choosePitched(roots: PitchedRoot[], index: number | undefined, targetHz: number | undefined): PitchedChoice | undefined {
  if (!roots.length) return undefined;
  const targetMidi = targetHz && targetHz > 0 ? 69 + 12 * Math.log2(targetHz / 440) : 69 + 12 * Math.log2(220 / 440);
  const root = roots.reduce((best, candidate) => Math.abs(candidate.midi - targetMidi) < Math.abs(best.midi - targetMidi) ? candidate : best, roots[0]);
  const variant = ((index ?? 0) % root.urls.length + root.urls.length) % root.urls.length;
  const rootHz = midiToHz(root.midi);
  return { url: root.urls[variant], rootMidi: root.midi, rootHz, rate: targetHz && targetHz > 0 ? targetHz / rootHz : 1 };
}

/** Synchronously available manifest, populated by fetchManifest during preload. */
export function getCachedManifest(repo: string): StrudelManifest | undefined {
  return manifestCache.get(repo.replace(/^github:/, ''));
}

/**
 * Fetches a Strudel-compatible sample manifest. A path ending in .json is used
 * exactly (for example the Library's instrument.json); a bare repository uses
 * strudel.json, with GitHub main/master fallbacks.
 */
export async function fetchManifest(repo: string): Promise<StrudelManifest | null> {
  repo = repo.replace(/^github:/, '');           // Strudel-style github:owner/repo shorthand
  const cached = manifestCache.get(repo);
  if (cached) return cached;

  // If repo starts with http, fetch directly
  // A leading / is a manifest served by syNo itself, e.g. @v = /samples (public/samples/strudel.json).
  const manifestUrls = repo.startsWith('http://') || repo.startsWith('https://') || repo.startsWith('/')
    ? [repo.endsWith('.json') ? repo : `${repo.replace(/\/$/, '')}/strudel.json`]
    : [
        `https://raw.githubusercontent.com/${repo}/main/strudel.json`,
        `https://raw.githubusercontent.com/${repo}/master/strudel.json`,
      ];

  for (const url of manifestUrls) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json() as StrudelManifest;
        // If _base is not set, derive from repo URL
        if (!json._base) {
          const baseUrl = url.substring(0, url.lastIndexOf('/') + 1);
          json._base = baseUrl;
        }
        manifestCache.set(repo, json);
        return json;
      }
    } catch {
      // try next fallback
    }
  }

  return null;
}

/**
 * Resolves a SampleSpec to a concrete audio URL, or null if unknown or synthetic drum.
 */
export async function resolveSampleUrl(sample: SampleSpec, targetHz?: number): Promise<string | null> {
  if (sample.url) return sample.url;

  if (sample.repo) {
    const manifest = await fetchManifest(sample.repo);
    if (!manifest) return null;

    const base = manifest._base || `https://raw.githubusercontent.com/${sample.repo}/main/`;
    const entry = manifest[sample.name];
    if (!entry) return null;

    if (isPitchedEntry(entry)) {
      return choosePitched(pitchedRoots(entry, base), sample.index, targetHz)?.url ?? null;
    }

    let relativePath: string | undefined;
    if (Array.isArray(entry)) {
      const idx = sample.index !== undefined ? sample.index % entry.length : 0;
      relativePath = entry[idx];
    } else if (typeof entry === 'string') {
      relativePath = entry;
    }

    if (!relativePath) return null;
    const full = relativePath.startsWith('http://') || relativePath.startsWith('https://')
      ? relativePath
      : `${base.replace(/\/$/, '')}/${relativePath.replace(/^\//, '')}`;
    return encodeURI(full);
  }

  return null;
}

export function sampleCacheKey(sample: SampleSpec): string {
  if (sample.url) return sample.url;
  if (sample.repo) return `${sample.repo}:${sample.name}:${sample.index ?? 0}`;
  return `synth:${sample.name}`;
}

/**
 * Generates immediate synthetic punchy drum buffers for the standard drumset
 * (bd, sd, hh, oh, cp, cb, etc.) so samples without external repos sound with zero latency.
 */
export function synthesizeDrum(ctx: BaseAudioContext, drum: string): AudioBuffer {
  const sampleRate = ctx.sampleRate || 44100;
  const name = drum.toLowerCase();

  switch (name) {
    case 'bd': {
      // Punchy 808/909-style bassdrum: pitch drop 150Hz -> 45Hz over 0.28s with exponential decay
      const length = Math.floor(sampleRate * 0.35);
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      let phase = 0;
      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        const env = Math.exp(-t * 14);
        const freq = 45 + 115 * Math.exp(-t * 35);
        phase += (2 * Math.PI * freq) / sampleRate;
        // slight click transient at start
        const click = t < 0.005 ? (1 - t / 0.005) * 0.5 : 0;
        data[i] = Math.tanh(Math.sin(phase) * env + click);
      }
      return buffer;
    }

    case 'sn':
    case 'sd': {
      // Snare: tonal body (180Hz) + shaped white noise snap
      const length = Math.floor(sampleRate * 0.25);
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      let phase = 0;
      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        const toneEnv = Math.exp(-t * 28);
        const noiseEnv = Math.exp(-t * 16);
        const freq = 180 + 80 * Math.exp(-t * 50);
        phase += (2 * Math.PI * freq) / sampleRate;
        const tone = Math.sin(phase) * toneEnv * 0.6;
        const noise = (Math.random() * 2 - 1) * noiseEnv * 0.7;
        data[i] = Math.tanh(tone + noise);
      }
      return buffer;
    }

    case 'hh': {
      // Closed Hi-Hat: short filtered metallic noise burst (0.04s)
      const length = Math.floor(sampleRate * 0.05);
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0;
      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        const env = Math.exp(-t * 90);
        const white = Math.random() * 2 - 1;
        // simple high-pass difference filter
        const hp = white - b0;
        b0 = white;
        data[i] = hp * env * 0.7;
      }
      return buffer;
    }

    case 'oh': {
      // Open Hi-Hat: longer high-passed noise burst (0.35s)
      const length = Math.floor(sampleRate * 0.35);
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0;
      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        const env = Math.exp(-t * 10);
        const white = Math.random() * 2 - 1;
        const hp = white - b0;
        b0 = white;
        data[i] = hp * env * 0.7;
      }
      return buffer;
    }

    case 'cp': {
      // Handclap: 3 rapid bursts then reverberant noise decay
      const length = Math.floor(sampleRate * 0.28);
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        let env = 0;
        if (t < 0.01) env = Math.exp(-t * 120);
        else if (t < 0.02) env = Math.exp(-(t - 0.01) * 120);
        else if (t < 0.03) env = Math.exp(-(t - 0.02) * 120);
        else env = Math.exp(-(t - 0.03) * 18);
        const noise = Math.random() * 2 - 1;
        data[i] = noise * env * 0.75;
      }
      return buffer;
    }

    case 'cb': {
      // Cowbell: 800Hz & 540Hz two-tone metallic pulse with rapid decay
      const length = Math.floor(sampleRate * 0.2);
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        const env = Math.exp(-t * 22);
        const osc1 = Math.sin(2 * Math.PI * 540 * t);
        const osc2 = Math.sin(2 * Math.PI * 800 * t);
        data[i] = Math.tanh((osc1 + osc2) * 0.5 * env);
      }
      return buffer;
    }

    default: {
      // Generic short percussive click/pop
      const length = Math.floor(sampleRate * 0.08);
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        const env = Math.exp(-t * 60);
        data[i] = (Math.random() * 2 - 1) * env * 0.5;
      }
      return buffer;
    }
  }
}

async function loadUrlBuffer(ctx: BaseAudioContext, url: string): Promise<AudioBuffer | null> {
  const cached = bufferCache.get(url);
  if (cached) return cached;
  const inFlight = inFlightPromises.get(url);
  if (inFlight) return inFlight;
  const promise = (async () => {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const arrayBuffer = await res.arrayBuffer();
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
      bufferCache.set(url, audioBuffer);
      return audioBuffer;
    } catch {
      return null;
    } finally {
      inFlightPromises.delete(url);
    }
  })();
  inFlightPromises.set(url, promise);
  return promise;
}

export interface PitchedPlayback extends PitchedChoice { buffer?: AudioBuffer }

/** The pitched root chosen for this event, from the manifest and loaded root buffers.
 *  Undefined for ordinary (string/array) samples. */
export function getPitchedSample(sample: SampleSpec, targetHz?: number): PitchedPlayback | undefined {
  if (!sample.repo) return undefined;
  const manifest = getCachedManifest(sample.repo);
  const entry = manifest?.[sample.name];
  if (!manifest || !isPitchedEntry(entry)) return undefined;
  const choice = choosePitched(pitchedRoots(entry, manifest._base || ''), sample.index, targetHz);
  if (!choice) return undefined;
  return { ...choice, buffer: bufferCache.get(choice.url) };
}

/**
 * Loads and decodes an audio buffer for a given SampleSpec.
 * Pitched maps warm every recorded root; ordinary samples load one file. If URL/manifest cannot
 * be fetched (e.g. offline) or sample is a standard drum name without repo, a synthetic drum is used.
 */
export async function loadSampleBuffer(
  ctx: BaseAudioContext,
  sample: SampleSpec
): Promise<AudioBuffer | null> {
  const key = sampleCacheKey(sample);
  const cachedByKey = bufferCache.get(key);
  if (cachedByKey) return cachedByKey;

  // Check if it's a drum token without repo or URL
  if (!sample.repo && !sample.url) {
    const buf = synthesizeDrum(ctx, sample.name);
    bufferCache.set(key, buf);
    return buf;
  }

  if (sample.repo) {
    const manifest = await fetchManifest(sample.repo);
    const entry = manifest?.[sample.name];
    if (manifest && isPitchedEntry(entry)) {
      const roots = pitchedRoots(entry, manifest._base || '');
      if (roots.length) {
        await Promise.all([...new Set(roots.flatMap(root => root.urls))].map(url => loadUrlBuffer(ctx, url)));
        const choice = choosePitched(roots, sample.index, undefined);
        let buffer = choice ? bufferCache.get(choice.url) : undefined;
        if (!buffer) {
          for (const root of roots) {
            for (const url of root.urls) {
              buffer = bufferCache.get(url);
              if (buffer) break;
            }
            if (buffer) break;
          }
        }
        if (buffer) {
          bufferCache.set(key, buffer);
          return buffer;
        }
        const fallback = synthesizeDrum(ctx, sample.name);
        bufferCache.set(key, fallback);
        return fallback;
      }
    }
  }

  // Resolve remote URL
  const url = await resolveSampleUrl(sample);
  if (!url) {
    const fallback = synthesizeDrum(ctx, sample.name);
    bufferCache.set(key, fallback);
    return fallback;
  }

  const buffer = await loadUrlBuffer(ctx, url);
  if (buffer) {
    bufferCache.set(key, buffer);
    return buffer;
  }
  const fallback = synthesizeDrum(ctx, sample.name);
  bufferCache.set(url, fallback);
  bufferCache.set(key, fallback);
  return fallback;
}

/**
 * Checks if a sample buffer is already cached and available synchronously.
 */
export function getCachedSampleBuffer(
  ctx: BaseAudioContext,
  sample: SampleSpec
): AudioBuffer | undefined {
  const key = sampleCacheKey(sample);
  let buf = bufferCache.get(key);
  if (!buf && sample.url) {
    buf = bufferCache.get(sample.url);
    if (buf) bufferCache.set(key, buf);
  }
  if (!buf && sample.repo) {
    const pitched = getPitchedSample(sample);
    if (pitched?.buffer) {
      buf = pitched.buffer;
      bufferCache.set(key, buf);
    }
  }
  if (!buf && !sample.repo && !sample.url) {
    buf = synthesizeDrum(ctx, sample.name);
    bufferCache.set(key, buf);
  }
  return buf;
}

/**
 * Preload all samples in a score.
 */
export async function preloadScoreSamples(
  ctx: BaseAudioContext,
  samples: SampleSpec[]
): Promise<void> {
  const seen = new Set<string>();
  await Promise.all(samples.filter(sample => {
    const key = sampleCacheKey(sample);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).map(sample => loadSampleBuffer(ctx, sample)));
}
