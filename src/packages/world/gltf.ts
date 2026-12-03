// SPDX-License-Identifier: 0BSD
import * as THREE from 'three';
import {disposeObject} from './three-resources';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {inspectGlbContainer,type AssetMetadata} from './asset-format';
export async function parseGlb(original:ArrayBuffer){
 inspectGlbContainer(original);const manager=new THREE.LoadingManager();
 manager.setURLModifier(url=>{if(!/^(data:|blob:)/i.test(url))throw Error('External model resources are not loaded. Embed them in the GLB.');return url;});
 const gltf=await new GLTFLoader(manager).parseAsync(original.slice(0),'');gltf.scene.updateMatrixWorld(true);return gltf;
}
export async function inspectGlb(original:ArrayBuffer):Promise<AssetMetadata>{
 const gltf=await parseGlb(original);
 try{
  const bounds=new THREE.Box3().setFromObject(gltf.scene,true);let meshes=0,vertices=0,rigged=false;
  gltf.scene.traverse(object=>{const mesh=object as THREE.Mesh;if(mesh.geometry){meshes++;vertices+=mesh.geometry.getAttribute('position')?.count??0;}if((object as THREE.SkinnedMesh).isSkinnedMesh)rigged=true;});
  if(bounds.isEmpty()||!bounds.min.toArray().concat(bounds.max.toArray()).every(Number.isFinite)||bounds.getSize(new THREE.Vector3()).length()<1e-8)throw Error('GLB contains no finite visible geometry.');
  return {bounds:{min:bounds.min.toArray() as [number,number,number],max:bounds.max.toArray() as [number,number,number]},rigged,meshes,vertices,clips:gltf.animations.map((clip,i)=>({name:clip.name||'clip'+i,duration:clip.duration}))};
 }finally{disposeObject(gltf.scene);}
}
