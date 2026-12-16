import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile} from '../src/core/parser';
import {INTERNAL_SAMPLES,INTERNAL_SAMPLE_ALIASES,instrumentHead} from '../src/core/internal-samples';
import {presets} from '../src/core/presets';
import {syntaxSpans} from '../src/editor/syntax';

const path='../library/orchestral/05-free-reeds/bandoneon/instrument.json';
const spec=JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const ok=(source:string,seed=3181,cycle=0)=>{
  const score=compile(source,seed,cycle);
  assert.deepEqual(score.diagnostics,[],source);
  return score;
};
const names=(source:string)=>ok(source).events.map(event=>event.sample?.name);
function expectedSlice(bank:string,targetHz:number){
  const slices=spec._syno.banks[bank].slices as Record<string,{midi:number;start:number;duration:number}>;
  const target=69+12*Math.log2(targetHz/440);
  return Object.values(slices).sort((a,b)=>a.midi-b.midi)
    .reduce((best,current)=>Math.abs(current.midi-target)<Math.abs(best.midi-target)?current:best);
}

test('bandoneon folder metadata keeps catalogue 05, the ban alias and all timecoded banks',()=>{
  assert.equal(spec._syno.name,'bandoneon');
  assert.deepEqual(spec._syno.aliases,['ban']);
  assert.equal(spec._syno.catalogue,'05');
  assert.equal(spec._syno.kind,'sample');
  assert.equal(spec._base,'/samples/lib/bandoneon/');
  assert.equal(spec._syno.defaultBank,'ban_sus_mf');
  assert.equal(spec._syno.defaultVolume,5);
  assert.deepEqual(spec._syno.defaultFacets,{mode:'sus',layer:'mf'});
  assert.deepEqual(spec._syno.layerAnchors,{p:3,mf:5,f:6,n:5});
  assert.deepEqual(spec._syno.facets.mode,
    ['sus','oct','oct.l','tro','trw','trh','jmp','rep','stacc','breath','btn.l','btn.r','blow','lija','tacon','vomito']);
  assert.deepEqual(Object.keys(spec).filter(key=>!key.startsWith('_')).sort(),Object.keys(spec._syno.banks).sort());
  assert.equal(Object.keys(spec._syno.banks).length,19);
  assert.deepEqual(spec._syno.banks.ban_sus_mf.slices['A#3'],{midi:58,start:11.791,duration:11.924});
  assert.equal(spec._syno.banks.ban_breath.variants.length,5);
  assert.equal(spec._syno.banks.ban_btn_l.variants.length,7);
  const served=JSON.parse(readFileSync(new URL('../public/library/orchestral/05-free-reeds/bandoneon/instrument.json',import.meta.url),'utf8'));
  assert.deepEqual(served,spec);
  assert.equal(INTERNAL_SAMPLE_ALIASES.ban,'ban_sus_mf');
  assert.equal(instrumentHead('ban')?.instrument,'bandoneon');
  assert.equal(instrumentHead('ban')?.initialMode,'sus');
  assert.match(INTERNAL_SAMPLES.ban,/orchestral\/05-free-reeds\/bandoneon\/instrument\.json$/);
});

test('bandoneon and ban are generator heads and keep low-level sample compatibility',()=>{
  const event=ok('ban').events[0];
  assert.equal(event.sample?.name,'ban_sus_mf');
  assert.ok(event.sample?.slice);
  assert.equal(event.sampleExplicitFreq,true);
  assert.equal(ok('bandoneon').events[0].sample?.name,'ban_sus_mf');
  assert.equal(ok('ban220').events[0].freq.start,220);
  const low=ok('s[ban]').events[0];
  assert.equal(low.sample?.name,'ban_sus_mf');
  assert.ok(low.sample?.slice);
  assert.equal(ok('s[ban]oD4').events[0].sampleExplicitFreq,true);
  assert.equal(ok('ban_sus_p').events[0].sample?.name,'ban_sus_p');
  assert.ok(ok('ban[n4 c4 a4 f4]').events.every(event=>event.sample?.name==='ban_sus_mf'));
});

test('bandoneon dot modes select the source register and persist',()=>{
  const bankBySelector:Record<string,string>={
    sus:'ban_sus_mf',oct:'ban_oct','oct.l':'ban_oct_long',tro:'ban_tro',
    trw:'ban_trw',trh:'ban_trh',jmp:'ban_jmp',rep:'ban_rep',stacc:'ban_stacc_f'
  };
  for(const [selector,bank] of Object.entries(bankBySelector)){
    const event=ok(`ban.${selector}`).events[0];
    assert.equal(event.sample?.name,bank,selector);
    assert.ok(event.sample?.slice,selector);
  }
  assert.deepEqual(
    names('ban[n4 c4.oct a4.sus f4.stacc g4]'),
    ['ban_oct','ban_sus_mf','ban_stacc_f','ban_stacc_f']
  );
  assert.deepEqual(names('ban.oct.l[n4 c4 a4]'),['ban_oct_long','ban_oct_long']);
  assert.equal(ok('ban.tro[n4 c4]v3').events[0].sample?.name,'ban_tro');
});

