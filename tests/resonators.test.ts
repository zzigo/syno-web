import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {resonatorCoefficients} from '../src/audio/resonator';
import {syntaxSpans} from '../src/editor/syntax';
const error=(src:string)=>compile(src).diagnostics[0]?.message??'';

test('j[…] writes a modal bank: Hz, degrees, per-mode level and ring, dry part',()=>{
 const e=compile("n1'0.003j[220 607:0.5 1189:0.3:2],4,0.2").events[0];
 assert.deepEqual(e.resonator,{kind:'modal',modes:[{freq:220,amp:1,ring:4},{freq:607,amp:.5,ring:4},{freq:1189,amp:.3,ring:2}],dry:.2});
 const tuned=compile("uDOR o110 n1'0.003j[n1 3 5 8],3").events[0].resonator!;assert.deepEqual(tuned.modes.map(m=>Math.round(m.freq)),[110,131,165,220]);
 assert.equal(compile("n1'0.01jc[110 165],3").events[0].resonator!.kind,'comb');
 const bus=compile("{s[bd . . bd]:n16}j[220 330],2");assert.equal(bus.outputBuses[0].effects[0].kind,'resonator');assert.equal(bus.outputBuses[0].tail,2);
 assert.equal(compile("z[4]j[300 450]'4").events[0].resonator!.modes.length,2,'j[ on a z voice is a resonator; j<number> stays the jump');
});
test('resonator errors name the form',()=>{
 assert.match(error('n1j[]'),/1–32 modes/);
 assert.match(error('n1j[5]'),/20–20000 Hz/);
 assert.match(error('n1j[220],99'),/0\.01–60 seconds/);
 assert.match(error('n1j[220:12]'),/freq:amp:ring/);
 assert.match(error('n1j[n1.5]'),/whole numbers/);
 assert.match(error('n1j[220]j[330]'),/One resonator per sound/);
});
test('the next section waits for the ring; repeats keep their rhythm',()=>{
 assert.deepEqual(compile("n1'0.1j[220],2\n;\ns440").events.map(e=>e.t),[0,2.1]);
 assert.deepEqual(compile("(n1'0.1j[220],2)4").events.map(e=>+e.t.toFixed(2)),[0,.1,.2,.3]);
});
test('a mode rings at its frequency and falls 60 dB in its ring time',()=>{
 const sr=48000,{feedforward:[b0],feedback:[,a1,a2]}=resonatorCoefficients(440,.5,1,sr,1/sr,1);
 let y1=0,y2=0;const out:number[]=[];for(let n=0;n<sr;n++){const y=(n===0?b0:0)-a1*y1-a2*y2;out.push(y);y2=y1;y1=y;}
 const peak=(from:number,len:number)=>Math.max(...out.slice(from,from+len).map(Math.abs));
 const ratio=peak(sr*.5-200,400)/peak(0,400);assert.ok(Math.abs(20*Math.log10(ratio)+60)<1.5,`${20*Math.log10(ratio)} dB after the ring time`);
 let crossings=0;for(let n=1;n<sr*.2;n++)if((out[n-1]<0)!==(out[n]<0))crossings++;assert.ok(Math.abs(crossings/2/.2-440)<3,`${crossings/2/.2} Hz`);
});
test('modes are highlighted as frequencies, levels and rings as numbers',()=>{
 const src="n1j[220 607:0.5],4",spans=syntaxSpans(src);const at=(t:string)=>spans.find(s=>src.slice(s.from,s.to)===t)?.cls;
 assert.equal(at('j'),'syno-modifier');assert.equal(at('607'),'syno-frequency');assert.equal(at('0.5'),'syno-number');
});
test('random modes: j[220 ?] redraws per event and loop, in Hz or degrees',async()=>{
 const {resonatorForCycle}=await import('../src/audio/resonator');
 const bus=compile("{s[bd . . bd . . sd .]:n16}j[220 ?],1.5,0.4");assert.deepEqual(bus.diagnostics,[]);
 const spec=bus.outputBuses[0].effects.find(e=>e.resonator)!.resonator!;assert.deepEqual(spec.modes[1].freqRange,[55,1760]);
 const loops=[0,1,2,3].map(c=>resonatorForCycle(spec,3181,0,c).modes);assert.ok(loops.every(m=>m[0].freq===220),'written modes stay');
 assert.ok(new Set(loops.map(m=>Math.round(m[1].freq))).size>1,'the random mode changes from loop to loop');
 assert.deepEqual(resonatorForCycle(spec,3181,0,2),resonatorForCycle(spec,3181,0,2),'seeded');
 const tuned=compile("uDOR o110 n1'0.003j[n1 ?[5:8]],3").events[0].resonator!;assert.deepEqual(tuned.modes[1].freqChoices!.map(Math.round),[165,185,196,220]);
 assert.deepEqual(compile("n1j[220 ?[300:900]:0.5:2 ?[440 550 660]],3").events[0].resonator!.modes.map(m=>[m.amp,m.ring]),[[1,3],[.5,2],[1,3]]);
 assert.match(error('n1j[?[300>900]]'),/./);
});
