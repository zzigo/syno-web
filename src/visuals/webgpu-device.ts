// SPDX-License-Identifier: 0BSD
/** One adapter for field textures, the spectator, and surface quilts. */
let pending: Promise<GPUDevice | undefined> | undefined;
let cached: GPUDevice | undefined;

/** The device, once obtainDevice has resolved. Undefined until then. */
export function sharedDevice() { return cached; }

export function obtainDevice(): Promise<GPUDevice | undefined> {
  if (pending) return pending;
  pending = (async () => {
    const gpu = globalThis.navigator?.gpu;
    if (!gpu) return undefined;
    const adapter = await gpu.requestAdapter();
    cached = adapter ? await adapter.requestDevice() : undefined;
    return cached;
  })().catch(() => undefined);
  return pending;
}
