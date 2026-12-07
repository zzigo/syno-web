import test from 'node:test';import assert from 'node:assert/strict';import {compile} from '../src/core/parser';import {cubeAxes} from '../src/visuals/axis-labels';

const density=(u:number)=>400**u,grain=()=>0,u2=(c:number)=>(c+1)/2;

test('m and w reach the cloud body per node',()=>{
 const densityScore=compile("G234@m__ (M40(s110)'1)");assert.deepEqual(densityScore.diagnostics,[]);
 for(const e of densityScore.events){assert.ok(e.cloud);assert.ok(Math.abs(e.cloud.density.start-density(u2(e.node!.x)))<1e-6);}
 const grainScore=compile("G234@_w_ (M40(s110)'1)");assert.deepEqual(grainScore.diagnostics,[]);
 for(const e of grainScore.events){assert.ok(e.cloud);assert.ok(Math.abs(e.cloud.grain.dur-0.002*500**u2(e.node!.y))<1e-6);}
 assert.equal(grain(),0);
});

test('j stretches resonator modes and t transposes symmetrically',()=>{
 const body=compile("G234@__j (s110j[220 607],0.5'0.2)");assert.deepEqual(body.diagnostics,[]);
 for(const e of body.events){const f=2**e.node!.z;assert.ok(Math.abs(e.resonator!.modes[0].freq-220*f)<1e-6);assert.ok(Math.abs(e.resonator!.modes[1].freq-607*f)<1e-6);}
 const pitch=compile("G234@t__ (s220'0.2)");assert.deepEqual(pitch.diagnostics,[]);
 for(const e of pitch.events)assert.ok(Math.abs(e.freq.start-220*2**(2*e.node!.x))<1e-6);
 const chord=compile("G234@t__ (s[cm]'0.4)");assert.deepEqual(chord.diagnostics,[]);
 for(const e of chord.events){const shift=Math.round(24*e.node!.x);assert.equal(e.chord!.root,((shift%12)+12)%12);}
});

test('routes with no body are labelled, not silent',()=>{
 const hold=(source:string)=>compile(source).events[0].axisHolds;
 assert.deepEqual(hold("G234@m__ (s110'0.2)"),['no cloud','','']);
 assert.deepEqual(hold("G234@j__ (s110'0.2)"),['no body','','']);
 assert.deepEqual(hold("G234@w__ (M40(s110'o20)'1)"),['periods','','']);
 assert.deepEqual(hold("G234@t__ (n2'0.2)"),['noise/input','','']);
 assert.deepEqual(hold("G234@o__ (M40(s110)'1)"),['grain body','','']);
});

test('the hand turns across the birth span',()=>{
 const score=compile("G234@pov>fdi (s220'0.2)");assert.deepEqual(score.diagnostics,[]);
 const borns=score.events.map(e=>e.node!.born??0),lo=Math.min(...borns),hi=Math.max(...borns);
 assert.ok(hi>lo);
 for(const e of score.events.filter(e=>e.node!.born===lo)){assert.equal(e.pan.start,e.node!.x);assert.equal(e.filter,undefined);assert.equal(e.delay,undefined);}
 for(const e of score.events.filter(e=>e.node!.born===hi)){assert.equal(e.pan.start,0);assert.ok(e.filter);assert.ok(e.delay);}
 const blended=score.events.find(e=>e.node!.born!==lo&&e.node!.born!==hi&&e.filter&&e.pan.start!==0&&e.pan.start!==e.node!.x);
 assert.ok(blended,'the middle crossfades both routes');
 assert.deepEqual(score.events[0].axisAt,[0.5,0.25]);
});

test('the written fraction and width place the turn',()=>{
 const count=(source:string)=>compile(source).events.filter(e=>e.filter).length;
 assert.ok(count("G234@pov>fdi,0.2 (s220'0.2)")>count("G234@pov>fdi,0.8 (s220'0.2)"));
 const sharp=compile("G234@pov>fdi,0.5,0 (s220'0.2)"),soft=compile("G234@pov>fdi,0.5,0.5 (s220'0.2)");
 assert.ok(sharp.events.some(e=>e.filter&&e.pan.start===e.node!.x)||sharp.events.some(e=>e.filter&&e.pan.start===0));
 assert.deepEqual(soft.diagnostics,[]);
 assert.deepEqual(compile("G234@pov>fdi,0.3,0.1 (s220'0.2)").events[0].axisAt,[0.3,0.1]);
 assert.deepEqual(compile("G234@pov>fdi,2 (s220'0.2)").diagnostics.map(d=>d.message),['The map turns at a fraction 0–1: @pov>mfj,0.4.']);
});

test('cube labels show both routes and the turn',()=>{
 const axes=cubeAxes(compile("G234@mfj>pov (M40(s110)j[220],0.5'2)").events);
 assert.equal(axes.labels[0],'X · m DENSITY → p PAN');
 assert.equal(axes.labels[1],'Y · f FILTER → o FREQUENCY (grain body)');
 assert.equal(axes.labels[2],'Z · j RESONATOR → v INTENSITY');
 assert.equal(axes.summary,'@mfj>pov');
});

test('agent growth and lexical scopes keep the turning map',()=>{
 const agent=compile("G234@pov>mfj& (s220'0.4)");assert.deepEqual(agent.diagnostics,[]);
 const scoped=compile("G234@pov>mfj (s220'0.2) s440'0.2");assert.deepEqual(scoped.diagnostics,[]);
 assert.equal(scoped.events.find(e=>e.freq.start===440)!.node,undefined);
});
