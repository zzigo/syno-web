// SPDX-License-Identifier: 0BSD
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {contextCommandAt} from '../src/core/context-command';
import {compile} from '../src/core/parser';
import {audibleIdentity} from '../src/core/audible-identity';
import {createFreeverbBank} from '../src/audio/freeverb-kernel.js';
import {reverbTail} from '../src/audio/effects';
import {scoreHasFreeverb} from '../src/audio/freeverb';

function score(text:string){
  const result=compile(text,3181);
  assert.deepEqual(result.diagnostics,[],text);
  return result;
}
const voice=(text:string)=>score(text).events[0];
const roomA={room:.85,damp:.3,returnGain:.7};
test('rM and rM,seconds retain the existing seeded rooms, including fractions',()=>{
  for(const form of ['r1','r0','r9','r1,12','r8,0.4','r[8 0.4]','r[8, 0.4]']){
    const result=score('s220'+form);
    assert.ok(!scoreHasFreeverb(result));
    assert.equal(result.events[0].roomSize,form.includes('0.4')?.4:form.includes('12')?12:undefined);
  }
});
test('FreeVerb selects by arity, with an inspectable return default',()=>{
  assert.match(contextCommandAt('s220r4,.85,.3',12)?.name??'',/FreeVerb/);
  assert.deepEqual(voice('s220r4,.85,.3').freeverb,{...roomA,returnGain:1});
  for(const text of ['s220r3.15,.85,.3,.7','s220r[3.15, .85, .3, .7]','s220?1.0[r3.15,.85,.3,.7]','tone=s*\ntone220r3.15,.85,.3,.7']){
    const e=voice(text);
    assert.equal(e.reverb,3.15);
    assert.equal(e.roomSize,undefined);
    assert.deepEqual(e.freeverb,roomA);
  }
  assert.notEqual(audibleIdentity(voice('s220r4,.85,.3')),audibleIdentity(voice('s220r4,.86,.3')));
});
test('a room survives a mix edit and changes algorithm only for explicit fields',()=>{
  assert.deepEqual(voice('tone=s*r3,.85,.3,.7\ntone220r6').freeverb,roomA);
  assert.equal(voice('tone=s*r3,.85,.3,.7\ntone220r6,2').freeverb,undefined);
  assert.equal(voice('s220r2,4r3,.85,.3').roomSize,undefined);
  assert.equal(voice('s220r3,.85,.3r2,4').freeverb,undefined);
});
test('FreeVerb validates all fields and preserves mix modulation',()=>{
  for(const suffix of ['10,.5,.5','-1,.5,.5','3,12,.3','4,-.1,0','4,0,1.1','4,1,.2,-.1','4,1,.2,1.1','4,1,.2,1,2','4,1,','[4,.4,.2','4,,.2']){
    for(const body of ['s220','{s220}','(s220)'])assert.ok(compile(body+'r'+suffix).diagnostics.length,body+suffix);
  }
  assert.equal(voice('s220r3,.85,.3:s1i1').paramMods?.[0].target,'reverb');
  assert.equal(voice('s220r0>9,.85,.3').reverbRamp?.end,9);
});
test('groups, nested buses and Y use ordered effects with bounded tails',()=>{
  for(const body of ['(s220 t330)','{s220 t330}','{Y550(s220 | t330)}']){
    const c=score(body+'r3.15,.85,.30,.7v4');
    assert.ok(scoreHasFreeverb(c));
    const bus=c.outputBuses[0];
    assert.deepEqual(bus.effects.map(e=>e.kind),['reverb','volume']);
    assert.deepEqual(bus.effects[0].freeverb,roomA);
    assert.equal(bus.tail,reverbTail(bus.effects[0],3.15));
    assert.ok(bus.tail>3&&bus.tail<10);
  }
  const nested=score('{{s220}r9,0,0}r9,1,1');
  assert.ok(nested.outputBuses[0].tail>nested.outputBuses[1].tail);
});
test('SC impulse timings and feedback memory survive a live room change',()=>{
  const left=createFreeverbBank(),right=createFreeverbBank(true);
  let energy=0;
  for(let i=0;i<48000;i++){
    const x=Number(i===0),room=i<24000?.85:.9,damp=i<24000?.3:.22;
    const a=left(x,room,damp),b=right(x,room,damp);
    if(i<1116)assert.equal(a,0);
    if(i<1139)assert.equal(b,0);
    if(i===1116)assert.ok(Math.abs(a-.015)<1e-8);
    if(i===1139)assert.ok(Math.abs(b-.015)<1e-8);
    if(i===2233)assert.ok(Math.abs(a-.0123816)<1e-8);
    if(i>=24000)energy+=a*a+b*b;
  }
  assert.ok(Number.isFinite(energy)&&energy>0);
});
test('the four-room Library study runs the same chord through consecutive rooms',()=>{
  const study=score(readFileSync('library/effects/06-Freeverb.syn','utf8'));
  assert.equal(study.events.length,12);
  const rooms=study.outputBuses.map(b=>b.effects[0]);
  assert.deepEqual(rooms.map(r=>r.freeverb?.room),[undefined,undefined,.85,.90]);
  assert.ok(rooms.every(r=>r.value===3.15));
});
