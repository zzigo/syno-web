// SPDX-License-Identifier: 0BSD
// Immutable scaffold/rail transaction, composed by HybridProcess and the existing agent's two-phase Y& admission.
export type GrowthKind='accretive'|'clonal'|'branching';
export interface ScaffoldNode { readonly id:string; readonly parent:string|null; readonly depth:number; readonly operator:string }
export interface Scaffold { readonly root:ScaffoldNode; readonly regimes:Readonly<Record<number,readonly string[]>> }
export interface Rails { readonly maxNodes:number; readonly maxDepth:number; readonly maxChildren:number; readonly maxPerTick:number; readonly kinds:readonly GrowthKind[] }
export interface GrowthGraph { readonly revision:number; readonly tick:number; readonly used:number; readonly nodes:readonly ScaffoldNode[] }
export interface GrowthIntent { readonly revision:number; readonly regime:number; readonly kind:GrowthKind; readonly parent:string; readonly id:string; readonly operator:string }
export type Admission={ok:true; graph:GrowthGraph}|{ok:false; reason:string; graph:GrowthGraph};
const integer=(n:number)=>Number.isSafeInteger(n)&&n>=0;
const token=(s:string)=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(s);
export function defaultRails():Rails {
  return {maxNodes:128,maxDepth:8,maxChildren:4,maxPerTick:2,kinds:['accretive','clonal','branching']};
}
export function initialGrowth(scaffold:Scaffold):GrowthGraph {
  const root=scaffold.root;
  if(!token(root.id)||!token(root.operator)||root.parent!==null||root.depth!==0) throw Error('Invalid scaffold root');
  return {revision:0,tick:0,used:0,nodes:[{...root}]};
}
// Policy, current regime and logical tick are host-owned, never taken from model output.
export function admitGrowth(scaffold:Scaffold,rails:Rails,graph:GrowthGraph,intent:GrowthIntent,regime:number,tick:number):Admission {
  const reject=(reason:string):Admission=>({ok:false,reason,graph});
  if(![rails.maxNodes,rails.maxDepth,rails.maxChildren,rails.maxPerTick].every(integer)) return reject('invalid-policy');
  if(!integer(tick)||tick<graph.tick||!integer(regime))return reject('invalid-context');
  if(intent.revision!==graph.revision)return reject('stale-revision');
  if(intent.regime!==regime)return reject('inactive-regime');
  if(!rails.kinds.includes(intent.kind))return reject('growth-kind');
  const allowed=scaffold.regimes[regime];
  if(!allowed?.includes(intent.operator))return reject('operator');
  if(!token(intent.id)||!token(intent.parent))return reject('invalid-id');
  if(graph.nodes.some(n=>n.id===intent.id))return reject('duplicate-id');
  const parent=graph.nodes.find(n=>n.id===intent.parent);
  if(!parent)return reject('missing-parent');
  if(intent.kind==='clonal'&&intent.operator!==parent.operator)return reject('clonal-inheritance');
  if(parent.depth+1>rails.maxDepth)return reject('depth-budget');
  if(graph.nodes.length+1>rails.maxNodes)return reject('node-budget');
  if(graph.nodes.filter(n=>n.parent===parent.id).length>=rails.maxChildren)return reject('branch-budget');
  const used=tick===graph.tick?graph.used:0;
  if(used>=rails.maxPerTick)return reject('tick-budget');
  return {ok:true,graph:{revision:graph.revision+1,tick,used:used+1,
    nodes:[...graph.nodes,{id:intent.id,parent:parent.id,depth:parent.depth+1,operator:intent.operator}]}};
}
