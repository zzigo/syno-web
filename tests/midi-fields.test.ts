import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyMidiState,invertMidiField,midiFieldValue} from '../src/core/midi-fields';

test('n is the MIDI note; N is normalized; v and V are velocity scales',()=>{
 const state=emptyMidiState();
 assert.equal(midiFieldValue('n',69,100,1,state),69);
 assert.equal(midiFieldValue('N',127,100,1,state),9);
 assert.ok(Math.abs(midiFieldValue('v',60,127,1,state)-9)<1e-9);
 assert.equal(midiFieldValue('V',60,127,1,state),127);
 assert.equal(midiFieldValue('c',60,100,4,state),4);
});

test('! inverts inside each field domain',()=>{
 assert.equal(invertMidiField('n',60),67);
 assert.equal(invertMidiField('N',2),7);
 assert.equal(invertMidiField('v',3),6);
 assert.equal(invertMidiField('V',100),27);
 assert.equal(invertMidiField('b',-.5),.5);
});

import {compile} from '../src/core/parser';
import {mapMidiTemplate} from '../src/core/midi-fields';

test('field templates map note/velocity and invert inside their domain',()=>{
 const inverted=compile("instA=sm1.n!vm1.v!\ninstA").midiInstruments![0];
 const mapped=mapMidiTemplate(inverted.events[0],inverted.fields,60,127,1,emptyMidiState());
 assert.ok(Math.abs(mapped.freq.start - 440*2**((67-69)/12)) < 1e-9);
 assert.equal(mapped.volume.start,0);
});

test('n and N let the same definition cross-map note and velocity',()=>{
 const cross=compile("instA=sm1.Vvm1.N\ninstA").midiInstruments![0];
 const mapped=mapMidiTemplate(cross.events[0],cross.fields,60,100,1,emptyMidiState());
 assert.equal(mapped.freq.start,100);
 assert.ok(Math.abs(mapped.volume.start - 60/127*9) < 1e-9);
});

test('CC, bend, channel and program fields read the live MIDI state',()=>{
 const state=emptyMidiState();
 state.cc.set(74,127);state.lastCC=64;state.bend=8192;state.program=7;state.aftertouch=127;
 assert.equal(midiFieldValue('cc74',60,100,1,state),9);
 assert.equal(midiFieldValue('cc',60,100,1,state),64/127*9);
 assert.equal(midiFieldValue('b',60,100,1,state),1);
 assert.equal(midiFieldValue('B',60,100,1,state),8192);
 assert.equal(midiFieldValue('p',60,100,1,state),7);
 assert.equal(midiFieldValue('A',60,100,1,state),127);
});

test('compact m1n still maps MIDI note 69 to 440 Hz',()=>{
 const instrument=compile("instA=sm1nvm1v\ninstA").midiInstruments![0];
 const mapped=mapMidiTemplate(instrument.events[0],instrument.fields,69,127,1,emptyMidiState());
 assert.ok(Math.abs(mapped.freq.start-440)<1e-9);
 assert.ok(Math.abs(mapped.volume.start-9)<1e-9);
});
