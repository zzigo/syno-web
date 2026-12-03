// SPDX-License-Identifier: 0BSD
import type * as THREE from 'three';
export function disposeObject(root:THREE.Object3D,geometries=true){
 const disposed=new Set<unknown>();root.traverse(object=>{
  const drawable=object as THREE.Mesh;if(geometries&&drawable.geometry&&!disposed.has(drawable.geometry)){drawable.geometry.dispose();disposed.add(drawable.geometry);}
  const materials=drawable.material?Array.isArray(drawable.material)?drawable.material:[drawable.material]:[];
  for(const material of materials){if(disposed.has(material))continue;for(const value of Object.values(material))if((value as THREE.Texture)?.isTexture&&!disposed.has(value)){const texture=value as THREE.Texture;texture.dispose();const image=texture.image as {close?:()=>void}|undefined;if(image&&typeof image.close==='function')image.close();disposed.add(value);}material.dispose();disposed.add(material);}
 });
}
