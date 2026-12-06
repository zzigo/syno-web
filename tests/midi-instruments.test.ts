import test from 'node:test';
import assert from 'node:assert/strict';
import {extractMidiInstrumentSources} from '../src/core/midi-instruments';

test('MIDI instrument definitions keep their source length and record fields',()=>{
 const source="instA=sm1nvm1v\ns220'1";
 const out=extractMidiInstrumentSources(source);
 assert.equal(out.source.length,source.length);
 assert.equal(out.instruments.length,1);
 assert.equal(out.instruments[0].name,'instA');
 assert.equal(out.instruments[0].channel,1);
 assert.equal(out.instruments[0].velocityFromKey,true);
 assert.equal(out.instruments[0].gateFromKey,false);
 assert.equal(out.instruments[0].fields.length,2);
 assert.match(out.source,/instA=s300v0\.1/);
 assert.ok(out.source.endsWith("s220'1"));
});

test('spaced definitions and the gate field are recognised',()=>{
 const out=extractMidiInstrumentSources("x = sm2n v m2v 'm2g");
 assert.equal(out.instruments[0].channel,2);
 assert.equal(out.instruments[0].gateFromKey,true);
});

test('a velocity field without gate adds the default duration arp needs',()=>{
 const out=extractMidiInstrumentSources("instA=sm1nvm1v'arp7'/2)3");
 assert.match(out.source,/s300v0\.1'1'arp7/);
});

test('ordinary sounds and MIDI note literals are untouched',()=>{
 assert.equal(extractMidiInstrumentSources("s220'1").instruments.length,0);
 assert.equal(extractMidiInstrumentSources("s[m1n]").instruments.length,0);
});
