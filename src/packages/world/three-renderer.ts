// SPDX-License-Identifier: 0BSD
import * as THREE from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import type {GLTF} from 'three/addons/loaders/GLTFLoader.js';
import type {World,Room,Prop} from './model';
import type {Speaker} from '../../core/spatial';
import type {Camera} from './renderer';
import {collectWorldLines} from './renderer';
import {connectedRooms,worldPoint} from './geometry';
import {getLocalAsset,assetRevision} from './asset-store';
import type {LocalAsset} from './asset-format';
import {disposeObject} from './three-resources';
import {simsModel} from './sims';
import {simsFrame} from './sims-motion';
import {resolveMotion,motionSamples,type ResolvedMotion} from './clip-motion';
import {pathPose} from './path-motion';
export class ThreeWorldRenderer {
 readonly renderer:THREE.WebGLRenderer;
 private scene=new THREE.Scene();private camera=new THREE.PerspectiveCamera();private content=new THREE.Group();
 private signature='';private revision=0;private disposed=false;
 private templates=new Map<string,Promise<{gltf:GLTF;record:LocalAsset}>>();
 private motions:{mixer:THREE.AnimationMixer;actions:Map<number,THREE.AnimationAction>;motion:ResolvedMotion}[]=[];
 private walkers:{prop:Prop;root:THREE.Group}[]=[];
 private creatures:{model:ReturnType<typeof simsModel>;meshes:THREE.Mesh[];prop:Prop;root:THREE.Group}[]=[];
 constructor(canvas:HTMLCanvasElement,private message:(text:string)=>void){
  this.renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});
  this.renderer.setClearColor(0x0b1011,0);this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.NoToneMapping;this.scene.add(this.content);
 }
 private clear(){this.revision++;for(const {mixer} of this.motions)mixer.stopAllAction();this.motions=[];this.walkers=[];this.creatures=[];disposeObject(this.content,false);this.content.traverse(o=>{if(o.userData.ownedGeometry)(o as THREE.Mesh).geometry?.dispose();});this.content.clear();}
 private material(color:string){return new THREE.MeshBasicMaterial({color,wireframe:true,side:THREE.DoubleSide,depthTest:false,toneMapped:false});}
 private lines(world:World,room:Room,speakers:Speaker[]|undefined,seed:number){
  const wire=collectWorldLines(world,room,speakers,0,seed,false),positions:number[]=[],colors:number[]=[];
  for(const segment of wire.segments){const color=new THREE.Color(segment.color);for(const p of segment.points){positions.push(...p);colors.push(color.r,color.g,color.b);}}
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const lines=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({vertexColors:true,depthTest:false,toneMapped:false}));lines.userData.ownedGeometry=true;this.content.add(lines);
  for(const label of wire.labels){const canvas=this.renderer.domElement.ownerDocument.createElement('canvas');canvas.width=256;canvas.height=32;const ctx=canvas.getContext('2d')!;ctx.font='20px monospace';ctx.fillStyle=label.color;ctx.fillText(label.text,4,24);const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;const material=new THREE.SpriteMaterial({map:texture,depthTest:false,sizeAttenuation:false,transparent:true,toneMapped:false}),sprite=new THREE.Sprite(material);sprite.position.set(...label.position);sprite.scale.set(.25,.03125,1);this.content.add(sprite);}
 }
 private async template(alias:string){
  if(!this.templates.has(alias)){
   const promise=(async()=>{const record=await getLocalAsset(alias);if(!record)throw Error('Missing local GLB '+alias+' · drop its original file to restore it.');const {parseGlb}=await import('./gltf');const gltf=await parseGlb(record.original);if(this.disposed){disposeObject(gltf.scene);throw Error('Renderer closed.');}return {gltf,record};})();
   this.templates.set(alias,promise);promise.catch(()=>this.templates.delete(alias));
  }return this.templates.get(alias)!;
 }
 private asset(world:World,prop:Prop,revision:number){
  const box=new THREE.BoxGeometry(prop.size,prop.size,prop.size),edges=new THREE.EdgesGeometry(box);box.dispose();
  const position=worldPoint(world,prop.room,prop.position),placeholder=new THREE.LineSegments(edges,new THREE.LineBasicMaterial({color:'#769b9e',depthTest:false}));placeholder.position.set(...position);placeholder.userData.ownedGeometry=true;this.content.add(placeholder);
  void this.template(prop.asset!).then(({gltf,record})=>{
   if(this.disposed||revision!==this.revision)return;
   const object=clone(gltf.scene),bounds=record.metadata.bounds,dimensions=bounds.max.map((v,i)=>v-bounds.min[i]),extent=Math.max(...dimensions),scale=prop.size/extent;
   object.traverse(o=>{const mesh=o as THREE.Mesh;if(!mesh.geometry)return;mesh.frustumCulled=false;if((o as THREE.Points).isPoints)mesh.material=new THREE.PointsMaterial({color:'#9edbd8',size:.02,depthTest:false,toneMapped:false});else if((o as THREE.Line).isLine)mesh.material=new THREE.LineBasicMaterial({color:'#9edbd8',depthTest:false,toneMapped:false});else mesh.material=this.material(prop.sound?'#e9c784':'#9edbd8');});
   const root=new THREE.Group();root.position.set(...position);root.scale.setScalar(scale);const centre=new THREE.Group();centre.position.set(...bounds.min.map((v,i)=>-(v+bounds.max[i])/2) as [number,number,number]);centre.add(object);root.add(centre);this.content.add(root);if(prop.path)this.walkers.push({prop,root});this.content.remove(placeholder);disposeObject(placeholder);
   if(prop.motion){
    const motion=resolveMotion(prop.motion,gltf.animations.map((clip,i)=>({name:clip.name||'clip'+i,duration:clip.duration})));
    if(typeof motion==='string')this.message('GLB '+prop.asset+': '+motion+'.');
    else{const mixer=new THREE.AnimationMixer(object),actions=new Map<number,THREE.AnimationAction>();for(const step of motion.steps)if(!actions.has(step.index)){const action=mixer.clipAction(gltf.animations[step.index]);action.play();action.setEffectiveWeight(0);actions.set(step.index,action);}this.motions.push({mixer,actions,motion});}
   }
  }).catch(error=>{if(!this.disposed&&revision===this.revision)this.message(error instanceof Error?error.message:String(error));});
 }
 private sims(world:World,prop:Prop,seed:number){
  const model=simsModel(prop.sims??{generations:4,population:8},seed),root=new THREE.Group();root.position.set(...worldPoint(world,prop.room,prop.position));root.scale.setScalar(prop.size/(2*model.radius));
  const meshes=model.genome.segments.map((s,index)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(...s.size),this.material(prop.sound||prop.parts?.some(part=>part.index===index)?'#e9c784':'#9edbd8'));mesh.userData.ownedGeometry=true;root.add(mesh);return mesh;});this.content.add(root);this.creatures.push({model,meshes,prop,root});
 }
 draw(width:number,height:number,world:World,room:Room,camera:Camera,speakers:Speaker[]|undefined,time:number,seed:number,simsTime=time){
  if(this.disposed||!width||!height)return;
  const signature=JSON.stringify([world.rooms,world.passages,world.props.map(({sound,...p})=>({...p,sounding:!!sound})),world.showSpeakers?speakers:[],room.id,seed,assetRevision()]);
  if(signature!==this.signature){this.signature=signature;this.clear();this.lines(world,room,speakers,seed);const visible=connectedRooms(world,room.id),revision=this.revision;for(const prop of world.props)if(visible.has(prop.room)){if(prop.kind==='asset')this.asset(world,prop,revision);else if(prop.kind==='sims')this.sims(world,prop,seed);}}
  const ratio=Math.min(2,this.renderer.domElement.ownerDocument.defaultView?.devicePixelRatio??1);this.renderer.setPixelRatio(ratio);if(this.renderer.domElement.width!==Math.round(width*ratio)||this.renderer.domElement.height!==Math.round(height*ratio))this.renderer.setSize(width,height,false);
  const focal=Math.min(width,height)*.8;this.camera.fov=2*Math.atan(height/(2*focal))*180/Math.PI;this.camera.aspect=width/height;this.camera.near=.03;this.camera.far=4e9;this.camera.updateProjectionMatrix();this.camera.position.set(...camera.position);this.camera.rotation.set(camera.pitch,-camera.yaw,0,'YXZ');
  // Clip programs read the same score/preview time as the rest of WORLD: deterministic, scrubbable, no wall clock.
  for(const {mixer,actions,motion} of this.motions){for(const action of actions.values())action.setEffectiveWeight(0);for(const sample of motionSamples(motion,time)){const action=actions.get(sample.index)!;action.time=sample.time;action.setEffectiveWeight(sample.weight);}mixer.update(0);}
  for(const walker of this.walkers){const pose=pathPose(world,walker.prop,time);walker.root.position.set(...pose.position);walker.root.rotation.y=pose.heading;}
  for(const creature of this.creatures){const frame=simsFrame(world,creature.prop,simsTime,seed);creature.root.position.set(...worldPoint(world,creature.prop.room,frame.root));frame.poses.forEach((pose,i)=>{creature.meshes[i].position.set(...pose.position);creature.meshes[i].quaternion.set(...pose.rotation);});}
  this.renderer.render(this.scene,this.camera);
 }
 dispose(){if(this.disposed)return;this.disposed=true;this.clear();for(const promise of this.templates.values())void promise.then(({gltf})=>disposeObject(gltf.scene),()=>{});this.templates.clear();this.renderer.dispose();}
}
