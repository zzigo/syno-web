import type { SampleSpec } from '../core/sequences';

export interface StrudelManifest {
  _base?: string;
  [sampleName: string]: string | string[] | undefined;
}

/** Cache of fetched manifests per repository */
const manifestCache = new Map<string, StrudelManifest>();

/** Cache of decoded AudioBuffers per resolved URL or synth key */
const bufferCache = new Map<string, AudioBuffer>();

/** In-flight fetch/decoding promises to avoid duplicate requests */
const inFlightPromises = new Map<string, Promise<AudioBuffer | null>>();

/**
 * Normalizes and resolves repository URL for `strudel.json`.
 * Supports GitHub user/repo, defaulting to raw.githubusercontent.com/.../main/strudel.json (with master fallback).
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
export async function resolveSampleUrl(sample: SampleSpec): Promise<string | null> {
  if (sample.url) return sample.url;

  if (sample.repo) {
    const manifest = await fetchManifest(sample.repo);
    if (!manifest) return null;

    const base = manifest._base || `https://raw.githubusercontent.com/${sample.repo}/main/`;
    const entry = manifest[sample.name];
    if (!entry) return null;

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

/**
 * Loads and decodes an audio buffer for a given SampleSpec.
 * If URL/manifest cannot be fetched (e.g. offline) or sample is a standard drum name without repo,
 * falls back to synthetic drum buffer.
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

  // Resolve remote URL
  const url = await resolveSampleUrl(sample);
  if (!url) {
    // If resolution fails, fallback to synthesized drum if it matches drum names
    const fallback = synthesizeDrum(ctx, sample.name);
    bufferCache.set(key, fallback);
    return fallback;
  }

  // Check buffer cache by url
  const cached = bufferCache.get(url);
  if (cached) {
    bufferCache.set(key, cached);
    return cached;
  }

  // In flight deduplication
  const inFlight = inFlightPromises.get(url);
  if (inFlight) {
    const buf = await inFlight;
    if (buf) bufferCache.set(key, buf);
    return buf;
  }

  const promise = (async () => {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const arrayBuffer = await res.arrayBuffer();
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
      bufferCache.set(url, audioBuffer);
      bufferCache.set(key, audioBuffer);
      return audioBuffer;
    } catch {
      // Fallback to synthesized drum if available, or empty buffer
      const fallback = synthesizeDrum(ctx, sample.name);
      bufferCache.set(url, fallback);
      bufferCache.set(key, fallback);
      return fallback;
    } finally {
      inFlightPromises.delete(url);
    }
  })();

  inFlightPromises.set(url, promise);
  return promise;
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
  await Promise.all(samples.map(s => loadSampleBuffer(ctx, s)));
}
