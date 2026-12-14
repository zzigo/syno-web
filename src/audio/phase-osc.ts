// SPDX-License-Identifier: 0BSD
// Loading and construction for the true phase-modulation oscillator (`::`).
const URL_PHASE = new URL('./phase-osc.worklet.js', import.meta.url);
const loaded = new WeakSet<BaseAudioContext>();
const pending = new WeakMap<BaseAudioContext, Promise<boolean>>();

export async function ensurePhaseWorklet(context: BaseAudioContext): Promise<boolean> {
  if (loaded.has(context)) return true;
  let promise = pending.get(context);
  if (!promise) {
    promise = (async () => {
      const audioWorklet = (context as AudioContext).audioWorklet;
      if (!audioWorklet?.addModule) return false;
      try { await audioWorklet.addModule(URL_PHASE); loaded.add(context); return true; }
      catch { return false; }
    })();
    pending.set(context, promise);
  }
  return promise;
}

export function phaseWorkletReady(context: BaseAudioContext): boolean {
  return loaded.has(context);
}

export function createPhaseOsc(context: BaseAudioContext, wave: 's' | 't' | 'a' | 'q', startAt: number, stopAt: number) {
  const node = new AudioWorkletNode(context, 'syno-phase-osc', {
    numberOfInputs: 1,
    numberOfOutputs: 1,
    outputChannelCount: [1],
    channelCount: 1,
    channelCountMode: 'explicit',
    processorOptions: {wave, startAt: Math.round(startAt * context.sampleRate)},
  });
  const stop = () => { try { node.port.postMessage({stopAt: Math.round(stopAt * context.sampleRate)}); } catch {} };
  return {node, frequency: node.parameters.get('frequency')!, stop};
}
