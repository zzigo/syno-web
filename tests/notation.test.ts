import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {spellHz,beatAt,secondsAtBeat,notationOf,staticNotation,splitBeats,durationName} from '../src/core/notation';

test('pitch spelling names the equal-tempered nearest note and reports cents',()=>{
 assert.deepEqual(spellHz(440),{key:'a/4',midi:69,cents:0});
 assert.equal(spellHz(275).key,'c#/4');
 assert.equal(spellHz(275).cents,-14,'275 Hz is a just major third, 14 cents flat');
 assert.equal(spellHz(82.41).key,'e/2');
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
