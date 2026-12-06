import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';

test('a MIDI instrument definition and call become a live template, not a written event',()=>{
 const score=compile("instA=sm1nvm1v\ninstA");
 assert.deepEqual(score.diagnostics,[]);
 assert.equal(score.events.length,0);
 assert.deepEqual(score.midiChannels,[1]);
 assert.equal(score.midiInstruments?.length,1);
 const instrument=score.midiInstruments![0];
 assert.equal(instrument.name,'instA');
 assert.equal(instrument.channel,1);
 assert.equal(instrument.velocityFromKey,true);
 assert.equal(instrument.events.length,1);
 assert.equal(instrument.events[0].wave,'s');
 assert.ok(instrument.fields.some(field=>field.field==='n'));
 assert.ok(instrument.fields.some(field=>field.field==='v'));
});

test('a written arp inside the instrument template is preserved',()=>{
 const score=compile("instA=sm1nvm1v'arp7'/2)3\ninstA");
 assert.deepEqual(score.diagnostics,[]);
 assert.equal(score.midiInstruments?.[0].events.length,3);
 assert.deepEqual(score.midiInstruments?.[0].events.map(e=>Math.round(e.t*1000)),[0,500,1000]);
});

test('the gate field is recorded',()=>{
 const score=compile("instA=sm1nvm1v'm1g\ninstA");
 const instrument=score.midiInstruments?.[0];
 assert.equal(instrument?.gateFromKey,true);
});
