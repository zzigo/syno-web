import test from 'node:test';
import assert from 'node:assert/strict';
import {LIBRARY_META_GROUPS,LIBRARY_CATEGORY_ORDER,LIBRARY_SUBGROUP_ORDER} from '../src/core/library-taxonomy.mjs';
import {presets} from '../src/core/presets';

test('the Library domain map has the current meta groups and categories',()=>{
  assert.deepEqual(LIBRARY_META_GROUPS.map(group=>group.label),['core','systems','media']);
  assert.deepEqual(LIBRARY_META_GROUPS.map(group=>group.id),['core','systems','media']);
  assert.equal(LIBRARY_CATEGORY_ORDER[0],'Start here');
  assert.equal(LIBRARY_CATEGORY_ORDER[1],'Pieces');
  for(const removed of ['Image','Rows','Chords','Chords / Vogler','Chords / Macroharmony','Arpeggiators & sequences','Inputs','Signals & arithmetic','Effects','Modulation','Advanced processing','Orchestral instruments']){
    assert.ok(!LIBRARY_CATEGORY_ORDER.includes(removed),removed);
  }
  for(const category of ['Pitch','Time','Synthesis','Timbre','Routing','Hydra','Dome','World','Simulation']){
    assert.ok(LIBRARY_CATEGORY_ORDER.includes(category),category);
  }
});

test('every Library preset and subfolder belongs to the domain map',()=>{
  const known=new Set(LIBRARY_CATEGORY_ORDER);
  for(const preset of presets){
    assert.ok(preset.category&&known.has(preset.category),`${preset.file??preset.name}: ${preset.category}`);
    if(!preset.group)continue;
    const order=(LIBRARY_SUBGROUP_ORDER as Record<string,string[]>)[preset.category];
    if(order)assert.ok(order.includes(preset.group),`${preset.file??preset.name}: ${preset.category} → ${preset.group}`);
  }
  assert.ok(presets.some(p=>p.category==='Time'&&p.group==='Sections'));
  assert.ok(presets.some(p=>p.category==='Pitch'&&p.group==='Pitch classes'));
  assert.ok(presets.some(p=>p.category==='Routing'&&p.group==='Inputs'));
});

test('the reorganisation resolves the old mixed folders',()=>{
  const at=(file:string)=>presets.find(p=>p.file===file)!;
  assert.deepEqual([at('sequences/Spatial.syn').category,at('sequences/Spatial.syn').group],['Time','Spatial']);
  assert.deepEqual([at('sequences/Tuplets.syn').category,at('sequences/Tuplets.syn').group],['Time','Tuplets']);
  assert.deepEqual([at('sequences/Articulated.syn').category,at('sequences/Articulated.syn').group],['Pitch','Arpeggios']);
  assert.deepEqual([at('chords/11-Arpeggio.syn').category,at('chords/11-Arpeggio.syn').group],['Pitch','Arpeggios']);
  assert.deepEqual([at('chords/10-Biomorphic-growth.syn').category,at('chords/10-Biomorphic-growth.syn').group],['Growth','Operators']);
  assert.deepEqual([at('sequences/Continuous.syn').category,at('sequences/Continuous.syn').group],['Synthesis','Voice modes']);
  assert.deepEqual([at('sequences/Per-cell-effects.syn').category,at('sequences/Per-cell-effects.syn').group],['Timbre','Effects']);
  assert.deepEqual([at('rhythm/talea/01-Talea-isorhythm.syn').category,at('rhythm/talea/01-Talea-isorhythm.syn').group],['Time','Talea']);
  assert.deepEqual([at('Sections.syn').category,at('Sections.syn').group],['Time','Sections']);
  assert.deepEqual([at('PLAY-values.syn').category,at('PLAY-values.syn').group],['Routing','Inputs']);
  assert.deepEqual([at('effects/02-Tuning-root-pitches.syn').category,at('effects/02-Tuning-root-pitches.syn').group],['Pitch','Tunings']);
  for(const file of ['signals/01-Time-and-plot.syn','modulation/01-Tremolo-to-timbre.syn','advanced/01-Functions.syn']){
    assert.equal(at(file).category,'Timbre',file);
  }
  assert.equal(at('rows/01-The-row.syn').group,'Pitch classes');
});

test('hardcoded root presets follow the same map',()=>{
  const at=(name:string)=>presets.find(p=>p.name===name)!;
  assert.deepEqual([at('Sound atoms').category,at('Sound atoms').group],['Time','Pulse & meter']);
  assert.deepEqual([at('FM bloom').category,at('FM bloom').group],['Synthesis','FM']);
  assert.deepEqual([at('Functions & FM').category,at('Functions & FM').group],['Synthesis','FM']);
  assert.deepEqual([at('Reverb range').category,at('Reverb range').group],['Timbre','Effects']);
  assert.deepEqual([at('Filter & chopper').category,at('Filter & chopper').group],['Timbre','Effects']);
  assert.equal(at('Noise contour').category,'Synthesis');
  assert.equal(at('Sound trajectories').category,'Growth');
});
