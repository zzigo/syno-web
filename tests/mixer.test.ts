import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hasMonitorInSource,
  mixerRepresentedSpans,
  mixerShortcut,
  parseMixerChannels,
  toggleMixerMuteInSource,
  toggleMixerSoloInSource,
  toggleMonitorInSource,
  updateMixerParamInSource
} from '../src/core/mixer';
import { performanceSlots } from '../src/core/performance';
import { compile } from '../src/core/parser';
import { AudioEngine } from '../src/audio/engine';

test('parseMixerChannels extracts only generators containing explicit v, including pan and effects', () => {
  const src = [
    '!b120',
    "s220'0.5",
    "s110v4p-0.5f6d0.25r3'0.5",
    'kick = s60v7e0101',
    "{t330'0.5}v5p0.4h2r4",
    "{n1'0.02v3}g0.82d0.01f5v2p-0.3"
  ].join('\n');

  const chs = parseMixerChannels(src);
  assert.deepEqual(chs.map(c => c.kind), ['sound', 'sound', 'bus', 'sound', 'feedback']);
  assert.equal(chs[0].volume.value, 4);
  assert.equal(chs[0].pan?.value, -0.5);
  assert.deepEqual(chs[0].effects.map(e => e.tag), ['f', 'd', 'r']);

  assert.equal(chs[1].defName, 'kick');
  assert.equal(chs[1].volume.value, 7);
  assert.equal(chs[1].pan, undefined);
  assert.equal(chs[1].effects.length, 0);

  assert.equal(chs[2].kind, 'bus');
  assert.equal(chs[2].volume.value, 5);
  assert.equal(chs[2].pan?.value, 0.4);
  assert.deepEqual(chs[2].effects.map(e => e.tag), ['h', 'r']);

  assert.equal(chs[4].kind, 'feedback');
  assert.equal(chs[4].volume.value, 2);
  assert.equal(chs[4].pan?.value, -0.3);
  assert.deepEqual(chs[4].effects.map(e => e.tag), ['g', 'd', 'f']);
});

test('parseMixerChannels keeps #-commented valid generator lines visible as muted while ignoring prose comments', () => {
  const src = [
    '# version 2 arrangement notes',
    '# s220v4p-0.4r3',
    '§ t330v5p0.5'
  ].join('\n');

  const chs = parseMixerChannels(src);
  assert.equal(chs.length, 2);
  assert.equal(chs[0].muted, true);
  assert.equal(chs[0].solo, false);
  assert.equal(chs[0].volume.value, 4);

  assert.equal(chs[1].muted, false);
  assert.equal(chs[1].solo, true);
  assert.equal(chs[1].volume.value, 5);
});

test('updateMixerParamInSource reciprocally updates v, p, and effects while preserving valid compilation', () => {
  let src = "s220v4p-0.5f6d0.3r2'0.5";
  let ch = parseMixerChannels(src)[0];
  src = updateMixerParamInSource(src, ch.volume, 6.5).source;
  assert.equal(src, "s220v6.5p-0.5f6d0.3r2'0.5");

  ch = parseMixerChannels(src)[0];
  src = updateMixerParamInSource(src, ch.pan!, 0.25).source;
  assert.equal(src, "s220v6.5p0.25f6d0.3r2'0.5");

  ch = parseMixerChannels(src)[0];
  src = updateMixerParamInSource(src, ch.effects[1], 0.15).source;
  assert.equal(src, "s220v6.5p0.25f6d0.15r2'0.5");
  assert.equal(compile(src).diagnostics.length, 0);
});

test('toggleMixerMuteInSource and toggleMixerSoloInSource reciprocally toggle # and §', () => {
  let src = 's220v4 t330v5';
  let chs = parseMixerChannels(src);
  assert.equal(chs.length, 2);

  // Mute second generator on shared line
  src = toggleMixerMuteInSource(src, chs[1]);
  assert.equal(compile(src, 3181, 0, 0, true).diagnostics.length, 0);
  chs = parseMixerChannels(src);
  assert.equal(chs.length, 2);
  assert.equal(chs[0].muted, false);
  assert.equal(chs[1].muted, true);

  // Unmute restores active generator
  src = toggleMixerMuteInSource(src, chs[1]);
  chs = parseMixerChannels(src);
  assert.equal(chs[1].muted, false);

  // Solo first generator with § and toggle back off
  src = toggleMixerSoloInSource(src, chs[0]);
  assert.ok(src.includes('§'));
  chs = parseMixerChannels(src);
  assert.equal(chs[0].solo, true);

  src = toggleMixerSoloInSource(src, chs[0]);
  chs = parseMixerChannels(src);
  assert.equal(chs[0].solo, false);
});

test('hasMonitorInSource and toggleMonitorInSource track and toggle !mon reciprocally', () => {
  let src = '!b128\ns220v4';
  assert.equal(hasMonitorInSource(src), false);

  src = toggleMonitorInSource(src);
  assert.equal(hasMonitorInSource(src), true);
  assert.equal(compile(src).monitor, true);

  src = toggleMonitorInSource(src);
  assert.equal(hasMonitorInSource(src), false);
  assert.equal(Boolean(compile(src).monitor), false);
});

test('performanceSlots omits volume, pan, and effect slots from Ctrl+E when Ctrl+M is active', () => {
  const src = "G588 s110v3>1i2e0254'0.25r4p-1>1f6d0.2";
  const allSlots = performanceSlots(src, 0, 20, false);
  const filteredSlots = performanceSlots(src, 0, 20, true);

  const represented = mixerRepresentedSpans(src);
  assert.ok(represented.length >= 6);

  const labels = filteredSlots.map(s => s.label);
  assert.ok(labels.includes('G · N'));
  assert.ok(labels.includes('Hz'));
  assert.ok(labels.includes('i'));
  assert.ok(labels.includes('e · A'));
  assert.ok(labels.includes('seconds'));
  assert.ok(!labels.includes('v'));
  assert.ok(!labels.includes('p'));
  assert.ok(!labels.includes('r'));
  assert.ok(!labels.includes('f'));
  assert.ok(!labels.includes('d'));
  assert.ok(filteredSlots.length < allSlots.length);
});

test('mixerShortcut maps Ctrl+M to mixer, Ctrl+Shift+M to visuals, and leaves Cmd+M untouched', () => {
  assert.equal(mixerShortcut({ ctrlKey: true, metaKey: false, altKey: false, shiftKey: false, code: 'KeyM', key: 'm' }), 'mixer');
  assert.equal(mixerShortcut({ ctrlKey: true, metaKey: false, altKey: false, shiftKey: true, code: 'KeyM', key: 'M' }), 'visuals');
  assert.equal(mixerShortcut({ ctrlKey: false, metaKey: true, altKey: false, shiftKey: false, code: 'KeyM', key: 'm' }), undefined);

  const engine = new AudioEngine();
  assert.equal(engine.masterMeters.mode, 'ST');
  assert.equal(engine.masterMeters.levels.length, 2);
});
