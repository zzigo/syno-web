import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {parseChord,voiceChord} from '../src/core/chords';
import {parseChordExpression,resolveChordExpression} from '../src/core/chord-expressions';
const resolve=(text:string,seed=3181,cycle=0)=>resolveChordExpression(parseChordExpression(text),seed,0,cycle,()=>{throw Error('Unexpected reference');});
const score=(s:string,seed=3181,cycle=0)=>{const c=compile(s,seed,cycle);assert.deepEqual(c.diagnostics,[]);return c;};
test('random roots, chord qualities and basses are seeded, independent and refreshed each loop',()=>{
 const s='s[c ?/? ?/? ?/?]v1r7',a=score(s),b=score(s),next=score(s,3181,1);assert.deepEqual(a.events,b.events);assert.notDeepEqual(a.events.map(e=>e.freq.start),next.events.map(e=>e.freq.start));assert.equal(a.randomTimeSource,s);assert.equal(a.duration,12);
 const names=new Set(),basses=new Set(),roots=new Set();for(let cycle=0;cycle<48;cycle++){const chord=resolve('?/?',3181,cycle);names.add(chord.name.split('/')[0]);basses.add(chord.bass);roots.add(chord.root);const v=voiceChord(chord);assert.equal(v.left[0]%12,chord.bass);assert.ok(v.right.length>=2);}
 assert.ok(names.size>15&&basses.size>8&&roots.size>8);
});
test('a random bass overrides only the bass; a fixed bass survives random harmony',()=>{
 const c=resolve('c/?');assert.deepEqual(c.tones,parseChord('c').tones);
 for(let cycle=0;cycle<12;cycle++){const c=resolve('?/eb',3181,cycle);assert.equal(c.bass,3);assert.equal(voiceChord(c).left[0]%12,3);}
});
test('plus is chord union within one time cell; postfix quality plus is preserved',()=>{
 const union=resolve('c+g');assert.deepEqual(union.tones,[0,4,7,11,2]);assert.equal(union.collection,true);
 const c=score("s[c ?+? c+g g7+9 g5+]'alberti");assert.equal(c.duration,16);assert.equal(c.events.length,32);
 assert.equal(parseChordExpression('g7+9').parts.length,1);assert.equal(parseChordExpression('g5+').parts.length,1);
 assert.equal(parseChordExpression('g7++c').parts.length,2);
});
test('union slash applies to the combined chord and keeps its explicit lowest bass',()=>{
 const chord=resolve('c+g/eb'),v=voiceChord(chord);assert.equal(chord.bass,3);assert.equal(v.left[0]%12,3);
 const c=score("s[c ?+?/?]'alberti");assert.equal(c.events.length,8);assert.equal(c.duration,4);
});
test('named microtonal data can combine with fixed or random chord terms',()=>{
 const c=score("warmChord=[n 1 3 5]\nu31 o220 s[c warmChord+?/? warmChord+g]'alberti");assert.equal(c.events.length,16);assert.equal(c.duration,8);
 assert.ok(c.events.some(e=>{const midi=69+12*Math.log2(e.freq.start/440);return Math.abs(midi-Math.round(midi))>.01;}));
});
test('nested cells, rest gates, durations, FM, buses and ordinary random Hz retain their meanings',()=>{
 const c=score("!sc\n{s[c ?/? [c+g ?+?]]:s55i2v0.7'1'alberti}r4");assert.equal(c.events.length,24);assert.equal(c.duration,2);assert.ok(c.events.every(e=>e.modulation?.start===55&&e.outputBus!==undefined));
 assert.equal(score('s[c ?/?]~?2').events[0].restGates?.[0].chance,.2);
 assert.equal(score('s[? ?]').events.length,2);
 for(const source of ['s[?/?]','n1[c ?/?]','s220p[c ?/?]','s[c ?//?]','s[c ?/]','s[c ?+?+?+?+?]','s[c missing+?]'])assert.ok(compile(source).diagnostics.length,source);
});
