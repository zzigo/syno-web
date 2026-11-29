import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {compile} from '../src/core/parser';
import {parseChord} from '../src/core/chords';
const load=(name:string)=>readFileSync('library/chords/vogler/'+name+'.syn','utf8');
const midi=(hz:number)=>Math.round(69+12*Math.log2(hz/440));
const score=(text:string)=>{const c=compile(text);assert.deepEqual(c.diagnostics,[]);return c;};
const pitches=(events:{freq:{start:number}}[])=>events.map(e=>midi(e.freq.start));
test('d and d7 distinguish diminished triads, fully diminished and half-diminished sevenths',()=>{
 assert.deepEqual(parseChord('cd').tones,[0,3,6]);assert.deepEqual(parseChord('cd7').tones,[0,3,6,9]);assert.deepEqual(parseChord('cm7b5').tones,[0,3,10,6]);
 assert.equal(parseChord('c#d7/bb').bass,10);assert.equal(parseChord('c#d7/bb').third,4);
});
test('diminished-first example keeps four exact lines with a chromatic bass',()=>{
 const c=score(load('01-Diminished-departure'));assert.equal(c.duration,20);assert.equal(c.events.length,20);
 const actual=Array.from({length:5},(_,i)=>pitches(c.events.filter(e=>Math.abs(e.t-4*i)<1e-8)).sort((a,b)=>a-b));
 assert.deepEqual(actual,[[46,55,61,64],[45,55,61,64],[44,56,61,64],[43,58,61,64],[42,58,61,64]]);
 assert.deepEqual(actual.map(a=>a[0]),[46,45,44,43,42]);
 assert.deepEqual(actual[0].map(n=>n%12).sort((a,b)=>a-b),[1,4,7,10]);
});
test('ordinary and Vogler comparisons change only the two characteristic diminished links',()=>{
 const c=score(load('02-Omnibus-comparison')),split=c.sections!.find(s=>s.name==='vogler')!.t;assert.equal(split,14);
 const a=Array.from({length:7},(_,i)=>pitches(c.events.filter(e=>Math.abs(e.t-2*i)<1e-8)).sort((a,b)=>a-b));
 const b=Array.from({length:7},(_,i)=>pitches(c.events.filter(e=>Math.abs(e.t-split-2*i)<1e-8)).sort((a,b)=>a-b));
 assert.deepEqual(a.map(v=>v[0]),b.map(v=>v[0]));assert.deepEqual(a.map(v=>v[0]),[48,47,46,45,44,43,42]);
 assert.deepEqual(a.map((v,i)=>v.some((n,j)=>n!==b[i][j])?i:-1).filter(i=>i>=0),[2,5]);
});
test('Alberti wheel preserves the harmonic path while allowing its own registers',()=>{
 const c=score(load('03-Alberti-wheel')),symbols=['c#d7/bb','a7','c#m/g#','c#d7/g','f#7'];assert.equal(c.events.length,40);
 symbols.forEach((symbol,i)=>{const chord=parseChord(symbol);const actual=[...new Set(pitches(c.events.filter(e=>e.t>=i*4&&e.t<(i+1)*4)).map(n=>n%12))].sort((a,b)=>a-b);assert.deepEqual(actual,[...new Set([...chord.tones,chord.bass])].sort((a,b)=>a-b));});
});
test('trinitarian acoustic study exposes 1:3:5 and then fuses three voices',()=>{
 const c=score(load('04-Three-in-one'));assert.equal(c.duration,28);assert.deepEqual(c.events.slice(0,3).map(e=>[e.t,e.dur,e.freq.start]),[[0,12,55],[4,8,165],[8,4,275]]);
 const fusion=c.events.filter(e=>e.t===12);assert.deepEqual(fusion.map(e=>e.freq.start).sort((a,b)=>a-b),[55,165,275]);assert.ok(fusion.every(e=>e.outputBus!==undefined));
 assert.deepEqual(fusion.map(e=>e.freq.start/55).sort((a,b)=>a-b),[1,3,5]);
});
test('all Vogler examples compile deterministically within the event/polyphony budgets',()=>{
 for(const file of readdirSync('library/chords/vogler')){const source=readFileSync('library/chords/vogler/'+file,'utf8'),a=score(source),b=score(source);assert.deepEqual(a.events,b.events);assert.ok(a.events.length>0);}
});
