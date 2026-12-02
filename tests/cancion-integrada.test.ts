import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile,eventData} from '../src/core/parser';

const source=readFileSync(new URL('../library/pieces/2026-syNo-Cancion-integrada/Cancion-integrada.syn',import.meta.url),'utf8');

test('Cancion integrada is an 80-bar song at 120 BPM with six balanced sections and zero diagnostics',()=>{
 const score=compile(source);
 assert.deepEqual(score.diagnostics,[]);
 assert.ok(Math.abs(score.duration-160)<1e-8);
 assert.equal(score.title,'Cancion integrada · Song architecture');
 assert.equal(score.outputBuses.length,6);
 assert.ok(score.events.length>1000&&score.events.length<2048);

 const expectedBars=[8,16,16,16,16,8];
 score.outputBuses.forEach((b,i)=>{
  assert.ok(Math.abs(b.dur-expectedBars[i]*2)<1e-8,`Bus ${i} duration expected ${expectedBars[i]*2}, got ${b.dur}`);
 });
 assert.deepEqual(eventData(score),eventData(compile(source)));
});

test('voice, chords, lead solo, bass and electronic effects coexist with layer separation',()=>{
 const score=compile(source);
 const lyricEvents=score.events.filter(e=>e.lyrics);
 assert.ok(lyricEvents.length>=10);
 assert.ok(lyricEvents.every(e=>e.lyrics?.captions));
 assert.ok(lyricEvents.some(e=>e.vocoderMix));

 // Chords with e1322 envelope are present in all sections
 const chordNotes=score.events.filter(e=>e.wave==='s'&&e.envelope==='1322');
 assert.ok(chordNotes.length>=500);

 // Solo lead notes are present (saw/triangle with e0283 or e0193 and delay)
 const soloNotes=score.events.filter(e=>e.delay!==undefined&&(e.envelope==='0283'||e.envelope==='0193'));
 assert.ok(soloNotes.length>=100);

 // Drums (noise bursts and downward s pitch sweeps)
 const noiseHats=score.events.filter(e=>e.wave==='n');
 assert.ok(noiseHats.length>=400);

 // Bass lines (a and q waves below 100 Hz)
 const bassNotes=score.events.filter(e=>(e.wave==='a'||e.wave==='q')&&e.freq.start<=85);
 assert.ok(bassNotes.length>=200);

 // Electronic feedback chamber circuit is present
 assert.equal(score.feedback.length,1);
});

test('solo section exposes lead and effects while intro and outro taper rhythmic mass',()=>{
 const score=compile(source);
 // Intro (0-16s) has no heavy kick or sub bass
 const introBass=score.events.filter(e=>e.t<16&&(e.wave==='a'||e.wave==='q')&&e.freq.start<=85);
 assert.equal(introBass.length,0);

 // Solo section (80-112s) contains solo leads, risers and glitch chirps
 const soloEvents=score.events.filter(e=>e.t>=80&&e.t<112);
 assert.ok(soloEvents.some(e=>e.freq.start>1000));
 assert.ok(soloEvents.some(e=>e.delay!==undefined));
});
