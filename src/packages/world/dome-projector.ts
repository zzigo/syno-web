// SPDX-License-Identifier: 0BSD
import * as THREE from 'three';
import {domeCubeFace} from '../../visuals/texture-budget';
/** One authored camera, six perspective views and an equidistant 180-degree fisheye. */
export class WorldDomeProjector {
 private target:THREE.WebGLCubeRenderTarget;private camera:THREE.CubeCamera;
 private scene=new THREE.Scene();private screenCamera=new THREE.Camera();private geometry=new THREE.PlaneGeometry(2,2);private material:THREE.ShaderMaterial;
 constructor(size:number){
  this.target=new THREE.WebGLCubeRenderTarget(domeCubeFace(size),{type:THREE.HalfFloatType,generateMipmaps:false,minFilter:THREE.LinearFilter});this.camera=new THREE.CubeCamera(.01,4e9,this.target);
  this.material=new THREE.ShaderMaterial({uniforms:{picture:{value:this.target.texture}},vertexShader:'varying vec2 point;void main(){point=uv*2.-1.;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;varying vec2 point;uniform samplerCube picture;void main(){float r=length(point);if(r>1.){gl_FragColor=vec4(0.,0.,0.,1.);return;}float a=r*1.5707963267948966;vec3 ray=vec3(r>0.?point.x*sin(a)/r:0.,cos(a),r>0.?point.y*sin(a)/r:0.);gl_FragColor=textureCube(picture,ray);
#include <colorspace_fragment>
}`});this.scene.add(new THREE.Mesh(this.geometry,this.material));
 }
 render(renderer:THREE.WebGLRenderer,scene:THREE.Scene,pose:{position:THREE.Vector3;rotation:THREE.Quaternion}){
  this.camera.position.copy(pose.position);this.camera.quaternion.copy(pose.rotation);this.camera.updateMatrixWorld(true);this.camera.update(renderer,scene);renderer.setRenderTarget(null);renderer.render(this.scene,this.screenCamera);
 }
 dispose(){this.target.dispose();this.geometry.dispose();this.material.dispose();}
}
