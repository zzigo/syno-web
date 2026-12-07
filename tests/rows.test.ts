import test from 'node:test';
import assert from 'node:assert/strict';
import {applyForm,rowMatrix,parseRowBody,pitchClassHz} from '../src/core/rows';
const suite=[4,5,7,1,6,3,8,2,11,0,9,10];
const pcOf=(hz:number)=>((Math.round(69+12*Math.log2(hz/440))%12)+12)%12;

test('row forms: P I R RI and transposition (Schoenberg op. 25)',()=>{
  assert.deepEqual(applyForm(suite,{retrograde:false,inversion:true,transpose:0}),[4,3,1,7,2,5,0,6,9,8,11,10]);
  assert.deepEqual(applyForm(suite,{retrograde:true,inversion:false,transpose:0}).slice(0,4),[10,9,0,11],'R begins B-A-C-H');
  assert.deepEqual(applyForm(suite,{retrograde:false,inversion:false,transpose:6}).slice(0,2),[10,11]);
  assert.deepEqual(applyForm(suite,{retrograde:true,inversion:true,transpose:0}),applyForm(suite,{retrograde:false,inversion:true,transpose:0}).reverse());
});

test('a row built from rows: Webern op. 24 from its trichord',()=>{
  const rows=new Map([['tri',[11,10,2]]]);
  assert.deepEqual(parseRowBody('tri tri<!+7 tri<+6 tri!+1',rows),[11,10,2,3,7,6,8,4,5,0,1,9]);
  assert.deepEqual(parseRowBody('12',rows),[1,2],'12 is compact: 1 2');
  assert.throws(()=>parseRowBody('9x',rows),/0–11/);
  assert.throws(()=>parseRowBody('nothing',rows),/Define the row nothing/);
});

test('Webern op. 21 is a palindrome: R = P+6; the matrix diagonal holds the first pitch class',()=>{
  const sym=[9,6,7,8,4,5,11,10,2,1,0,3];
  assert.deepEqual(applyForm(sym,{retrograde:true,inversion:false,transpose:0}),applyForm(sym,{retrograde:false,inversion:false,transpose:6}));
  const m=rowMatrix(sym);assert.ok(m.every((line,i)=>line[i]===sym[0]));
  assert.ok(m.every(line=>new Set(line).size===12));
});

test('[pc …] lists compile to twelve-tone pitches; the name spans every note it plays',async()=>{
  const {compile}=await import('../src/core/parser');
  const c=compile("suite = [pc 4 5 7 1 6 3 8 2 11 0 9 10]\ns[pc5 suite<! ~ -0 10]:n8");
  assert.deepEqual(c.diagnostics,[]);
  assert.deepEqual(c.events.map(e=>pcOf(e.freq.start)),[...applyForm(suite,{retrograde:true,inversion:true,transpose:0}),0,10]);
  assert.ok(Math.abs(c.events[0].freq.start-pitchClassHz(10,5))<1e-6,'RI of suite starts on Bb5');
  assert.ok(Math.abs(c.events[12].freq.start-pitchClassHz(0,4))<1e-6,'-0 is C one octave below the clef');
  const row=c.events.slice(0,12);assert.ok(row.every(e=>e.from===row[0].from&&e.to===row[0].to));
  assert.match(compile("s[pc 9x]").diagnostics[0].message,/0–11/);
  assert.match(compile("s[pc later]").diagnostics[0].message,/Define the row later/);
  assert.equal(compile("s[pc ?[0 6]]").diagnostics.length,0);
});
test('10 and 11 are plain numbers inside [pc …]; t and e remain aliases',async()=>{
  const {compile}=await import('../src/core/parser');
  const a=compile("s[pc 10 11]:n8").events.map(e=>e.freq.start),b=compile("s[pc t e]:n8").events.map(e=>e.freq.start);
  assert.deepEqual(a,b);assert.equal(pcOf(a[0]),10);assert.equal(pcOf(a[1]),11);
  const rows="tri = [pc 11 10 2]\n";
  assert.deepEqual(compile(rows+"s[pc tri+11]:n8").events.map(e=>pcOf(e.freq.start)),compile(rows+"s[pc tri+e]:n8").events.map(e=>pcOf(e.freq.start)));
});
test('compact pitch classes: one character each, t and e for 10 and 11; 10 and 11 alone stay numbers',async()=>{
  const {compile}=await import('../src/core/parser');
  assert.deepEqual(compile("s[pc 0123456789te]:n16").events.map(e=>pcOf(e.freq.start)),[0,1,2,3,4,5,6,7,8,9,10,11]);
  assert.deepEqual(compile("s[pc 10 11 1011]:n8").events.map(e=>pcOf(e.freq.start)),[10,11,1,0,1,1]);
  assert.deepEqual(parseRowBody('4571638 2e09t',new Map()),suite);
});