test('bandoneon p/mf/f layers follow volume and staccato falls back to f',()=>{
  assert.deepEqual(names('ban[n4 c4]v3'),['ban_sus_p']);
  assert.deepEqual(names('ban[n4 c4]v5'),['ban_sus_mf']);
  assert.deepEqual(names('ban[n4 c4]v6'),['ban_sus_f']);
  assert.equal(ok('ban[n4 c4]v3').events[0].volume.start,3);
  assert.deepEqual(names('ban.stacc[n4 c4]v4'),['ban_stacc_p']);
  assert.deepEqual(names('ban.stacc[n4 c4]v5'),['ban_stacc_f']);
});

test('bandoneon events carry the nearest recorded root timecode',()=>{
  for(const source of ['ban[n4 c4 a4 f4]','ban.oct[n4 c4 a4]']){
    for(const event of ok(source).events){
      const bank=event.sample!.name!;
      const expected=expectedSlice(bank,event.freq.start);
      assert.deepEqual(event.sample?.slice,{start:expected.start,duration:expected.duration},`${source}: ${bank}`);
    }
  }
});

test('bandoneon unique sounds are unpitched, timecoded one-shots',()=>{
  const fx:Record<string,string>={
    breath:'ban_breath','btn.l':'ban_btn_l','btn.r':'ban_btn_r',blow:'ban_blow',
    lija:'ban_lija',tacon:'ban_tacon',vomito:'ban_vomito'
  };
  for(const [selector,bank] of Object.entries(fx)){
    const event=ok(`ban.${selector}`).events[0];
    assert.equal(event.sample?.name,bank,selector);
    assert.equal(event.sampleExplicitFreq,false,selector);
    const variants=spec._syno.banks[bank].variants as {start:number;duration:number}[];
    assert.ok(variants.some(variant=>variant.start===event.sample?.slice?.start&&variant.duration===event.sample?.slice?.duration),selector);
    assert.ok(event.dur>=event.sample!.slice!.duration-1e-9,selector);
  }
  const sequence=ok('ban.breath[n4 c4 a4]').events;
  assert.equal(sequence.length,2);
  assert.ok(sequence.every(event=>event.sample?.name==='ban_breath'&&event.sampleExplicitFreq===false));
  const cut=ok("ban.blow'0.5").events[0];
  assert.equal(+cut.dur.toFixed(3),0.5);
  assert.deepEqual(ok('ban.breath').events[0].sample?.slice,ok('ban.breath').events[0].sample?.slice);
  const low=ok('s[ban_breath]').events[0];
  assert.equal(low.sample?.name,'ban_breath');
  assert.equal(low.sampleExplicitFreq,false);
  assert.ok(low.sample?.slice);
  assert.equal(ok('ban_breath').events[0].sample?.name,'ban_breath');
});

test('bandoneon heads and dotted modes use the atom and modifier colours',()=>{
  const spans=(source:string)=>syntaxSpans(source).map(span=>[source.slice(span.from,span.to),span.cls]);
  assert.ok(spans('ban[n4 c4]').some(([text,cls])=>text==='ban'&&cls==='syno-atom'));
  assert.ok(spans('ban.oct[n4 c4]').some(([text,cls])=>text==='.oct'&&cls==='syno-modifier'));
  assert.ok(spans('ban.oct.l[n4 c4]').some(([text,cls])=>text==='.oct.l'&&cls==='syno-modifier'));
  assert.ok(spans('ban.btn.l').some(([text,cls])=>text==='.btn.l'&&cls==='syno-modifier'));
  assert.ok(spans('ban_breath').some(([text,cls])=>text==='ban_breath'&&cls==='syno-atom'));
});

test('bandoneon is classified under 05 free reeds and its study compiles',()=>{
  const groups=new Set(presets.filter(preset=>preset.category==='Instruments').map(preset=>preset.group));
  assert.ok(groups.has('05 free reeds'));
  const study=presets.find(preset=>preset.file==='orchestral/05-free-reeds/bandoneon/bandoneon.syn');
  assert.ok(study);
  assert.equal(study?.group,'05 free reeds');
  assert.deepEqual(compile(study!.code,3181,0).diagnostics,[]);
});

test('the Fuga y Misterio fragment lives in free reeds, not Pieces',()=>{
  const file='orchestral/05-free-reeds/bandoneon/Fuga-y-Misterio.syn';
  const study=presets.find(preset=>preset.file===file);
  assert.ok(study);
  assert.equal(study?.category,'Instruments');
  assert.equal(study?.group,'05 free reeds');
  assert.equal(presets.some(preset=>preset.category==='Pieces'&&preset.file===file),false);
  assert.match(study!.code,/Astor Piazzolla/);
  assert.equal(study!.code.includes('viola'),false);
  const score=compile(study!.code,3181,0);
  assert.deepEqual(score.diagnostics,[]);
  assert.match(study!.code,/versión comprimida/);
  assert.match(study!.code,/unidad mínima/);
  assert.equal(score.events.length,220);
  assert.equal(+score.duration.toFixed(6),40.458333);
});
