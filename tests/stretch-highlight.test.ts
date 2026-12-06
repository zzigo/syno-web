import test from 'node:test';
import assert from 'node:assert/strict';
import {syntaxSpans} from '../src/editor/syntax';

const has=(source:string,text:string,cls:string)=>syntaxSpans(source).some(span=>source.slice(span.from,span.to)===text&&span.cls===cls);

test('!stretch and its algorithm are one message token',()=>{
 for(const source of ['!stretch=wsola','!stretch=paul','!stretch']){
  assert.ok(has(source,source,'syno-message'),source);
 }
});

test('scrub stretch steps highlight position, algorithm, factor and hold',()=>{
 const source="s[@v glass:0[0~p140'6 0.5~w2'2 0.7~3 0.2:1.5]]'10";
 assert.ok(has(source,'0','syno-number'));
 assert.ok(has(source,'p','syno-process'));
 assert.ok(has(source,'w','syno-process'));
 assert.ok(has(source,'140','syno-number'));
 assert.ok(has(source,'0.7','syno-number'));
 assert.ok(has(source,'1.5','syno-number'));
 assert.ok(!syntaxSpans(source).some(span=>source.slice(span.from,span.to)==='p'&&span.cls==='syno-modifier'));
});

test('transposed stretches and glides highlight each part',()=>{
 const source="s[@v glass:0[0~p140:2'6 0.4:1^2'0.3]]'8";
 assert.ok(has(source,'p','syno-process'));
 assert.ok(has(source,'2','syno-number'));
 assert.ok(has(source,'^','syno-punctuation'));
 assert.ok(has(source,'0.4','syno-number'));
});

test('random brackets inside a scrub step keep the step readable',()=>{
 const source="s[@v glass:0[?[0.3:0.5]:?[0.9:1.1]^?[1.6:2.2]'?[0.2:0.4] 0.5~p?[60 140]]]'4";
 const spans=syntaxSpans(source);
 const at=(text:string)=>spans.filter(span=>source.slice(span.from,span.to)===text).map(span=>span.cls);
 assert.ok(at('?').every(cls=>cls==='syno-modifier'));
 assert.ok(at('0.3').includes('syno-number')&&at('2.2').includes('syno-number')&&at('140').includes('syno-number'));
 assert.ok(at('p').includes('syno-process'));
 assert.ok(!spans.some(span=>span.cls==='syno-atom'&&/\d/.test(source.slice(span.from,span.to))&&span.from>source.indexOf('glass:0[')+7));
});

test('a root-relative sample alias reads as one link',()=>{
 for(const [source,target] of [['@v = /samples','/samples'],['@local = /samples/strudel.json','/samples/strudel.json']]){
  assert.ok(has(source,target,'syno-repo'),source);
  assert.ok(has(source,source.split(' ')[0],'syno-variable'),source);
 }
});
