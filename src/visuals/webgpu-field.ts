// SPDX-License-Identifier: 0BSD
import {translateFieldGlsl} from './glsl-field-wgsl';

export interface ResolvedField {
  phase: number; modPhase: number; wave: string; frequency: number; modulator: string; modFrequency: number;
  index: number; volume: number; shape?: 'point' | 'bar'; size?: [number, number]; position?: [number, number];
  transforms?: {kind: string; value: number; strength: number}[];
}

const HEADER = 4;
const AMOUNTS = 32 * 4;
const PHASES = 16 * 4;
const FIELDS = 16 * 4;
const WAVES = 16 * 4;
const MARKS = 16 * 4;
const TRANSFORMS = 128 * 4;
const FLOATS = HEADER + AMOUNTS + PHASES + FIELDS + WAVES + MARKS + TRANSFORMS;
const AMOUNTS_AT = HEADER;
const PHASES_AT = AMOUNTS_AT + AMOUNTS;
const FIELDS_AT = PHASES_AT + PHASES;
const WAVES_AT = FIELDS_AT + FIELDS;
const MARKS_AT = WAVES_AT + WAVES;
const TRANSFORMS_AT = MARKS_AT + MARKS;

const LAYER_LOOP = `
  var layers: array<vec2f, 16>;
  for (var j: i32 = 0; j < 16; j++) {
    if (j >= u.count) { break; }
    var at = p;
    for (var k: i32 = 0; k < 8; k++) {
      if (f32(k) >= u.waves[j].w) { break; }
      at = transformAt(at, u.transforms[j * 8 + k]);
    }
    layers[j] = sampleField(j, at);
  }`;

const PRELUDE = `
struct FieldData {
  clipDisc: f32,
  seed: f32,
  count: i32,
  pad: f32,
  amounts: array<vec4f, 32>,
  phases: array<vec4f, 16>,
  fields: array<vec4f, 16>,
  waves: array<vec4f, 16>,
  marks: array<vec4f, 16>,
  transforms: array<vec4f, 128>,
}
@group(0) @binding(0) var<storage, read> u: FieldData;

struct Varying { @builtin(position) clip: vec4f, @location(0) uv: vec2f }
@vertex fn vs(@builtin(vertex_index) index: u32) -> Varying {
  var positions = array<vec2f, 3>(vec2f(-1., -1.), vec2f(3., -1.), vec2f(-1., 3.));
  var uvs = array<vec2f, 3>(vec2f(0., 0.), vec2f(2., 0.), vec2f(0., 2.));
  var out: Varying;
  out.clip = vec4f(positions[index], 0., 1.);
  out.uv = uvs[index];
  return out;
}

fn gmod(x: f32, y: f32) -> f32 { return x - y * floor(x / y); }
fn hash(x: f32) -> f32 { return fract(sin(x * 127.1 + u.seed * 19.19) * 43758.5453); }
fn noise(q: f32) -> f32 { let x = floor(q); return mix(hash(x), hash(x + 1.), smoothstep(0., 1., fract(q))) * 2. - 1.; }
fn wave(q: f32, kind: f32) -> f32 { return select(noise(q), sin(q), kind < .5); }
fn addLayer(a: vec2f, b: vec2f) -> vec2f { return min(vec2f(1.), a + b); }
fn overLayer(a: vec2f, b: vec2f) -> vec2f { return b + a * (1. - b.y); }
fn transformAt(at: vec2f, op: vec4f) -> vec2f {
  if (op.x < 1.5) { let a = -op.y * .01745329252; let c = cos(a); let s = sin(a); return vec2f(c * at.x - s * at.y, s * at.x + c * at.y); }
  if (op.x < 2.5) { let a = op.y * .01745329252; let n = vec2f(-sin(a), cos(a)); return at - 2. * min(0., dot(at, n)) * n * op.z; }
  if (op.y > 1.) {
    let sector = 6.28318530718 / op.y;
    let angle = select(0., gmod(atan2(at.y, at.x) + sector * .5, sector) - sector * .5, length(at) > .000001);
    return mix(at, length(at) * vec2f(cos(angle), sin(angle)), op.z);
  }
  return at;
}
fn sampleField(j: i32, at: vec2f) -> vec2f {
  let f = u.fields[j];
  let waveKind = u.waves[j];
  let mark = u.marks[j];
  let rr = length(at);
  let theta = rr * 1.57079632679;
  let scale = select(0., sin(theta) / max(rr, .00001), rr > .00001);
  let ray = vec3f(at.x * scale, cos(theta), at.y * scale);
  let q = asin(clamp(ray.x, -1., 1.)) / 3.14159265359 + .5;
  let spatial = 6.28318530718 * f.x * q + f.z * wave(6.28318530718 * f.y * q + u.phases[j].y, waveKind.y);
  let spatialPhase = select(0., spatial, waveKind.z < .5);
  let aa = 1. - smoothstep(1., 3.14159265, abs(dpdx(spatialPhase)) + abs(dpdy(spatialPhase)));
  let delta = at - mark.zw;
  let safeX = max(abs(mark.x), .00001);
  let safeY = max(abs(mark.y), .00001);
  let pointDistance = length(delta) / safeX;
  let barDistance = max(abs(delta.x) / (safeX * .5), abs(delta.y) / (safeY * .5));
  let distance = select(barDistance, pointDistance, waveKind.z < 1.5);
  let edge = max(abs(dpdx(distance)) + abs(dpdy(distance)), .00001);
  if (waveKind.z > .5) {
    let coverage = 1. - smoothstep(1. - edge, 1. + edge, distance);
    return vec2f(coverage * f.w, coverage);
  }
  let signal = wave(spatialPhase + u.phases[j].x, waveKind.x);
  return vec2f((.5 + .5 * signal * aa) * f.w, 1.);
}
`;

