import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile} from '../src/core/parser';
import {INTERNAL_SAMPLES,INTERNAL_SAMPLE_ALIASES,instrumentHead} from '../src/core/internal-samples';
import {presets} from '../src/core/presets';
import {syntaxSpans} from '../src/editor/syntax';

const ok=(source:string,seed=3181,cycle=0)=>{
  const score=compile(source,seed,cycle);
  assert.deepEqual(score.diagnostics,[],source);
  return score;
};
const names=(source:string,seed=3181,cycle=0)=>ok(source,seed,cycle).events.map(event=>event.sample?.name);

test('piano and choir are generators with aliases, bare defaults and direct targets',()=>{
  const piano=ok('piano');
  assert.equal(piano.events[0].sample?.name,'piano');
  assert.equal(piano.events[0].sample?.repo,INTERNAL_SAMPLES.piano);
  assert.equal(piano.events[0].sampleExplicitFreq,true);
  assert.equal(piano.events[0].wave,'s');
  assert.equal(piano.events[0].volume.start,3);
  assert.equal(ok('pno220').events[0].freq.start,220);
  assert.equal(ok('piano220').events[0].freq.start,220);
  assert.equal(ok('s[pno]').events[0].sample?.name,'piano');
  assert.equal(ok('piano[? ? ?]').events.length,3);
  assert.deepEqual(
    ok('choir[n 65 60 30]').events.map(event=>event.freq.start),
    ok('s[n 65 60 30]').events.map(event=>event.freq.start)
  );

  const choir=ok('choir');
  assert.equal(choir.events[0].sample?.name,'choir');
  assert.equal(choir.events[0].sample?.repo,INTERNAL_SAMPLES.choir);
  assert.equal(choir.events[0].sampleExplicitFreq,true);
  assert.equal(choir.events[0].volume.start,6);
  assert.equal(ok('cho200').events[0].freq.start,200);
  assert.equal(ok('s[cho]').events[0].sample?.name,'choir');

  assert.deepEqual(names('choir_m_ah_f[n c a]'),['choir_m_ah_f','choir_m_ah_f']);
  assert.deepEqual(names('choir_f_ah[n c a]'),['choir_f_ah','choir_f_ah']);
  assert.equal(ok('choir_m_eh_p[n c a]').events.length,2);

  assert.equal(INTERNAL_SAMPLE_ALIASES.pno,'piano');
  assert.equal(INTERNAL_SAMPLE_ALIASES.cho,'choir');
  assert.equal(instrumentHead('pno')?.instrument,'piano');
  assert.equal(instrumentHead('choir_m_ah_p')?.preferredBank,'choir_m_ah_p');
});

test('sample heads reuse chord lists, timing, pad default and alberti',()=>{
  const pad=ok('pno[c c]');
  const reference=ok('s[c c]');
  assert.equal(pad.events.length,reference.events.length);
  assert.deepEqual(pad.events.map(event=>+event.t.toFixed(6)),reference.events.map(event=>+event.t.toFixed(6)));
  assert.deepEqual(pad.events.map(event=>+event.dur.toFixed(6)),reference.events.map(event=>+event.dur.toFixed(6)));
  assert.ok(pad.events.every(event=>event.sample?.name==='piano'));

  const alberti=ok("pno[c c]'alberti");
  const albertiReference=ok("s[c c]'alberti");
  assert.equal(alberti.events.length,albertiReference.events.length);
  assert.deepEqual(alberti.events.map(event=>+event.t.toFixed(6)),albertiReference.events.map(event=>+event.t.toFixed(6)));
  assert.ok(alberti.events.length>pad.events.length);
});

test('pitched sample-instrument sequences keep each note target for playback',()=>{
  const melody=ok('choir[n c a f]').events;
  assert.deepEqual(melody.map(event=>+event.freq.start.toFixed(2)),[261.63,440,349.23]);
  assert.ok(melody.every(event=>event.sampleExplicitFreq===true));
  const chords=ok('pno[c c]').events;
  assert.ok(chords.every(event=>event.sampleExplicitFreq===true));
});

