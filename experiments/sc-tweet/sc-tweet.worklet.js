/* 0BSD. The 140-character SuperCollider tweet, as a Web Audio worklet.

   {a=LocalIn.ar;LocalOut.ar(Mix.ar(x=SinOsc.ar((Decay.ar(Impulse.ar([4,4.005]),1e3*a.abs)*50), a).distort));x;}.play

   Two impulse trains excite a Decay whose time is 1000*|feedback|; that decay
   sweeps a sine (0–50 Hz) whose PHASE is offset by the feedback signal itself,
   then x/(1+|x|) saturation (SuperCollider's .distort), summed back into the
   loop with a one-control-block delay.

   This is a prototype: it does not change the engine or the compiler.
*/
class ScTweet extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'rate1', defaultValue: 4, minValue: 0.01, maxValue: 4000 },
      { name: 'rate2', defaultValue: 4.005, minValue: 0.01, maxValue: 4000 },
      { name: 'decayScale', defaultValue: 1000, minValue: 0, maxValue: 100000 },
      { name: 'pitchScale', defaultValue: 50, minValue: 0, maxValue: 8000 },
      { name: 'feedback', defaultValue: 1, minValue: 0, maxValue: 1.5 },
      { name: 'drive', defaultValue: 1, minValue: 0, maxValue: 8 },
      { name: 'delaySamples', defaultValue: 64, minValue: 0, maxValue: 4096 },
      { name: 'level', defaultValue: 1, minValue: 0, maxValue: 4 },
    ];
  }

  constructor() {
    super();
    this.phaseL = 0; this.phaseR = 0;   // SinOsc accumulators (radians)
    this.p1 = 0; this.p2 = 0;           // Impulse phases (cycles)
    this.envL = 0; this.envR = 0;       // Decay envelopes
    this.line = new Float32Array(4097);
    this.write = 0;
    this.ready = false;
  }

  read(param, i) {
    return param.length > 1 ? param[i] : param[0];
  }

  process(inputs, outputs, params) {
    const out = outputs[0];
    const left = out[0];
    const right = out[1] ?? out[0];
    const n = left.length;
    const sr = sampleRate;
    const rate1 = this.read(params.rate1, 0) / sr;
    const rate2 = this.read(params.rate2, 0) / sr;
    const decayScale = this.read(params.decayScale, 0);
    const pitch = this.read(params.pitchScale, 0);
    const fb = this.read(params.feedback, 0);
    const drive = this.read(params.drive, 0);
    const level = this.read(params.level, 0);
    const delay = Math.max(0, Math.min(4095, Math.round(this.read(params.delaySamples, 0))));
    const tanhDistort = (x) => x / (1 + Math.abs(x));

    for (let i = 0; i < n; i++) {
      // Impulse.ar([4, 4.005]): a one-sample 1 when each phase crosses 1.
      this.p1 += rate1; const impulseL = this.p1 >= 1 ? (this.p1 -= 1, 1) : 0;
      this.p2 += rate2; const impulseR = this.p2 >= 1 ? (this.p2 -= 1, 1) : 0;

      // One control block of stereo output as the LocalIn signal.
      const read = this.ready ? this.line[(this.write - delay + 4097) % 4097] : 0;
      const a = read;

      // Decay.ar(impulses, 1e3*a.abs) per channel (the two trains differ).
      const decayTime = Math.max(1e-5, decayScale * Math.abs(a));
      // SuperCollider Decay: decayTime is the time to attenuate 60 dB.
      const coef = Math.exp(Math.log(0.001) / (decayTime * sr));
      // Decay is a leaky integrator: env = impulse + coef*env, so the envelope
      // accumulates the 4 Hz impulses and the sine frequency climbs with it.
      this.envL = impulseL + coef * this.envL;
      this.envR = impulseR + coef * this.envR;

      // SinOsc.ar(decay*50, a): the feedback displaces the phase in radians.
      this.phaseL += 2 * Math.PI * (this.envL * pitch) / sr;
      this.phaseR += 2 * Math.PI * (this.envR * pitch) / sr;
      if (this.phaseL > Math.PI * 2e6) this.phaseL %= Math.PI * 2;
      if (this.phaseR > Math.PI * 2e6) this.phaseR %= Math.PI * 2;
      const l = tanhDistort(Math.sin(this.phaseL + a) * drive);
      const r = tanhDistort(Math.sin(this.phaseR + a) * drive);

      left[i] = l * level;
      if (right !== left) right[i] = r * level;

      // Mix.ar(x): the two distorted channels summed, then written to LocalOut.
      this.line[this.write] = (l + r) * fb;
      this.write = (this.write + 1) % 4097;
      this.ready = true;
    }
    return true;
  }
}

registerProcessor('sc-tweet', ScTweet);