export function fieldShader(functions: string, composition: string): string {
  return `${PRELUDE}
${translateFieldGlsl(functions)}
@fragment fn fs(in: Varying) -> @location(0) vec4f {
  let p = in.uv * 2. - vec2f(1.);
  let r = length(p);
  ${functions ? '' : LAYER_LOOP}
  ${translateFieldGlsl(composition)}
  if (u.clipDisc > .5 && r > 1.) { result = vec2f(0.); }
  return vec4f(result.x, result.x, result.x, result.y);
}`;
}

let serial = 0;

export interface FieldPlan {
  key: string;
  glsl: string;
  functions: string;
  amounts: number[];
}

/** The native field, rendered into a GPUTexture and presented on a canvas for compositing. */
export class WebGpuField {
  readonly canvas: HTMLCanvasElement;
  readonly texture: GPUTexture;
  readonly device: GPUDevice;
  material: {uuid: string; dispose: () => void} = {uuid: 'field-0', dispose() {}};
  private context: GPUCanvasContext;
  private format: GPUTextureFormat;
  private buffer: GPUBuffer;
  private pack = new ArrayBuffer(FLOATS * 4);
  private floats = new Float32Array(this.pack);
  private ints = new Int32Array(this.pack);
  private layout: GPUBindGroupLayout;
  private pipeline?: GPURenderPipeline;
  private canvasPipeline?: GPURenderPipeline;
  private key = '';
  private failure = '';
  private disposed = false;