test('stateful vowel articulations survive notes, chords, alterations and reports',()=>{
  assert.deepEqual(
    names('choir[n4 c.ah d.oh f g a.ah]'),
    ['choir','choir_m_oh_f','choir_m_oh_f','choir_m_oh_f','choir']
  );
  assert.deepEqual(names('choir[n4 c d f.oh]'),['choir','choir','choir_m_oh_f']);
  assert.deepEqual(
    new Set(names('choir.oh [n c a f]')),
    new Set(['choir_m_oh_f'])
  );
  const chord=ok('choir[c cm fm.oh g.ah a.#9.oh]');
  const byTime=new Map<number,string[]>();
  for(const event of chord.events){
    const time=+event.t.toFixed(6);
    byTime.set(time,[...(byTime.get(time)??[]),event.sample?.name??'']);
  }
  assert.deepEqual([...byTime.keys()],[0,4,8,12]);
  assert.deepEqual(new Set(byTime.get(0)),new Set(['choir']));
  assert.deepEqual(new Set(byTime.get(4)),new Set(['choir_m_oh_f']));
  assert.deepEqual(new Set(byTime.get(8)),new Set(['choir']));
  assert.deepEqual(new Set(byTime.get(12)),new Set(['choir_m_oh_f']));
  assert.equal(chord.events.length,18);
  assert.deepEqual(names('choir_f_ah[n c.oh a]'),['choir_f_oh','choir_f_oh']);
  assert.deepEqual(names('choir_m_ah_f[n c.oh a]'),['choir_m_oh_f','choir_m_oh_f']);
  assert.deepEqual(names('choir_m_ah_p[n c.oh a]'),['choir_m_oh_p','choir_m_oh_p']);
});

test('dot dispatch keeps d as delay and preserves non-sample chord semantics',()=>{
  const delayed=ok('choir[n4 c d e.d.2]');
  assert.deepEqual(delayed.events.map(event=>event.delay?.start),[undefined,undefined,0.2]);
  assert.deepEqual(names('choir[n4 c d e.d.2]'),['choir','choir','choir']);
  assert.equal(compile('s[c c.ah]').diagnostics.length,1);
});

test('dynamics choose the nearest sampled layer and leave piano gain-only',()=>{
  assert.deepEqual(names('choir[n c e g]v3'),['choir_m_ah_p','choir_m_ah_p','choir_m_ah_p']);
  assert.deepEqual(names('choir[n c e g]v4'),['choir_m_ah_p','choir_m_ah_p','choir_m_ah_p']);
  assert.deepEqual(names('choir[n c e g]v5'),['choir','choir','choir']);
  assert.deepEqual(names('choir[n c e g]v7'),['choir','choir','choir']);
  assert.equal(ok('choir[n c e g]v3').events[0].volume.start,3);
  assert.equal(ok('choir[n c e g]v7').events[0].volume.start,7);
  assert.deepEqual(names('choir_m_mm_p[n c a]v7'),['choir_m_mm_p','choir_m_mm_p']);
  assert.deepEqual(names('choir[n c.mm]'),['choir_m_mm_p']);
  assert.equal(ok('choir[n c.mm]').events[0].volume.start,6);
  assert.deepEqual(names('choir_m_ah_f[n c a]v3'),['choir_m_ah_f','choir_m_ah_f']);
  assert.deepEqual(names('choir_f_ah[n c a]v3'),['choir_f_ah','choir_f_ah']);
  assert.deepEqual(names('piano[n4 c d]v1'),['piano','piano']);
  assert.deepEqual(names('piano[n4 c d]v9'),['piano','piano']);

  const dynamic:number[]=[];
  const dynamicBanks=new Set<string>();
  for(let seed=1;seed<=16;seed++){
    for(const event of ok('choir[n c]v?',seed).events){
      dynamic.push(event.volume.start);
      if(event.sample?.name)dynamicBanks.add(event.sample.name);
    }
  }
  assert.ok(dynamic.every(volume=>volume>=0&&volume<=9));
  assert.ok(dynamic.some(volume=>volume<5)&&dynamic.some(volume=>volume>=5));
  assert.deepEqual(dynamicBanks,new Set(['choir_m_ah_p','choir']));
  const wildDynamic=ok('choir.?v?').events[0];
  assert.ok(wildDynamic.sample?.name==='choir'||/^choir_m_[a-z]+_[fp]$/.test(wildDynamic.sample?.name??''));
  assert.ok(wildDynamic.volume.start>=0&&wildDynamic.volume.start<=9);
});

test('wildcards vary vowels and report the unavailable combinations',()=>{
  assert.ok(new Set(names('choir.?[n4 c f a]')).size>=2);
  assert.deepEqual(names('choir[n c.? d.oh]').at(-1),'choir_m_oh_f');
  assert.deepEqual(names('choir.oh'),['choir_m_oh_f']);
  assert.equal(ok('choir.?').events.length,1);
  assert.equal(ok('choir.?[n c f ?]').events.length,3);
  assert.deepEqual(
    compile('choir_f_ah[n c.eh a]').diagnostics.map(issue=>issue.message),
    ['No female eh n sample bank for choir.']
  );
  const first=names('choir.?[n4 c f a]'),second=names('choir.?[n4 c f a]');
  assert.deepEqual(first,second);
});

