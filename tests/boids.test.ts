import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';

test('B<q><s><a><c> short form: quantity digit sets agents (9 = 90)',()=>{
  const r=compile("B9534 s165v2e0254'0.2");
  assert.deepEqual(r.diagnostics,[]);
  assert.equal(r.generator,'boids');
  assert.equal(r.events.length,90);
  assert.equal(r.events.filter(e=>e.node?.kind==='boid').length,90);
  assert.equal(compile("B4555 s220v2e0254'0.2").events.length,40);
});

test('every boid stays inside the FOLD cube [-1,1]^3',()=>{
  for(const e of compile("B9711 s165v2e0254'0.2").events){
    const n=e.node!;assert.ok(n.x>=-1&&n.x<=1&&n.y>=-1&&n.y<=1&&n.z>=-1&&n.z<=1,`node ${n.id} escaped the cube`);
  }
});

test('boids is deterministic for a given seed',()=>{
  const a=compile("B9534 s165v2e0254'0.2",1).events.map(e=>[e.node!.x,e.node!.y,e.node!.z]);
  const b=compile("B9534 s165v2e0254'0.2",1).events.map(e=>[e.node!.x,e.node!.y,e.node!.z]);
  assert.deepEqual(a,b);
  const c=compile("B9534 s165v2e0254'0.2",2).events.map(e=>[e.node!.x,e.node!.y,e.node!.z]);
  assert.notDeepEqual(a,c);                                  // a different seed flocks differently
});

test('B long form B(count, sep, ali, coh[, perception, maxSpeed])',()=>{
  assert.equal(compile("B(32,5,3,4) s165v2'0.2").events.length,32);
  assert.equal(compile("B(24,6,2,5,3,7) s110v2'0.2").events.length,24);
  assert.equal(compile("B s165v2'0.2").events.length,24);    // bare B defaults
});

test('the separation/alignment/cohesion weights change the flock',()=>{
  const loose=compile("B9900 s165v2e0254'0.2").events.map(e=>e.node!.x);  // high separation, no cohesion
  const tight=compile("B9009 s165v2e0254'0.2").events.map(e=>e.node!.x);  // no separation, high cohesion
  assert.notDeepEqual(loose,tight);
});

test('invalid boids arguments are rejected',()=>{
  assert.match(compile("B() s165'0.2").diagnostics[0].message,/needs a count/);
  assert.match(compile("B(200,5,3,4) s165'0.2").diagnostics[0].message,/count is 1–128/);
  assert.match(compile("B(32,5,3,12) s165'0.2").diagnostics[0].message,/cohesion is 0–9/);
});

test('boids default-data rule: partial compact and long forms fill defaults',()=>{
  assert.equal(compile("B s165'0.2").events.length,24);
  assert.equal(compile("B1 s165'0.2").events.length,10);
  assert.equal(compile("B193 s165'0.2").events.length,10);
  assert.equal(compile("B(32,5) s165'0.2").events.length,32);
});

test('boids long form takes the full Reynolds set as 2-letter tags',()=>{
  const r=compile("B(48, sw5, aw4, cw5, pr6, fv7, vx6, vn2, fx4, dg2, tw3, ow5, ww2) s110'0.2");
  assert.deepEqual(r.diagnostics,[]);
  assert.equal(r.events.length,48);
  assert.match(compile("B(32, vx9.5) s110'0.2").diagnostics[0].message,/vx is 0–9/);
});
