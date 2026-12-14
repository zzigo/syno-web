import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {compile} from '../src/core/parser';
import {parseTuning,degreeHz} from '../src/core/tuning';
import {chordTokens,chordFromFrequencies,voiceChord} from '../src/core/chords';
import {numberRoles} from '../src/core/number-roles';
const pcs=(events:{freq:{start:number}}[])=>[...new Set(events.map(e=>(Math.round(69+12*Math.log2(e.freq.start/440))%12+12)%12))].sort((a,b)=>a-b);
const score=(source:string)=>{const c=compile(source);assert.deepEqual(c.diagnostics,[],source);return c;};
const load=(name:string)=>readFileSync('library/chords/macroharmony/'+name+'.syn','utf8');
test('named pitch data accepts camelCase, whitespace and repeated degrees without sounding at definition',()=>{
 const source="chordTym = [n 2 4 1 4 1 7]\nuMAJ o220 s[c chordTym]v1r2'alberti";
 const c=score(source);assert.equal(c.events.length,8);assert.equal(c.duration,4);assert.deepEqual(pcs(c.events),[2,8,9,11]);
 assert.equal(chordTokens(source).find(t=>t.reference)?.reference,true);
 assert.ok(numberRoles(source).filter(r=>r.kind==='pitch').length>=6);
 assert.deepEqual(c.events,compile(source).events);
});
test('the same definition resolves in the active tuning at each call, including microtonality',()=>{
 const source="chordTym=[n 1 3 5]\no220\nu12 s[c chordTym]'1'alberti\n;\nu31 s[c chordTym]'1'alberti";
 const c=score(source);const before=c.events.filter(e=>e.t<1),after=c.events.filter(e=>e.t>=1);assert.equal(before.length,8);assert.equal(after.length,8);
 const pitchClass=(hz:number)=>(69+12*Math.log2(hz/440))%12;
 const allowed=[0,2,4].map(d=>pitchClass(degreeHz(d,parseTuning('31'),220)));
 assert.ok(after.every(e=>allowed.some(v=>Math.abs(pitchClass(e.freq.start)-v)<1e-7)));
 assert.notDeepEqual(before.map(e=>e.freq.start),after.map(e=>e.freq.start));
});
test('custom Hz collections retain their interval classes and arbitrary chords avoid needless duplication',()=>{
 const c=score("glassChord=[220 275 330]\ns[c glassChord]'alberti");assert.equal(c.events.length,8);
 const chord=chordFromFrequencies('glass',[220,275,330]),v=voiceChord(chord);
 assert.equal(v.left.length,2);assert.equal(v.right.length,2);
 for(const hz of [220,275,330])assert.ok(c.events.some(e=>Math.abs(Math.log2(e.freq.start/hz)-Math.round(Math.log2(e.freq.start/hz)))<1e-8));
 for(const frequencies of [[250],[250,265],[220,250,290,310,350,390,420]]){const v=voiceChord(chordFromFrequencies('custom',frequencies));assert.ok(v.left.length>=2&&v.right.length>=2);assert.ok([...v.left,...v.right].every(Number.isFinite));}
});
test('strict data definitions reject zero, nested/rhythm/random/function data and unresolved references',()=>{
 for(const source of ["chordTym=[n 0 2 4]\ns[c chordTym]","chordTym=[n0 2 4]\ns[c chordTym]","chordTym=[n1 n3 n5]\ns[c chordTym]","chordTym=[n 1 ~ 3]\ns[c chordTym]","chordTym=[n 1 [3 5]]\ns[c chordTym]","chordTym=[n 1 ?]\ns[c chordTym]","chordTym=[n 1 3]\nchordTym","s[c chordTym]\nchordTym=[n 1 3]","tone=(s220)\ns[c tone]","glass=[0 220]\ns[c glass]","chordTym=[c c g]\ns[c chordTym]"]){assert.ok(compile(source).diagnostics.length,source);}
});
test('collections coexist with chord symbols, nested lists, functions, loops, FM and static growth',()=>{
 const c=score("chordTym=[n 1 3 5]\nuMAJ o220\ncellTym=(s[c chordTym [g7 chordTym]]:s55i0.2v0.4'1'alberti)\n{(cellTym)2}r4");assert.equal(c.events.length,48);assert.equal(c.outputBuses.length,1);
 const g=score("chordTym=[n 1 3 5]\nuJMA o220 G034@pof s[c chordTym]v0.2'1");assert.ok(g.events.some(e=>e.node));
 const callable=score("playTym=(s220'0.2)\nplayTym");assert.equal(callable.events.length,1);
});
test('memory comparison uses the same chord inventory but changes short-window macroharmony',()=>{
 const c=score(load('01-Remembered-fields')),split=c.sections!.find(s=>s.name==='alternating')!.t;
 const grouped=c.events.filter(e=>e.t<split),alternating=c.events.filter(e=>e.t>=split);
 assert.equal(grouped.length,alternating.length);
 const counts=(events:typeof c.events)=>{const m=new Map<number,number>();for(const e of events){const pc=pcs([e])[0];m.set(pc,(m.get(pc)??0)+1);}return [...m].sort((a,b)=>a[0]-b[0]);};
 assert.deepEqual(counts(grouped),counts(alternating));
 assert.equal(pcs(grouped.filter(e=>e.t<split/2-1e-8)).length,7);
 assert.equal(pcs(alternating.filter(e=>e.t<split+split/2-1e-8)).length,12);
});
test('whole/pent/whole field sizes are heard in the compiled events',()=>{
 const c=score(load('02-Whole-pent-whole'));const sizes=c.sections!.map((s,i)=>pcs(c.events.filter(e=>e.t>=s.t-1e-8&&e.t<(c.sections![i+1]?.t??Infinity)-1e-8)).length);
 assert.deepEqual(sizes,[6,5,6]);
});
test('gap examples really distinguish 2-gap reservoirs from the 3-gap collection',()=>{
 const gaps=(text:string)=>{const t=parseTuning(text),all=[...t.cents,t.period];return Math.max(...all.slice(1).map((v,i)=>(v-all[i])/100));};
 for(const tuning of ['MAJ','[0 200 400 600 800 1000 1200]','[0 100 300 400 600 700 900 1000 1200]'])assert.equal(gaps(tuning),2);
 assert.equal(gaps('[0 100 400 500 800 900 1200]'),3);
 for(const file of readdirSync('library/chords/macroharmony')){const c=score(readFileSync('library/chords/macroharmony/'+file,'utf8'));assert.ok(c.events.length>0);}
});
