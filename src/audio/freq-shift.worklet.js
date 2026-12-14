/* 0BSD. Single-sideband frequency shifter (Hilbert transform + complex modulation).
   Input 0 is mono; `shift` is the frequency offset in Hz. The upper sideband is
   y = x_delayed·cos(2πft) − H[x]·sin(2πft), so every partial moves by +shift. */
const TAU = Math.PI * 2;
const N = 255;
const DELAY = (N - 1) / 2;
const HILBERT = new Float32Array(N);
for (let i = 0; i < N; i++) {
  const k = i - DELAY;
  if (k !== 0 && Math.abs(k) % 2 === 1) {
    const window = 0.42 - 0.5 * Math.cos(TAU * i / (N - 1)) + 0.08 * Math.cos(2 * TAU * i / (N - 1));
    HILBERT[i] = (2 / (Math.PI * k)) * window;
  }
}
class FrequencyShift extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [{name: 'shift', defaultValue: 0, minValue: -20000, maxValue: 20000, automationRate: 'a-rate'}];
  }
  constructor(options) {
    super();
    const o = options?.processorOptions ?? {};
    this.buffer = new Float32Array(N);
    this.write = 0;
    this.phase = 0;
    this.startAt = o.startAt ?? 0;
    this.stopAt = Infinity;
    this.port.onmessage = ({data}) => { if (data && Number.isFinite(data.stopAt)) this.stopAt = data.stopAt; };
  }
  process(inputs, outputs, parameters) {
    const input = inputs[0]?.[0];
    const output = outputs[0]?.[0];
    if (!output) return true;
    if (currentFrame >= this.stopAt) return false;
    const shift = parameters.shift;
    for (let i = 0; i < output.length; i++) {
      if (currentFrame + i < this.startAt) { output[i] = 0; continue; }
      const sample = input ? input[i] : 0;
      this.buffer[this.write] = sample;
      const delayed = this.buffer[(this.write - DELAY + N) % N];
      let hilbert = 0;
      for (let j = 0; j < N; j++) {
        const coefficient = HILBERT[j];
        if (coefficient !== 0) hilbert += coefficient * this.buffer[(this.write - j + N) % N];
      }
      const hz = shift.length > 1 ? shift[i] : shift[0];
      output[i] = delayed * Math.cos(this.phase) - hilbert * Math.sin(this.phase);
      this.phase += TAU * hz / sampleRate;
      if (this.phase > TAU || this.phase < 0) this.phase -= TAU * Math.floor(this.phase / TAU);
      this.write = (this.write + 1) % N;
    }
    return true;
  }
}
registerProcessor('syno-freq-shift', FrequencyShift);
