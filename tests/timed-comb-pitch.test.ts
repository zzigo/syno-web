// SPDX-License-Identifier: 0BSD
import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {createTimedCombKernel} from '../src/audio/timed-comb-kernel.js';
import {delayTail} from '../src/audio/effects';
import {sectionScore} from '../src/core/sections';
import {syntaxSpans} from '../src/editor/syntax';
import {rampValueAt} from '../src/core/curves';
const ok=(code:string)=>{const s=compile(code);assert.deepEqual(s.diagnostics,[],code);return s;};
test('timed comb uses rounded sample delay, undamped signed feedback and no dry feed-through',()=>{
 const rate=1000,delay=.0204,decay=.2,D=20,g=Math.exp(Math.log(.001)*delay/decay),read=createTimedCombKernel(rate,.1);
 for(let n=0;n<220;n++){
  const y=read(0,n===0?1:0,delay,decay),expected=n>0&&n%D===0?g**(n/D):0;assert.ok(Math.abs(y-expected)<1e-12,`${n}: ${y} != ${expected}`);
  assert.equal(read(1,0,delay,decay),0,'channels do not share history');
 }
 const negative=createTimedCombKernel(rate,.1);for(let n=0;n<=40;n++){const y=negative(0,n===0?1:0,.02,-.2);if(n===20)assert.ok(y<0);if(n===40)assert.ok(y>0);}
 const zero=createTimedCombKernel(rate,.1);for(let n=0;n<100;n++)assert.equal(zero(0,n===0?1:0,.02,0),0);
 assert.equal(delayTail(.2,4),4.2);assert.equal(delayTail(.2,-4),4.2);assert.equal(delayTail(.2),1.6);
});
test('dc is explicit on voices, calls, conditional transformations and ordered plain buses',()=>{
 for(const code of ["s220dc.2,4'1","voice=s* voice220dc.2,4","s220'1?[dc.2,4]"]){assert.equal(ok(code).events[0].combDecay,4);}
 assert.equal(ok("s220dc.2").events[0].combDecay,1);
 assert.ok(syntaxSpans('s220dc.2,4').some(s=>s.from===4&&s.to===6&&s.cls==='syno-modifier'));
 const bus=ok("{s220'1}dc.2,4").outputBuses[0];assert.equal(bus.effects[0].combDecay,4);assert.equal(bus.tail,4.2);
 assert.equal(ok('s220d.2').events[0].combDecay,undefined);
 assert.equal(ok('{s220}d.2,.3g.7').feedback[0].delayRight!.start,.3);
 for(const code of ['s220dc.2,61','s220dc.2,-61','s220dc.2,','s220dc.2,abc','s220dc[.1 .2],4','s220dc.1>10>.2,4','{s220}dc.2,4g.7'])assert.ok(compile(code).diagnostics.length,code);
});
test('o: adds independent semitone sources without changing legacy o or linear FM',()=>{
 const e=ok("s880o:a.4i24o:a8i3'12").events[0];assert.equal(e.freq.start,880);assert.deepEqual(e.paramMods!.map(m=>m.target),['pitch','pitch']);assert.deepEqual(e.paramMods!.map(m=>m.link.depth.start),[24,3]);assert.equal(e.modulation,undefined);
 assert.equal(ok('s110o220').events[0].freq.start,220);assert.equal(ok('s110oC4').events[0].freq.start,261.6255653005986);
 const linear=ok('s220:s55i2').events[0];assert.equal(linear.modulation!.start,55);assert.equal(linear.paramMods,undefined);
 assert.equal(ok('s220o:s.2').events[0].paramMods![0].link.depth.start,1);
 assert.equal(ok('s220o:s.2i-12').events[0].paramMods![0].link.depth.start,-12);
 for(const code of ['n1o:s.2i12','i1o:s.2i12',"l[hello]o:s.2i12",'s220'+('o:s.2i1'.repeat(9))])assert.ok(compile(code).diagnostics.length,code);
});
test('merged phrases retain full pitch-modulation paths and selected cuts retain their age',()=>{
 const s=ok("!sc s[220 330 440]o:s.1>.4i3>12:2dc.2,4"),e=s.events[0];assert.equal(s.events.length,1);assert.equal(e.dur,6);assert.equal(e.combDecay,4);
 const link=e.paramMods![0].link;if(link.kind!=='osc')assert.fail('Expected oscillator');assert.equal(link.rate.duration,6);assert.equal(link.depth.duration,6);assert.equal(rampValueAt(link.depth,2),6);
 const cut=sectionScore({...s,sections:[{name:'cut',t:2,from:0,to:0}]},1);assert.equal(cut.events[0].paramMods![0].link.depth.start,6);assert.equal(cut.events[0].combDecay,4);
});
