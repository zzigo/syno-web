// SPDX-License-Identifier: 0BSD
import * as THREE from 'three';
import type {Prop,World} from './model';
import {worldPoint} from './geometry';
import {rampValueAt} from '../../core/curves';
import {tunnelData} from './tunnel';
import {WebGpuQuilt, type QuiltDraw} from '../../visuals/webgpu-quilt';
import {TEXTURE_PREVIEW} from '../../visuals/texture-budget';
/** Surface resources live in WORLD's existing scene. texture[q] is a GPUTexture; the canvas is the copy this WebGL scene can sample. */
export class WorldSurfaces {
 private entries:{prop:Prop;mesh:THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial|THREE.MeshStandardMaterial>;texture?:THREE.CanvasTexture;path?:THREE.CatmullRomCurve3}[]=[];
 private quilt?:WebGpuQuilt;
 private environment?:THREE.CanvasTexture;private environmentTarget?:ReturnType<THREE.PMREMGenerator['fromEquirectangular']>;private pmrem?:THREE.PMREMGenerator;
 private empty=document.createElement('canvas');private envCanvas=document.createElement('canvas');
 constructor(){this.empty.width=this.empty.height=2;this.envCanvas.width=512;this.envCanvas.height=256;}
 add(world:World,prop:Prop,scene:THREE.Group){
  let geometry:THREE.BufferGeometry,path:THREE.CatmullRomCurve3|undefined;
  if(prop.tunnel){const data=tunnelData(prop.size,prop.tunnel);geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(data.positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(data.uv,2));geometry.setIndex(data.indices);geometry.computeVertexNormals();path=new THREE.CatmullRomCurve3(data.centres.map(p=>new THREE.Vector3(...p)));}
  else if(prop.helix){const h=prop.helix;class Helix extends THREE.Curve<THREE.Vector3>{constructor(){super();}getPoint(t:number,target=new THREE.Vector3()){const a=t*h.turns*Math.PI*2;return target.set(prop.size*Math.cos(a),h.height*t,prop.size*Math.sin(a));}}geometry=new THREE.TubeGeometry(new Helix(),Math.max(64,Math.ceil(h.turns*64)),h.width/2,12,false);}
  else geometry=prop.kind==='sphere'?new THREE.SphereGeometry(prop.size/2,48,32):new THREE.BoxGeometry(prop.size,prop.size,prop.size);
  const color=prop.tint?new THREE.Color(...prop.tint):new THREE.Color(1,1,1),standard=!!world.environment||!!prop.metallic||!!prop.roughness;
  const material=standard?new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,metalness:prop.metallic?.start??0,roughness:prop.roughness?.start??.3,envMapIntensity:world.environment?.intensity??1,toneMapped:false}):new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,toneMapped:false});
  let texture:THREE.CanvasTexture|undefined;if(prop.texture){texture=new THREE.CanvasTexture(this.empty);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.repeat.set(...prop.texture.repeat);material.map=texture;}
  const mesh=new THREE.Mesh(geometry,material);mesh.position.set(...worldPoint(world,prop.room,prop.position));mesh.userData.ownedGeometry=true;scene.add(mesh);this.entries.push({prop,mesh,texture,path});
 }
 update(world:World,time:number,sources:{v?:HTMLCanvasElement;h?:HTMLCanvasElement},renderer:THREE.WebGLRenderer,scene:THREE.Scene,pictureSize=TEXTURE_PREVIEW,quilt?:QuiltDraw){
  for(const e of this.entries){
   e.mesh.rotation.y=(e.prop.spin?rampValueAt(e.prop.spin,time):0)*Math.PI/180;
   if(e.texture&&e.prop.texture){
    const source=e.prop.texture.source==='q'?(this.quilt??=new WebGpuQuilt(),this.quilt.render(pictureSize,time,0,quilt?.program,quilt?.signals),this.quilt.canvas):sources[e.prop.texture.source]??this.empty;
    e.texture.image=source;e.texture.offset.set(...e.prop.texture.offset.map(r=>rampValueAt(r,time)) as [number,number]);e.texture.needsUpdate=true;}
   if(e.mesh.material instanceof THREE.MeshStandardMaterial){e.mesh.material.metalness=e.prop.metallic?rampValueAt(e.prop.metallic,time):0;e.mesh.material.roughness=e.prop.roughness?rampValueAt(e.prop.roughness,time):.3;}
  }
  if(world.environment){
   const ctx=this.envCanvas.getContext('2d')!;ctx.fillStyle='#000';ctx.fillRect(0,0,512,256);const source=sources[world.environment.source];if(source)ctx.drawImage(source,0,0,512,256);
   if(!this.environment){this.environment=new THREE.CanvasTexture(this.envCanvas);this.environment.colorSpace=THREE.SRGBColorSpace;this.environment.mapping=THREE.EquirectangularReflectionMapping;}
   this.environment.needsUpdate=true;this.pmrem??=new THREE.PMREMGenerator(renderer);this.environmentTarget=this.pmrem.fromEquirectangular(this.environment,this.environmentTarget);scene.environment=this.environmentTarget.texture;
  }else scene.environment=null;
 }
 /** Camera forward is dome +Y; orient by the interpolated path tangent, never by the path object's origin. */
 camera(world:World,time:number){
  const spec=world.dome!,position=new THREE.Vector3(...worldPoint(world,spec.room,spec.position)),rotation=new THREE.Quaternion();
  if(spec.follow){const e=this.entries.find(e=>e.prop.name===spec.follow!.target);if(!e?.path)throw Error('Dome follow target is not ready.');const u=rampValueAt(spec.follow.progress,time),point=e.path.getPoint(u).applyQuaternion(e.mesh.quaternion),tangent=e.path.getTangent(u).applyQuaternion(e.mesh.quaternion).normalize();position.add(e.mesh.position).add(point);rotation.setFromUnitVectors(new THREE.Vector3(0,1,0),tangent);}
  return {position,rotation};
 }
 clear(){this.entries=[];}
 dispose(){this.quilt?.dispose();this.environmentTarget?.dispose();this.environment?.dispose();this.pmrem?.dispose();this.entries=[];}
}
