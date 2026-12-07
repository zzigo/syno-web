// SPDX-License-Identifier: 0BSD
import test from 'node:test';
import assert from 'node:assert/strict';
import {syntaxSpans} from '../src/editor/syntax';
import {SIGNAL_FUNCTION_NAMES} from '../src/core/signal-functions';

const token=(source:string,word:string,offset=source.indexOf(word))=>syntaxSpans(source).find(s=>s.from===offset&&s.to===offset+word.length);
test('arithmetic and signal function calls have their own class in formulas',()=>{
  for(const name of SIGNAL_FUNCTION_NAMES){
    const source=`shape=[=${name} ($roll,.1,.2)]`;
    assert.equal(token(source,name,source.indexOf('[=')+2)?.cls,'syno-builtin',name);
    assert.equal(token(source,'shape')?.cls,'syno-name');
    assert.equal(token(source,'$roll')?.cls,'syno-hydra-signal');
  }
  const source="pressure=[=lag(abs($roll),.03)] s220'4v0:[=clip(pressure,0,1)],3";
  assert.equal(token(source,'pressure',source.lastIndexOf('pressure'))?.cls,'syno-name');
  assert.equal(token(source,'clip')?.cls,'syno-builtin');
});
test('formula arithmetic operators differ from punctuation and constants differ from names',()=>{
  const source='shape=[=-sin(tau*$t)+cos(pi)/2^3-1]';
  for(const operator of ['-','*','+','/','^'])assert.equal(token(source,operator)?.cls,'syno-math-operator',operator);
  assert.equal(token(source,'tau')?.cls,'syno-number');assert.equal(token(source,'pi')?.cls,'syno-number');
  assert.equal(token(source,'=')?.cls,'syno-punctuation');
});
test('user names and scoped source languages keep their existing highlighting',()=>{
  const source='sin=[=0.5] shape=[=sin($u)]';
  assert.equal(token(source,'sin',source.lastIndexOf('sin'))?.cls,'syno-name');
  const plain='lag=(s220) lag';assert.equal(token(plain,'lag',plain.lastIndexOf('lag'))?.cls,'syno-name');
  for(const source of ['# [=sin($t)]','l[sin($t)]',"v[s12'4]","h[osc(2).out()]"]){
    assert.ok(!syntaxSpans(source).some(s=>s.cls==='syno-builtin'||s.cls==='syno-math-operator'),source);
  }
});
