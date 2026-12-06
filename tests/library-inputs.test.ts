import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {presets} from '../src/core/presets';

test('Inputs category holds the MIDI documentation and executable studies',()=>{
  const inputs=presets.filter(preset=>preset.category==='Inputs');
  assert.ok(inputs.some(preset=>preset.file==='inputs/01-MIDI-list.syn'));
  assert.ok(inputs.some(preset=>preset.file==='inputs/02-MIDI-instrument.syn'));
  assert.ok(inputs.some(preset=>preset.file==='inputs/03-MIDI-arp.syn'));
  const readme=readFileSync('library/inputs/README.md','utf8');
  assert.match(readme,/!mlist/);
  assert.match(readme,/instA=sm1nvm1v/);
  const plan=readFileSync('library/inputs/PLAN.md','utf8');
  assert.match(plan,/current status/);
});
