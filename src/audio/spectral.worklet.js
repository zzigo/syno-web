// SPDX-License-Identifier: 0BSD
// syNo spectral processor: STFT freeze, blur, synchronized stack, morph and phase scatter.
// One mono FFT per voice. N=1024, hop=N/4, Hann analysis/synthesis, overlap-add.
const N = 1024, HOP = N / 4, BINS = N / 2 + 1;

class FFT {
  constructor(n) {
    this.n = n;
    this.rev = new Uint32Array(n);
    let bits = 0;
    while ((1 << bits) < n) bits++;
    for (let i = 0; i < n; i++) {
      let x = i, r = 0;
      for (let b = 0; b < bits; b++) { r = (r << 1) | (x & 1); x >>= 1; }
      this.rev[i] = r;
    }
  }
  transform(re, im, inverse = false) {
    const n = this.n, rev = this.rev;
    for (let i = 0; i < n; i++) {
      const j = rev[i];
      if (j > i) {
        let t = re[i]; re[i] = re[j]; re[j] = t;
        t = im[i]; im[i] = im[j]; im[j] = t;
      }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const half = len >> 1, step = n / len;
      for (let start = 0; start < n; start += len) {
        for (let k = 0; k < half; k++) {
          const angle = (inverse ? 2 : -2) * Math.PI * k / len;
          const wr = Math.cos(angle), wi = Math.sin(angle);
          const a = start + k, b = a + half;
          const xr = re[b] * wr - im[b] * wi;
          const xi = re[b] * wi + im[b] * wr;
          re[b] = re[a] - xr; im[b] = im[a] - xi;
          re[a] += xr; im[a] += xi;
        }
      }
    }
    if (inverse) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
  }
}

