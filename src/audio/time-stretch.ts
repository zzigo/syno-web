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
