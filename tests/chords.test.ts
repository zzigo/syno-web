import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {parseChord,voiceChord,chordRanges,chordTokens} from '../src/core/chords';
import {stripScoreComments,lyricRanges} from '../src/core/lyrics';
import {numberRoles} from '../src/core/number-roles';
import {contextCommandAt} from '../src/core/context-command';
import {readFileSync} from 'node:fs';
const midi=(hz:number)=>Math.round(69+12*Math.log2(hz/440));
const pcs=(name:string)=>parseChord(name).tones;
function score(source:string){const c=compile(source);assert.deepEqual(c.diagnostics,[],source);return c;}
test('maj7 and M7 are aliases of the major seventh 7+',()=>{
 assert.deepEqual(parseChord('cmaj7').tones,parseChord('c7+').tones);
 assert.deepEqual(parseChord('cM7').tones,parseChord('c7+').tones);
 assert.deepEqual(parseChord('cmaj9').tones,parseChord('c7+9').tones);
 assert.deepEqual(parseChord('cmaj7/e').tones,parseChord('c7+').tones);
 assert.equal(parseChord('cmaj7/e').bass,4);
});

test('chord roots, flats, inversions and conventional altered extensions',()=>{
 assert.equal(parseChord('db').root,1);assert.equal(parseChord('bb').root,10);assert.equal(parseChord('b').root,11);
 assert.deepEqual(pcs('g7'),[7,11,2,5]);assert.deepEqual(pcs('g7+'),[7,11,2,6]);
 assert.deepEqual(pcs('g9-'),[7,11,2,5,8]);assert.deepEqual(pcs('g5+'),[7,11,3]);
 assert.ok(pcs('g11+').includes(1));assert.ok(pcs('g13+').includes(5));
 assert.deepEqual(pcs('g.#11'),[7,11,2,1]);assert.equal(parseChord('e6/g#').bass,8);
 assert.deepEqual(pcs('cm'),[0,3,7]);assert.deepEqual(pcs('f#4'),[6,11,1]);
 assert.throws(()=>parseChord('g99'));assert.throws(()=>parseChord('c/zz'));
});
test('explicit alberti keeps two complementary hands in continuous mode',()=>{
 const c=score("!b60 !sc s[c c]'alberti");assert.equal(c.duration,4);assert.equal(c.events.length,8);
 const byTime=Array.from({length:4},(_,i)=>c.events.filter(e=>e.t===i).map(e=>midi(e.freq.start)));
 const v=voiceChord(parseChord('c'));
 assert.deepEqual(byTime,[[v.left[0],v.right.at(-1)],[v.left.at(-1),v.right[0]],[v.left[1],v.right.at(-1)],[v.left.at(-1),v.right[0]]]);
 assert.ok(c.events.every(e=>e.sequence?.mode==='articulated'&&e.dur===1));
});
test('chord lists default to a sustained pad and keep alberti as a parameter',()=>{
 const pad=score('!b60 s[c c]');
 const explicit=score("!b60 s[c c]'pad");
 const alberti=score("!b60 s[c c]'alberti");
 assert.deepEqual(pad.events.map(e=>[e.t,e.dur,e.freq.start]),explicit.events.map(e=>[e.t,e.dur,e.freq.start]));
 assert.ok(alberti.events.length>pad.events.length);
});
test('voicing avoids duplicated thirds and only doubles root or fifth',()=>{
 for(const name of ['c','cm','g7','g7+','g9-','g5+','g11+','e6/g#','c/d','b/d#','db','bb']){
  const chord=parseChord(name),v=voiceChord(chord),notes=[...v.left,...v.right].map(n=>n%12);
  assert.ok(v.left.length>=2&&v.left.length<=3);assert.ok(v.right.length>=2&&v.right.length<=3);
  assert.equal(v.left[0]%12,chord.bass);
  if(chord.third!==undefined)assert.equal(notes.filter(pc=>pc===chord.third).length,1,name);
  const fifth=chord.tones.find(t=>t!==chord.root&&t!==chord.third&&(t-chord.root+12)%12>=6&&(t-chord.root+12)%12<=8);
  for(const tone of new Set(notes))if(notes.filter(n=>n===tone).length>1)assert.ok(tone===chord.root||tone===fifth,name);
 }
});
test('exact requested modifier-first list, # accidentals and following comments survive',()=>{
 const source="se1322[c a#4 a2 e6/g# g.#11 b/d# d.#11 c#4 c#]v1r3'2'alberti # comment\nt220'1";
 const c=score(source);assert.equal(c.events.length,65);assert.ok(c.events.filter(e=>e.wave==='s').every(e=>e.wave==='s'&&e.envelope==='1322'&&e.reverb===3));
 assert.ok(c.canonical.includes('g.#11'));assert.ok(!c.canonical.includes('comment'));assert.ok(c.canonical.endsWith("t220'1"));
 assert.equal(stripScoreComments('s[c c# db] # tail'),'s[c c# db] ');
 const named=score("se=(s220'1)\nse");assert.equal(named.events.length,1);
});
test('minor, diminished aliases, and slash chords with flats or alterations resolve cleanly',()=>{
 const source="s[c c7/bb a7/g c#dim7/Bb c#dim7/g cm c- c-7 cm7 cd cdim cd7 c7d cdim7]";
 const score=compile(source);
 assert.deepEqual(score.diagnostics,[]);
 assert.ok(score.events.length>0);
});

