// SPDX-License-Identifier: 0BSD
import * as THREE from 'three';
import {domeSurface} from './native-texture';
import {TEXTURE_PREVIEW} from './texture-budget';

const SHADER = `
struct Camera { mvp: mat4x4f }
@group(0) @binding(0) var<uniform> camera: Camera;
@group(0) @binding(1) var picture: texture_2d<f32>;
@group(0) @binding(2) var pictureSampler: sampler;
struct In { @location(0) position: vec3f, @location(1) uv: vec2f }
struct Out { @builtin(position) clip: vec4f, @location(0) uv: vec2f }
@vertex fn vs(in: In) -> Out {
  var out: Out;
  out.clip = camera.mvp * vec4f(in.position, 1.);
  out.uv = in.uv;
  return out;
}
@fragment fn fs(in: Out) -> @location(0) vec4f {
  // Dome UVs keep Three's bottom-left origin. This texture's first row is the top of the picture.
  return textureSample(picture, pictureSampler, vec2f(in.uv.x, 1. - in.uv.y));
}`;

/** Inward view of a domemaster texture. The picture stays a GPUTexture; this pass only samples it. */
export class WebGpuSpectator {
  private context: GPUCanvasContext;
  private format: GPUTextureFormat;
  private pipeline: GPURenderPipeline;
  private sampler: GPUSampler;
  private cameraBuffer: GPUBuffer;
  private positions: GPUBuffer;
  private uvs: GPUBuffer;
  private indices: GPUBuffer;
  private indexCount: number;
  private upload?: GPUTexture;
  private configured = false;
  private camera = new THREE.PerspectiveCamera(100, 1, .01, 100);
  private mvp = new THREE.Matrix4();
  private disposed = false;

  constructor(private canvas: HTMLCanvasElement, private device: GPUDevice) {
    const context = canvas.getContext('webgpu');
    if (!context) throw Error('WebGPU spectator canvas is unavailable.');
    this.context = context;
    this.format = navigator.gpu.getPreferredCanvasFormat();
    const geometry = domeSurface();
    const position = geometry.getAttribute('position'), uv = geometry.getAttribute('uv'), index = geometry.getIndex();
    if (!index) throw Error('Dome surface has no indices.');
    const xyz = new Float32Array(position.count * 3), st = new Float32Array(uv.count * 2), ids = new Uint32Array(index.count);
    for (let i = 0; i < position.count; i++) { xyz[i * 3] = position.getX(i); xyz[i * 3 + 1] = position.getY(i); xyz[i * 3 + 2] = position.getZ(i); st[i * 2] = uv.getX(i); st[i * 2 + 1] = uv.getY(i); }
    for (let i = 0; i < index.count; i++) ids[i] = index.getX(i);
    this.indexCount = index.count;
    geometry.dispose();
    const buffer = (data: ArrayBufferView, usage: GPUBufferUsageFlags) => {
      const gpu = device.createBuffer({size: data.byteLength, usage: usage | GPUBufferUsage.COPY_DST});
      // Copy into a fresh ArrayBuffer so the source is not a SharedArrayBuffer view.
      const copy = new Uint8Array(data.byteLength); copy.set(new Uint8Array(data.buffer, data.byteOffset, data.byteLength));
      device.queue.writeBuffer(gpu, 0, copy);
      return gpu;
    };
    this.positions = buffer(xyz, GPUBufferUsage.VERTEX);
    this.uvs = buffer(st, GPUBufferUsage.VERTEX);
    this.indices = buffer(ids, GPUBufferUsage.INDEX);
    this.cameraBuffer = device.createBuffer({size: 64, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST});
    this.sampler = device.createSampler({magFilter: 'linear', minFilter: 'linear'});
    const module = device.createShaderModule({code: SHADER});
    this.pipeline = device.createRenderPipeline({
      layout: 'auto',
      vertex: {module, entryPoint: 'vs', buffers: [
        {arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: 'float32x3'}]},
        {arrayStride: 8, attributes: [{shaderLocation: 1, offset: 0, format: 'float32x2'}]},
      ]},
      fragment: {module, entryPoint: 'fs', targets: [{format: this.format}]},
      primitive: {topology: 'triangle-list', cullMode: 'front'},
    });
  }

  /** Composite pictures (Hydra, a WORLD dome) still arrive as a canvas. Native fields do not. */
  fromCanvas(source: HTMLCanvasElement): GPUTexture {
    const width = source.width || 1, height = source.height || 1;
    if (!this.upload || this.upload.width !== width || this.upload.height !== height) {
      this.upload?.destroy();
      this.upload = this.device.createTexture({size: [width, height], format: 'rgba8unorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT});
    }
    this.device.queue.copyExternalImageToTexture({source}, {texture: this.upload}, [width, height]);
    return this.upload;
  }

  draw(texture: GPUTexture, viewWidth: number, viewHeight: number, pose: {seat: number | 'zenith'; yaw: number; pitch: number}) {
    if (this.disposed || !viewWidth || !viewHeight) return;
    const ratio = Math.min(2, this.canvas.ownerDocument.defaultView?.devicePixelRatio ?? 1);
    let width = Math.max(1, Math.floor(viewWidth * ratio)), height = Math.max(1, Math.floor(viewHeight * ratio));
    const long = Math.max(width, height);
    if (long > TEXTURE_PREVIEW) { const scale = TEXTURE_PREVIEW / long; width = Math.max(1, Math.floor(width * scale)); height = Math.max(1, Math.floor(height * scale)); }
    if (!this.configured || this.canvas.width !== width || this.canvas.height !== height) {
      this.configured = true; this.canvas.width = width; this.canvas.height = height;
      this.context.configure({device: this.device, format: this.format, alphaMode: 'premultiplied'});
    }
    const seat = pose.seat === 'zenith' ? 0 : pose.seat;
    this.camera.aspect = width / height;
    this.camera.position.set(seat * 1.2, .3, 0);
    this.camera.lookAt(this.camera.position.x + Math.sin(pose.yaw) * Math.cos(pose.pitch), this.camera.position.y + Math.sin(pose.pitch), this.camera.position.z - Math.cos(pose.yaw) * Math.cos(pose.pitch));
    this.camera.updateMatrixWorld(true);
    this.camera.updateProjectionMatrix();
    this.mvp.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
    this.device.queue.writeBuffer(this.cameraBuffer, 0, new Float32Array(this.mvp.elements));
    const encoder = this.device.createCommandEncoder();
    const pass = encoder.beginRenderPass({colorAttachments: [{view: this.context.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store', clearValue: {r: 0, g: 0, b: 0, a: 1}}]});
    pass.setPipeline(this.pipeline);
    pass.setBindGroup(0, this.device.createBindGroup({layout: this.pipeline.getBindGroupLayout(0), entries: [
      {binding: 0, resource: {buffer: this.cameraBuffer}},
      {binding: 1, resource: texture.createView()},
      {binding: 2, resource: this.sampler},
    ]}));
    pass.setVertexBuffer(0, this.positions);
    pass.setVertexBuffer(1, this.uvs);
    pass.setIndexBuffer(this.indices, 'uint32');
    pass.drawIndexed(this.indexCount);
    pass.end();
    this.device.queue.submit([encoder.finish()]);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.upload?.destroy();
    this.positions.destroy();
    this.uvs.destroy();
    this.indices.destroy();
    this.cameraBuffer.destroy();
  }
}
