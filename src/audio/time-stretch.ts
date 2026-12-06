/** Pure-JS WSOLA (Waveform Similarity Overlap-Add) time-stretcher for pitch-preserving speech/lyric playback. 0BSD. */

export function wsolaStretch(input: Float32Array, sampleRate: number, targetSamples: number): Float32Array {
  const outLen = Math.max(1, Math.round(targetSamples));
  const inLen = input.length;
  if (inLen === 0) return new Float32Array(outLen);
  if (Math.abs(outLen - inLen) <= Math.max(4, Math.round(inLen * 0.02))) {
    const copy = new Float32Array(outLen);
    copy.set(input.subarray(0, Math.min(inLen, outLen)));
    return copy;
  }

  const winLen = Math.max(64, (Math.round(sampleRate * 0.04) | 1) - 1); // ~40ms even Hann window
  if (inLen <= winLen || outLen <= winLen) {
    const out = new Float32Array(outLen);
    const copyLen = Math.min(inLen, outLen);
    out.set(input.subarray(0, copyLen));
    const fade = Math.min(copyLen, Math.max(16, Math.round(sampleRate * 0.005)));
    for (let i = 0; i < fade; i++) {
      out[copyLen - 1 - i] *= i / fade;
    }
    return out;
  }

  const hopOut = Math.max(16, winLen >> 2); // 75% overlap
  const alpha = outLen / inLen;
  const hopIn = hopOut / alpha;
  const searchRadius = Math.min(hopOut, Math.round(sampleRate * 0.012));

  const hann = new Float32Array(winLen);
  for (let i = 0; i < winLen; i++) {
    hann[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (winLen - 1)));
  }

  const out = new Float32Array(outLen);
  const norm = new Float32Array(outLen);
  let prevInPos = 0;

  for (let outPos = 0, frame = 0; outPos < outLen; outPos += hopOut, frame++) {
    const nominalIn = Math.round(frame * hopIn);
    let bestIn = Math.max(0, Math.min(inLen - winLen, nominalIn));

    if (frame > 0 && searchRadius > 0) {
      const refStart = Math.max(0, Math.min(inLen - winLen, prevInPos + hopOut));
      const lo = Math.max(0, nominalIn - searchRadius);
      const hi = Math.min(inLen - winLen, nominalIn + searchRadius);
      let bestCorr = -Infinity;
      const corrLen = Math.min(winLen >> 1, outLen - outPos);
      for (let cand = lo; cand <= hi; cand += 2) {
        let dot = 0;
        let energy = 0;
        for (let j = 0; j < corrLen; j += 2) {
          const a = input[refStart + j];
          const b = input[cand + j];
          dot += a * b;
          energy += b * b;
        }
        const score = energy > 1e-12 ? dot / Math.sqrt(energy) : dot;
        if (score > bestCorr) {
          bestCorr = score;
          bestIn = cand;
        }
      }
    }

    prevInPos = bestIn;
    const limit = Math.min(winLen, outLen - outPos, inLen - bestIn);
    for (let i = 0; i < limit; i++) {
      const w = hann[i];
      out[outPos + i] += input[bestIn + i] * w;
      norm[outPos + i] += w;
    }
  }

  for (let i = 0; i < outLen; i++) {
    if (norm[i] > 1e-6) out[i] /= norm[i];
  }
  return out;
}

export function stretchAudioSlice(
  ctx: BaseAudioContext,
  buffer: AudioBuffer,
  from: number,
  to: number,
  targetDur: number
): AudioBuffer {
  const sr = buffer.sampleRate;
  const start = Math.max(0, Math.min(buffer.length - 1, Math.floor(from * buffer.length)));
  const end = Math.max(start + 1, Math.min(buffer.length, Math.ceil(to * buffer.length)));
  const slice = buffer.getChannelData(0).subarray(start, end);
  const targetSamples = Math.max(1, Math.round(targetDur * sr));
  const stretched = wsolaStretch(slice, sr, targetSamples);
  const out = ctx.createBuffer(1, stretched.length, sr);
  out.getChannelData(0).set(stretched);
  return out;
}

/** Deterministic Paulstretch: STFT magnitude + seeded random phases. */
function fft(re: Float32Array, im: Float32Array, inverse: boolean): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const angle = (inverse ? 2 : -2) * Math.PI / len;
    const wr = Math.cos(angle), wi = Math.sin(angle);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2;
        const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti;
        re[a] += tr; im[a] += ti;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
  if (inverse) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Paulstretch for one or more channels, sharing phases so the stereo image holds. */
export interface PaulOptions { window?: number; phase?: number; spread?: number; freeze?: boolean }