test('noise resonators n[c ...] compile into modal bandpass resonant chord events',()=>{
 const source="ne1322[c c7/bb a7/g c#dim7/Bb c#dim7/g]v0.8r3'alberti";
 const score=compile(source);
 assert.deepEqual(score.diagnostics,[]);
 assert.equal(score.events.length,32);
 assert.ok(score.events.every(e=>e.wave==='n'&&e.chord!==undefined));
 assert.ok(score.events.every(e=>e.freq.start>=20&&e.freq.start<=20000));
});

test('chord context protects lyrics, comments, highlighting tokens and editable number roles',()=>{
 const source="s[c c c#4 g7/f]v2 # chord comment\nl[hello # verse]'2";
 assert.equal(chordRanges(source).length,1);const tokens=chordTokens(source);
 assert.deepEqual(tokens.map(t=>source.slice(t.from,t.to)),['c','c','c#4','g7/f']);
 assert.equal(tokens[0].selector,true);assert.equal(tokens[1].selector,false);
 assert.equal(numberRoles(source).filter(r=>r.text==='4'||r.text==='7').length,0);
 assert.equal(lyricRanges(source).length,1);assert.equal(contextCommandAt(source,source.indexOf('g7'))?.name,'Chord · g7/f');
 assert.equal(chordRanges('# s[c c#]\ns220').length,0);
 assert.equal(chordRanges('l[literal [c c#] text]').length,0);
});
test('nested cells, rests, functions, finite loops, FM and shared effects compose',()=>{
 const a=score("tone=(se1322[c c ~ [f g7]]:s55i2v0.8'n1'alberti)\n{(tone)2}r4");
 assert.equal(a.events.length,48);assert.equal(a.outputBuses.length,1);assert.ok(a.events.every(e=>e.outputBus!==undefined&&e.modulation?.start===55&&e.index.start===2));
 assert.equal(a.duration,24);
 for(const invalid of ["n1[c c]","i1[c c]","s220f[c c]","s220p[c c]","s[c g99]","s[c h]","s[c]","s[c c/]"]){assert.ok(compile(invalid).diagnostics.length,invalid);}
});
test('growth stays in the chord field and compilation/export remains deterministic',()=>{
 const source="G034@pof s[c c]v0.3'1",a=score(source),b=score(source);
 assert.deepEqual(a.events,b.events);assert.ok(a.events.every(e=>[0,4,7].includes(midi(e.freq.start)%12)));assert.ok(a.events.some(e=>e.node));
});
test('new library examples compile with bounded polyphony and durations',()=>{
 for(const file of ['01-First-chord','02-Bass-inversions','03-Alterations','04-Timbral-hands','05-Progression','06-Growth','07-Named-collections','08-Suspended-alterations','09-Random-and-unions','10-Biomorphic-growth']){const c=score(readFileSync(`library/chords/${file}.syn`,'utf8'));assert.ok(c.events.length>0);assert.ok(c.duration>0);}
});

test('biomorphic growth in chord fields compiles with G, A, H, S and snaps to chord attractors',()=>{
 const source=readFileSync('library/chords/10-Biomorphic-growth.syn','utf8');
 const s=score(source);
 assert.deepEqual(s.diagnostics,[]);
 assert.ok(s.events.length>=300&&s.events.length<=1024);
 assert.ok(Math.abs(s.duration-35.52)<1e-2);
 assert.ok(s.events.some(e=>e.growthInstance!==undefined));
 assert.ok(s.events.some(e=>e.node));
});

