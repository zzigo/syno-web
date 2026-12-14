import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {presets} from '../src/core/presets';

test('Inputs category holds the MIDI documentation and executable studies',()=>{
  const inputs=presets.filter(preset=>preset.category==='Routing'&&preset.group==='Inputs');
  assert.ok(inputs.some(preset=>preset.file==='inputs/01-MIDI-list.syn'));
  assert.ok(inputs.some(preset=>preset.file==='inputs/02-MIDI-instrument.syn'));
  assert.ok(inputs.some(preset=>preset.file==='inputs/03-MIDI-arp.syn'));
  assert.ok(inputs.some(preset=>preset.file==='inputs/04-MIDI-invert-note.syn'));
  assert.ok(inputs.some(preset=>preset.file==='inputs/05-MIDI-cross-map.syn'));
  const readme=readFileSync('library/inputs/README.md','utf8');
  assert.match(readme,/!mlist/);
  assert.match(readme,/instA=sm1\.nvm1\.v/);
  assert.match(readme,/m1\.n!/);
  const fields=readFileSync('library/inputs/MIDI-fields.md','utf8');
  assert.match(fields,/m1\.cc74/);
  assert.match(fields,/127 − n/);
  const plan=readFileSync('library/inputs/PLAN.md','utf8');
  assert.match(plan,/current status/);
  assert.match(plan,/m1\.N/);
});
