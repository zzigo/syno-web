// Renders the PT-style tract spike to WAVs and prints CPU measurements.
// node experiments/pt-tract/render.mjs
import {writeFileSync, mkdirSync} from 'node:fs';
import {render, VOWELS} from './tract.js';
const dir = '/tmp/pt-tract';
mkdirSync(dir, {recursive: true});
const wav = (samples, sr) => {
  const data = Buffer.alloc(44 + samples.length * 2);
  data.write('RIFF', 0); data.writeUInt32LE(36 + samples.length * 2, 4); data.write('WAVE', 8);
  data.write('fmt ', 12); data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(1, 22);
  data.writeUInt32LE(sr, 24); data.writeUInt32LE(sr * 2, 28); data.writeUInt16LE(2, 32); data.writeUInt16LE(16, 34);
  data.write('data', 36); data.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) data.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(samples[i] * 32767))), 44 + i * 2);
  return data;
};
const results = [];
for (const [name, targets] of Object.entries(VOWELS)) {
  const t0 = performance.now();
  const {samples, sr} = render({targets: [targets], seconds: 1, pitch: 220, seed: 7});
  const cpu = performance.now() - t0;
  writeFileSync(`${dir}/${name}.wav`, wav(samples, sr));
  results.push({name, cpuMs: +cpu.toFixed(1), realtime: +((1000 / cpu)).toFixed(1), frames: samples.length});
  console.log(name, 'cpuMs', cpu.toFixed(1), 'x realtime', (1000 / cpu).toFixed(1));
}
// Glide a e i o u over 2.5 s, one voice.
{
  const t0 = performance.now();
  const {samples, sr} = render({targets: ['a', 'e', 'i', 'o', 'u'].map(v => VOWELS[v]), seconds: 2.5, pitch: 220, seed: 11});
  const cpu = performance.now() - t0;
  writeFileSync(`${dir}/glide.wav`, wav(samples, sr));
  console.log('glide cpuMs', cpu.toFixed(1), 'x realtime', (1000 / cpu).toFixed(1));
}
// Four simultaneous voices, 2 s each (polyphony CPU).
{
  const t0 = performance.now();
  const mix = new Float32Array(Math.round(2 * 48000));
  for (const [name, targets] of Object.entries(VOWELS)) {
    const {samples} = render({targets: [targets], seconds: 2, pitch: 110 * (1 + Object.keys(VOWELS).indexOf(name)), seed: 3});
    for (let i = 0; i < samples.length; i++) mix[i] = Math.max(-1, Math.min(1, mix[i] + samples[i] * 0.4));
  }
  const cpu = performance.now() - t0;
  writeFileSync(`${dir}/four-voices.wav`, wav(mix, 48000));
  console.log('four voices 2 s cpuMs', cpu.toFixed(1), 'x realtime', ((2000) / cpu).toFixed(1));
}
console.log(JSON.stringify(results));
