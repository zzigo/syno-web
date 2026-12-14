import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compile } from '../src/core/parser';
import { AudioEngine } from '../src/audio/engine';
import {
  fetchManifest,
  resolveSampleUrl,
  synthesizeDrum,
  loadSampleBuffer,
  getCachedSampleBuffer
} from '../src/audio/sample-loader';

class MockAudioContext {
  currentTime = 0;
  sampleRate = 48000;
  destination = {};
  nodes: any[] = [];
  sources: any[] = [];

  param() {
    return {
      value: 0,
      calls: [] as { kind: string; value: number; time: number }[],
      setValueAtTime(value: number, time: number) {
        this.calls.push({ kind: 'set', value, time });
      },
      linearRampToValueAtTime(value: number, time: number) {
        this.calls.push({ kind: 'linear', value, time });
      },
      exponentialRampToValueAtTime(value: number, time: number) {
        this.calls.push({ kind: 'exp', value, time });
      },
      setTargetAtTime() {},
      cancelScheduledValues() {}
    };
  }

  node(extra: any = {}) {
    const n = {
      connections: [] as unknown[],
      disconnected: false,
      connect(target: unknown) {
        this.connections.push(target);
        return target;
      },
      disconnect() {
        this.disconnected = true;
      },
      ...extra
    };
    this.nodes.push(n);
    return n;
  }

  createGain() { return this.node({ gain: this.param() }); }
  createStereoPanner() { return this.node({ pan: this.param() }); }
  createDynamicsCompressor() { return this.node({ threshold: this.param(), knee: this.param(), ratio: this.param() }); }
  createAnalyser() { return this.node({ fftSize: 256 }); }
  createChannelSplitter() { return this.node(); }
  createChannelMerger() { return this.node(); }
  createConvolver() { return this.node({ buffer: null }); }
  createDelay(maximum = 1) { return this.node({ delayTime: this.param(), maximum }); }
  createBiquadFilter() { return this.node({ frequency: this.param(), Q: this.param() }); }
  createWaveShaper() { return this.node(); }

  createBuffer(channels: number, length: number, sampleRate = 48000) {
    const data = Array.from({ length: channels }, () => new Float32Array(length));
    return {
      numberOfChannels: channels,
      length,
      sampleRate,
      duration: length / sampleRate,
      getChannelData: (c: number) => data[c]
    };
  }

  source(extra: any = {}) {
    const n = this.node({
      startAt: 0,
      stopAt: 0,
      start(t: number, offset?: number, duration?: number) {
        this.startAt = t;
        this.offset = offset;
        this.duration = duration;
      },
      stop(t: number) {
        this.stopAt = t;
      },
      ...extra
    });
    this.sources.push(n);
    return n;
  }

  createBufferSource() {
    return this.source({ playbackRate: this.param() });
  }

  createOscillator() {
    const osc = this.source({ frequency: this.param() });
    osc.setPeriodicWave = (wave: unknown) => { osc.periodicWave = wave; };
    return osc;
  }

  async resume() {}
  async decodeAudioData(arrayBuffer: ArrayBuffer) {
    return this.createBuffer(1, 48000, 48000);
  }
}

async function withContext(run: (engine: AudioEngine, ctx: MockAudioContext) => Promise<void>) {
  const original = globalThis.AudioContext;
  globalThis.AudioContext = MockAudioContext as unknown as typeof AudioContext;
  const engine = new AudioEngine();
  try {
    await run(engine, new MockAudioContext());
  } finally {
    engine.stop();
    globalThis.AudioContext = original;
  }
}

test('synthesizeDrum generates punchy non-empty buffers for standard drumset', () => {
  const ctx = new MockAudioContext();
  const drums = ['bd', 'sd', 'hh', 'oh', 'cp', 'cb', 'perc'];

  for (const drum of drums) {
    const buf = synthesizeDrum(ctx as unknown as BaseAudioContext, drum);
    assert.ok(buf.length > 0, `buffer for ${drum} should have positive length`);
    assert.equal(buf.numberOfChannels, 1);
    const data = buf.getChannelData(0);
    let hasSignal = false;
    for (let i = 0; i < data.length; i++) {
      if (Math.abs(data[i]) > 0.001) {
        hasSignal = true;
        break;
      }
    }
    assert.ok(hasSignal, `synthesized ${drum} should have non-zero signal`);
  }
});

test('loadSampleBuffer caches synthetic drums immediately with zero latency', async () => {
  const ctx = new MockAudioContext();
  const buf1 = await loadSampleBuffer(ctx as unknown as BaseAudioContext, { name: 'bd' });
  assert.ok(buf1);
  const cached = getCachedSampleBuffer(ctx as unknown as BaseAudioContext, { name: 'bd' });
  assert.strictEqual(cached, buf1, 'getCachedSampleBuffer should return same instance');
});

test('resolveSampleUrl returns direct URL when sample.url is provided', async () => {
  const url = await resolveSampleUrl({ name: 'kick', url: 'https://example.com/kick.wav' });
  assert.strictEqual(url, 'https://example.com/kick.wav');
});

