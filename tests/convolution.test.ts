import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';

test('a sample on the right of : convolves the sound with it as impulse response',()=>{
  const r=compile("s440'2:[yaxu/clean-breaks amen]");
  assert.deepEqual(r.diagnostics,[]);
  assert.deepEqual(r.events[0].conv,{repo:'yaxu/clean-breaks',name:'amen'});
  assert.equal(r.events[0].freq.start,440);          // carrier untouched
});

test('convolution works on a sampled source too (break × IR)',()=>{
  const e=compile("s[yaxu/clean-breaks amen]:[yaxu/clean-breaks think]'2").events[0];
  assert.equal(e.sample!.name,'amen');
  assert.deepEqual(e.conv,{repo:'yaxu/clean-breaks',name:'think'});
});

test('the IR accepts repo:index, a @variable repo and the github: shorthand',()=>{
  assert.deepEqual(compile("s330'2:[switchangel/pad swpad:1]").events[0].conv,{repo:'switchangel/pad',name:'swpad',index:1});
  assert.deepEqual(compile("@ir = yaxu/clean-breaks\ns440'2:[@ir amen]").events[0].conv,{repo:'yaxu/clean-breaks',name:'amen'});
  assert.deepEqual(compile("s440'2:[github:switchangel/pad swpad]").events[0].conv,{repo:'switchangel/pad',name:'swpad'});
});

test('convolution and FM coexist on one voice',()=>{
  const e=compile("s440:s100i6'2:[yaxu/clean-breaks amen]").events[0];
  assert.equal(e.modulation!.start,100);
  assert.deepEqual(e.conv,{repo:'yaxu/clean-breaks',name:'amen'});
});

test('the FM colon and the vocoder colon are unchanged',()=>{
  assert.equal(compile("s440:s100'1").events[0].modulation!.start,100);
  assert.equal(compile("s[yaxu/clean-breaks amen]:s82.5'1").events[0].modulation!.start,82.5);
});

test('a convolution needs a named impulse response',()=>{
  assert.match(compile("s440'2:[yaxu/clean-breaks]").diagnostics[0].message,/Name the impulse-response sample/);
  assert.match(compile("s440'2:[]").diagnostics[0].message,/needs an impulse response/);
});
