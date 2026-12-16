import test from 'node:test';
import assert from 'node:assert/strict';
import {presets} from '../src/core/presets';

test('Pieces shows the current collapsible subfolders and the rest as direct entries',()=>{
  const pieces=presets.filter(preset=>preset.category==='Pieces');
  const groups=[...new Set(pieces.map(preset=>preset.group).filter(Boolean))].sort();
  assert.deepEqual(groups,['1934 Anton Webern op. 24','1953-1954 Karlheinz Stockhausen Elektronische Studien','1969 Jean-Claude Risset Mutations','1977 John Chowning Stria','1985 Gyorgy Ligeti Desordre','2002 Trevor Wishart Imago']);
  assert.equal(pieces.filter(preset=>preset.group==='1934 Anton Webern op. 24').length,2);

  const risset=pieces.filter(preset=>preset.group==='1969 Jean-Claude Risset Mutations');
  assert.equal(risset.length,6);
  assert.ok(risset.some(preset=>preset.file?.endsWith('04-JCR513-Endless-glissandi.syn')));
  assert.ok(risset.some(preset=>preset.file?.endsWith('06-Risset-spectral-grating.syn')));

  const stria=pieces.filter(preset=>preset.group==='1977 John Chowning Stria');
  assert.equal(stria.length,11);
  assert.ok(stria.some(preset=>preset.file?.endsWith('Stria-CCRMA.syn')));
  assert.ok(stria.some(preset=>preset.name==='Complete reconstruction · 383 elements / 949 s'));

  const studies=pieces.filter(preset=>preset.group==='1953-1954 Karlheinz Stockhausen Elektronische Studien');
  assert.equal(studies.length,3);
  assert.ok(studies.some(preset=>preset.file?.endsWith('Studie-II-Hajdu.syn')));
  assert.ok(studies.some(preset=>preset.file?.endsWith('After-Studie-I.syn')));

  const direct=pieces.filter(preset=>!preset.group).map(preset=>preset.name);
  assert.ok(direct.includes('Confluencias'));
  assert.ok(direct.includes('Reich · Piano Phase'));
  assert.ok(direct.includes('Kunstfigur · a small film'));
  assert.ok(direct.includes('LATENSAL · a film'));
  assert.ok(direct.includes('Linaje · one cell, a swarm, a family'));
  assert.equal(direct.length,12);
});

test('Growth groups operator studies and the Advanced series',()=>{
  const growth=presets.filter(preset=>preset.category==='Growth');
  const groups=[...new Set(growth.map(preset=>preset.group).filter(Boolean))].sort();
  assert.deepEqual(groups,['Advanced studies','L systems','Operators']);
  assert.deepEqual(growth.filter(preset=>!preset.group).map(preset=>preset.name).sort(),['Sound solids','Sound trajectories','Stocky · ramp rooms']);
  const advanced=growth.filter(preset=>preset.group==='Advanced studies');
  assert.equal(advanced.length,19);
  assert.ok(advanced.some(preset=>preset.name==='Advanced 16 · Inheritance'));
  assert.ok(advanced.some(preset=>preset.name==='Advanced 17 · Clonal inheritance'));
  assert.ok(advanced.some(preset=>preset.name==='Advanced 18 · The hand turns · @pov>mfj'));
  assert.ok(advanced.some(preset=>preset.name==='Advanced 19 · Slot inheritance'));
  const lsystems=growth.filter(preset=>preset.group==='L systems');
  assert.equal(lsystems.length,10);
  assert.ok(lsystems.every(preset=>preset.file?.startsWith('L-')));
  assert.equal(growth.filter(preset=>preset.group==='Operators').length,15);
  assert.ok(growth.filter(preset=>preset.group==='Operators').some(preset=>preset.name==='Boids · Reynolds flock'));
  assert.ok(growth.filter(preset=>preset.group==='Operators').some(preset=>preset.name==='10 · Biomorphic growth in chords'));
});