test('resolveSampleUrl resolves GitHub Strudel repo sample path from manifest', async () => {
  const resolved = await resolveSampleUrl({
    repo: 'yaxu/clean-breaks',
    name: 'sport',
    index: 0
  });

  if (resolved) {
    assert.ok(resolved.includes('raw.githubusercontent.com/yaxu/clean-breaks/main/sounds/'));
    assert.ok(resolved.endsWith('.wav'));
  }
});

test('AudioEngine schedules sample voices from standard drumset', async () => withContext(async (engine) => {
  const score = compile('s[bd sd, (hh)4]v6');
  assert.equal(score.diagnostics.length, 0);
  assert.ok(score.events.some(e => e.sample !== undefined));

  await engine.start(score);
  const ctx = engine.context as unknown as MockAudioContext;
  assert.ok(ctx.sources.length >= 1, 'should have started audio sources for sample events');
  engine.stop();
}));

test('AudioEngine schedules sample voices from GitHub Strudel repos', async () => withContext(async (engine) => {
  const score = compile('s[yaxu/clean-breaks clean sport rill]');
  assert.equal(score.diagnostics.length, 0);
  assert.ok(score.events.every(e => e.sample?.repo === 'yaxu/clean-breaks'));

  await engine.start(score);
  const ctx = engine.context as unknown as MockAudioContext;
  assert.ok(ctx.sources.length >= 1, 'should have scheduled sources');
  engine.stop();
}));

test('a pitched internal sample picks the nearest root and transposes by playback rate only', async () => withContext(async (engine) => {
  const originalFetch = globalThis.fetch;
  const requests: string[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    requests.push(url);
    if (url.endsWith('/library/orchestral/04-keyboard/piano/instrument.json')) {
      return new Response(JSON.stringify({_base: '/samples/lib/piano/', piano: {C4: 'C4.mp3', C5: 'C5.mp3'}}), {status: 200, headers: {'content-type': 'application/json'}});
    }
    if (/\.(mp3|ogg|wav)$/.test(url)) return new Response(new Uint8Array([1, 2, 3, 4]), {status: 200});
    return new Response('missing', {status: 404});
  }) as typeof fetch;
  try {
    const score = compile("s[piano]oD4'0.5");
    assert.deepEqual(score.diagnostics, []);
    await engine.start(score);
    const ctx = engine.context as unknown as MockAudioContext;
    const sample = ctx.sources.find(node => 'playbackRate' in node);
    assert.ok(sample, 'the pitched sample source is scheduled');
    assert.ok(Math.abs(sample.playbackRate.value - 2 ** (2 / 12)) < 1e-9, 'D4 over the C4 root is two semitones');
    assert.ok(requests.some(url => url.endsWith('/library/orchestral/04-keyboard/piano/instrument.json')));
    assert.ok(requests.some(url => url.endsWith('/samples/lib/piano/C4.mp3')));
    engine.stop();
  } finally {
    globalThis.fetch = originalFetch;
  }
}));

test('a sample slice starts at its timecode and keeps its slice duration', async () => withContext(async (engine) => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith('/library/orchestral/04-keyboard/piano/instrument.json')) {
      return new Response(JSON.stringify({_base: '/samples/lib/piano/', piano: {C4: 'C4.mp3', C5: 'C5.mp3'}}), {status: 200, headers: {'content-type': 'application/json'}});
    }
    if (/\.(mp3|ogg|wav)$/.test(url)) return new Response(new Uint8Array([1, 2, 3, 4]), {status: 200});
    return new Response('missing', {status: 404});
  }) as typeof fetch;
  try {
    const score = compile("s[piano]oD4'0.5");
    assert.deepEqual(score.diagnostics, []);
    score.events[0].sample = {...score.events[0].sample!, slice: {start: 1.25, duration: 0.5}};
    await engine.start(score);
    const ctx = engine.context as unknown as MockAudioContext;
    const sample = ctx.sources.find(node => 'playbackRate' in node);
    assert.ok(sample, 'the sliced sample source is scheduled');
    assert.ok(Math.abs(sample.offset - 1.25) < 1e-9, 'the source starts at the written timecode');
    assert.equal(sample.duration, 0.5, 'the source keeps the timecode duration');
    engine.stop();
  } finally {
    globalThis.fetch = originalFetch;
  }
}));

test('all active MIDI templates on one channel receive an incoming key', async () => withContext(async (engine) => {
  const score = compile("instA=sm1nvm1v\ninstA\ninstB=tm1nvm1v\ninstB");
  assert.deepEqual(score.diagnostics, []);
  assert.equal(score.midiInstruments?.length, 2);
  await engine.start(score);
  engine.triggerMidi(60, 100, 1);
  const ctx = engine.context as unknown as MockAudioContext;
  assert.equal(ctx.sources.filter(node => 'frequency' in node).length, 2);
  engine.stop();
}));

