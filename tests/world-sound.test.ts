import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {parseWorld} from '../src/packages/world/model';
import {worldListening,spawnListener} from '../src/packages/world/listening';
import {musicalCanonical} from '../src/core/visualization';
const score="drone=s110v2'8\nx[room0 sphere[room0[1,1,1],.5,sound[drone]] player[room0[1,1,3]]]";
test('sound objects compile existing named music exactly once into their own post-effects bus',()=>{
  const result=compile(score);assert.deepEqual(result.diagnostics,[]);assert.equal(result.events.length,1);
  assert.equal(result.events[0].freq.start,110);assert.equal(result.duration,8);
  assert.equal(result.outputBuses.length,1);assert.equal(result.outputBuses[0].worldProp,0);
  assert.equal(result.events[0].outputBus,result.outputBuses[0].id);
  assert.equal(result.world!.props[0].sound!.name,'drone');
  assert.deepEqual(compile(score.replaceAll('drone','_drone')).diagnostics,[]);
  const defaultSize=compile(score.replace(',.5,sound',',sound'));assert.deepEqual(defaultSize.diagnostics,[]);assert.equal(defaultSize.world!.props[0].size,.35);
});
test('two objects reuse a definition with independent outputs, including nested effects and feedback',()=>{
  const text="drone=({s110'2 t220'2}r2)\nx[cube[room0,sound[drone]] sphere[room0[2,1,1],1,sound[drone]]]";
  const result=compile(text);assert.deepEqual(result.diagnostics,[]);assert.equal(result.events.length,4);
  const roots=result.outputBuses.filter(b=>b.worldProp!==undefined);assert.deepEqual(roots.map(b=>b.worldProp),[0,1]);
  assert.ok(result.outputBuses.some(b=>b.parent===roots[0].id));assert.ok(result.outputBuses.some(b=>b.parent===roots[1].id));
  const feedback=compile("drone=({s110'1}g.3)\nx[cube[room0,sound[drone]]]");assert.deepEqual(feedback.diagnostics,[]);assert.equal(feedback.feedback[0].outputBus,feedback.outputBuses[0].id);
});
test('sound bindings reject undefined/data/required-argument definitions and conflicting placement',()=>{
  for(const source of ['x[cube[room0,sound[missing]]]','drone=3\nx[cube[room0,sound[drone]]]','drone=s*\nx[cube[room0,sound[drone]]]',"drone=s220p[o1]\n!spk[132 323] x[cube[room0,sound[drone]]]",'x[player[room0,sound[drone]]]']){
    const result=compile(source);assert.ok(result.diagnostics.length,source);assert.deepEqual(result.events,[]);assert.equal(result.world,undefined);
  }
  assert.deepEqual(compile("drone=s*(220)'1\nx[cube[room0,sound[drone]]]").diagnostics,[]);
});
test('changing geometry keeps musical identity; changing sound binding requires a musical update',()=>{
  const canonical=musicalCanonical(compile(score).canonical);
  assert.equal(canonical,musicalCanonical(compile(score.replace('[1,1,1]','[-10,4,50]')).canonical));
  assert.notEqual(canonical,musicalCanonical(compile(score.replace('sound[drone]','sound[other]')).canonical));
  assert.notEqual(canonical,musicalCanonical(compile(score.replace(',sound[drone]','')).canonical));
});
test('stereo listening attenuates in metres, rotates with yaw and isolates local rooms',()=>{
  const world=parseWorld('x[cube[room0[1,1,1]] player[room0[1,1,3]] room1]').world;
  const listener=spawnListener(world);assert.deepEqual(worldListening(world,0,listener),{gain:.5,pan:0,distance:2});
  assert.deepEqual(worldListening(world,0,{...listener,position:[1,1,1]}),{gain:1,pan:0,distance:0});
  assert.ok(worldListening(world,0,{...listener,position:[0,1,3]}).pan>0);
  assert.ok(worldListening(world,0,{...listener,position:[0,1,3],yaw:Math.PI}).pan<0);
  assert.equal(worldListening(world,0,{...listener,room:'room1'}).gain,0);
  assert.equal(worldListening(world,0,{...listener,position:[1,1,101]}).gain,.01);
});
