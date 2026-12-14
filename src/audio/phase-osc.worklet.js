/* 0BSD. True phase-modulation oscillator for `::`.
   Input 0 is a phase signal in radians; the frequency AudioParam is the
   carrier's nominal frequency. The carrier's phase is
     φ = Σ 2π f / sr + mod[n]
   so a modulator of amplitude 1 and index 1 adds one radian of phase. */
const TAU = Math.PI * 2;
class PhaseOsc extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [{name: 'frequency', defaultValue: 440, minValue: 0, maxValue: 24000, automationRate: 'a-rate'}];
  }
  constructor(options) {
    super();
    const o = options?.processorOptions ?? {};
    this.wave = o.wave ?? 's';
    this.phase = 0;
    this.startAt = o.startAt ?? 0;
    this.stopAt = Infinity;
    this.port.onmessage = ({data}) => {
      if (data && Number.isFinite(data.stopAt)) this.stopAt = data.stopAt;
    };
  }
  value(angle) {
    switch (this.wave) {
      case 't': return Math.asin(Math.sin(angle)) * 2 / Math.PI;
      case 'a': return ((angle / TAU) % 1) * 2 - 1;
      case 'q': return Math.sin(angle) >= 0 ? 1 : -1;
      default: return Math.sin(angle);
    }
  }
  process(inputs, outputs, parameters) {
    const output = outputs[0]?.[0];
    if (!output) return true;
    if (currentFrame >= this.stopAt) return false;
    const frequency = parameters.frequency;
    const modulation = inputs[0]?.[0];
    for (let i = 0; i < output.length; i++) {
      if (currentFrame + i < this.startAt) { output[i] = 0; continue; }
      const f = frequency.length > 1 ? frequency[i] : frequency[0];
      const phaseMod = modulation ? modulation[i] : 0;
      output[i] = this.value(this.phase + phaseMod);
      this.phase += TAU * f / sampleRate;
      if (this.phase > TAU || this.phase < 0) this.phase -= TAU * Math.floor(this.phase / TAU);
    }
    return true;
  }
}
registerProcessor('syno-phase-osc', PhaseOsc);
