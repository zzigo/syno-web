// SPDX-License-Identifier: 0BSD
import {emitQuiltShader, type QuiltProgram, type QuiltSignals} from '../core/quilt';
import {obtainDevice, sharedDevice} from './webgpu-device';
import {TEXTURE_EXPORT, TEXTURE_PREVIEW} from './texture-budget';

/** What one draw of texture[q] needs. No program keeps the fixed stripe. */
export interface QuiltDraw {program?: QuiltProgram; signals?: QuiltSignals}

const STRIPE = `
struct Sig { phase: f32, t: f32, b: f32, c: f32, su: f32, o: f32, g: f32, pad: f32 }
@group(0) @binding(0) var<uniform> sig: Sig;
struct Out { @builtin(position) clip: vec4f, @location(0) uv: vec2f }
@vertex fn vs(@builtin(vertex_index) i: u32) -> Out {
  // One triangle covers the attachment. Clip x -1 is the left edge, uv.x 0.
  let x = f32(i32(i & 1u) << 2u) - 1.;
  let y = f32(i32(i >> 1u) << 2u) - 1.;
  var out: Out;
  out.clip = vec4f(x, y, 0., 1.);
  out.uv = vec2f(x, y) * .5 + .5;
  return out;
}
@fragment fn fs(in: Out) -> @location(0) vec4f {
  // phase is this picture's own UV scroll. The continuity study leaves it at 0:
  // texture offset scrolls the stripe, and spin can cancel that scroll.
  // t stays in the uniform so an authored q[] can read the same clock.
  let u = fract(in.uv.x - sig.phase + (sig.t - sig.t));
  let d = min(abs(u - .5), 1. - abs(u - .5));
  let band = 1. - smoothstep(.006, .02, d);
  return vec4f(vec3f(band), 1.);
}`;

/** Mesh U of the bright stripe after a texture offset, before geometry spin. */
export function quiltStripeU(offset: number) {
  return ((.5 - offset) % 1 + 1) % 1;
}

/** Unit-ring XZ of that stripe after a positive Y spin in degrees. -X is the unmoved stripe. */
export function quiltStripeXZ(offset: number, spinDegrees: number): [number, number] {
  const angle = Math.PI * 2 * quiltStripeU(offset);
  const x = Math.cos(angle), z = -Math.sin(angle);
  const s = spinDegrees * Math.PI / 180, c = Math.cos(s), sn = Math.sin(s);
  return [x * c + z * sn, -x * sn + z * c];
}

/**
 * UV-space picture for texture[q]. The GPUTexture is the picture.
 * The 2d canvas is only the copy the current WebGL scene can sample.
 */
export class WebGpuQuilt {
  readonly canvas: HTMLCanvasElement;
  private gpuCanvas = document.createElement('canvas');
  private context?: GPUCanvasContext;
  private device?: GPUDevice;
  private format: GPUTextureFormat = 'bgra8unorm';
  private texture?: GPUTexture;
  private pipeline?: GPURenderPipeline;
  private canvasPipeline?: GPURenderPipeline;
  private uniform?: GPUBuffer;
  private clock = new Float32Array(8);
  private programKey = '';
  private size = 0;
  private disposed = false;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = 2;
    const existing = sharedDevice();
    if (existing) this.build(existing);
    else void obtainDevice().then(device => { if (device && !this.disposed) this.build(device); });
  }

  get gpuTexture() { return this.texture; }

  private build(device: GPUDevice) {
    const context = this.gpuCanvas.getContext('webgpu');
    if (!context) return;
    this.device = device;
    this.context = context;
    this.format = navigator.gpu.getPreferredCanvasFormat();
    this.uniform = device.createBuffer({size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST});
    this.use(STRIPE);
  }

  /** Pipelines change only when the expression changes. The signal uniform stays. */
  private use(code: string) {
    if (!this.device || (code === this.programKey && this.pipeline)) return;
    this.programKey = code;
    const module = this.device.createShaderModule({code});
    const vertex = {module, entryPoint: 'vs'};
    this.pipeline = this.device.createRenderPipeline({layout: 'auto', vertex, fragment: {module, entryPoint: 'fs', targets: [{format: 'rgba8unorm'}]}, primitive: {topology: 'triangle-list'}});
    this.canvasPipeline = this.device.createRenderPipeline({layout: 'auto', vertex, fragment: {module, entryPoint: 'fs', targets: [{format: this.format}]}, primitive: {topology: 'triangle-list'}});
  }

  /** size is the dome master when exporting or previewing, otherwise the working preview. */
  render(size = TEXTURE_PREVIEW, time = 0, phase = 0, program?: QuiltProgram, signals?: QuiltSignals) {
    if (this.disposed || !this.device || !this.uniform || !this.context) return;
    this.use(program ? emitQuiltShader(program.expr) : STRIPE);
    if (!this.pipeline || !this.canvasPipeline) return;
    const edge = Math.max(2, Math.min(TEXTURE_EXPORT, Math.floor(size) || TEXTURE_PREVIEW));
    if (this.size !== edge) {
      this.size = edge;
      this.texture?.destroy();
      this.texture = this.device.createTexture({size: [edge, edge], format: 'rgba8unorm', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_SRC});
      this.gpuCanvas.width = edge; this.gpuCanvas.height = edge;
      this.context.configure({device: this.device, format: this.format, alphaMode: 'opaque'});
      this.canvas.width = edge; this.canvas.height = edge;
    }
    this.clock[0] = phase;
    this.clock[1] = signals?.t ?? time;
    this.clock[2] = signals?.b ?? 0;
    this.clock[3] = signals?.c ?? 0;
    this.clock[4] = signals?.u ?? 0;
    this.clock[5] = signals?.o ?? 0;
    this.clock[6] = signals?.g ?? 0;
    this.clock[7] = 0;
    this.device.queue.writeBuffer(this.uniform, 0, this.clock);
    const draw = (pipeline: GPURenderPipeline, view: GPUTextureView) => {
      const encoder = this.device!.createCommandEncoder();
      const pass = encoder.beginRenderPass({colorAttachments: [{view, loadOp: 'clear', storeOp: 'store', clearValue: {r: 0, g: 0, b: 0, a: 1}}]});
      pass.setPipeline(pipeline);
      pass.setBindGroup(0, this.device!.createBindGroup({layout: pipeline.getBindGroupLayout(0), entries: [{binding: 0, resource: {buffer: this.uniform!}}]}));
      pass.draw(3);
      pass.end();
      this.device!.queue.submit([encoder.finish()]);
    };
    draw(this.pipeline, this.texture!.createView());
    draw(this.canvasPipeline, this.context.getCurrentTexture().createView());
    this.canvas.getContext('2d')!.drawImage(this.gpuCanvas, 0, 0);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.texture?.destroy();
    this.uniform?.destroy();
  }
}
