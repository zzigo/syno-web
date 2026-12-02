import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {compile,MAX_EVENTS} from '../src/core/parser';

const DIR='library/pieces/1977-John-Chowning-Stria';
const SECTIONS:['T0'|'T286'|'T466'|'T610'|'T754G'|'END',number,number,number][]=[
  ['T0',44,0,165],['T286',98,0,256],['T466',91,0,144],['T610',76,0,144],['T754G',47,0,110],['END',27,0,144],
];
const read=(path:string)=>readFileSync(path,'utf8');

test('every generated section score compiles natively and keeps its count and extent',()=>{
  for(const [name,count,,extent] of SECTIONS){
    const path=`${DIR}/sections/${name}.syn`;
    if(!existsSync(path)){assert.fail(`missing ${path}`);}
    const score=compile(read(path));
    assert.deepEqual(score.diagnostics,[],name);
    assert.equal(score.events.length,count,name);
    assert.ok(Math.abs(score.duration-extent)<1e-3,`${name} spans ${score.duration}`);
    assert.ok(score.events.every(event=>event.fmModulators?.length===2),`${name}: two parallel modulators per element`);
    assert.ok(score.events.every(event=>event.skew!==undefined),`${name}: graph skew per element`);
    assert.ok(score.events.every(event=>event.spatial?.mode==='outputs'&&event.spatial.values.length===4),`${name}: four raw outputs`);
    assert.ok(score.events.every(event=>event.reverb>0),`${name}: reverb send`);
  }
});

test('the complete arrangement compiles to 383 elements over 949 seconds',()=>{
  const score=compile(read(`${DIR}/Stria-CCRMA.syn`));
  assert.deepEqual(score.diagnostics,[]);
  assert.equal(score.events.length,383);
  assert.ok(Math.abs(score.duration-949)<1e-3,`duration ${score.duration}`);
  assert.ok(score.events.length<MAX_EVENTS);
  // maximum polyphony measured on half-open intervals, ends before starts
  const edges=score.events.flatMap(event=>[[event.t,1],[event.t+event.dur,-1]] as [number,number][]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  let voices=0,peak=0;for(const [,delta] of edges){voices+=delta;peak=Math.max(peak,voices);}
  assert.equal(peak,26);
  assert.equal(peak*3,78);
});

test('T466-1 matches Baudouin Table 3 through the documented mapping',()=>{
  const score=compile(read(`${DIR}/sections/T466.syn`));
  const first=score.events[0];
  // Display precision 3: the readable score carries rounded values, not the
  // 15-digit extraction (which stays exactly as measured in data/).
  assert.ok(Math.abs(first.dur-12.319)<1e-3,`duration ${first.dur}`);
  assert.equal(first.freq.start,1000);
  assert.equal(first.fmModulators![0].freq.start,2618);
  assert.equal(first.fmModulators![1].freq.start,1618);
  // affine GEN index: F3(0)=1 -> ia2, F3(end)=0 -> ia1
  assert.ok(Math.abs(first.fmModulators![0].index.start-1.023)<1e-3);
  assert.ok(Math.abs(first.fmModulators![0].index.end-0.256)<1e-3);
  // skew factor = 1 + p14 * F6(0) with Csound-normalized F6(0) = -1
  assert.ok(Math.abs(first.skew!.start-0.984)<1e-3);
  assert.equal(first.spatial!.values.map(value=>+value.start.toFixed(6)).join(','),'8.819,1.797,0,0');
  assert.ok(Math.abs(first.reverb-0.45)<1e-12);
  // the published fixture separates v = amp x distance / 100 (display rounded)
  assert.ok(first.volume.points!.some(point=>Math.abs(point.value-0.773)<5e-4),'the volume GEN peaks at amp x distance / 100');
});

test('the standalone reference example reproduces the same element',()=>{
  const example=compile(read(`${DIR}/examples/06-T466-Reference.syn`));
  assert.deepEqual(example.diagnostics,[]);
  const event=example.events[0];
  assert.equal(event.dur,12.319);
  assert.equal(event.freq.start,1000);
  assert.deepEqual(event.fmModulators!.map(op=>op.freq.start),[2618,1618]);
  assert.equal(event.spatial!.values.map(value=>value.start).join(','),'8.82,1.8,0,0');
  assert.ok(Math.abs(event.skew!.start-0.984)<1e-12);
});

test('the reference extraction and generated scores agree with the committed statistics',()=>{
  if(!existsSync(`${DIR}/data/score-stats.json`))return;
  const stats=JSON.parse(read(`${DIR}/data/score-stats.json`));
  assert.equal(stats.totalI1Events,383);
  assert.deepEqual(stats.perSectionCounts,{T0:44,T286:98,T466:91,T610:76,T754G:47,END:27});
  assert.equal(stats.maxSimultaneousVoices.value,26);
  for(const [name,count] of SECTIONS){
    const score=compile(read(`${DIR}/sections/${name}.syn`));
    assert.equal(score.events.length,stats.perSectionCounts[name]);
    assert.equal(score.events.length,count);
  }
});
