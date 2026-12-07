import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {holdEdges,heldValues} from '../src/audio/param-mod';
import {syntaxSpans} from '../src/editor/syntax';
const first=(src:string)=>{const score=compile(src);assert.deepEqual(score.diagnostics,[],src);return score.events[0];};
const error=(src:string)=>compile(src).diagnostics[0]?.message??'';

test(': after a control modulates that control; after the frequency it stays FM',()=>{
 const am=first('s100v:s300');assert.equal(am.modulation,undefined);assert.equal(am.paramMods![0].target,'volume');
 assert.deepEqual(am.paramMods![0].link,{kind:'osc',wave:'s',rate:{start:300,end:300,duration:0},depth:{start:3,end:3,duration:0}});
 const fm=first('s100:s300i2v3');assert.equal(fm.modulation!.start,300);assert.equal(fm.paramMods,undefined);
 const both=first("s70:s20i3v1.6p-.55");assert.equal(both.modulation!.start,20);assert.equal(both.pan.start,-.55);
});
test('depth, swept rates, defaults per control',()=>{
 const trem=first("s100v3:s0.5>40'12i3'12").paramMods![0].link;assert.equal(trem.kind,'osc');
 if(trem.kind==='osc'){assert.deepEqual([trem.rate.start,trem.rate.end,trem.rate.duration],[.5,40,12]);assert.equal(trem.depth.start,3);}
 assert.equal(first("s220p:t0.1'4").paramMods![0].link.depth.start,1);
 const f=first("n2f:s0.3'4");assert.equal(f.filter!.start,4.5);assert.equal(f.paramMods![0].link.depth.start,4.5);
 assert.equal(first("s220d0.01:s0.2i0.005'4").paramMods![0].link.depth.start,.005);
 assert.equal(first("s220r3:s0.2i2'4").paramMods![0].target,'reverb');
 const two=first("s220v3:s4i2p:t0.1f5:n2i2'4");assert.deepEqual(two.paramMods!.map(m=>m.target),['volume','pan','filter']);
});
test('chains, held noise and inputs',()=>{
 const chain=first("s220v3:s4:s0.1:a0.02i5'4").paramMods![0].link;
 assert.ok(chain.kind==='osc'&&chain.next?.kind==='osc'&&chain.next.next?.kind==='osc');
 if(chain.kind==='osc'&&chain.next?.kind==='osc'&&chain.next.next?.kind==='osc'){assert.equal(chain.next.next.wave,'a');assert.equal(chain.next.next.depth.start,5);assert.equal(chain.next.depth.start,1);}
 const held=first("s220f5:n1:q4>20'3i2'4").paramMods![0].link;assert.ok(held.kind==='noise');
 if(held.kind==='noise'){assert.equal(held.color,1);assert.deepEqual([held.hold!.start,held.hold!.end],[4,20]);assert.equal(held.depth.start,2);}
 const input=first("s220f5:i1,2'4").paramMods![0].link;assert.deepEqual(input,{kind:'input',channel:1,depth:{start:2,end:2,duration:0}});
});
test('modulation errors name the fix',()=>{
 assert.match(error('s100v3:%4'),/: opens a modulation/);
 assert.match(error('s100v3:x4'),/No voice named x4/);
 assert.match(error('s220v3:s4:n1'),/chained modulator/);
 assert.match(error('s220f5:n1:s4'),/pulse/);
 assert.match(error('s220f2:i1i2'),/comma/);
 assert.match(error('s220r0:s1'),/reverb above 0/);
 assert.match(error('s220v3:s4i2v2:s1'),/One modulation chain per control/);
 assert.match(error('s220v3:s0'),/above 0/);
 assert.deepEqual(compile('s[220 330]v3:n4').diagnostics,[],'per-cell durations keep their meaning in sequences');
});
test('held noise clocks are deterministic and follow a swept rate',()=>{
 const steady=holdEdges({start:4,end:4,duration:0},2);assert.equal(steady.length,8);assert.ok(Math.abs(steady[1]-.25)<1e-9);
 const swept=holdEdges({start:4,end:20,duration:2},2);assert.ok(swept.length>steady.length);
 assert.deepEqual(heldValues(1,8,7),heldValues(1,8,7));assert.notDeepEqual(heldValues(1,8,7),heldValues(1,8,8));
 const brown=heldValues(3,200,5);assert.ok(brown.every(v=>v>=-1&&v<=1));
 const meanStep=(v:number[])=>v.slice(1).reduce((s,x,i)=>s+Math.abs(x-v[i]),0)/(v.length-1);
 assert.ok(meanStep(brown)<meanStep(heldValues(1,200,5)),'brown moves less per step than white');
});
test('an input after a control colon is highlighted as a source atom',()=>{
 const src="s220f5:i1,2";const at=src.indexOf(':i')+1;
 assert.ok(syntaxSpans(src).some(s=>s.from===at&&s.cls==='syno-atom'));
});
test('a comma between sounds explains where commas belong',()=>{
 assert.match(error('s220p:t0.1,'),/space or a new line/);
 assert.deepEqual(compile("s220p:t0.1'10\nn1d0.01:s0.2i0.005\ns220r3:s0.2i2").diagnostics,[]);
});
test('a modulation without a sound names the missing sound',()=>{
 assert.match(error('v3:s4:s0.1:a0.02'),/write the sound first, e\.g\. s220v3:s4:s0\.1:a0\.02/);
 assert.match(error('r3:s0.2i2'),/s220r3:s0\.2i2/);
 assert.deepEqual(compile('s220v3:s4:s0.1:a0.02').diagnostics,[]);
});
test('a named voice is a source, also in a ring and with names that begin like an atom',()=>{
 const one=compile("roll=(n2v3'4) roll s220f5:roll,2'4");assert.deepEqual(one.diagnostics,[]);
 assert.deepEqual(one.events.find(e=>e.paramMods)!.paramMods![0].link,{kind:'voice',name:'roll',depth:{start:2,end:2,duration:0}});
 assert.equal(one.events[0].voiceName,'roll');
 const ring=compile("aa=(s220v3:bb,2'4) bb=(s330v3:aa,2'4) aa bb");assert.deepEqual(ring.diagnostics,[]);
 assert.deepEqual(ring.events.map(e=>e.paramMods![0].link.kind==='voice'&&e.paramMods![0].link.name),['bb','aa']);
 assert.deepEqual(compile("sky=(n3v3'8) s220p:sky,1'8 sky").diagnostics,[]);
 assert.match(error("s220f5:roll'4"),/No voice named roll/);
 assert.equal(compile("s220v3:s4'4").events[0].paramMods![0].link.kind,'osc','s followed by a digit stays an oscillator');
});
test('live MIDI controllers move sounds and buses around their written value',()=>{
 const bus=compile("!mdev=3\n{s[bd . . bd]:n16}r2fm1.b");assert.deepEqual(bus.diagnostics,[]);assert.deepEqual(bus.midiControls,[1]);
 const filter=bus.outputBuses[0].effects.find(e=>e.kind==='filter')!;assert.equal(filter.value,4.5);assert.deepEqual(filter.mod,{kind:'midi',channel:1,field:'b',depth:{start:4.5,end:4.5,duration:0}});
 const narrow=compile("{s[bd . . bd]:n16}r2f5:m1.b,2").outputBuses[0].effects.find(e=>e.kind==='filter')!;assert.equal(narrow.value,5);assert.equal(narrow.mod!.depth.start,2);
 const knob=compile("s220f5:m1.cc74,2'4").events[0];assert.deepEqual(knob.paramMods![0].link,{kind:'midi',channel:1,field:'cc74',depth:{start:2,end:2,duration:0}});
 assert.equal(compile("s220fm1.b'4").events[0].filter!.start,4.5);
 assert.deepEqual(compile("s220v:m2.a'4").midiControls,[2]);
 assert.match(error("{s220'2}g0.5f5:m1.b"),/feedback circuit/);
 assert.match(error('s220f5:m17.b'),/m1 to m16/);
 assert.equal(compile("instA=sm1nvm1v\ninstA").midiControls,undefined,'instrument fields stay note-on templates');
});
