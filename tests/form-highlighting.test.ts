import test from 'node:test';import assert from 'node:assert/strict';import {syntaxSpans} from '../src/editor/syntax';

test('a form override highlights its slots as modifiers and its values as numbers',()=>{
 const source="base=s110f2r3d0.12'1\nbright=base[f7]\ndark=base[f1 d0.2]\nsweep=base[f2>8]";
 const spans=syntaxSpans(source);
 const cls=(ch:string,after:number)=>spans.find(s=>s.from===source.indexOf(ch,after)&&s.to===source.indexOf(ch,after)+1)?.cls;
 const bright=source.indexOf('bright');
 assert.equal(cls('f',bright),'syno-modifier');
 assert.equal(cls('7',bright),'syno-number');
 const dark=source.indexOf('dark');
 assert.equal(cls('f',dark),'syno-modifier');
 assert.equal(spans.find(s=>s.from===source.indexOf('0.2',dark))?.cls,'syno-number');
 const sweep=source.indexOf('sweep');
 assert.equal(cls('f',sweep),'syno-modifier');
 assert.equal(cls('2',sweep),'syno-number');
 assert.equal(cls('8',sweep),'syno-number');
});