test('chords default to 60 BPM, explicit tempo and chord times override without changing old sequences',()=>{
 assert.equal(score('s[c c f]').duration,8);assert.equal(score("s[c c]:n1").duration,4);
 assert.equal(score('!b120 s[c c f]').duration,4);assert.equal(score("s[c c f]:1").duration,2);
 assert.equal(score("s[220 330]:n4").duration,1);
});

test('nested C is a chord, not a second mode selector; chord tempo does not leak',()=>{
 assert.equal(score("s[c [c f]]:2'alberti").events.length,16);
 const c=score("s[c c] t220'n4");assert.equal(c.events.find(e=>e.wave==='t')?.dur,.5);
 assert.equal(score("s220'n4 s[c c]").events.find(e=>e.wave==='s'&&e.freq.start===220)?.dur,.5);
});

test('supplied suspended/altered progressions retain each distinctive chord tone',()=>{
 assert.deepEqual(parseChord('c.2/e').tones,[0,2,7]);assert.equal(parseChord('c.2/e').bass,4);assert.equal(parseChord('c.2/e').third,undefined);
 assert.deepEqual(parseChord('c2/e').tones,[0,4,7,2]);
 assert.deepEqual(parseChord('fm11').tones,[5,8,0,3,7,10]);
 assert.deepEqual(parseChord('ab7+9').tones,[8,0,3,7,10]);
 assert.deepEqual(parseChord('f7+').tones,[5,9,0,4]);
 for(const symbol of ['g7.#9.#5','e7.#9.#5']){const chord=parseChord(symbol),intervals=chord.tones.map(t=>(t-chord.root+12)%12);assert.deepEqual([...intervals].sort((a,b)=>a-b),[0,3,4,8,10]);assert.ok(!intervals.includes(7));}
 const c=score(readFileSync('library/chords/08-Suspended-alterations.syn','utf8'));assert.equal(c.events.length,47);assert.equal(c.duration,32);
 const first=c.events.filter(e=>e.t<4).map(e=>midi(e.freq.start)%12);assert.ok(first.includes(4));assert.equal(midi(c.events[0].freq.start)%12,4);
 const symbols=['c.2/e','fm11','ab7+9','g7.#9.#5','e7.#9.#5','f7+','ab7+9','g7.#9.#5'];
 symbols.forEach((symbol,i)=>{const chord=parseChord(symbol),pcs=[...new Set(c.events.filter(e=>e.t>=i*4&&e.t<(i+1)*4).map(e=>midi(e.freq.start)%12))];assert.deepEqual(pcs.sort((a,b)=>a-b),[...new Set([...chord.tones,chord.bass])].sort((a,b)=>a-b),symbol);});
 for(const symbol of ['g7.#9.#9','c..2','g7.#3'])assert.throws(()=>parseChord(symbol));
});

test('alterations after a chord quality need no dots; root accidentals remain distinct',()=>{
 for(const [short,long] of [['g7#9#5','g7.#9.#5'],['e7#9#5','e7.#9.#5'],['g7b9b5','g7.b9.b5']])assert.deepEqual(parseChord(short).tones,parseChord(long).tones);
 assert.equal(parseChord('g#11').root,8);assert.equal(parseChord('g.#11').root,7);
 assert.equal(score("s[c g7#9#5 e7#9#5 g7b9b5]'alberti").events.length,24);
});

test('chord playback ranges individualize each chord token instead of underlining the entire line',()=>{
 const source="s[c c7/bb a7/g c#dim7/Bb c#dim7/g]v1r2'alberti";
 const c=score(source);
 assert.equal(c.events.length,32);
 const tokens=['c7/bb','a7/g','c#dim7/Bb','c#dim7/g'];
 for(const token of tokens){
  const from=source.indexOf(token),to=from+token.length;
  const matching=c.events.filter(e=>e.soundRange?.from===from&&e.soundRange?.to===to);
  assert.equal(matching.length,8,`Expected 8 events for chord token ${token}`);
  assert.ok(matching.every(e=>e.traces.some(t=>t.from===from&&t.to===to)));
 }
});
