import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile} from '../src/core/parser';
import {groundAt,terrainHeightExact as terrainHeight} from '../src/packages/world/terrain';
import {voxelsAt,voxelAtPoint,cellPitch,seqCells} from '../src/packages/world/voxel';
import {movePose,moveEvents} from '../src/packages/world/motion';
const world=(defs:string,body:string)=>{const r=compile(`${defs}\nx[room0[100,30,100] ${body}]`);assert.deepEqual(r.diagnostics.map(d=>d.message),[]);return r;};
test('terrain: 1 Hz is a cycle per kilometre, v metres, p the direction; deterministic',()=>{
  const r=world("ola=(s100v2)",'terrain[room0,ola,base[5]]'),w=r.world!,t=w.props[0].terrain!,size=w.rooms[0].size;
  // 100 Hz → 10 m wavelength along x (p0 → 0°): a crest at 2.5 m, a trough at 7.5 m
  assert.ok(Math.abs(terrainHeight(t,size,2.5,40)-7)<1e-6&&Math.abs(terrainHeight(t,size,7.5,40)-3)<1e-6);
  assert.ok(Math.abs(terrainHeight(t,size,2.5,40)-terrainHeight(t,size,2.5,73))<1e-9,'constant across the ridge');
  const turned=world("ola=(s100v2p1)",'terrain[room0,ola,base[5]]').world!.props[0].terrain!;
  assert.ok(Math.abs(terrainHeight(turned,size,40,2.5)-7)<1e-6,'p1 turns the waves to run along z');
  const n=world("tierra=(n2v3f1)",'terrain[room0,tierra,base[8]]').world!.props[0].terrain!;
  assert.equal(terrainHeight(n,size,33.3,12.1),terrainHeight(n,size,33.3,12.1));
  const crushed=world("ola=(s100v2)",'terrain[room0,ola,base[5],crush[1,.5]]').world!.props[0].terrain!;
  for(const x of [1.2,4.4,6.7])assert.ok(Math.abs(terrainHeight(crushed,size,x,9)/.5-Math.round(terrainHeight(crushed,size,x,9)/.5))<1e-9,'steps of .5 m');
});
test('terrain: a ball rolls downhill, a figure walks on the ground',()=>{
  const r=world("rampa=(a20v6)",`terrain[room0,rampa,base[8]] sphere[room0[60,20,50],.5,move[friction[.02]]] asset[kunstfigur01,room0[10,1,50],2,path[room0[10,1,50]'4 room0[30,1,50]'4]]`);
  const w=r.world!,ball=w.props[1],start=movePose(w,ball,1.6),later=movePose(w,ball,8);
  assert.ok(start.position[1]<20,'it fell onto the land');
  const g=(x:number)=>groundAt(w,'room0',x,50).height;assert.ok(g(later.position[0])<g(start.position[0])-.5,'and rolled down the slope');
  assert.ok(moveEvents(w,ball,8).impacts.some(i=>i.axis===4),'the ground is struck');
  const fig=compile(readFileSync('library/world/27-Terrain.syn','utf8'));assert.deepEqual(fig.diagnostics,[]);
});
test('voxel: a phrase becomes cells, cells are notes, life grows, a scan plays them',()=>{
  const cells=seqCells(compile("(s110'.5 .5s138.6'.5 1s165'1p1)").events,{scale:[0,2,4,5,7,9,11],root:110},.25,9);
  assert.deepEqual(cells.map(c=>[c.x,c.y,c.z,c.len]),[[0,0,4,2],[2,2,4,2],[4,4,8,4]],'onset → x, scale degree → y, pan → z, duration → length');
  const r=compile(readFileSync('library/world/28-Voxel.syn','utf8'));assert.deepEqual(r.diagnostics,[]);
  const w=r.world!,sculpture=w.props.find(p=>p.name==='escultura')!,tree=w.props.find(p=>p.name==='arbol')!;
  assert.ok(Math.abs(cellPitch(sculpture.voxel!,5)-220)<1e-9,'a pentatonic octave is five cells');
  const count=(t:number)=>voxelsAt(w,tree,t).cells.reduce((a,c)=>a+(c?1:0),0);assert.notEqual(count(0),count(12),'life changes the tree');
  assert.ok(voxelAtPoint(w,[3,.25,3],0),'the floor of the sculpture is solid');
  assert.ok(r.outputBuses.some(b=>b.worldProp===w.props.indexOf(sculpture)),'the scan sounds on the grid');
  const a=w.props.find(p=>p.name==='a')!;assert.ok(moveEvents(w,a,20).impacts.some(i=>i.voxel?.material==='wood'),'a body strikes the cells');
});
test('errors name the missing phrase and the missing source',()=>{
  assert.match(compile('x[room0[9,9,9] terrain[room0,nada]]').diagnostics[0].message,/nada is not a named expression/);
  assert.match(compile('x[room0[9,9,9] voxel[room0,.5,material[wood]]]').diagnostics[0].message,/needs a source/);
  assert.match(compile("x[room0[9,9,9] voxel[room0,.5,life[B5/S5'2]]]").diagnostics[0].message,/fill/);
});
import {creditsAt} from '../src/packages/world/view-fx';
test('credits[title…] is a title plate at the opening; the film integrates it all',()=>{
  const r=compile(readFileSync('library/pieces/2026-syNo-Latensal/Latensal.syn','utf8'));assert.deepEqual(r.diagnostics,[]);const w=r.world!;
  assert.equal(w.opening?.start,.5);assert.equal(creditsAt(w,1)?.credits,w.opening);assert.equal(creditsAt(w,3.2)?.page,1);assert.equal(creditsAt(w,10),undefined);
  assert.ok(w.credits!.start!>=120&&creditsAt(w,w.credits!.start!+2)?.credits===w.credits);
  // one second of silence: nothing sounds in the land between 78 and 79 but the voice over
  const owner=(id:number|undefined)=>{let g=16;while(id!==undefined&&g--){const b=r.outputBuses[id];if(b?.worldProp!==undefined)return w.props[b.worldProp];id=b?.parent;}return undefined;};
  const audible=r.events.filter(e=>e.t<79&&e.t+e.dur>78&&e.volume.start>0&&!e.lyrics&&owner(e.outputBus)?.room!=='room1');
  assert.deepEqual(audible.map(e=>e.t),[]);
  assert.ok(!r.feedback.some(c=>c.t<79&&c.t+c.dur>78));
});