export function paulStretchChannels(channels: Float32Array[], sampleRate: number, targetSamples: number, seed: number, options: PaulOptions = {}): Float32Array[] {
  const outLen = Math.max(1, Math.round(targetSamples));
  const inLen = channels[0]?.length ?? 0;
  if (!inLen) return channels.map(() => new Float32Array(outLen));
  if (outLen <= 4) return channels.map(source => { const out = new Float32Array(outLen); out.set(source.subarray(0, Math.min(inLen, outLen))); return out; });
  const requested = Math.max(64, Math.min(8192, options.window ?? 2048));
  const maxWin = 2 ** Math.floor(Math.log2(Math.max(64, Math.min(inLen, 8192))));
  const win = Math.max(64, Math.min(maxWin, 2 ** Math.round(Math.log2(requested))));
  const hop = Math.max(1, win >> 2);
  const alpha = outLen / inLen;
  const hopIn = Math.max(0.25, hop / Math.max(alpha, 0.0001));
  const phaseAmount = Math.max(0, Math.min(1, (options.phase ?? 9) / 9));
  const spread = Math.max(0, Math.min(1, (options.spread ?? 0) / 9));
  const freeze = !!options.freeze;
  const shortest = (a: number, b: number) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d; };
  const hann = new Float32Array(win);
  for (let i = 0; i < win; i++) hann[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (win - 1)));
  const out = channels.map(() => new Float32Array(outLen));
  const norm = new Float32Array(outLen);
  const random = mulberry32(seed >>> 0);
  const frames = Math.ceil(outLen / hop) + 2;
  const re = channels.map(() => new Float32Array(win)), im = channels.map(() => new Float32Array(win));
  const sharedPhases = new Float32Array(win / 2 + 1);
  const channelPhases = channels.map(() => new Float32Array(win / 2 + 1));
  const originalPhases = channels.map(() => new Float32Array(win / 2 + 1));
  for (let frame = 0; frame < frames; frame++) {
    const outPos = frame * hop;
    if (outPos >= outLen) break;
    const inPos = freeze ? 0 : Math.round(frame * hopIn);
    for (let c = 0; c < channels.length; c++) {
      const source = channels[c];
      for (let i = 0; i < win; i++) {
        const at = inPos + i;
        re[c][i] = at >= 0 && at < source.length ? source[at] * hann[i] : 0;
        im[c][i] = 0;
      }
      fft(re[c], im[c], false);
    }
    for (let k = 0; k <= win / 2; k++) {
      sharedPhases[k] = random() * Math.PI * 2;
      for (let c = 0; c < channels.length; c++) {
        channelPhases[c][k] = random() * Math.PI * 2;
        originalPhases[c][k] = Math.atan2(im[c][k], re[c][k]);
      }
    }
    for (let c = 0; c < channels.length; c++) {
      for (let k = 0; k <= win / 2; k++) {
        const mirror = k === 0 || k === win / 2 ? k : win - k;
        const magnitude = Math.hypot(re[c][k], im[c][k]);
        const spreadPhase = shortest(sharedPhases[k], channelPhases[c][k]);
        const targetPhase = sharedPhases[k] + spread * (spreadPhase - sharedPhases[k]);
        const phase = shortest(originalPhases[c][k], targetPhase);
        const mixed = originalPhases[c][k] + phaseAmount * (phase - originalPhases[c][k]);
        re[c][k] = magnitude * Math.cos(mixed);
        im[c][k] = magnitude * Math.sin(mixed);
        if (mirror !== k) { re[c][mirror] = re[c][k]; im[c][mirror] = -im[c][k]; }
      }
      fft(re[c], im[c], true);
    }
    const limit = Math.min(win, outLen - outPos);
    for (let i = 0; i < limit; i++) {
      norm[outPos + i] += hann[i];
      for (let c = 0; c < channels.length; c++) out[c][outPos + i] += re[c][i] * hann[i];
    }
  }
  for (let i = 0; i < outLen; i++) {
    const d = norm[i];
    if (d > 1e-6) for (let c = 0; c < channels.length; c++) out[c][i] /= d;
  }
  return out;
}

/** Stretch a window; WSOLA for moderate factors, Paulstretch for extreme textures. */
export function stretchSampleBuffer(
  ctx: BaseAudioContext,
  buffer: AudioBuffer,
  startSeconds: number,
  sourceSeconds: number,
  targetSeconds: number,
  algorithm: 'wsola' | 'paul',
  seed: number,
  options: PaulOptions = {}
): AudioBuffer {
  const sr = buffer.sampleRate;
  const start = Math.max(0, Math.min(buffer.length - 1, Math.floor(startSeconds * sr)));
  const sourceLength = Math.max(1, Math.min(buffer.length - start, Math.ceil(sourceSeconds * sr)));
  const targetSamples = Math.max(1, Math.round(targetSeconds * sr));
  const channels: Float32Array[] = [];
  for (let c = 0; c < buffer.numberOfChannels; c++) channels.push(buffer.getChannelData(c).subarray(start, start + sourceLength));
  const stretched = algorithm === 'paul'
    ? paulStretchChannels(channels, sr, targetSamples, seed, options)
    : channels.map(channel => wsolaStretch(channel, sr, targetSamples));
  const out = ctx.createBuffer(buffer.numberOfChannels, targetSamples, sr);
  for (let c = 0; c < buffer.numberOfChannels; c++) out.getChannelData(c).set(stretched[c]);
  return out;
}
