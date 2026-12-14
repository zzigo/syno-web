import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {INTERNAL_SAMPLES,INTERNAL_SAMPLE_ALIASES} from '../src/core/internal-samples';
import {noteNameMidi,midiToHz,pitchedRoots,choosePitched} from '../src/audio/sample-loader';

test('named internal banks compile directly and keep a sample when o sets their pitch',()=>{
  assert.equal(INTERNAL_SAMPLES.piano,'/library/orchestral/04-keyboard/piano/instrument.json');
  assert.equal(INTERNAL_SAMPLES.choir,'/library/orchestral/10-vocal/choir/instrument.json');
  for(const [sound,repo] of Object.entries(INTERNAL_SAMPLES)){
    const c=compile(`s[${sound}]oC4'1`);
    assert.deepEqual(c.diagnostics,[],sound);
    const e=c.events[0];
    assert.equal(e.sample?.repo,repo);
    assert.equal(e.sample?.name,INTERNAL_SAMPLE_ALIASES[sound]??sound);
    assert.equal(e.sampleExplicitFreq,true);
    assert.ok(Math.abs(e.freq.start-261.6255653005986)<1e-9);
  }
  const natural=compile("s[piano]'1").events[0];
  assert.equal(natural.sample?.name,'piano');
  assert.equal(natural.sampleExplicitFreq,false);
  // The sample sequence is not destroyed by a pitch target.
  const mixed=compile("s[piano]o[C4 E4]'1");
  assert.ok(mixed.diagnostics.length>0);
  const melody=compile("keyC=(s[piano]oC4'0.5) keyE=(s[piano]oE4'0.5) keyC keyE");
  assert.deepEqual(melody.diagnostics,[]);
  assert.deepEqual(melody.events.map(e=>Math.round(e.freq.start*100)/100),[261.63,329.63]);
});

test('pitched maps choose the nearest recorded root and transpose with playback rate only',()=>{
  assert.equal(noteNameMidi('C4'),60);
  assert.equal(noteNameMidi('Cs4'),61);
  assert.equal(noteNameMidi('Db4'),61);
  assert.equal(noteNameMidi('Ds1'),27);
  assert.equal(noteNameMidi('C8'),108);
  const roots=pitchedRoots({C4:'C4.mp3',Fs4:'Fs4.mp3',C5:'C5.mp3'},'/samples/lib/test/');
  assert.deepEqual(roots.map(r=>r.midi),[60,66,72]);
  const near=choosePitched(roots,undefined,midiToHz(65));
  assert.equal(near?.rootMidi,66);
  assert.equal(near?.url,'/samples/lib/test/Fs4.mp3');
  assert.ok(Math.abs((near?.rate??0)-2**(-1/12))<1e-12);
  const natural=choosePitched(roots,undefined,undefined);
  assert.equal(natural?.rootMidi,60);
  assert.equal(natural?.rate,1);
  const variant=pitchedRoots({C4:['one.mp3','two.mp3']},'/samples/lib/test/');
  assert.equal(choosePitched(variant,1,midiToHz(60))?.url,'/samples/lib/test/two.mp3');
});
