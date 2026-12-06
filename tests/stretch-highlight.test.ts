import test from 'node:test';
import assert from 'node:assert/strict';
import {syntaxSpans} from '../src/editor/syntax';

const has=(source:string,text:string,cls:string)=>syntaxSpans(source).some(span=>source.slice(span.from,span.to)===text&&span.cls===cls);

test('!stretch and its algorithm are one message token',()=>{
 for(const source of ['!stretch=wsola','!stretch=paul','!stretch']){
  assert.ok(has(source,source,'syno-message'),source);
 }
});
