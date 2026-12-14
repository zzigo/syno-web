// SPDX-License-Identifier: 0BSD
const URL_SHIFT = new URL('./freq-shift.worklet.js', import.meta.url);
const loaded = new WeakSet<BaseAudioContext>();
const pending = new WeakMap<BaseAudioContext, Promise<boolean>>();

export async function ensureFreqShiftWorklet(context: BaseAudioContext): Promise<boolean> {
  if (loaded.has(context)) return true;
  let promise = pending.get(context);
  if (!promise) {
    promise = (async () => {
      const audioWorklet = (context as AudioContext).audioWorklet;
      if (!audioWorklet?.addModule) return false;
      try { await audioWorklet.addModule(URL_SHIFT); loaded.add(context); return true; }
      catch { return false; }
    })();
    pending.set(context, promise);
  }
  return promise;
}

export function freqShiftReady(context: BaseAudioContext): boolean {
  return loaded.has(context);
}

export function createFreqShift(context: BaseAudioContext, shift: number, startAt: number, stopAt: number) {
  const node = new AudioWorkletNode(context, 'syno-freq-shift', {
    numberOfInputs: 1,
    numberOfOutputs: 1,
    outputChannelCount: [1],
    channelCount: 1,
    channelCountMode: 'explicit',
    parameterData: {shift},
    processorOptions: {startAt: Math.round(startAt * context.sampleRate)},
  });
  const stop = () => { try { node.port.postMessage({stopAt: Math.round(stopAt * context.sampleRate)}); } catch {} };
  return {node, shift: node.parameters.get('shift')!, stop};
}