test('sample heads inherit modifiers, convolution, modulation, rhythm, definitions and score marks',()=>{
  const decorated=ok('choir[n c a]f300>1200r5p-0.2');
  assert.equal(decorated.events[0].filter?.start,300);
  assert.equal(decorated.events[0].reverb,5);
  assert.equal(decorated.events[0].pan.start,-0.2);
  assert.equal(ok('choir[n c a]:[yaxu/clean-breaks amen]').events[0].conv?.name,'amen');
  assert.equal(ok('choir[n c a]v3:s4i2').events[0].paramMods?.length,1);
  assert.equal(ok("choir[n 65 60 30]'[x . . [x x]]:n1").events.length,3);
  assert.equal(ok('0.5choir[n c a]').events[0].t,0.5);
  assert.equal(ok('choir_[n c a]').events[0].scoreMark,true);
  assert.equal(ok('myP=piano\nmyP').events[0].sample?.name,'piano');
  assert.equal(ok('myP=pno[c c]f2\nmyP').events[0].sample?.name,'piano');
  assert.equal(ok('(choir[n c a])2').events.length,4);
  assert.ok(ok('G234(choir[n c a])').events.length>0);
  const bareVolume=ok('choirv3');
  assert.equal(bareVolume.events[0].sample?.name,'choir_m_ah_p');
  assert.equal(bareVolume.events[0].volume.start,3);
  assert.equal(ok('pianof300>1200').events[0].filter?.start,300);
  assert.equal(ok('choirfh1000').events[0].filter?.start,1000);
  assert.equal(ok('choir_m_ah_fv3').events[0].sample?.name,'choir_m_ah_f');
  assert.equal(ok('myP=choirv3\nmyP').events[0].sample?.name,'choir_m_ah_p');
  assert.equal(ok('pianof=s*\npianof100').events[0].sample,undefined);
});

test('instrument folders are the source of truth and keep the 04/10 catalogue numbers',()=>{
  const piano=JSON.parse(readFileSync(new URL('../library/orchestral/04-keyboard/piano/instrument.json',import.meta.url),'utf8'));
  const choir=JSON.parse(readFileSync(new URL('../library/orchestral/10-vocal/choir/instrument.json',import.meta.url),'utf8'));
  assert.equal(piano._syno.name,'piano');
  assert.equal(piano._syno.catalogue,'04');
  assert.deepEqual(piano._syno.aliases,['pno']);
  assert.equal(piano._base,'/samples/lib/piano/');
  assert.equal(piano._syno.defaultBank,'piano');
  assert.deepEqual(Object.keys(piano._syno.banks),['piano']);
  assert.equal(choir._syno.name,'choir');
  assert.equal(choir._syno.catalogue,'10');
  assert.deepEqual(choir._syno.aliases,['cho']);
  assert.equal(choir._base,'/samples/lib/choir/');
  assert.equal(choir._syno.defaultBank,'choir');
  assert.deepEqual(new Set(Object.keys(choir._syno.banks)),new Set(['choir','choir_f_ah','choir_f_oh','choir_f_oo',
    ...['ah','eh','ee','ih','oh','oo','uh'].flatMap(vowel=>[`choir_m_${vowel}_f`,`choir_m_${vowel}_p`]),
    'choir_m_mm_p']));
  assert.deepEqual(Object.keys(choir).filter(key=>!key.startsWith('_')).sort(),Object.keys(choir._syno.banks).sort());
  const servedPiano=JSON.parse(readFileSync(new URL('../public/library/orchestral/04-keyboard/piano/instrument.json',import.meta.url),'utf8'));
  const servedChoir=JSON.parse(readFileSync(new URL('../public/library/orchestral/10-vocal/choir/instrument.json',import.meta.url),'utf8'));
  assert.deepEqual(servedPiano,piano);
  assert.deepEqual(servedChoir,choir);
  const instrumentPresets=presets.filter(preset=>preset.category==='Instruments');
  assert.deepEqual(new Set(instrumentPresets.map(preset=>preset.group)),new Set(['04 keyboard','05 free reeds','06 plunged','10 vocal','20 string']));
  assert.equal(instrumentPresets.find(preset=>preset.file==='orchestral/04-keyboard/piano/piano.syn')?.group,'04 keyboard');
  assert.equal(instrumentPresets.find(preset=>preset.file==='orchestral/10-vocal/choir/choir.syn')?.group,'10 vocal');
});

test('instrument heads and vowel dots use the generator and articulation colours',()=>{
  const spans=(source:string)=>syntaxSpans(source).map(span=>[source.slice(span.from,span.to),span.cls]);
  assert.ok(spans('piano').some(([text,cls])=>text==='piano'&&cls==='syno-atom'));
  assert.ok(spans('pno220').some(([text,cls])=>text==='pno'&&cls==='syno-atom'));
  assert.ok(spans('choir_m_ah_f[n c a]').some(([text,cls])=>text==='choir_m_ah_f'&&cls==='syno-atom'));
  assert.ok(spans('choir.oh [n c a]').some(([text,cls])=>text==='.oh'&&cls==='syno-modifier'));
  assert.ok(spans('choir[n4 c.ah d.oh]').some(([text,cls])=>text==='.ah'&&cls==='syno-modifier'));
  assert.ok(spans('choirv3').some(([text,cls])=>text==='choir'&&cls==='syno-atom'));
});
