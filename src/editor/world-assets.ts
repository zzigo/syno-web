// SPDX-License-Identifier: 0BSD
import type {EditorView} from '@codemirror/view';
import {compile} from '../core/parser';
import {worldRanges} from '../packages/world/ranges';
import {assetPlacement} from '../packages/world/placement';
import {parseWorld} from '../packages/world/model';
import type {LocalAsset} from '../packages/world/asset-format';
/** Writes the concrete transform into notation; imported bytes never enter the score. */
export function assetInsertion(source:string,asset:LocalAsset,documentId:string){
 const score=compile(source,3181,0,0,true);if(score.diagnostics.length)throw Error('Asset stored locally. Correct the score before inserting its entity.');
 const world=score.world??parseWorld('x[]').world,placement=assetPlacement(world,asset.metadata,documentId);
 const stem=asset.filename.replace(/\.glb$/i,'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9_]+/g,'_').replace(/^_+|_+$/g,'').slice(0,32)||'entity',base=/^[A-Za-z_]/.test(stem)?stem:'entity_'+stem;
 const names=new Set(world.props.map(p=>p.name));let n=1;while(names.has(base+String(n).padStart(2,'0')))n++;
 const name=base+String(n).padStart(2,'0'),number=(v:number)=>String(Number(v.toFixed(6))),statement=`asset[${asset.alias},${placement.room}[${placement.position.map(number).join(',')}],${number(placement.size)},name[${name}]]`;
 const range=worldRanges(source)[0];return range?{from:range.to-1,to:range.to-1,insert:'\n  '+statement+'\n',name}:{from:source.length,to:source.length,insert:(source.trim()?'\n':'')+'x[\n  '+statement+'\n]\n',name};
}
export function applyAssetInsertion(view:EditorView,asset:LocalAsset,documentId:string){const change=assetInsertion(view.state.doc.toString(),asset,documentId);view.dispatch({changes:{from:change.from,to:change.to,insert:change.insert},selection:{anchor:change.from+change.insert.length},scrollIntoView:true});return change.name;}
