import {WorldSurfaces} from './surface-renderer';
import type {QuiltDraw} from '../../visuals/webgpu-quilt';
import {WorldDomeProjector} from './dome-projector';
// SPDX-License-Identifier: 0BSD
import * as THREE from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import type {GLTF} from 'three/addons/loaders/GLTFLoader.js';
import type {World,Room,Prop,Vec3} from './model';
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
import {terrainSegments,voxelSegments,scanSegments,TERRAIN_COLOUR} from './ground-lines';
import {terrainAnimated} from './terrain';
import {faceState} from './face';
import {kleeOf,kleePen,isMoving} from './klee';
import {EnvLightPass,haloTexture} from './env-light-pass';
import type {EnvLight} from './env-presets';
export class ThreeWorldRenderer {
 readonly renderer:THREE.WebGLRenderer;
 private scene=new THREE.Scene();private camera=new THREE.PerspectiveCamera();private content=new THREE.Group();
 private surfaces=new WorldSurfaces();private domeProjector?:WorldDomeProjector;private domeSize=0;
 private signature='';private revision=0;private disposed=false;
 private templates=new Map<string,Promise<{gltf:GLTF;record:LocalAsset}>>();
 private motions:{mixer:THREE.AnimationMixer;actions:Map<number,THREE.AnimationAction>;motion:ResolvedMotion}[]=[];
 private walkers:{prop:Prop;root:THREE.Group}[]=[];
 private grounds:{prop:Prop;lines:THREE.LineSegments;scan?:THREE.LineSegments;key:string}[]=[];
 private bodies:{prop:Prop;root:THREE.Group;spin:THREE.Group;last:number}[]=[];
 private creatures:{model:ReturnType<typeof simsModel>;meshes:THREE.Mesh[];prop:Prop;root:THREE.Group}[]=[];
 private faces:{prop:Prop;index:number;parts:{jawPivot:THREE.Group;lips:THREE.Mesh;tongue:THREE.Mesh;brow:THREE.Mesh}}[]=[];
 private kleeStrokes:{prop:Prop;frames:THREE.LineSegments;stroke:THREE.Mesh|THREE.Line;pen:THREE.Mesh;tube:boolean;count:number;builtAt:number;moving:boolean}[]=[];
 private light=new EnvLightPass();private halos:THREE.Sprite[]=[];private haloMap?:THREE.Texture;
 private speakers:{index:number;head?:THREE.Object3D;rest?:THREE.Quaternion;animated:boolean;halo?:THREE.Sprite}[]=[];private nod=new THREE.Quaternion();private axis=new THREE.Vector3(1,0,0);
 constructor(canvas:HTMLCanvasElement,private message:(text:string)=>void){
  this.renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});
  this.renderer.setClearColor(0x0b1011,0);this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.NoToneMapping;this.scene.add(this.content);
 }
 private clear(){this.surfaces.clear();this.revision++;for(const {mixer} of this.motions)mixer.stopAllAction();this.motions=[];this.halos=[];this.speakers=[];this.kleeStrokes=[];this.walkers=[];this.bodies=[];this.grounds=[];this.creatures=[];this.faces=[];disposeObject(this.content,false);this.content.traverse(o=>{if(o.userData.ownedGeometry)(o as THREE.Mesh).geometry?.dispose();});this.content.clear();}
 private material(color:string){return new THREE.MeshBasicMaterial({color,wireframe:true,side:THREE.DoubleSide,depthTest:false,toneMapped:false});}
 private lines(world:World,room:Room,speakers:Speaker[]|undefined,seed:number){
  const wire=collectWorldLines({...world,props:world.props.filter(p=>!p.texture&&!p.helix&&!p.tunnel&&!p.metallic&&!p.roughness&&!p.tint)},room,speakers,0,seed,false),positions:number[]=[],colors:number[]=[];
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
   const root=new THREE.Group();root.position.set(...position);root.scale.setScalar(scale);const centre=new THREE.Group();centre.position.set(...bounds.min.map((v,i)=>-(v+bounds.max[i])/2) as [number,number,number]);centre.add(object);root.add(centre);this.content.add(root);const halo=this.halo(root,prop.size/scale);
   if(prop.sound){const head=object.getObjectByName('head');this.speakers.push({index:world.props.indexOf(prop),head,rest:head?.quaternion.clone(),animated:!!prop.motion,halo});}if(prop.path)this.walkers.push({prop,root});this.content.remove(placeholder);disposeObject(placeholder);
   if(prop.motion){
    const motion=resolveMotion(prop.motion,gltf.animations.map((clip,i)=>({name:clip.name||'clip'+i,duration:clip.duration})));
    if(typeof motion==='string')this.message('GLB '+prop.asset+': '+motion+'.');
    else{const mixer=new THREE.AnimationMixer(object),actions=new Map<number,THREE.AnimationAction>();for(const step of motion.steps)if(!actions.has(step.index)){const action=mixer.clipAction(gltf.animations[step.index]);action.play();action.setEffectiveWeight(0);actions.set(step.index,action);}this.motions.push({mixer,actions,motion});}
   }
  }).catch(error=>{if(!this.disposed&&revision===this.revision)this.message(error instanceof Error?error.message:String(error));});
 }
 /** A figure's halo: a camera-facing soft disc, opacity from env[] glow. Owned by the shared map. */
 private halo(root:THREE.Group,size:number){
  this.haloMap??=haloTexture(this.renderer.domElement.ownerDocument);
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:this.haloMap,transparent:true,depthTest:false,depthWrite:false,opacity:0}));
  sprite.scale.setScalar(size*1.7);sprite.position.y=size*.1;sprite.visible=false;root.add(sprite);this.halos.push(sprite);return sprite;
 }
 /** klee[] live: frames, the line (or with thick[m] a wireframe tube) and the pen; drawn up to the
     pen with draw[1]; rebuilt as gap, coil, noise or smooth move (tubes at most ~16 times a second). */
 /** terrain[] and voxel[]: wire geometry rebuilt when the land changes (ramps) or life advances. */
 private ground(prop:Prop){
  const material=new THREE.LineBasicMaterial({vertexColors:true,depthTest:true,toneMapped:false,transparent:true,opacity:.85}),lines=new THREE.LineSegments(new THREE.BufferGeometry(),material);lines.userData.ownedGeometry=true;this.content.add(lines);
  let scan:THREE.LineSegments|undefined;if(prop.voxel?.scan){scan=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:'#f3b37a',depthTest:false,toneMapped:false}));scan.userData.ownedGeometry=true;this.content.add(scan);}
  this.grounds.push({prop,lines,scan,key:''});
 }
 private groundUpdate(world:World,entry:{prop:Prop;lines:THREE.LineSegments;scan?:THREE.LineSegments;key:string},time:number,seed:number){
  const {prop}=entry,key=prop.terrain?(terrainAnimated(prop.terrain)?String(Math.round(time*20)):'still'):prop.voxel?.life?String(Math.floor(time/prop.voxel.life.period)):'still';
  if(key!==entry.key){entry.key=key;const positions:number[]=[],colors:number[]=[];
   const add=(segment:Vec3[],colour:string)=>{const c=new THREE.Color(colour);for(const point of segment){positions.push(...point);colors.push(c.r,c.g,c.b);}};
   if(prop.terrain)for(const s of terrainSegments(world,prop,time,64))add(s,TERRAIN_COLOUR);else for(const v of voxelSegments(world,prop,time,seed))add(v.segment,v.colour);
   entry.lines.geometry.dispose();const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));entry.lines.geometry=g;}
  if(entry.scan){const points=scanSegments(world,prop,time).flat();entry.scan.geometry.dispose();const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points.flat(),3));entry.scan.geometry=g;}
 }
 /** A body in move[]: a wire sphere (three great circles) or cube that flies, bounces and rolls. */
 private body(world:World,prop:Prop){
  const r=prop.size/2,points:number[]=[];
  if(prop.kind==='cube'){const edges=new THREE.EdgesGeometry(new THREE.BoxGeometry(prop.size,prop.size,prop.size));points.push(...edges.attributes.position.array);edges.dispose();}
  else for(let c=0;c<3;c++)for(let i=0;i<32;i++)for(const k of [i,i+1]){const a=k/32*Math.PI*2,u=Math.cos(a)*r,v=Math.sin(a)*r;points.push(...(c===0?[u,v,0]:c===1?[u,0,v]:[0,u,v]));}
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  const lines=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color:prop.sound||prop.foley?'#e9c784':prop.kind==='cube'?'#b6f29a':'#9edbd8',depthTest:false,toneMapped:false}));lines.userData.ownedGeometry=true;
  const root=new THREE.Group(),spin=new THREE.Group();spin.add(lines);root.add(spin);root.position.set(...pathPose(world,prop,0).position);this.content.add(root);this.halo(root,prop.size);
  this.bodies.push({prop,root,spin,last:0});
 }
 private klee(world:World,prop:Prop){
  const spec=prop.klee!,color=prop.sound?'#e9c784':'#e8e2cf';
  const frames=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:'#678c7d',transparent:true,depthTest:false,toneMapped:false}));
  frames.userData.ownedGeometry=true;frames.frustumCulled=false;this.content.add(frames);
  const stroke=spec.thick>0?new THREE.Mesh(new THREE.BufferGeometry(),this.material(color)):new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color,depthTest:false,toneMapped:false}));
  stroke.userData.ownedGeometry=true;stroke.frustumCulled=false;this.content.add(stroke);
  const pen=new THREE.Mesh(new THREE.SphereGeometry(Math.max(.025,spec.thick*1.3),8,5),this.material('#f3b37a'));pen.userData.ownedGeometry=true;this.content.add(pen);
  const entry={prop,frames,stroke,pen,tube:spec.thick>0,count:0,builtAt:-Infinity,moving:isMoving(spec)};this.kleeStrokes.push(entry);this.kleeBuild(entry,world,0);
 }
 private kleeBuild(k:ThreeWorldRenderer['kleeStrokes'][number],world:World,time:number){
  const shape=kleeOf(world,k.prop,time),points=shape.stroke.map(p=>new THREE.Vector3(...p));
  const pairs=shape.frames.flatMap(f=>f.slice(1).flatMap((q,i)=>[...f[i],...q]));
  k.frames.geometry.dispose();const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(pairs,3));k.frames.geometry=fg;
  (k.frames.material as THREE.LineBasicMaterial).opacity=shape.frameAlpha;k.frames.visible=shape.frameAlpha>.02;
  k.stroke.geometry.dispose();
  if(k.tube){const path=new THREE.CurvePath<THREE.Vector3>();for(let i=1;i<points.length;i++)if(points[i].distanceToSquared(points[i-1])>1e-12)path.add(new THREE.LineCurve3(points[i-1],points[i]));
   const geometry=new THREE.TubeGeometry(path,Math.min(4000,Math.max(64,points.length*(points.length>400?1:8))),k.prop.klee!.thick,6,shape.closed);k.stroke.geometry=geometry;k.count=geometry.index!.count;}
  else{k.stroke.geometry=new THREE.BufferGeometry().setFromPoints(points);k.count=points.length;}
  k.builtAt=time;
 }
 private chimera(world:World,prop:Prop){
  const root=new THREE.Group();
  root.position.set(...worldPoint(world,prop.room,prop.position));root.scale.setScalar(prop.size);
  const add=(mesh:THREE.Mesh)=>{mesh.userData.ownedGeometry=true;return mesh;};
  // Chimera-like X-ray palette: cranium muted, jaw amber, tongue rose, lips cyan, brow green.
  const head=add(new THREE.Mesh(new THREE.SphereGeometry(.5,16,10),this.material('#9edbd8')));head.position.y=.55;root.add(head);
  const jawPivot=new THREE.Group();jawPivot.position.set(0,.34,0);root.add(jawPivot);
  const jaw=add(new THREE.Mesh(new THREE.BoxGeometry(.36,.16,.34),this.material(prop.sound?'#e9c784':'#e9c784')));jaw.position.set(0,-.08,.14);jawPivot.add(jaw);
  const lips=add(new THREE.Mesh(new THREE.TorusGeometry(.11,.025,8,16),this.material('#8fe3e0')));lips.position.set(0,.44,.42);lips.rotation.x=Math.PI/2;root.add(lips);
  const tongue=add(new THREE.Mesh(new THREE.BoxGeometry(.16,.04,.2),this.material('#e8a0b4')));tongue.position.set(0,.32,.22);root.add(tongue);
  const brow=add(new THREE.Mesh(new THREE.BoxGeometry(.42,.03,.03),this.material('#b6f29a')));brow.position.set(0,.86,.36);root.add(brow);
  this.content.add(root);this.faces.push({prop,index:world.props.indexOf(prop),parts:{jawPivot,lips,tongue,brow}});
 }
 private sims(world:World,prop:Prop,seed:number){
  const model=simsModel(prop.sims??{generations:4,population:8},seed),root=new THREE.Group();root.position.set(...worldPoint(world,prop.room,prop.position));root.scale.setScalar(prop.size/(2*model.radius));
  const meshes=model.genome.segments.map((s,index)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(...s.size),this.material(prop.sound||prop.parts?.some(part=>part.index===index)?'#e9c784':'#9edbd8'));mesh.userData.ownedGeometry=true;root.add(mesh);return mesh;});this.content.add(root);this.creatures.push({model,meshes,prop,root});
 }
 draw(width:number,height:number,world:World,room:Room,camera:Camera,speakers:Speaker[]|undefined,time:number,seed:number,simsTime=time,env?:EnvLight,speech:(prop:number)=>number=()=>0,sources:{v?:HTMLCanvasElement;h?:HTMLCanvasElement}={},dome=false,quilt?:QuiltDraw){
  if(this.disposed||!width||!height)return;
  const signature=JSON.stringify([dome,world.environment,world.rooms,world.passages,world.props.map(({sound,...p})=>({...p,sounding:!!sound})),world.showSpeakers?speakers:[],room.id,seed,assetRevision()]);
  if(signature!==this.signature){this.signature=signature;this.clear();if(!dome)this.lines(world,room,speakers,seed);const visible=connectedRooms(world,room.id),revision=this.revision;for(const prop of world.props)if(visible.has(prop.room)){if(prop.texture||prop.helix||prop.tunnel||prop.metallic||prop.roughness||prop.tint||dome&&['cube','sphere'].includes(prop.kind))this.surfaces.add(world,prop,this.content);else if(prop.kind==='asset')this.asset(world,prop,revision);else if(prop.kind==='chimera')this.chimera(world,prop);else if(prop.kind==='klee')this.klee(world,prop);else if(prop.kind==='sims')this.sims(world,prop,seed);else if(prop.move)this.body(world,prop);else if(prop.kind==='terrain'||prop.kind==='voxel')this.ground(prop);}}
  const ratio=dome?1:Math.min(2,this.renderer.domElement.ownerDocument.defaultView?.devicePixelRatio??1);this.renderer.setPixelRatio(ratio);if(this.renderer.domElement.width!==Math.round(width*ratio)||this.renderer.domElement.height!==Math.round(height*ratio))this.renderer.setSize(width,height,false);
  const focal=Math.min(width,height)*.8;this.camera.fov=2*Math.atan(height/(2*focal))*180/Math.PI;this.camera.aspect=width/height;this.camera.near=.03;this.camera.far=4e9;this.camera.updateProjectionMatrix();this.camera.position.set(...camera.position);this.camera.rotation.set(camera.pitch,-camera.yaw,0,'YXZ');
  // Clip programs read the same score/preview time as the rest of WORLD: deterministic, scrubbable, no wall clock.
  for(const {mixer,actions,motion} of this.motions){for(const action of actions.values())action.setEffectiveWeight(0);for(const sample of motionSamples(motion,time)){const action=actions.get(sample.index)!;action.time=sample.time;action.setEffectiveWeight(sample.weight);}mixer.update(0);}
  for(const walker of this.walkers){const pose=pathPose(world,walker.prop,time);walker.root.position.set(...pose.position);walker.root.rotation.y=pose.heading;}
  for(const entry of this.grounds)this.groundUpdate(world,entry,time,seed);
  // Bodies roll as they travel: turn about the axis across their motion by distance / radius.
  for(const body of this.bodies){const now=pathPose(world,body.prop,time),before=pathPose(world,body.prop,body.last),d=now.position.map((v,i)=>v-before.position[i]);body.root.position.set(...now.position);
   const h=Math.hypot(d[0],d[2]);if(h>1e-5&&Math.abs(time-body.last)<.5)body.spin.rotateOnWorldAxis(new THREE.Vector3(d[2]/h,0,-d[0]/h),h/(body.prop.size/2));body.last=time;}
  for(const creature of this.creatures){const frame=simsFrame(world,creature.prop,simsTime,seed);creature.root.position.set(...worldPoint(world,creature.prop.room,frame.root));frame.poses.forEach((pose,i)=>{creature.meshes[i].position.set(...pose.position);creature.meshes[i].quaternion.set(...pose.rotation);});}
  for(const face of this.faces){
   const face0=faceState(face.prop.face,time),voice=speech(face.index);
   // A speaking chimera opens its jaw and lips with its own voice, over its face[] timeline.
   const state=voice>.01?{...face0,jaw:Math.max(face0.jaw,voice*.8),lips:Math.max(face0.lips,voice*.45)}:face0;
   face.parts.jawPivot.rotation.x=-state.jaw*.7;
   face.parts.lips.scale.set(1+state.spread*.6-state.lips*.25,1+state.lips*.2,1-state.lips*.4);
   face.parts.lips.position.y=.44-state.jaw*.06;
   face.parts.tongue.position.set((state.tonguey-.5)*.22,.32+state.tongue*.06,.2);
   face.parts.brow.position.y=.86+state.brow*.08;
  }
  for(const k of this.kleeStrokes){
   if(k.moving&&(!k.tube||Math.abs(time-k.builtAt)>.06))this.kleeBuild(k,world,time);
   const pen=kleePen(world,k.prop,time);k.pen.position.set(...pen.point);
   if(k.prop.klee?.draw){const fraction=pen.geometry.length?pen.lap/pen.geometry.length:1;
    k.stroke.geometry.setDrawRange(0,k.tube?Math.floor(fraction*k.count/6)*6:Math.min(k.count,pen.index+2));}
  }
  for(const sprite of this.halos){const glow=env?.glow??0;sprite.visible=glow>.01;sprite.material.opacity=glow;}
  // The voice moves the body: the head nods with the phrase's envelope, the halo breathes with it.
  for(const speaker of this.speakers){
   const level=speech(speaker.index);
   if(speaker.head){if(!speaker.animated&&speaker.rest)speaker.head.quaternion.copy(speaker.rest);if(level>.01)speaker.head.quaternion.multiply(this.nod.setFromAxisAngle(this.axis,-.22*level));}
   if(speaker.halo&&level>.01){speaker.halo.visible=true;speaker.halo.material.opacity=Math.min(1,(env?.glow??0)+.35*level);}
  }
  this.surfaces.update(world,time,sources,this.renderer,this.scene,dome?width:undefined,quilt);
  if(dome){if(this.domeSize!==width){this.domeProjector?.dispose();this.domeProjector=new WorldDomeProjector(width);this.domeSize=width;}this.domeProjector!.render(this.renderer,this.scene,this.surfaces.camera(world,time));return;}
  this.light.prepare(this.scene,env);
  this.renderer.render(this.scene,this.camera);
  this.light.render(this.renderer,this.scene,this.camera,env,this.halos);
 }
 drawDome(size:number,world:World,time:number,seed:number,sources:{v?:HTMLCanvasElement;h?:HTMLCanvasElement},quilt?:QuiltDraw){
  const room=world.rooms.find(r=>r.id===world.dome!.room)!;this.draw(size,size,world,room,{position:[0,0,0],yaw:0,pitch:0},undefined,time,seed,time,undefined,()=>0,sources,true,quilt);return this.renderer.domElement;
 }
 dispose(){this.domeProjector?.dispose();this.surfaces.dispose();if(this.disposed)return;this.disposed=true;this.clear();for(const promise of this.templates.values())void promise.then(({gltf})=>disposeObject(gltf.scene),()=>{});this.templates.clear();this.light.dispose();this.haloMap?.dispose();this.renderer.dispose();}
}
