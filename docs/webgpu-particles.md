# WebGPU particle spike

A standalone browser test: one million particles, flow-field advection in a
compute shader, half-float trails and a benchmark with `timestamp-query`.

Page: `public/webgpu-particles/` → `/webgpu-particles/` in a build.

```sh
python3 -m http.server 4174 --directory public
# http://localhost:4174/webgpu-particles/?bench=1&n=1000000
```

`?bench=1` runs 2048² and 4096² trail tests and exposes
`window.__PARTICLE_RESULT__`. Without it, the page runs continuously; use
`?n=1000` to see the trails without saturating the screen.

## Benchmark

Mac (Apple GPU, Metal 3), Chrome 158, headless, `timestamp-query`, 1024²
canvas, `rgba16float` trail, 1 M or 2 M additive billboards:

| particles | trail | compute | render | total | fps |
| --- | --- | --- | --- | --- | --- |
| 1 M | 2048² | 0.63 ms | 17.79 ms | 18.42 ms | ~54 |
| 1 M | 4096² | 0.62 ms | 36.90 ms | 37.53 ms | ~27 |
| 2 M | 2048² | 1.27 ms | 35.84 ms | 37.11 ms | ~27 |
| 2 M | 4096² | 1.29 ms | 74.27 ms | 75.56 ms | ~13 |

Adapter probe on the same machine (Chrome, GPU enabled):

```
vendor: apple · architecture: metal-3
maxTextureDimension2D: 16384
maxStorageBufferBindingSize: ~4 GB
maxComputeWorkgroupSizeX: 1024
```

## Reading

- Compute is **under 2 %** of the frame. Advection is not the bottleneck.
- Render/fill scales with particles and trail resolution: 4096² is ~2× the
  2048² cost, and 2 M particles ~2× the 1 M cost.
- 1 M at 2048² is the interactive point (~54 fps GPU). 1 M at 4096² is a
  27 fps render or an offline target. For 60 fps at 4096², use ~0.5 M
  particles, half-res trails upscaled, or render offline.
- Memory: `rgba16float` 2048² = 32 MB per trail, 4096² = 128 MB per trail;
  two ping-pong trails plus 32 MB of particles (1 M × 32 B) fit comfortably.

## Caveats

Headless Chrome, no vsync; GPU timestamps measure passes, not the compositor.
The continuous page reports ~35 fps at 1 M / 2048² because of rAF and
presentation. No TouchDesigner comparison yet. The visual saturates at high
particle counts by design; the gain is scaled by particle count, but a dense
1 M field still fills the trail texture.

## Next

1. Same scene in TouchDesigner, same resolution/particle count, compare GPU ms.
2. Half-res trail + upsample; measure whether 4096² reaches 60 fps.
3. Offline 4096² export with WebCodecs.
4. Native wgpu/Metal helper for Syphon/NDI/genlock if the live output needs it.
