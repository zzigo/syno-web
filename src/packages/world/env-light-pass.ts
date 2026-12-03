// SPDX-License-Identifier: 0BSD
// Cheap screen-space light for env[]: god rays after Mitchell, "Volumetric Light Scattering as a
// Post-Process" (GPU Gems 3, ch. 13, 2007), a halo around the sun or moon, and fog.
// 1. occlusion: at quarter resolution, a bright sun disc with the whole scene drawn black over it
//    (the wireframe itself casts the shafts);
// 2. radial blur of that image toward the sun's screen position (40 taps), plus an analytic halo,
//    composited over the frame as premultiplied light. Cost: one quarter-size redraw and one pass.
import * as THREE from 'three';
import type {EnvLight} from './env-presets';
import {sunDirection} from './env-presets';

const quadVertex=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const discFragment=`varying vec2 vUv;uniform vec2 sun;uniform float aspect;uniform float radius;
void main(){vec2 d=(vUv-sun)*vec2(aspect,1.);float r=length(d);gl_FragColor=vec4(vec3(smoothstep(radius,radius*.55,r)),1.);}`;
const raysFragment=`varying vec2 vUv;uniform sampler2D occlusion;uniform vec2 sun;uniform float aspect;uniform vec3 color;uniform float rays;uniform float halo;uniform float visible;
void main(){
 vec2 delta=(vUv-sun)*(.92/40.);vec2 uv=vUv;float illumination=1.,sum=0.;
 for(int i=0;i<40;i++){uv-=delta;sum+=texture2D(occlusion,uv).r*illumination*.055;illumination*=.965;}
 float d=length((vUv-sun)*vec2(aspect,1.));
 float glow=halo*(.55*exp(-d*9.)+.18*exp(-d*2.5));
 vec3 light=color*(sum*rays*visible+glow);
 float a=clamp(max(light.r,max(light.g,light.b)),0.,1.);
 gl_FragColor=vec4(min(light,vec3(1.)),a);
}`;

export class EnvLightPass {
 private target=new THREE.WebGLRenderTarget(1,1,{depthBuffer:false});
 private camera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
 private disc=new THREE.ShaderMaterial({vertexShader:quadVertex,fragmentShader:discFragment,uniforms:{sun:{value:new THREE.Vector2()},aspect:{value:1},radius:{value:.06}},depthTest:false,depthWrite:false});
 private raysMaterial=new THREE.ShaderMaterial({vertexShader:quadVertex,fragmentShader:raysFragment,transparent:true,depthTest:false,depthWrite:false,
  blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor,
  uniforms:{occlusion:{value:this.target.texture},sun:{value:new THREE.Vector2()},aspect:{value:1},color:{value:new THREE.Color()},rays:{value:0},halo:{value:0},visible:{value:1}}});
 private quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.disc);
 private quadScene=new THREE.Scene();
 private black=new THREE.MeshBasicMaterial({color:0,depthTest:false,depthWrite:false,fog:false});
 private fog=new THREE.FogExp2(0x000000,0);
 constructor(){this.quad.frustumCulled=false;this.quadScene.add(this.quad);}
 /** Fog toward the sky colour; call before the main render. */
 prepare(scene:THREE.Scene,light?:EnvLight){
  if(!light||light.fog<=0){scene.fog=null;return;}
  this.fog.color.setRGB(light.sky[0]/255,light.sky[1]/255,light.sky[2]/255,THREE.SRGBColorSpace);this.fog.density=light.fog;scene.fog=this.fog;
 }
 /** Rays and halo over the rendered frame; hidden objects (figure halos) skip the occlusion pass. */
 render(renderer:THREE.WebGLRenderer,scene:THREE.Scene,camera:THREE.PerspectiveCamera,light:EnvLight|undefined,hidden:THREE.Object3D[]){
  if(!light||light.sun.rays<=0&&light.sun.halo<=0)return;
  const [x,y,z]=sunDirection(light.sun),far=new THREE.Vector3(x,y,z).multiplyScalar(1000).add(camera.position).project(camera);
  if(far.z>1||far.z<-1)return; // behind the camera
  const sun=new THREE.Vector2(far.x*.5+.5,far.y*.5+.5),margin=.6;
  // Fade out as the sun leaves the frame, so shafts never pop.
  const visible=Math.max(0,1-Math.max(0,Math.max(Math.abs(far.x),Math.abs(far.y))-1)/margin);if(visible<=0)return;
  const size=renderer.getDrawingBufferSize(new THREE.Vector2()),w=Math.max(1,Math.round(size.x/4)),h=Math.max(1,Math.round(size.y/4)),aspect=size.x/Math.max(1,size.y);
  if(this.target.width!==w||this.target.height!==h)this.target.setSize(w,h);
  const previous={target:renderer.getRenderTarget(),autoClear:renderer.autoClear,override:scene.overrideMaterial,fog:scene.fog,clear:renderer.getClearColor(new THREE.Color()),alpha:renderer.getClearAlpha()};
  renderer.setRenderTarget(this.target);renderer.setClearColor(0x000000,1);renderer.clear();renderer.autoClear=false;
  this.disc.uniforms.sun.value.copy(sun);this.disc.uniforms.aspect.value=aspect;this.quad.material=this.disc;renderer.render(this.quadScene,this.camera);
  for(const object of hidden)object.visible=false;
  scene.overrideMaterial=this.black;scene.fog=null;renderer.render(scene,camera);
  scene.overrideMaterial=previous.override;scene.fog=previous.fog;for(const object of hidden)object.visible=true;
  renderer.setRenderTarget(previous.target);
  const u=this.raysMaterial.uniforms;u.sun.value.copy(sun);u.aspect.value=aspect;u.color.value.setRGB(light.sun.color[0]/255,light.sun.color[1]/255,light.sun.color[2]/255,THREE.SRGBColorSpace);
  u.rays.value=light.sun.rays;u.halo.value=light.sun.halo*visible;u.visible.value=visible;
  this.quad.material=this.raysMaterial;renderer.render(this.quadScene,this.camera);
  renderer.autoClear=previous.autoClear;renderer.setClearColor(previous.clear,previous.alpha);
 }
 dispose(){this.target.dispose();this.disc.dispose();this.raysMaterial.dispose();this.quad.geometry.dispose();this.black.dispose();}
}

/** Soft radial halo texture for figures (lanterns at night). */
export function haloTexture(document:Document){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d')!;
 const gradient=ctx.createRadialGradient(64,64,0,64,64,64);gradient.addColorStop(0,'rgba(255,236,200,.55)');gradient.addColorStop(.35,'rgba(255,214,160,.18)');gradient.addColorStop(1,'rgba(255,200,140,0)');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;return texture;
}
