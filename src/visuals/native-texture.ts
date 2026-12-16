// SPDX-License-Identifier: 0BSD
import * as THREE from 'three';
import {warpPlan} from './native-warp';
import {compositionPlan} from './native-composition';
import {visualFields,visualProcessPaths,type VisualEvent} from './native';
import {obtainDevice} from './webgpu-device';
import {WebGpuField} from './webgpu-field';
/** Reusable source texture: no listener, spectator camera or wall clock dependencies.
 *  `webgl` is the synchronous path the pixel checks call immediately.
 *  `gpu` waits for `ready`, then the field is a GPUTexture. */
export class NativeVisualTexture {
 readonly canvas:HTMLCanvasElement;
 readonly ready:Promise<void>;
 material:{uuid:string;dispose:()=>void;uniforms?:THREE.ShaderMaterial['uniforms']};
 private renderer?:THREE.WebGLRenderer;
 private scene=new THREE.Scene();
 private camera=new THREE.Camera();
 private geometry=new THREE.PlaneGeometry(2,2);
 private mesh?:THREE.Mesh<THREE.PlaneGeometry,THREE.ShaderMaterial>;
 private gpuField?:WebGpuField;
 private compositionKey='';
 private disposed=false;
 private size:number;
 constructor(size=1024,backend:'webgl'|'gpu'='webgl'){
  this.size=size;this.canvas=document.createElement('canvas');this.canvas.width=this.canvas.height=size;
  this.material={uuid:'field-webgl',dispose(){}};
  this.ready=backend==='gpu'?this.initGpu():Promise.resolve();
  if(backend!=='gpu')this.initWebGL();
 }
 get device(){return this.gpuField?.device;}
 get gpuTexture(){return this.gpuField?.texture;}
 private initWebGL(){
  this.renderer=new THREE.WebGLRenderer({canvas:this.canvas,antialias:false,preserveDrawingBuffer:true,alpha:true,premultipliedAlpha:true});this.renderer.setSize(this.size,this.size);this.renderer.setPixelRatio(1);
  const material=new THREE.ShaderMaterial({uniforms:{clipDisc:{value:1},amounts:{value:Array.from({length:32},()=>new THREE.Vector4())},phases:{value:Array.from({length:16},()=>new THREE.Vector2())},fields:{value:Array.from({length:16},()=>new THREE.Vector4())},waves:{value:Array.from({length:16},()=>new THREE.Vector4())},marks:{value:Array.from({length:16},()=>new THREE.Vector4())},transforms:{value:Array.from({length:128},()=>new THREE.Vector4())},count:{value:0},seed:{value:0}},vertexShader:`varying vec2 uvField;void main(){uvField=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:nativeShader('vec2 result=vec2(0.);')});
  this.material=material;this.mesh=new THREE.Mesh(this.geometry,material);this.scene.add(this.mesh);
 }
 private async initGpu(){
  const device=await obtainDevice();if(this.disposed)return;
  if(!device){this.initWebGL();return;}
  try{this.gpuField=new WebGpuField(device,this.canvas,this.size);this.material=this.gpuField.material;}
  catch{if(!this.disposed)this.initWebGL();}
 }
 render(events:VisualEvent[],time:number,seed:number,clip=true){
  let fields=visualFields(events,time),paths=visualProcessPaths(events,time);if(fields.length>16)throw Error('At most 16 simultaneous visual fields.');
  // Zero warps discard their driver branch and use the unchanged legacy image program.
  const selected=fields.map((field,index)=>({field,path:paths[index]})).filter(({field})=>!field.compositions?.some(c=>c.kind==='W'&&c.amount===0&&c.branch===1));
  fields=selected.map(({field})=>({...field,compositions:field.compositions?.filter(c=>c.kind!=='W'||c.amount!==0)}));
  paths=selected.map(({path})=>path.filter(c=>c.type!=='composition'||c.kind!=='W'||c.amount!==0));
  const plan=fields.some(f=>f.compositions?.some(c=>c.kind==='W'))?warpPlan(paths):compositionPlan(fields);
  const functions='functions'in plan?plan.functions:'';
  if(this.gpuField){this.gpuField.draw({key:plan.key,glsl:plan.glsl,functions,amounts:plan.amounts},fields,clip,seed);this.material=this.gpuField.material;return this.canvas;}
  if(!this.renderer||!this.mesh||!this.material.uniforms)throw Error('Visual texture is not ready.');
  const shader=this.material as THREE.ShaderMaterial;
  if(plan.key!==this.compositionKey){const previous=shader;const next=new THREE.ShaderMaterial({uniforms:previous.uniforms,vertexShader:previous.vertexShader,fragmentShader:nativeShader(plan.glsl,functions)});this.material=next;this.mesh.material=next;previous.dispose();this.compositionKey=plan.key;}
  const u=(this.material as THREE.ShaderMaterial).uniforms;u.clipDisc.value=clip?1:0;
  for(let i=0;i<plan.amounts.length;i++)u.amounts.value[Math.floor(i/4)].setComponent(i%4,plan.amounts[i]);u.count.value=fields.length;u.seed.value=seed%1048576;
  fields.forEach((f,i)=>{u.phases.value[i].set(f.phase,f.modPhase);u.fields.value[i].set(f.frequency,f.modFrequency,f.index,f.volume);u.waves.value[i].set(f.wave==='n'?1:0,f.modulator==='n'?1:0,f.shape==='point'?1:f.shape==='bar'?2:0,f.transforms?.length??0);if(f.shape)u.marks.value[i].set(...f.size!,...f.position!);f.transforms?.forEach((t,k)=>u.transforms.value[i*8+k].set(t.kind==='R'?1:t.kind==='M'?2:3,t.value,t.strength,0));});
  this.renderer.render(this.scene,this.camera);return this.canvas;
 }
 dispose(){this.disposed=true;this.gpuField?.dispose();this.geometry.dispose();this.material.dispose();this.renderer?.dispose();this.renderer?.forceContextLoss();}
}
const nativeShader=(composition:string,functions='')=>`
   precision highp float;
   varying vec2 uvField;uniform float clipDisc;uniform vec4 amounts[32];uniform vec2 phases[16];uniform vec4 fields[16];uniform vec4 waves[16];uniform vec4 marks[16];uniform vec4 transforms[128];uniform int count;uniform float seed;
   float hash(float x){return fract(sin(x*127.1+seed*19.19)*43758.5453);}
   float noise(float q){float x=floor(q);return mix(hash(x),hash(x+1.),smoothstep(0.,1.,fract(q)))*2.-1.;}
   float wave(float q,float kind){return kind<.5?sin(q):noise(q);}
   vec2 addLayer(vec2 a,vec2 b){return min(vec2(1.),a+b);}
   vec2 overLayer(vec2 a,vec2 b){return b+a*(1.-b.y);}
   vec2 transformAt(vec2 at,vec4 op){
    if(op.x<1.5){float a=-op.y*.01745329252,c=cos(a),s=sin(a);return vec2(c*at.x-s*at.y,s*at.x+c*at.y);}
    if(op.x<2.5){float a=op.y*.01745329252;vec2 n=vec2(-sin(a),cos(a));return at-2.*min(0.,dot(at,n))*n*op.z;}
    if(op.y>1.){float sector=6.28318530718/op.y,angle=length(at)>.000001?mod(atan(at.y,at.x)+sector*.5,sector)-sector*.5:0.;return mix(at,length(at)*vec2(cos(angle),sin(angle)),op.z);}
    return at;
   }
   vec2 sampleField(int j,vec2 at){
    vec4 f=fields[j];
    if(waves[j].z>.5){
     vec4 mark=marks[j];vec2 d=at-mark.zw;float distance=waves[j].z<1.5?length(d)/mark.x:max(abs(d.x)/(mark.x*.5),abs(d.y)/(mark.y*.5));
     float edge=max(fwidth(distance),.00001),coverage=1.-smoothstep(1.-edge,1.+edge,distance);return vec2(coverage*f.w,coverage);
    }
    float rr=length(at),theta=rr*1.57079632679;vec3 ray=vec3(rr>.00001?at.x*sin(theta)/rr:0.,cos(theta),rr>.00001?at.y*sin(theta)/rr:0.);
    float q=asin(clamp(ray.x,-1.,1.))/3.14159265359+.5;
    float spatialPhase=6.28318530718*f.x*q+f.z*wave(6.28318530718*f.y*q+phases[j].y,waves[j].y),phase=spatialPhase+phases[j].x;
    float signal=wave(phase,waves[j].x),aa=1.-smoothstep(1.,3.14159265,abs(dFdx(spatialPhase))+abs(dFdy(spatialPhase)));
    return vec2((.5+.5*signal*aa)*f.w,1.);
   }
   ${functions}
   void main(){
    vec2 p=uvField*2.-1.;float r=length(p);
    ${functions?'':`vec2 layers[16];for(int j=0;j<16;j++){if(j>=count)break;vec2 at=p;for(int k=0;k<8;k++){if(float(k)>=waves[j].w)break;at=transformAt(at,transforms[j*8+k]);}layers[j]=sampleField(j,at);}`}
    ${composition}
    if(clipDisc>.5&&r>1.)result=vec2(0.);
    gl_FragColor=vec4(vec3(result.x),result.y);
   }`;

/** Equidistant domemaster UVs, front at the lower rim, zenith at the centre. */
export function domeSurface(radius=5){
 const geometry=new THREE.SphereGeometry(radius,96,48,0,Math.PI*2,0,Math.PI/2),position=geometry.getAttribute('position'),uv=geometry.getAttribute('uv');
 for(let i=0;i<position.count;i++){const x=position.getX(i)/radius,y=position.getY(i)/radius,z=position.getZ(i)/radius,r=2*Math.acos(Math.min(1,Math.max(-1,y)))/Math.PI,h=Math.hypot(x,z);uv.setXY(i,.5+(h?r*x/h:0)*.5,.5+(h?r*z/h:0)*.5);}
 return geometry;
}
