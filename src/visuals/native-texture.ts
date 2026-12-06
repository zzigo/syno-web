// SPDX-License-Identifier: 0BSD
import * as THREE from 'three';
import {visualFields,type VisualEvent} from './native';
/** Reusable source texture: no listener, spectator camera or wall clock dependencies. */
export class NativeVisualTexture {
 readonly canvas:HTMLCanvasElement;
 private renderer:THREE.WebGLRenderer;
 private scene=new THREE.Scene();
 private camera=new THREE.Camera();
 private geometry=new THREE.PlaneGeometry(2,2);
 private material:THREE.ShaderMaterial;
 constructor(size=1024){
  this.renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});this.renderer.setSize(size,size);this.renderer.setPixelRatio(1);this.canvas=this.renderer.domElement;
  this.material=new THREE.ShaderMaterial({uniforms:{fields:{value:Array.from({length:16},()=>new THREE.Vector4())},waves:{value:Array.from({length:16},()=>new THREE.Vector4())},marks:{value:Array.from({length:16},()=>new THREE.Vector4())},transforms:{value:Array.from({length:128},()=>new THREE.Vector4())},count:{value:0},seed:{value:0}},vertexShader:`varying vec2 uvField;void main(){uvField=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`
   precision highp float;
   varying vec2 uvField;uniform vec4 fields[16];uniform vec4 waves[16];uniform vec4 marks[16];uniform vec4 transforms[128];uniform int count;uniform float seed;
   float hash(float x){return fract(sin(x*127.1+seed*19.19)*43758.5453);}
   float noise(float q){float x=floor(q);return mix(hash(x),hash(x+1.),smoothstep(0.,1.,fract(q)))*2.-1.;}
   float wave(float q,float kind){return kind<.5?sin(q):noise(q);}
   void main(){
    vec2 p=uvField*2.-1.;float r=length(p);if(r>1.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
    float light=0.;
    for(int j=0;j<16;j++){
     if(j>=count)break;vec4 f=fields[j];vec2 at=p;
     for(int k=0;k<8;k++){
      if(float(k)>=waves[j].w)break;vec4 op=transforms[j*8+k];
      if(op.x<1.5){float a=-op.y*.01745329252,c=cos(a),s=sin(a);at=vec2(c*at.x-s*at.y,s*at.x+c*at.y);}
      else if(op.x<2.5){float a=op.y*.01745329252;vec2 n=vec2(-sin(a),cos(a));at-=2.*min(0.,dot(at,n))*n*op.z;}
      else if(op.y>1.){float sector=6.28318530718/op.y,angle=length(at)>.000001?mod(atan(at.y,at.x)+sector*.5,sector)-sector*.5:0.;at=mix(at,length(at)*vec2(cos(angle),sin(angle)),op.z);}
     }
     if(waves[j].z>.5){
      vec4 mark=marks[j];vec2 d=at-mark.zw;float distance=waves[j].z<1.5?length(d)/mark.x:max(abs(d.x)/(mark.x*.5),abs(d.y)/(mark.y*.5));
      float edge=max(fwidth(distance),.00001);light+=(1.-smoothstep(1.-edge,1.+edge,distance))*f.w;
     }else{
      float rr=length(at),theta=rr*1.57079632679;vec3 ray=vec3(rr>.00001?at.x*sin(theta)/rr:0.,cos(theta),rr>.00001?at.y*sin(theta)/rr:0.);
      float q=asin(clamp(ray.x,-1.,1.))/3.14159265359+.5;
      float phase=6.28318530718*f.x*q+f.z*wave(6.28318530718*f.y*q,waves[j].y);
      float signal=wave(phase,waves[j].x);float aa=1.-smoothstep(1.,3.14159265,abs(dFdx(phase))+abs(dFdy(phase)));
      light+=(.5+.5*signal*aa)*f.w;
     }
    }
    gl_FragColor=vec4(vec3(clamp(light,0.,1.)),1.);
   }`});
  this.scene.add(new THREE.Mesh(this.geometry,this.material));
 }
 render(events:VisualEvent[],time:number,seed:number){
  const fields=visualFields(events,time);if(fields.length>16)throw Error('At most 16 simultaneous visual fields.');
  const u=this.material.uniforms;u.count.value=fields.length;u.seed.value=seed%1048576;
  fields.forEach((f,i)=>{u.fields.value[i].set(f.frequency,f.modFrequency,f.index,f.volume);u.waves.value[i].set(f.wave==='n'?1:0,f.modulator==='n'?1:0,f.shape==='point'?1:f.shape==='bar'?2:0,f.transforms?.length??0);if(f.shape)u.marks.value[i].set(...f.size!,...f.position!);f.transforms?.forEach((t,k)=>u.transforms.value[i*8+k].set(t.kind==='R'?1:t.kind==='M'?2:3,t.value,t.strength,0));});
  this.renderer.render(this.scene,this.camera);return this.canvas;
 }
 dispose(){this.geometry.dispose();this.material.dispose();this.renderer.dispose();this.renderer.forceContextLoss();}
}
/** Equidistant domemaster UVs, front at the lower rim, zenith at the centre. */
export function domeSurface(radius=5){
 const geometry=new THREE.SphereGeometry(radius,96,48,0,Math.PI*2,0,Math.PI/2),position=geometry.getAttribute('position'),uv=geometry.getAttribute('uv');
 for(let i=0;i<position.count;i++){const x=position.getX(i)/radius,y=position.getY(i)/radius,z=position.getZ(i)/radius,r=2*Math.acos(Math.min(1,Math.max(-1,y)))/Math.PI,h=Math.hypot(x,z);uv.setXY(i,.5+(h?r*x/h:0)*.5,.5+(h?r*z/h:0)*.5);}
 return geometry;
}