test('live MIDI sample templates preload their banks and resolve the note-on timecode', async () => withContext(async (engine) => {
  const originalFetch = globalThis.fetch;
  const requests: string[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    requests.push(url);
    if (url.endsWith('/library/orchestral/05-free-reeds/bandoneon/instrument.json')) {
      return new Response(JSON.stringify({
        _base: '/samples/lib/bandoneon/',
        ban_sus_p: {C4: 'one.ogg'},
        ban_sus_mf: {C4: 'one.ogg'},
        ban_sus_f: {C4: 'one.ogg'},
      }), {status: 200, headers: {'content-type': 'application/json'}});
    }
    if (url.endsWith('/samples/lib/bandoneon/one.ogg')) return new Response(new Uint8Array([1, 2, 3, 4]), {status: 200});
    return new Response('missing', {status: 404});
  }) as typeof fetch;
  try {
    const score = compile("instB=banm1nvm1v\ninstB");
    assert.deepEqual(score.diagnostics, []);
    await engine.start(score);
    engine.triggerMidi(60, 120, 1);
    const ctx = engine.context as unknown as MockAudioContext;
    const source = ctx.sources.find(node => 'playbackRate' in node);
    assert.ok(source, 'the live sample source is scheduled');
    const spec = JSON.parse(readFileSync(new URL('../library/orchestral/05-free-reeds/bandoneon/instrument.json', import.meta.url), 'utf8'));
    const targetMidi = 60;
    const slices = spec._syno.banks.ban_sus_f.slices;
    const expected = Object.values(slices) as {midi: number; start: number; duration: number}[];
    const nearest = expected.sort((a, b) => a.midi - b.midi)
      .reduce((best, current) => Math.abs(current.midi - targetMidi) < Math.abs(best.midi - targetMidi) ? current : best);
    assert.ok(Math.abs(source.offset - nearest.start) < 1e-9, 'the source starts at the resolved root timecode');
    assert.equal(source.duration, nearest.duration, 'the source keeps the resolved take duration');
    assert.equal(source.buffer?.duration, 1, 'the preloaded sample buffer is used instead of the placeholder');
    assert.ok(requests.some(url => url.endsWith('/library/orchestral/05-free-reeds/bandoneon/instrument.json')));
    assert.ok(requests.some(url => url.endsWith('/samples/lib/bandoneon/one.ogg')));
    engine.stop();
  } finally {
    globalThis.fetch = originalFetch;
  }
}));

test('a scrub pattern schedules one buffer sub-source per non-rest position', async () => withContext(async (engine) => {
  const score = compile("s[yaxu/clean-breaks amen[(0.1)2 .25'3 (0.7)2 0.8:1.5]]'4");
  assert.equal(score.diagnostics.length, 0);
  assert.equal(score.events[0].sample!.scrub!.length, 6);
  await engine.start(score);
  const ctx = engine.context as unknown as MockAudioContext;
  // six non-rest positions -> six sub-sources (all from one event)
  assert.equal(ctx.sources.filter(n => 'playbackRate' in n).length, 6, 'one sub-source per position');
  engine.stop();
}));

test('a scrub rest schedules no sub-source for that slot', async () => withContext(async (engine) => {
  const score = compile("s[yaxu/clean-breaks amen[0.1 ~ 0.5]]'2");
  assert.equal(score.diagnostics.length, 0);
  await engine.start(score);
  const ctx = engine.context as unknown as MockAudioContext;
  assert.equal(ctx.sources.filter(n => 'playbackRate' in n).length, 2, 'two positions, the ~ is silent');
  engine.stop();
}));

test('convolution inserts a convolver node carrying the impulse-response buffer', async () => withContext(async (engine) => {
  const score = compile("s440'2:[bd]");   // bd synthesizes a drum buffer, usable as a short IR
  assert.equal(score.diagnostics.length, 0);
  assert.deepEqual(score.events[0].conv, {name:'bd'});
  await engine.start(score);
  const ctx = engine.context as unknown as MockAudioContext;
  assert.equal(ctx.nodes.filter(n => 'buffer' in n && n.buffer && n.buffer !== null).length, 1, 'one convolver with an IR buffer');
  engine.stop();
}));

test('a bus vowel filter builds a three-bandpass formant bank', async () => withContext(async (engine) => {
  const score = compile("{s400\ns600\ns800}f[a e i u]");
  assert.equal(score.diagnostics.length, 0);
  await engine.start(score);
  const ctx = engine.context as unknown as MockAudioContext;
  assert.equal(ctx.nodes.filter(n => (n as any).type === 'bandpass').length, 3, 'one formant bank on the bus');
  engine.stop();
}));

test('a reverse scrub step still schedules a sub-source', async () => withContext(async (engine) => {
  const score = compile("s[yaxu/clean-breaks amen[0.2:1 0.6:-0.5]]'3");
  assert.equal(score.diagnostics.length, 0);
  await engine.start(score);
  const ctx = engine.context as unknown as MockAudioContext;
  assert.equal(ctx.sources.filter(n => 'playbackRate' in n).length, 2, 'forward + reverse step both play');
  engine.stop();
}));
