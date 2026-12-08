// SPDX-License-Identifier: 0BSD
// WebGPU particle spike: 1 M particles, flow-field advection, half-float trails.
// Benchmarks compute and render passes with timestamp queries when available.
const params = new URLSearchParams(location.search);
const BENCH = params.get('bench') === '1';
const PARTICLES = Math.max(1000, Math.min(4_000_000, Number(params.get('n')) || 1_000_000));
const DISPLAY = 1024;
const canvas = document.querySelector('#c');
const stats = document.querySelector('#stats');
canvas.width = DISPLAY; canvas.height = DISPLAY;

const WGSL_COMMON = `
struct Particle { pos: vec2f, vel: vec2f, seed: f32, life: f32, pad: vec2f };
struct Params { dt: f32, time: f32, count: u32, gain: f32 };
`;
const WGSL_COMPUTE = WGSL_COMMON + `
@group(0) @binding(0) var<storage, read_write> particles: array<Particle>;
@group(0) @binding(1) var<uniform> params: Params;
@compute @workgroup_size(256)
fn update(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= params.count) { return; }
  var p = particles[i];
  let seed = p.seed;
  let t = params.time;
  let pos = p.pos;
  let a = vec2f(sin(pos.y * 3.1 + t * 0.7 + seed * 6.283), cos(pos.x * 2.7 - t * 0.6 + seed * 4.1));
  let b = vec2f(cos(pos.y * 1.9 + t * 0.4 + seed * 2.2), sin(pos.x * 3.7 + t * 0.5 + seed * 5.3));
  let c = vec2f(sin((pos.x + pos.y) * 2.3 + t * 0.3), cos((pos.x - pos.y) * 2.9 - t * 0.35));
  var acc = (a + b + c) * 0.33;
  acc += (-pos) * (0.16 + 0.08 * sin(seed * 6.283));
  acc += vec2f(-pos.y, pos.x) * 0.22;
  var vel = p.vel * 0.992 + acc * params.dt;
  let speed = length(vel);
  if (speed > 2.0) { vel = vel / speed * 2.0; }
  var np = pos + vel * params.dt;
  if (np.x > 1.0 || np.x < -1.0) { vel.x = -vel.x; np.x = clamp(np.x, -1.0, 1.0); }
  if (np.y > 1.0 || np.y < -1.0) { vel.y = -vel.y; np.y = clamp(np.y, -1.0, 1.0); }
  p.pos = np; p.vel = vel;
  particles[i] = p;
}`;
const WGSL_FADE = `
@group(0) @binding(0) var samp: sampler;
@group(0) @binding(1) var prev: texture_2d<f32>;
@vertex fn vs(@builtin(vertex_index) vi: u32) -> @builtin(position) vec4f {
  var p = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
  return vec4f(p[vi], 0.0, 1.0);
}
@fragment fn fs(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let uv = pos.xy / vec2f(textureDimensions(prev));
  return textureSample(prev, samp, uv) * 0.97;
}`;
const WGSL_PARTICLES = WGSL_COMMON + `
@group(0) @binding(0) var<storage, read> particles: array<Particle>;
@group(0) @binding(1) var<uniform> params: Params;
struct VOut { @builtin(position) pos: vec4f, @location(0) color: vec4f };
fn hsv(h: f32) -> vec3f {
  let k = vec3f(1.0, 2.0 / 3.0, 1.0 / 3.0);
  let p = abs(fract(vec3f(h) + k) * 6.0 - vec3f(3.0));
  return clamp(p - vec3f(1.0), vec3f(0.0), vec3f(1.0));
}
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> VOut {
  var corners = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(-1.0, 1.0), vec2f(-1.0, 1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0));
  let p = particles[ii];
  let speed = length(p.vel);
  let size = 0.0032 + 0.0042 * fract(p.seed * 13.7) + 0.005 * min(speed, 1.0);
  let pos = p.pos + corners[vi] * size;
  let col = hsv(fract(p.seed * 7.31 + speed * 0.13));
  return VOut(vec4f(pos, 0.0, 1.0), vec4f(col * (0.45 + speed * 0.85) * params.gain, 1.0));
}
@fragment fn fs(in: VOut) -> @location(0) vec4f { return in.color; }`;
const WGSL_COMPOSITE = `
@group(0) @binding(0) var samp: sampler;
@group(0) @binding(1) var trail: texture_2d<f32>;
@vertex fn vs(@builtin(vertex_index) vi: u32) -> @builtin(position) vec4f {
  var p = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
  return vec4f(p[vi], 0.0, 1.0);
}
@fragment fn fs(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let uv = pos.xy / vec2f(textureDimensions(trail));
  let c = textureSample(trail, samp, uv).rgb;
  let mapped = vec3f(1.0) - exp(-c * 1.35);
  return vec4f(pow(mapped, vec3f(1.0 / 2.2)), 1.0);
}`;

function fail(message) { stats.textContent = String(message); throw new Error(String(message)); }