  constructor(device: GPUDevice, canvas: HTMLCanvasElement, size: number) {
    this.device = device;
    this.canvas = canvas;
    this.canvas.width = this.canvas.height = size;
    const context = canvas.getContext('webgpu');
    if (!context) throw Error('WebGPU canvas is unavailable.');
    this.context = context;
    this.format = navigator.gpu.getPreferredCanvasFormat();
    context.configure({device, format: this.format, alphaMode: 'premultiplied', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC});
    this.texture = device.createTexture({size: [size, size], format: 'rgba8unorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC});
    this.buffer = device.createBuffer({size: FLOATS * 4, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST});
    this.layout = device.createBindGroupLayout({entries: [{binding: 0, visibility: GPUShaderStage.FRAGMENT, buffer: {type: 'read-only-storage'}}]});
  }

  private target(module: GPUShaderModule, format: GPUTextureFormat) {
    return this.device.createRenderPipeline({
      layout: this.device.createPipelineLayout({bindGroupLayouts: [this.layout]}),
      vertex: {module, entryPoint: 'vs'},
      fragment: {module, entryPoint: 'fs', targets: [{format}]},
      primitive: {topology: 'triangle-list'},
    });
  }

  draw(plan: FieldPlan, fields: ResolvedField[], clip: boolean, seed: number) {
    if (this.disposed) return;
    if (plan.key !== this.key) {
      this.failure = '';
      const code = fieldShader(plan.functions, plan.glsl);
      const module = this.device.createShaderModule({code});
      this.pipeline = this.target(module, 'rgba8unorm');
      this.canvasPipeline = this.target(module, this.format);
      this.material = {uuid: `field-${++serial}`, dispose() {}};
      this.key = plan.key;
      const key = plan.key;
      void module.getCompilationInfo().then(info => {
        if (this.key !== key) return;
        const errors = info.messages.filter(message => message.type === 'error');
        if (errors.length) this.failure = errors.map(message => message.message).join('\n');
      });
    }
    if (this.failure) throw Error(this.failure);
    this.floats.fill(0);
    this.floats[0] = clip ? 1 : 0;
    this.floats[1] = seed % 1048576;
    this.ints[2] = fields.length;
    plan.amounts.forEach((amount, index) => { this.floats[AMOUNTS_AT + index] = amount; });
    fields.forEach((field, index) => {
      const phase = PHASES_AT + index * 4, body = FIELDS_AT + index * 4, wave = WAVES_AT + index * 4, mark = MARKS_AT + index * 4;
      this.floats[phase] = field.phase;
      this.floats[phase + 1] = field.modPhase;
      this.floats[body] = field.frequency;
      this.floats[body + 1] = field.modFrequency;
      this.floats[body + 2] = field.index;
      this.floats[body + 3] = field.volume;
      this.floats[wave] = field.wave === 'n' ? 1 : 0;
      this.floats[wave + 1] = field.modulator === 'n' ? 1 : 0;
      this.floats[wave + 2] = field.shape === 'point' ? 1 : field.shape === 'bar' ? 2 : 0;
      this.floats[wave + 3] = field.transforms?.length ?? 0;
      if (field.shape && field.size && field.position) {
        this.floats[mark] = field.size[0];
        this.floats[mark + 1] = field.size[1];
        this.floats[mark + 2] = field.position[0];
        this.floats[mark + 3] = field.position[1];
      }
      field.transforms?.forEach((transform, k) => {
        const at = TRANSFORMS_AT + (index * 8 + k) * 4;
        this.floats[at] = transform.kind === 'R' ? 1 : transform.kind === 'M' ? 2 : 3;
        this.floats[at + 1] = transform.value;
        this.floats[at + 2] = transform.strength;
      });
    });
    this.device.queue.writeBuffer(this.buffer, 0, this.pack);
    const group = this.device.createBindGroup({layout: this.layout, entries: [{binding: 0, resource: {buffer: this.buffer}}]});
    const encoder = this.device.createCommandEncoder();
    const paint = (view: GPUTextureView, pipeline: GPURenderPipeline) => {
      const pass = encoder.beginRenderPass({colorAttachments: [{view, loadOp: 'clear', storeOp: 'store', clearValue: {r: 0, g: 0, b: 0, a: 0}}]});
      pass.setPipeline(pipeline);
      pass.setBindGroup(0, group);
      pass.draw(3);
      pass.end();
    };
    // The same values land in the sampleable texture and on the canvas. A second sample would shift texels.
    paint(this.texture.createView(), this.pipeline!);
    paint(this.context.getCurrentTexture().createView(), this.canvasPipeline!);
    this.device.queue.submit([encoder.finish()]);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.texture.destroy();
    this.buffer.destroy();
  }
}
