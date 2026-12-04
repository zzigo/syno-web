import test from 'node:test';
import assert from 'node:assert/strict';
import {compile,eventData} from '../src/core/parser';
import {spellHz,beatAt,secondsAtBeat,notationOf,staticNotation,splitBeats,durationName} from '../src/core/notation';

test('pitch spelling lands on a quarter-tone grid, not on equal temperament',()=>{
 assert.deepEqual(spellHz(440),{letter:'a',octave:4,alter:'none',key:'a/4',midi:69,cents:0});
 assert.equal(spellHz(82.41).key,'e/2');
 const third=spellHz(275);
 assert.equal(third.letter,'c');assert.equal(third.alter,'#');assert.equal(third.cents,-14,'a just major third is 14 cents flat of C#');
 // 400 Hz is 15 cents under the quarter-sharp mark above G: it is a quarter tone.
 const quarter=spellHz(400);
 assert.equal(quarter.letter,'g');assert.equal(quarter.alter,'+');assert.equal(quarter.cents,-15);
 assert.equal(spellHz(207.65).alter,'#','G#/Ab stays a semitone alteration');
});

test('the tempo map converts seconds to beats and back',()=>{
 const score=compile("!b60\ns440'1v3");
 assert.equal(beatAt(score,1),1,'one second at 60 BPM is one beat');
 assert.ok(Math.abs(secondsAtBeat(score,2)-2)<1e-9);
 assert.equal(beatAt(score,0.5),0.5);
});

test('a score becomes one staff per voice with a sixteenth grid',()=>{
 const s=compile("!b96\ns440'1v3\n0.5s220'0.5");
 const model=notationOf(s);
 assert.equal(model.staves.length,1);
 assert.equal(model.staves[0].lanes.length,2,'overlapping lines stay separate lanes');
 const notes=model.staves[0].lanes.flatMap(lane=>lane.notes);
 assert.deepEqual(notes.map(note=>[note.beat,note.beats]),[[0,1.5],[0.75,0.75]]);
 assert.equal(model.exact,true);
 assert.equal(model.beats,4);
});

test('near-simultaneous onsets become one chord: a strum is not five notes',()=>{
 const model=notationOf(compile("!b96\nk[c am7],12,0.2,n'strum.03'2v4"));
 const notes=model.staves.flatMap(staff=>staff.lanes.flatMap(lane=>lane.notes));
 assert.equal(notes.length,1);
 assert.equal(notes[0].spellings.length,5);
 assert.equal(notes[0].eventIds.length,5);
});

test('unpitched material is counted, not drawn',()=>{
 const model=notationOf(compile("!b96\nn1v3'1\ns440'1v3"));
 assert.equal(model.staves.length,1);
 assert.equal(model.skipped,1);
});

test('lengths split into standard values and the static mode frames one event',()=>{
 assert.deepEqual(splitBeats(3.25),[{name:'h',dots:1},{name:'16',dots:0}]);
 assert.deepEqual(splitBeats(1.5),[{name:'q',dots:1}]);
 assert.equal(durationName(1.5).dots,1);
 const score=compile("!b96\ns440'1v3");
 const single=staticNotation(score,score.events[0])!;
 assert.equal(single.beats,4);
 assert.equal(single.staves[0].lanes[0].notes[0].beat,0);
 assert.equal(single.staves[0].lanes[0].notes[0].spellings[0].key,'a/4');
});

test('the projection is deterministic for the same score',()=>{
 const source="!b90\n;intro\nk330,12,0.2,n'1.5v4\nk[c am7 f],12,0.2,n'strum.02'2v4";
 assert.deepEqual(notationOf(compile(source,3181)),notationOf(compile(source,3181)));
});

test('an atom carrying _ sends only that line to the score',()=>{
 const score=compile("!b96\ns_440'1v3\n2s220'1v3\n4(s_330 s_392)");
 assert.deepEqual(score.diagnostics,[]);
 assert.deepEqual(score.events.sort((a,b)=>a.t-b.t).map(event=>event.scoreMark??false),[true,false,true,true]);
 const all=notationOf(score),marked=notationOf(score,{markedOnly:true});
 assert.equal(all.staves.flatMap(s=>s.lanes.flatMap(l=>l.notes)).length,4,'the long note is split at the barline');
 assert.equal(marked.staves.flatMap(s=>s.lanes.flatMap(l=>l.notes)).length,2,'only the marked statement and its chord');
 // Marking is display only: the musical event data is identical.
 assert.deepEqual(eventData(compile("!b96\ns440'1v3")),eventData(compile("!b96\ns_440'1v3")));
});

test('the marker works on named calls without changing their events',()=>{
 const score=compile("gt=k*(220)\ngt_\ngt330");
 assert.deepEqual(score.diagnostics,[]);
 assert.equal(score.events.length,2);
 assert.equal(score.events[0].scoreMark,true);
 assert.equal(score.events[1].scoreMark,undefined);
});

test('a stepped continuous sequence becomes one note per step',()=>{
 const s=compile("!b96 !sc\ns_[n a b c]:n8");assert.deepEqual(s.diagnostics,[]);
 assert.equal(s.events.length,1,'the compiler still merges it into one voice');
 const notes=notationOf(s,{markedOnly:true}).staves.flatMap(staff=>staff.lanes.flatMap(lane=>lane.notes));
 assert.deepEqual(notes.map(note=>[+note.beat.toFixed(2),note.spellings[0].letter]),[[0,'a'],[.5,'b'],[1,'c']]);
});

test('a named instrument takes a pitch list',()=>{
 const s=compile("!b96\nvn=k*(196),16,*(0.2),r\nvn_[n c d e]'n8");
 assert.deepEqual(s.diagnostics,[]);
 assert.deepEqual(s.events.map(event=>[+event.t.toFixed(2),Math.round(event.freq.start)]),[[0,262],[0.31,294],[0.63,330]]);
 assert.equal(s.events.every(event=>event.scoreMark),true);
});

test('the arpeggio family is highlighted in amber with its parts tinted', async () => {
  const {syntaxSpans} = await import('../src/editor/syntax');
  const source = "s[cm]'arp5s014235?'n1 a[cm]'bass'n1\n# 'arp5s stays a comment";
  const spans = syntaxSpans(source);
  const slice = (from: number, to: number) => source.slice(from, to);
  const byClass = (cls: string) => spans.filter(span => span.cls === cls).map(span => slice(span.from, span.to));
  assert.deepEqual(byClass('syno-arp'), ["'arp"]);
  assert.deepEqual(byClass('syno-arp-number'), ['5']);
  assert.deepEqual(byClass('syno-arp-mode'), ['s']);
  assert.deepEqual(byClass('syno-arp-order'), ['014235']);
  assert.deepEqual(byClass('syno-arp-random'), ['?']);
  assert.deepEqual(byClass('syno-arp-bass'), ["'bass"]);
  assert.equal(spans.filter(span => span.cls.startsWith('syno-arp') && span.from > source.indexOf('#')).length, 0);
});
