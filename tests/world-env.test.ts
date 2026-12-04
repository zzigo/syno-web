import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {envLight,withEnv,ENV_PRESETS} from '../src/packages/world/env-presets';
import {viewState} from '../src/packages/world/view-fx';
const world=(env:string)=>compile(`x[room0[6,4,6] env[${env}]]`).world!;
test('env[] reads names in order, aliases included, and rejects unknown ones',()=>{
  assert.deepEqual(world("dawn'10 day'20 dusk night'5").env,[{preset:'sunrise',at:0,seconds:10},{preset:'sunshine',at:10,seconds:20},{preset:'sunset',at:30,seconds:10},{preset:'night',at:40,seconds:5}]);
  assert.match(compile("x[room0 env[noon'4]]").diagnostics[0].message,/Unknown environment/);
});
test('light crossfades in from the previous environment and the last one holds',()=>{
  const w=world("sunshine'10 night'10");
  assert.deepEqual(envLight(w,3),ENV_PRESETS.sunshine.light);
  const mid=envLight(w,12.5)!;assert.ok(mid.v<ENV_PRESETS.sunshine.light.v&&mid.v>ENV_PRESETS.night.light.v);
  assert.deepEqual(envLight(w,15),ENV_PRESETS.night.light);assert.deepEqual(envLight(w,500),ENV_PRESETS.night.light);
  const state=withEnv(viewState(w,15),envLight(w,15));assert.equal(state.v,ENV_PRESETS.night.light.v);assert.equal(state.c,190);
});
test('each environment sounds its built-in soundscape through the segment, unless the score names its own',()=>{
  for(const name of Object.keys(ENV_PRESETS)){
    const score=compile(`x[room0 env[${name}'24]]`);assert.deepEqual(score.diagnostics,[]);
    assert.ok(score.events.length>3);assert.ok(Math.max(...score.events.map(e=>e.t))>16,name+' repeats through 24 s');
  }
  const own=compile("sunset=(s220v.1'4)\nx[room0 env[sunset'12]]");assert.deepEqual(own.events.map(e=>e.freq.start),[220,220,220]);
});
test('daytime[from,to]: one continuous day, the sun rises and sets without jumps',async()=>{
  const {dayLight,envLight}=await import('../src/packages/world/env-presets');
  const w=compile("x[room0 env[daytime[.3,.32]'12]]").world!;assert.equal(w.env![0].preset,'sunshine');assert.deepEqual(w.env![0].day,[.3,.32]);
  const a=envLight(w,0)!,b=envLight(w,12)!;assert.ok(b.sun.el>a.sun.el,'the sun climbs in the morning');assert.ok(b.sun.el-a.sun.el<5,'slowly');
  let last=dayLight(0);for(let u=.001;u<1;u+=.001){const l=dayLight(u);assert.ok(Math.abs(l.sun.el-last.sun.el)<2.5&&Math.abs(l.v-last.v)<.05,`smooth at ${u.toFixed(3)}`);last=l;}
  assert.match(compile("x[room0 env[daytime[.5,.4]'3]]").diagnostics[0].message,/to ≥ from/);
});