class SynoSpectral extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return ['freeze', 'blur', 'stack', 'morph', 'scatter'].map(name => ({name, defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate'}));
  }
  constructor(options) {
    super();
    const spec = options.processorOptions || {};
    this.freeze = 0; this.blur = 0; this.stack = 0; this.morph = 0; this.scatter = 0;
    this.seed = (Number(spec.seed) >>> 0) || 1;
    this.fft = new FFT(N);
    this.win = new Float32Array(N);
    for (let i = 0; i < N; i++) this.win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
    this.inRing = new Float32Array(N);
    this.inWrite = 0;
    this.inCount = 0;
    this.active = 0;
    this.outRing = new Float32Array(N);
    this.outPos = 0;
    this.re = new Float32Array(N);
    this.im = new Float32Array(N);
    this.mag = new Float32Array(BINS);
    this.phase = new Float32Array(BINS);
    this.frozenMag = null;
    this.frozenPhase = null;
    this.freezePhase = null;
    this.prevPhase = null;
    this.omega = new Float32Array(BINS);
    this.blurMag = null;
    this.history = [];
    this.scale = 1 / 1.5;
  }
  push(x) {
    this.active = Math.abs(x) > 1e-5 ? Math.min(N, this.active + 1) : 0;
    this.inRing[this.inWrite] = x;
    this.inWrite = (this.inWrite + 1) % N;
    if (++this.inCount >= HOP) { this.inCount = 0; this.analyse(); }
  }
  analyse() {
    const start = this.inWrite;
    for (let i = 0; i < N; i++) {
      this.re[i] = this.inRing[(start + i) % N] * this.win[i];
      this.im[i] = 0;
    }
    this.fft.transform(this.re, this.im, false);
    for (let k = 0; k < BINS; k++) {
      const re = this.re[k], im = this.im[k];
      this.mag[k] = Math.sqrt(re * re + im * im);
      this.phase[k] = Math.atan2(im, re);
    }
    for (let k = 0; k < BINS; k++) {
      const centre = 2 * Math.PI * k / N;
      if (this.prevPhase) {
        let delta = this.phase[k] - this.prevPhase[k];
        delta -= 2 * Math.PI * Math.round(delta / (2 * Math.PI));
        this.omega[k] = delta / HOP + centre;
      } else this.omega[k] = centre;
    }
    if (!this.prevPhase) this.prevPhase = new Float32Array(BINS);
    this.prevPhase.set(this.phase);
    this.processBins();
    for (let k = 0; k < BINS; k++) {
      const m = this.mag[k], p = this.phase[k];
      this.re[k] = m * Math.cos(p); this.im[k] = m * Math.sin(p);
      if (k > 0 && k < N / 2) { this.re[N - k] = this.re[k]; this.im[N - k] = -this.im[k]; }
    }
    this.fft.transform(this.re, this.im, true);
    for (let i = 0; i < N; i++) {
      this.outRing[(this.outPos + i) % N] += this.re[i] * this.win[i] * this.scale;
    }
  }
  processBins() {
    const mag = this.mag, phase = this.phase;
    if (this.freeze > 0) {
      let energy = 0;
      for (let k = 0; k < BINS; k++) energy += mag[k] * mag[k];
      // A voice may be scheduled before it sounds: do not freeze the first silent frame.
      if (!this.frozenMag && this.active >= N && energy > 1e-8) { this.frozenMag = Float32Array.from(mag); this.frozenPhase = Float32Array.from(phase); this.freezePhase = Float32Array.from(phase); }
      if (this.frozenMag) {
        if (this.freeze >= 0.98) {
          // A frozen frame must still advance one hop worth of phase per bin, or
          // overlapping frames cancel each other.
          for (let k = 0; k < BINS; k++) {
            this.freezePhase[k] = (this.freezePhase[k] + this.omega[k] * HOP) % (2 * Math.PI);
            mag[k] = this.frozenMag[k];
            phase[k] = this.freezePhase[k];
          }
        } else {
          if (energy > 1e-8) {
            for (let k = 0; k < BINS; k++) {
              this.frozenMag[k] = this.frozenMag[k] * 0.85 + mag[k] * 0.15;
              this.frozenPhase[k] = this.frozenPhase[k] * 0.85 + phase[k] * 0.15;
            }
          }
          for (let k = 0; k < BINS; k++) mag[k] = mag[k] * (1 - this.freeze) + this.frozenMag[k] * this.freeze;
        }
      }
    }
    if (this.blur > 0) {
      if (!this.blurMag) this.blurMag = Float32Array.from(mag);
      const follow = this.blur * 0.55;
      for (let k = 0; k < BINS; k++) {
        this.blurMag[k] += (mag[k] - this.blurMag[k]) * follow;
        mag[k] = mag[k] * (1 - this.blur) + this.blurMag[k] * this.blur;
      }
    }
    if (this.stack > 0) {
      this.history.push(Float32Array.from(mag));
      if (this.history.length > 4) this.history.shift();
      const count = 1 + Math.floor(this.stack * 3);
      const frames = this.history.slice(-count);
      const norm = 1 / frames.length;
      for (let k = 0; k < BINS; k++) {
        let sum = 0;
        for (const frame of frames) sum += frame[k];
        mag[k] = mag[k] * (1 - this.stack) + sum * norm * this.stack;
      }
    }
    if (this.morph > 0) {
      const source = Float32Array.from(mag);
      for (let k = 1; k < BINS - 1; k++) {
        const smooth = (source[k - 1] + source[k] * 2 + source[k + 1]) * 0.25;
        mag[k] = source[k] * (1 - this.morph) + smooth * this.morph;
      }
    }
    if (this.scatter > 0) {
      let r = this.seed;
      for (let k = 0; k < BINS; k++) {
        r = (Math.imul(r, 1664525) + 1013904223) >>> 0;
        phase[k] += ((r / 4294967296) * 2 - 1) * this.scatter * Math.PI;
      }
      this.seed = r || 1;
    }
    for (let k = 0; k < BINS; k++) if (!Number.isFinite(mag[k]) || mag[k] < 1e-12) mag[k] = 0;
  }
  next() {
    const value = this.outRing[this.outPos];
    this.outRing[this.outPos] = 0;
    this.outPos = (this.outPos + 1) % N;
    return value;
  }
  process(inputs, outputs, parameters) {
    if (parameters) {
      this.freeze = parameters.freeze[0]; this.blur = parameters.blur[0]; this.stack = parameters.stack[0]; this.morph = parameters.morph[0]; this.scatter = parameters.scatter[0];
    }
    const input = inputs[0] && inputs[0][0];
    const output = outputs[0] && outputs[0][0];
    if (!output) return true;
    for (let i = 0; i < output.length; i++) {
      this.push(input ? input[i] : 0);
      output[i] = this.next();
    }
    return true;
  }
}
registerProcessor('syno-spectral', SynoSpectral);
