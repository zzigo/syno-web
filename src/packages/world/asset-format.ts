// SPDX-License-Identifier: 0BSD
import type {Vec3} from './model';
export const MAX_ASSET_BYTES=50*1024*1024;
export interface AssetMetadata {bounds:{min:Vec3;max:Vec3};rigged:boolean;clips:{name:string;duration:number}[];meshes:number;vertices:number}
export interface LocalAsset {id:string;alias:string;filename:string;original:ArrayBuffer;metadata:AssetMetadata}
/** Self-contained glTF 2 GLB only. No remote dependencies or executable score content. */
export function inspectGlbContainer(data:ArrayBuffer){
 if(data.byteLength<20||data.byteLength>MAX_ASSET_BYTES)throw Error('Use a GLB between 20 bytes and 50 MiB.');
 const view=new DataView(data);
 if(view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==data.byteLength)throw Error('Invalid glTF 2 GLB header.');
 const length=view.getUint32(12,true);if(view.getUint32(16,true)!==0x4e4f534a||length>data.byteLength-20)throw Error('GLB needs a valid JSON chunk.');
 const json=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,length)));
 if(json.asset?.version!=='2.0')throw Error('Only glTF 2.0 assets are supported.');
 for(const item of [...(json.buffers??[]),...(json.images??[])])if(item.uri&&!/^data:/i.test(item.uri))throw Error('Embed all buffers/images in the GLB before importing; external URLs are not loaded.');
 if((json.extensionsRequired??[]).some((name:string)=>/draco|meshopt|basisu/.test(name)))throw Error('This first GLB importer needs uncompressed geometry/images; export without Draco, Meshopt or KTX2.');
 const nodes=json.nodes??[];if(!Array.isArray(nodes)||nodes.length>8192)throw Error('GLB exceeds 8192 scene nodes.');
 const state=new Uint8Array(nodes.length);
 const visit=(index:number,depth=0)=>{if(!Number.isInteger(index)||index<0||index>=nodes.length||depth>128||state[index]===1)throw Error('Invalid or cyclic GLB node hierarchy.');if(state[index]===2)return;state[index]=1;for(const child of nodes[index].children??[])visit(child,depth+1);state[index]=2;};
 nodes.forEach((_:unknown,i:number)=>visit(i));
 let vertices=0;for(const mesh of json.meshes??[])for(const primitive of mesh.primitives??[]){const count=json.accessors?.[primitive.attributes?.POSITION]?.count;if(!Number.isInteger(count)||count<0)throw Error('A GLB primitive needs valid POSITION data.');vertices+=count;}
 if(vertices>2000000)throw Error('GLB exceeds two million referenced vertices.');
 return json;
}
export function assetAlias(filename:string,id:string){const stem=filename.replace(/\.glb$/i,'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9_]+/g,'_').replace(/^_+|_+$/g,'').slice(0,36)||'asset';return (/^[A-Za-z_]/.test(stem)?stem:'asset_'+stem)+'_'+id.slice(0,8);}
