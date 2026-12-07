/* 0BSD. z · pulse-driven phase modulation, one AudioWorklet per voice.

   An open generalisation of the SuperCollider tweet
   {a=LocalIn.ar;LocalOut.ar(Mix.ar(x=SinOsc.ar((Decay.ar(Impulse.ar([4,4.005]),1e3*a.abs)*50),a).distort));x;}.play
   in five composable pieces (see docs/z-and-distortion.md):

     A pulse    N impulse trains (rates, one channel each)
     B memory   leaky integrator e = p + c·e, T60 fixed or T60 = κ·|a| (follow)
     C target   carrier frequency f = base + jump·e
     D phase    y = D(drive·sin(φ + β·m)), m = loop a (self) | e (memory) | noise | none
     E shape    D(x) = x/(1+|x|), SuperCollider's .distort

   a is the loop: feedback·Σy, read `delay` samples later (one control block = the tweet).
   The tweet is rates [4, 4.005], base 0, jump 50, follow κ 1000, self, β 1, drive 1:
   bit-identical to the original prototype (tests/z-distortion.test.ts).
*/
const SOURCES = { none: 0, self: 1, memory: 2, noise: 3 };
class PulsePm extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'base', defaultValue: 0, minValue: 0, maxValue: 20000 },
      { name: 'jump', defaultValue: 50, minValue: -8000, maxValue: 8000 },
      { name: 'leak', defaultValue: 1000, minValue: 0, maxValue: 100000 },
      { name: 'beta', defaultValue: 1, minValue: 0, maxValue: 64 },
      { name: 'feedback', defaultValue: 1, minValue: 0, maxValue: 1.5 },
      { name: 'drive', defaultValue: 1, minValue: 0, maxValue: 8 },
      { name: 'delaySamples', defaultValue: 64, minValue: 0, maxValue: 4096 },
      { name: 'level', defaultValue: 1, minValue: 0, maxValue: 4 },
    ];
  }

  constructor(options) {
    super();
    const o = options?.processorOptions ?? {};
    // Rates arrive as float32, exactly as an AudioParam would deliver them.
    const rates = Array.isArray(o.rates) ? o.rates.slice(0, 8).map(Math.fround) : [Math.fround(4), Math.fround(4.005)];
    this.pulsed = rates.length > 0;          // no rates: one unpulsed channel (pure carrier + PM)
    this.rates = this.pulsed ? rates : [0];
    this.follow = o.follow ?? true;          // T60 = leak·|a|, else T60 = leak seconds
    this.source = SOURCES[o.source ?? 'self'] ?? 1;
    const n = this.rates.length;
    this.n = n;
    this.phase = new Float64Array(n);       // SinOsc accumulators (radians)
    this.pulse = new Float64Array(n);       // Impulse phases (cycles)
    this.env = new Float64Array(n);         // Decay envelopes
    this.y = new Float64Array(n);
    // Equal-power stereo positions; two channels stay hard left/right as in the tweet.
    this.gl = new Float64Array(n); this.gr = new Float64Array(n);
    for (let k = 0; k < n; k++) {
      if (n === 1) { this.gl[k] = 1; this.gr[k] = 1; }
      else if (n === 2) { this.gl[k] = k === 0 ? 1 : 0; this.gr[k] = k === 0 ? 0 : 1; }
      else { const u = k / (n - 1) * Math.PI / 2; this.gl[k] = Math.cos(u); this.gr[k] = Math.sin(u); }
    }
    this.seed = (o.seed >>> 0) || 0x9e3779b9;
    this.line = new Float32Array(4097);
    this.write = 0;
    this.ready = false;
    this.stopAt = Infinity;
    // The node exists before its onset (lookahead, offline renders): it stays silent until startAt.
    this.startAt = options.processorOptions?.startAt ?? 0;
    this.port.onmessage = ({ data }) => { if (data && Number.isFinite(data.stopAt)) this.stopAt = data.stopAt; if (data && Number.isFinite(data.startAt)) this.startAt = data.startAt; };
  }

  read(param) { return param[0]; }

  noise() { let x = this.seed; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.seed = x >>> 0; return this.seed / 2147483648 - 1; }

  process(inputs, outputs, params) {
    if (currentFrame >= this.stopAt) return false;
    if (currentFrame + outputs[0][0].length <= this.startAt) return true;
    const out = outputs[0], left = out[0], right = out[1] ?? out[0], frames = left.length, sr = sampleRate;
    const base = this.read(params.base), jump = this.read(params.jump), leak = this.read(params.leak);
    const beta = this.read(params.beta), fb = this.read(params.feedback), drive = this.read(params.drive);
    const level = this.read(params.level);
    const delay = Math.max(0, Math.min(4095, Math.round(this.read(params.delaySamples))));
    const distort = (x) => x / (1 + Math.abs(x));
    const n = this.n, rates = this.rates.map(r => r / sr), source = this.source, pulsed = this.pulsed;
    for (let i = 0; i < frames; i++) {
      const a = this.ready ? this.line[(this.write - delay + 4097) % 4097] : 0;
      const decayTime = this.follow ? Math.max(1e-5, leak * Math.abs(a)) : Math.max(1e-5, leak);
      // SuperCollider Decay: decayTime is the 60 dB time of a leaky integrator.
      const coef = Math.exp(Math.log(0.001) / (decayTime * sr));
      const noise = source === 3 ? this.noise() : 0;
      let l = 0, r = 0, sum = 0;
      for (let k = 0; k < n; k++) {
        let impulse = 0;
        if (pulsed) { this.pulse[k] += rates[k]; if (this.pulse[k] >= 1) { this.pulse[k] -= 1; impulse = 1; } }
        this.env[k] = impulse + coef * this.env[k];
        this.phase[k] += 2 * Math.PI * (base + jump * this.env[k]) / sr;
        if (this.phase[k] > Math.PI * 2e6) this.phase[k] %= Math.PI * 2;
        const m = source === 1 ? a : source === 2 ? this.env[k] : source === 3 ? noise : 0;
        const y = distort(Math.sin(this.phase[k] + beta * m) * drive);
        this.y[k] = y; sum += y; l += y * this.gl[k]; r += y * this.gr[k];
      }
      left[i] = l * level;
      if (right !== left) right[i] = r * level;
      this.line[this.write] = sum * fb;
      this.write = (this.write + 1) % 4097;
      this.ready = true;
    }
    return true;
  }
}

registerProcessor('sc-tweet', PulsePm);
