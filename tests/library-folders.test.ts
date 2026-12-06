import test from 'node:test';
import assert from 'node:assert/strict';
import {presets} from '../src/core/presets';

test('Pieces shows the current collapsible subfolders and the rest as direct entries',()=>{
  const pieces=presets.filter(preset=>preset.category==='Pieces');
  const groups=[...new Set(pieces.map(preset=>preset.group).filter(Boolean))].sort();
  assert.deepEqual(groups,['1953-1954 Karlheinz Stockhausen Elektronische Studien','1977 John Chowning Stria','2002 Trevor Wishart Imago']);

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
  assert.ok(direct.includes('Reich · future'));
  assert.ok(direct.includes('Kunstfigur · a small film'));
  assert.ok(direct.includes('LATENSAL · a film'));
  assert.equal(direct.length,9);
});
