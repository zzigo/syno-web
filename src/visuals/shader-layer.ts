// SPDX-License-Identifier: 0BSD
/** A basic Shadertoy-style GLSL layer. One fullscreen pass, iChannel0 is the
 *  previous frame (feedback). It is deliberately a single layer, not a material graph. */
export interface ShaderValues {t:number;b:number;c:number;u:number;o:number;g:number;v:number}

const VERTEX = `#version 300 es
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}`;

function wrapper(source:string){
  const normalized=source.replace(/^\s*#version[^\n]*\n/m,'').replace(/\biGlobalTime\b/g,'iTime').replace(/\btexture2D\b/g,'texture');
  const translated=normalized.replace(/\$([tbcougv])\b/g,'u_$1');
  return `#version 300 es
precision highp float;
uniform vec2 iResolution;
uniform float iTime;\nuniform int iFrame;\nuniform vec4 iMouse;\nuniform vec3 iChannelResolution;
uniform float u_t,u_b,u_c,u_u,u_o,u_g,u_v;
uniform sampler2D iChannel0;
out vec4 fragColor;
${translated}
void main(){vec4 c=vec4(0.0);mainImage(c,gl_FragCoord.xy);fragColor=c;}`;
}

export class ShaderLayer {
  readonly canvas:HTMLCanvasElement;
  private gl:WebGL2RenderingContext;
  private program?:WebGLProgram;
  private vao:WebGLVertexArrayObject;
  private textures:WebGLTexture[]=[];
  private framebuffers:WebGLFramebuffer[]=[];
  private current=0;
  private source='';private frame=0;
  constructor(private size:number){
    this.canvas=document.createElement('canvas');this.canvas.width=this.canvas.height=size;
    const gl=this.canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});if(!gl)throw Error('Shader[] needs WebGL2 in this browser.');
    this.gl=gl;this.vao=gl.createVertexArray()!;
    for(let i=0;i<2;i++){
      const texture=gl.createTexture()!;gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      const framebuffer=gl.createFramebuffer()!;gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
      this.textures.push(texture);this.framebuffers.push(framebuffer);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }
  compile(source:string){
    if(source===this.source)return;
    const gl=this.gl,vertex=this.shader(gl.VERTEX_SHADER,VERTEX),fragment=this.shader(gl.FRAGMENT_SHADER,wrapper(source));
    const program=gl.createProgram()!;gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);gl.deleteShader(vertex);gl.deleteShader(fragment);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('shader[] link: '+gl.getProgramInfoLog(program));
    this.program=program;this.source=source;
  }
  private shader(type:number,source:string){const gl=this.gl,shader=gl.createShader(type)!;gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){const log=gl.getShaderInfoLog(shader);gl.deleteShader(shader);throw Error('shader[] compile: '+log);}return shader;}
  render(time:number,values:ShaderValues){
    const gl=this.gl,program=this.program;if(!program)return;
    const next=this.current^1;
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.framebuffers[next]);gl.viewport(0,0,this.size,this.size);
    gl.useProgram(program);gl.bindVertexArray(this.vao);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.textures[this.current]);
    gl.uniform1i(gl.getUniformLocation(program,'iChannel0'),0);
    gl.uniform2f(gl.getUniformLocation(program,'iResolution'),this.size,this.size);
    gl.uniform1f(gl.getUniformLocation(program,'iTime'),time);gl.uniform1i(gl.getUniformLocation(program,'iFrame'),this.frame++);gl.uniform4f(gl.getUniformLocation(program,'iMouse'),0,0,0,0);gl.uniform3fv(gl.getUniformLocation(program,'iChannelResolution'),new Float32Array([this.size,this.size,1,0,0,0,0,0,0,0,0,0]));gl.uniform1f(gl.getUniformLocation(program,'iTimeDelta'),1/60);gl.uniform1f(gl.getUniformLocation(program,'iSampleRate'),48000);gl.uniform4f(gl.getUniformLocation(program,'iDate'),0,0,0,0);
    for(const key of ['t','b','c','u','o','g','v'] as const)gl.uniform1f(gl.getUniformLocation(program,'u_'+key),values[key]);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,this.framebuffers[next]);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null);
    gl.blitFramebuffer(0,0,this.size,this.size,0,0,this.size,this.size,gl.COLOR_BUFFER_BIT,gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    this.current=next;
  }
  dispose(){const gl=this.gl;for(const texture of this.textures)gl.deleteTexture(texture);for(const framebuffer of this.framebuffers)gl.deleteFramebuffer(framebuffer);if(this.program)gl.deleteProgram(this.program);gl.deleteVertexArray(this.vao);}
}