async function main() {
  if (!navigator.gpu) fail('WebGPU is not available. Open in Chrome/Edge with a Metal-backed adapter.');
  const adapter = await navigator.gpu.requestAdapter({powerPreference: 'high-performance'});
  if (!adapter) fail('No WebGPU adapter.');
  const info = adapter.info || {};
  const device = await adapter.requestDevice({requiredFeatures: adapter.features.has('timestamp-query') ? ['timestamp-query'] : []});
  device.addEventListener('uncapturederror', event => { stats.textContent = 'GPU error: ' + event.error.message; console.error(event.error); });
  const format = 'rgba16float';
  const canvasFormat = navigator.gpu.getPreferredCanvasFormat();
  const context = canvas.getContext('webgpu');
  context.configure({device, format: canvasFormat, alphaMode: 'opaque'});

  const particleByteSize = 32;
  const particleBuffer = device.createBuffer({size: PARTICLES * particleByteSize, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST});
  const initial = new Float32Array(PARTICLES * 8);
  let state = 0x9e3779b9;
  const rand = () => { state ^= state << 13; state ^= state >>> 17; state ^= state << 5; return (state >>> 0) / 4294967296; };
  for (let i = 0; i < PARTICLES; i++) {
    const o = i * 8;
    initial[o] = rand() * 2 - 1; initial[o + 1] = rand() * 2 - 1;
    initial[o + 2] = (rand() - 0.5) * 0.05; initial[o + 3] = (rand() - 0.5) * 0.05;
    initial[o + 4] = rand(); initial[o + 5] = 1; initial[o + 6] = 0; initial[o + 7] = 0;
  }
  device.queue.writeBuffer(particleBuffer, 0, initial);

  const uniformBuffer = device.createBuffer({size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST});
  const sampler = device.createSampler({magFilter: 'linear', minFilter: 'linear', addressModeU: 'clamp-to-edge', addressModeV: 'clamp-to-edge'});

  const computeModule = device.createShaderModule({code: WGSL_COMPUTE});
  const fadeModule = device.createShaderModule({code: WGSL_FADE});
  const particleModule = device.createShaderModule({code: WGSL_PARTICLES});
  const compositeModule = device.createShaderModule({code: WGSL_COMPOSITE});

  const computePipeline = device.createComputePipeline({layout: 'auto', compute: {module: computeModule, entryPoint: 'update'}});
  const computeBind = device.createBindGroup({layout: computePipeline.getBindGroupLayout(0), entries: [
    {binding: 0, resource: {buffer: particleBuffer}},
    {binding: 1, resource: {buffer: uniformBuffer}},
  ]});
  const fadePipeline = device.createRenderPipeline({
    layout: 'auto',
    vertex: {module: fadeModule, entryPoint: 'vs'},
    fragment: {module: fadeModule, entryPoint: 'fs', targets: [{format}]},
    primitive: {topology: 'triangle-list'},
  });
  const particlePipeline = device.createRenderPipeline({
    layout: 'auto',
    vertex: {module: particleModule, entryPoint: 'vs'},
    fragment: {module: particleModule, entryPoint: 'fs', targets: [{format, blend: {
      color: {srcFactor: 'one', dstFactor: 'one', operation: 'add'},
      alpha: {srcFactor: 'one', dstFactor: 'one', operation: 'add'},
    }}]},
    primitive: {topology: 'triangle-list'},
  });
  const compositePipeline = device.createRenderPipeline({
    layout: 'auto',
    vertex: {module: compositeModule, entryPoint: 'vs'},
    fragment: {module: compositeModule, entryPoint: 'fs', targets: [{format: canvasFormat}]},
    primitive: {topology: 'triangle-list'},
  });

  let trailA, trailB, fadeA, fadeB, compositeA, compositeB;
  let resolution = 0;
  let trailIndex = 0;
  function makeTrails(size) {
    if (trailA) { trailA.destroy(); trailB.destroy(); }
    resolution = size;
    trailA = device.createTexture({size: [size, size], format, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING});
    trailB = device.createTexture({size: [size, size], format, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING});
    const viewA = trailA.createView(), viewB = trailB.createView();
    fadeA = device.createBindGroup({layout: fadePipeline.getBindGroupLayout(0), entries: [{binding: 0, resource: sampler}, {binding: 1, resource: viewA}]});
    fadeB = device.createBindGroup({layout: fadePipeline.getBindGroupLayout(0), entries: [{binding: 0, resource: sampler}, {binding: 1, resource: viewB}]});
    compositeA = device.createBindGroup({layout: compositePipeline.getBindGroupLayout(0), entries: [{binding: 0, resource: sampler}, {binding: 1, resource: viewA}]});
    compositeB = device.createBindGroup({layout: compositePipeline.getBindGroupLayout(0), entries: [{binding: 0, resource: sampler}, {binding: 1, resource: viewB}]});
    trailIndex = 0;
  }

  const hasTimestamp = adapter.features.has('timestamp-query');
  let querySet, resolveBuffer, readbackBuffer;
  if (hasTimestamp) {
    querySet = device.createQuerySet({type: 'timestamp', count: 4});
    resolveBuffer = device.createBuffer({size: 32, usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC});
    readbackBuffer = device.createBuffer({size: 32, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST});
  }

  const particleBind = device.createBindGroup({layout: particlePipeline.getBindGroupLayout(0), entries: [
    {binding: 0, resource: {buffer: particleBuffer}},
    {binding: 1, resource: {buffer: uniformBuffer}},
  ]});

  let time = 0, last = performance.now(), frames = 0, fps = 0;
  const updateUniforms = (dt) => {
    time += dt;
    device.queue.writeBuffer(uniformBuffer, 0, new Float32Array([dt, time, PARTICLES, 0.12 * Math.sqrt(1000 / PARTICLES)]));
  };
  async function frame(dt, timestamp = false) {
    updateUniforms(dt);
    const encoder = device.createCommandEncoder();
    const compute = encoder.beginComputePass(hasTimestamp && timestamp ? {timestampWrites: {querySet, beginningOfPassWriteIndex: 0, endOfPassWriteIndex: 1}} : {});
    compute.setPipeline(computePipeline); compute.setBindGroup(0, computeBind);
    compute.dispatchWorkgroups(Math.ceil(PARTICLES / 256)); compute.end();
    const nextView = (trailIndex === 0 ? trailB : trailA).createView();
    const render = encoder.beginRenderPass({
      colorAttachments: [{view: nextView, clearValue: {r: 0, g: 0, b: 0, a: 1}, loadOp: 'clear', storeOp: 'store'}],
      ...(hasTimestamp && timestamp ? {timestampWrites: {querySet, beginningOfPassWriteIndex: 2, endOfPassWriteIndex: 3}} : {}),
    });
    render.setPipeline(fadePipeline); render.setBindGroup(0, trailIndex === 0 ? fadeA : fadeB); render.draw(3);
    render.setPipeline(particlePipeline); render.setBindGroup(0, particleBind); render.draw(6, PARTICLES);
    render.end();
    const composite = encoder.beginRenderPass({colorAttachments: [{view: context.getCurrentTexture().createView(), clearValue: {r: 0, g: 0, b: 0, a: 1}, loadOp: 'clear', storeOp: 'store'}]});
    composite.setPipeline(compositePipeline); composite.setBindGroup(0, trailIndex === 0 ? compositeB : compositeA); composite.draw(3);
    composite.end();
    if (hasTimestamp && timestamp) {
      encoder.resolveQuerySet(querySet, 0, 4, resolveBuffer, 0);
      encoder.copyBufferToBuffer(resolveBuffer, 0, readbackBuffer, 0, 32);
    }
    device.queue.submit([encoder.finish()]);
    await device.queue.onSubmittedWorkDone();
    trailIndex ^= 1;
    if (hasTimestamp && timestamp) {
      await readbackBuffer.mapAsync(GPUMapMode.READ);
      const times = new BigUint64Array(readbackBuffer.getMappedRange());
      const computeMs = Number(times[1] - times[0]) / 1e6;
      const renderMs = Number(times[3] - times[2]) / 1e6;
      readbackBuffer.unmap();
      return {computeMs, renderMs};
    }
    return undefined;
  }
  async function bench(size, count) {
    makeTrails(size);
    for (let i = 0; i < 12; i++) await frame(1 / 60, false);
    const samples = [];
    for (let i = 0; i < count; i++) {
      const stamp = await frame(1 / 60, hasTimestamp);
      if (stamp) samples.push(stamp);
    }
    const avg = key => samples.reduce((sum, s) => sum + s[key], 0) / Math.max(1, samples.length);
    return {size, particles: PARTICLES, frames: samples.length, computeMs: avg('computeMs'), renderMs: avg('renderMs'), totalMs: avg('computeMs') + avg('renderMs')};
  }

  if (BENCH) {
    const results = [];
    const r2048 = await bench(2048, 24);
    results.push(r2048);
    stats.textContent = `2048² · 1 M particles · compute ${r2048.computeMs.toFixed(2)} ms · render ${r2048.renderMs.toFixed(2)} ms`;
    const r4096 = await bench(4096, 12);
    results.push(r4096);
    const result = {gpu: info, timestamp: hasTimestamp, results};
    window.__PARTICLE_RESULT__ = result;
    stats.textContent = JSON.stringify(result, null, 2);
    return;
  }

  makeTrails(2048);
  const tick = async now => {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now;
    await frame(dt, false);
    frames++;
    if (now - (tick.start || 0) > 500) { fps = frames * 1000 / (now - (tick.start || now)); frames = 0; tick.start = now; }
    stats.textContent = `${(PARTICLES / 1e6).toFixed(2)} M particles · ${resolution}² trail · ~${fps.toFixed(1)} fps`;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
main().catch(error => { stats.textContent = String(error); console.error(error); window.__PARTICLE_RESULT__ = {error: String(error)}; });
