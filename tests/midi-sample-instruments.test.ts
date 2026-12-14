import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile} from '../src/core/parser';
import {extractMidiInstrumentSources} from '../src/core/midi-instruments';
import {emptyMidiState,mapMidiTemplate} from '../src/core/midi-fields';
import {INTERNAL_SAMPLES,midiSampleBankCandidates,resolveMidiSampleBank} from '../src/core/internal-samples';
import {syntaxSpans} from '../src/editor/syntax';

const spec=JSON.parse(readFileSync(new URL('../library/orchestral/05-free-reeds/bandoneon/instrument.json',import.meta.url),'utf8'));
function expectedSlice(bank:string,targetHz:number){
  const slices=spec._syno.banks[bank].slices as Record<string,{midi:number;start:number;duration:number}>;
  const target=69+12*Math.log2(targetHz/440);
  return Object.values(slices).sort((a,b)=>a.midi-b.midi)
    .reduce((best,current)=>Math.abs(current.midi-target)<Math.abs(best.midi-target)?current:best);
}

test('sample heads are extracted as live MIDI templates with note and volume fields',()=>{
  const source="instB=banm1nvm1v\ninstB";
  const out=extractMidiInstrumentSources(source);
  assert.equal(out.source.length,source.length);
  assert.equal(out.instruments.length,1);
  assert.equal(out.instruments[0].channel,1);
  assert.equal(out.instruments[0].velocityFromKey,true);
  assert.deepEqual(out.instruments[0].fields.map(field=>[field.field,field.param]),[['n','freq'],['v','volume']]);
  assert.deepEqual(out.instruments[0].sample,{});
  assert.match(out.source,/instB=ban300v0\.1\ninstB/);
  const bank=extractMidiInstrumentSources("instB=ban_sus_pm1nvm1v");
  assert.deepEqual(bank.instruments[0].sample,{fixedLayer:'p',preferredBank:'ban_sus_p'});
  const choir=extractMidiInstrumentSources("instC=choir.ahm1nvm1v");
  assert.equal(choir.instruments[0].fields[0].param,'freq');
});

test('ban, piano and sine templates compile together on one MIDI channel',()=>{
  const score=compile("!mdev5\ninstA=sm1nvm1v'arp7'/2)3\ninstA\ninstB=banm1nvm1v\ninstB\ninstC=pianom1nvm1v\ninstC");
  assert.deepEqual(score.diagnostics,[]);
  assert.equal(score.events.length,0);
  assert.equal(score.midiInstruments?.length,3);
  assert.deepEqual(score.midiInstruments?.map(instrument=>instrument.channel),[1,1,1]);
  assert.equal(score.midiInstruments?.[0].events.length,3);
  assert.equal(score.midiInstruments?.[1].sample?.fixedLayer,undefined);
  assert.equal(score.midiInstruments?.[1].events[0].sample?.name,'ban_sus_p');
  assert.equal(score.midiInstruments?.[2].events[0].sample?.name,'piano');
});

test('live velocity re-selects the sample layer and the incoming note re-selects its timecode',()=>{
  const instrument=compile("instB=banm1nvm1v\ninstB").midiInstruments![0];
  const template=instrument.events[0];
  const quiet=mapMidiTemplate(template,instrument.fields,60,20,1,emptyMidiState());
  const quietBank=resolveMidiSampleBank(
    quiet.sample?.repo,quiet.sample?.name??'',instrument.sample?.fixedLayer,instrument.sample?.preferredBank,
    quiet.volume.start,quiet.freq.start,3181,quiet.id,0
  );
  assert.equal(quietBank?.name,'ban_sus_p');
  const quietSlice=expectedSlice('ban_sus_p',quiet.freq.start);
  assert.deepEqual(quietBank?.slice,{start:quietSlice.start,duration:quietSlice.duration});

  const loud=mapMidiTemplate(template,instrument.fields,60,120,1,emptyMidiState());
  const loudBank=resolveMidiSampleBank(
    loud.sample?.repo,loud.sample?.name??'',instrument.sample?.fixedLayer,instrument.sample?.preferredBank,
    loud.volume.start,loud.freq.start,3181,loud.id,0
  );
  assert.equal(loudBank?.name,'ban_sus_f');
  const loudSlice=expectedSlice('ban_sus_f',loud.freq.start);
  assert.deepEqual(loudBank?.slice,{start:loudSlice.start,duration:loudSlice.duration});

  const fixed=compile("instB=ban_sus_pm1nvm1v\ninstB").midiInstruments![0];
  const fixedMapped=mapMidiTemplate(fixed.events[0],fixed.fields,60,120,1,emptyMidiState());
  const fixedBank=resolveMidiSampleBank(
    fixedMapped.sample?.repo,fixedMapped.sample?.name??'',fixed.sample?.fixedLayer,fixed.sample?.preferredBank,
    fixedMapped.volume.start,fixedMapped.freq.start,3181,fixedMapped.id,0
  );
  assert.equal(fixedBank?.name,'ban_sus_p');
});

test('sample MIDI heads and live fields use atom, MIDI and intensity colours',()=>{
  const spans=(source:string)=>syntaxSpans(source).map(span=>[source.slice(span.from,span.to),span.cls]);
  const sample=spans('instB=banm1nvm1v\ninstB');
  assert.ok(sample.some(([text,cls])=>text==='ban'&&cls==='syno-atom'));
  assert.ok(sample.some(([text,cls])=>text==='m1n'&&cls==='syno-midi'));
  assert.ok(sample.some(([text,cls])=>text==='m1v'&&cls==='syno-midi'));
  const sine=spans('instA=sm1nvm1v');
  assert.ok(sine.some(([text,cls])=>text==='s'&&cls==='syno-atom'));
  assert.ok(spans('instC=pianom1.nvm1.v').some(([text,cls])=>text==='piano'&&cls==='syno-atom'));
  assert.ok(spans('instC=pianom1.nvm1.v').some(([text,cls])=>text==='m1.n'&&cls==='syno-midi'));
  assert.ok(spans('instC=choir.ahm1nvm1v').some(([text,cls])=>text==='.ah'&&cls==='syno-modifier'));
});

test('sample template preloading covers family layers and keeps a full bank fixed',()=>{
  assert.deepEqual(midiSampleBankCandidates(INTERNAL_SAMPLES.ban,'ban_sus_p',undefined).sort(),['ban_sus_f','ban_sus_mf','ban_sus_p']);
  assert.deepEqual(midiSampleBankCandidates(INTERNAL_SAMPLES.ban,'ban_sus_p','p'),['ban_sus_p']);
  assert.deepEqual(midiSampleBankCandidates(INTERNAL_SAMPLES.piano,'piano',undefined),['piano']);
});
