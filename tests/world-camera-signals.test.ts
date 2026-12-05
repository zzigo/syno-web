import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile} from '../src/core/parser';
import {readCamMod,camKey} from '../src/core/cam-signals';
import {CamTracker,camSignalValues} from '../src/packages/world/camera-signals';
import {promptStyle} from '../src/agents/director/director';
test('readCamMod parses a source, a signal and a range, and refuses unknown signals',()=>{
  const m=readCamMod('@cam.speed[2>8]',0,'f');assert.ok(m&&'mod' in m);
  if(m&&'mod' in m){assert.deepEqual([m.mod.source,m.mod.signal,m.mod.lo,m.mod.hi],['cam','speed',2,8]);assert.equal(camKey(m.mod),'cam.speed');assert.equal(camKey({...m.mod,signal:'near'},3),'cam.near:3');}
  const bad=readCamMod('@cam.colour[0>1]',0,'v');assert.ok(!bad||'error' in bad);
});
test('sounds and circuits carry camera mappings; listen[] reaches the entity’s sound',()=>{
  const a=compile("s220@cam.yaw[-700>700]v3@cam.speed[1>6]f@shot.near[2>8]p@cam.x[-1>1]'4");
  assert.deepEqual(a.diagnostics,[]);assert.deepEqual(a.events[0].camMods?.map(m=>`${m.target}:${m.source}.${m.signal}`),['pitch:cam.yaw','v:cam.speed','f:shot.near','p:cam.x']);
  const w=compile(readFileSync('library/world/24-Camera-instrument.syn','utf8'));
  assert.deepEqual(w.diagnostics,[]);
  assert.deepEqual(w.feedback.map(c=>c.camMods?.map(m=>`${m.target}:${m.signal}`)),[['g:facing','f:near'],['g:speed','d:turn']]);
});
test('the tracker hears speed and cuts; signals stay in 0…1',()=>{
  const w=compile(readFileSync('library/world/24-Camera-instrument.syn','utf8')).world!;
  const tr=new CamTracker(),pose=(x:number,yaw=0)=>({position:[x,1.6,5] as [number,number,number],yaw,pitch:0});
  for(let i=0;i<60;i++)tr.update(pose(1+i*.05),i/60,i<30?0:1);
  assert.ok(tr.speed>2.5&&tr.speed<3.5,`speed ≈3 m/s, got ${tr.speed}`);assert.ok(tr.cut(31/60)>.8);
  const keys=['cam.speed','cam.yaw','cam.pitch','cam.x','cam.y','cam.near','cam.facing','cam.cut','cam.near:0','cam.facing:0'];
  const v=camSignalValues(w,keys,{cam:{pose:pose(4,Math.PI),tracker:tr},shot:{pose:pose(4),tracker:tr}},1);
  for(const k of keys)assert.ok(v[k]>=0&&v[k]<=1,`${k}=${v[k]}`);
  assert.ok(Math.abs(v['cam.yaw']-1)<1e-9,'facing back is 1');assert.ok(Math.abs(v['cam.pitch']-.5)<1e-9,'level is .5');
});
test('director styles are read from the prompt',()=>{
  assert.equal(promptStyle('a night in a kitchen @tarkovski'),'tarkovsky');assert.equal(promptStyle('@Godard, two lovers'),'godard');assert.equal(promptStyle('@varda'),'varda');assert.equal(promptStyle('no style'),undefined);
});
