import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile} from '../src/core/parser';
import {notatable,notationOf,staticNotation} from '../src/core/notation';

const ok=(source:string)=>{
 const score=compile(source,3181);
 assert.deepEqual(score.diagnostics,[],source);
 return score;
};
const notes=(source:string)=>notationOf(ok(source),{markedOnly:true}).staves.flatMap(s=>s.lanes.flatMap(l=>l.notes));
const path=new URL('../library/orchestral/05-free-reeds/bandoneon/Fuga-y-Misterio.syn',import.meta.url);
const file=readFileSync(path,'utf8');
const fuga='!b144\n'+file.slice(file.indexOf('{ban_'));

test('marked pitched samples reach scroll and single-event score notation',()=>{
 for(const head of ['ban','bandoneon','piano','pno','choir','cho']){
  const source=`!b120 ${head}_[pc -e 0 4]:n8`;
  const score=ok(source),model=notationOf(score,{markedOnly:true});
  assert.equal(score.events.length,3);
  assert.ok(score.events.every(e=>e.scoreMark&&notatable(e)));
  assert.equal(model.staves.length,1);
  assert.equal(notes(source).length,3);
  assert.ok(staticNotation(score,score.events[0])?.staves.length);
 }
 const model=notationOf(ok('ban_[pc 04]:n8 piano_[pc 04]:n8 s_440'),{markedOnly:true});
 assert.deepEqual(model.staves.map(s=>s.label),['bandoneon','piano','sine']);
 assert.deepEqual(notes('ban_[pc 0]:n8 ban[pc 4]:n8').flatMap(n=>n.spellings.map(s=>s.key)),['c/4']);
});

test('unpitched samples stay out of Score even when marked',()=>{
 const score=ok('ban.breath_ ban.btn.l_ ban.lija_ s_[amen] ban_[pc 0]:n8');
 const model=notationOf(score,{markedOnly:true});
 assert.deepEqual(score.events.map(notatable),[false,false,false,false,true]);
 assert.equal(model.skipped,4);
 assert.deepEqual(model.staves.map(s=>s.label),['bandoneon']);
});

test('the saved marked compact Fuga projects all pitched events into Score',()=>{
 const score=ok(fuga),model=notationOf(score,{markedOnly:true});
 assert.equal(score.events.length,108);
 assert.equal(model.skipped,0);
 assert.equal(model.staves.length,1);
 assert.equal(model.staves[0].label,'bandoneon');
 assert.deepEqual(new Set(model.staves.flatMap(s=>s.lanes.flatMap(l=>l.notes.flatMap(n=>n.eventIds)))),new Set(score.events.map(e=>e.id)));
});

test('s/t/a/q reuse pc bandoneon notation with layer selectors ignored and rhythm intact',()=>{
 const bandoneon=ok(fuga);
 for(const head of ['s','t','a','q']){
  const source=fuga.replace('ban_',head+'_'),score=ok(source);
  assert.equal(score.duration,bandoneon.duration);
  assert.deepEqual(score.events.map(e=>[e.t,e.dur,e.freq.start,e.freq.end]),bandoneon.events.map(e=>[e.t,e.dur,e.freq.start,e.freq.end]));
  assert.ok(score.events.every(e=>e.wave===head&&!e.sample&&e.scoreMark));
  assert.ok(notes(source).length>0);
  assert.deepEqual(ok(`${head}_[pc -e.stacc 0 4.sus]:n8`).events.map(e=>e.freq.start),ok(`${head}_[pc -e 0 4]:n8`).events.map(e=>e.freq.start));
 }
});

test('ignored selectors are restricted to known bandoneon layers in tonal pc frequency lists',()=>{
 assert.ok(compile('s_[pc -e.unknown]:n8').diagnostics.length);
 assert.ok(compile('s_[n4 b3.stacc]:n8').diagnostics.length);
 assert.ok(compile('s220f[pc 04.stacc]').diagnostics.length);
 assert.equal(ok('ban_[pc 04.stacc]:n8').events.at(-1)?.sample?.name,'ban_stacc_f');
 // Ordinary numeric sequence durations remain proportional.
 assert.deepEqual(ok("s[220'2 330'1]").events.map(e=>+e.dur.toFixed(6)),[0.666667,0.333333]);
});

test('Desordre sends every piano event to Score and inherits its written room',()=>{
 const file=readFileSync(new URL('../library/pieces/1985-Gyorgy-Ligeti-Desordre/Desordre.syn',import.meta.url),'utf8');
 const score=ok(file);
 assert.equal(score.title,'Desordre pour piano');
 const midi=(hz:number)=>Math.round(69+12*Math.log2(hz/440));
 assert.deepEqual(score.events.filter(event=>event.t===0&&event.pan.start>0).map(event=>midi(event.freq.start)).sort((a,b)=>a-b),[59,71],'right hand B3+B4');
 assert.deepEqual(score.events.filter(event=>event.t===0&&event.pan.start<0).map(event=>midi(event.freq.start)).sort((a,b)=>a-b),[51,63],'left hand D#3+D#4');
 const pulse=30/252;
 assert.deepEqual(score.events.filter(event=>Math.abs(event.t-pulse)<1e-8&&event.pan.start>0).map(event=>midi(event.freq.start)),[60],'first right passing note C4, not C5');
 assert.deepEqual(score.events.filter(event=>Math.abs(event.t-pulse)<1e-8&&event.pan.start<0).map(event=>midi(event.freq.start)),[54],'first left passing note F#3, not F#4');
 const base=ok(file.replace(/pno_\[n4\n[\s\S]*?\]v2\.8p-?0\.35\n/g,''));
 const held=base.events.filter(event=>Math.abs(event.volume.start-2.8)<1e-8);
 assert.equal(score.events.length,base.events.length+held.length);
 assert.equal(score.duration,base.duration);
 for(const note of base.events){
  assert.ok(score.events.some(event=>Math.abs(event.t-note.t)<1e-8&&Math.abs(event.dur-note.dur)<1e-8&&event.pan.start===note.pan.start&&Math.abs(event.freq.start-note.freq.start)<1e-8),'base note retained');
 }
 for(const note of held){
  assert.ok(score.events.some(event=>Math.abs(event.t-note.t)<1e-8&&Math.abs(event.dur-note.dur)<1e-8&&event.pan.start===note.pan.start&&Math.abs(event.freq.start-2*note.freq.start)<1e-8),'held octave follows the complete phrase');
 }
 assert.ok(score.events.length>2000);
 assert.ok(score.events.every(event=>event.scoreMark&&notatable(event)&&event.reverb===5));
 const model=notationOf(score,{markedOnly:true});
 assert.equal(model.skipped,0);
 assert.deepEqual(new Set(model.staves.flatMap(staff=>staff.lanes.flatMap(lane=>lane.notes.flatMap(note=>note.eventIds)))),new Set(score.events.map(event=>event.id)));
});
