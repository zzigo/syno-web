import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';

test('two parallel modulators sum into the same carrier',()=>{
  const r=compile("s1000:[s1618i2 s2618i1]'12");
  assert.deepEqual(r.diagnostics,[]);
  const e=r.events[0];
  assert.equal(e.freq.start,1000);
  assert.equal(e.modulation,undefined);           // the legacy single-modulator fields stay empty
  assert.equal(e.fmModulators!.length,2);
  assert.deepEqual(e.fmModulators!.map(op=>[op.wave,op.freq.start,op.index.start]),[['s',1618,2],['s',2618,1]]);
});

test('nested parallel and cascaded operators build one recursive graph',()=>{
  const r=compile("s1000:[s1618i2:s618i3 s2618i1]'12");
  assert.deepEqual(r.diagnostics,[]);
  const [a,b]=r.events[0].fmModulators!;
  assert.equal(a.freq.start,1618);
  assert.equal(a.modulators![0].freq.start,618);  // : inside an operator is a cascade
  assert.equal(a.modulators![0].index.start,3);
  assert.equal(b.modulators,undefined);

  const nested=compile("s1000:[s1618i2 s2618:[s618i1 s382i2]i1]'12");
  assert.deepEqual(nested.diagnostics,[]);
  const deep=nested.events[0].fmModulators![1];
  assert.equal(deep.freq.start,2618);
  assert.equal(deep.index.start,1);
  assert.deepEqual(deep.modulators!.map(op=>[op.freq.start,op.index.start]),[[618,1],[382,2]]);
});

test('parallel FM keeps its own waves, frequencies and GEN indices',()=>{
  const r=compile("shape=[0:0 1:1 2:0]\ns440:[t220i2 s660i3[shape]]'2");
  assert.deepEqual(r.diagnostics,[]);
  const ops=r.events[0].fmModulators!;
  assert.equal(ops[0].wave,'t');
  assert.equal(ops[1].index.points!.length,3);
  assert.equal(+ops[1].index.points!.at(-1)!.time.toFixed(2),2);
});

test('the graph is bounded by depth and oscillator count',()=>{
  assert.match(compile("s440:[s220:[s110:[s55:[s27i1]i1]i1]i1]'1").diagnostics[0].message,/nest at most three/);
  const many=Array.from({length:17},(_,i)=>`s${200+i}i1`).join(' ');
  assert.match(compile(`s440:[${many}]'1`).diagnostics[0].message,/At most 16/);
});

test('a sampled carrier rejects parallel FM; a parallel group rejects extra carrier colons',()=>{
  assert.match(compile("@y=yaxu/clean-breaks\ns[@y amen]:[s1618i2 s2618i1]'1").diagnostics[0].message,/tonal/);
  assert.match(compile("s440:[s220i1]:s100'1").diagnostics[0].message,/carrier takes one parallel group/);
});

test('stationary parallel FM graph is unambiguous: one carrier, two summed depths',()=>{
  const e=compile("s550:[s889.919i1 s1439.919i0.6]'4").events[0];
  assert.equal(e.freq.start,550);
  assert.deepEqual(e.fmModulators!.map(op=>[op.freq.start,op.index.start]),[[889.919,1],[1439.919,0.6]]);
});
