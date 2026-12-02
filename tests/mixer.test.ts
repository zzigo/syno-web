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
  updateMixerGroupVolume,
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

test('parseMixerChannels gives a parameterised named instrument one channel for all its calls', () => {
  const src = ['inst=s*v*', '0inst220,1', '0.5inst330,2', '1inst440,4'].join('\n');
  const chs = parseMixerChannels(src);

  assert.equal(chs.length, 1);
  const ch = chs[0];
  assert.equal(ch.group, true);
  assert.equal(ch.kind, 'sound');
  assert.equal(ch.defName, 'inst');
  assert.ok(ch.label.includes('inst'), 'instrument label should name the definition');
  assert.equal(ch.volume.tag, 'v');
  assert.equal(ch.volume.value, 1);
  assert.equal(ch.volume.text, '1');
  assert.equal(ch.volume.min, 0);
  assert.equal(ch.volume.max, 9);
  assert.equal(ch.volume.allSpans.length, 3);
  assert.equal(src.slice(ch.from, ch.to), 's*v*');
  assert.deepEqual(ch.meterKeys, []);
  assert.deepEqual(ch.effects, []);
});

test('updateMixerGroupVolume scales every call argument by one ratio without touching other text', () => {
  const src = ['inst=s*v*', '0inst220,0.6', '1inst330,0.3', '2inst440,0.12'].join('\n');
  const ch = parseMixerChannels(src)[0];
  assert.equal(mixerRepresentedSpans(src).length, 3);

  const res = updateMixerGroupVolume(src, ch, 6);
  assert.equal(res.text, '6');
  assert.equal(res.source, ['inst=s*v*', '0inst220,6', '1inst330,3', '2inst440,1.2'].join('\n'));
  assert.equal(compile(res.source).diagnostics.length, 0);

  const chs = parseMixerChannels(res.source);
  assert.equal(chs.length, 1);
  assert.equal(chs[0].group, true);
  assert.equal(chs[0].volume.value, 6);
  const amps = res.source
    .split('\n')
    .filter(line => /^\d/.test(line))
    .map(line => Number(line.split(',')[1]));
  assert.deepEqual(amps, [6, 3, 1.2]);
  // Relative amplitudes preserved: 6 : 3 : 1.2 is the original 0.6 : 0.3 : 0.12 scaled.
  assert.equal(amps[0] / amps[1], 2);
  assert.equal(amps[1] / amps[2], 2.5);
});

test('calls to definitions without a parameterised v stay out of the mixer', () => {
  const src = ['plain=s220', '0plain', 'lit=s*v3', '0lit220'].join('\n');
  assert.equal(compile(src).diagnostics.length, 0);
  const chs = parseMixerChannels(src);

  assert.equal(chs.filter(ch => ch.group).length, 0);
  assert.equal(chs.length, 1);
  assert.equal(chs[0].defName, 'lit');
  assert.equal(chs[0].group, undefined);
  assert.equal(chs[0].volume.value, 3);
});

test('two parameterised instruments produce two instrument channels beside a literal-volume channel', () => {
  const src = ['one=s*v*', 'two=s*i*v*', '0one220,0.5', '1two330,4,0.25', 'lit=s*v3', '0lit440'].join('\n');
  assert.equal(compile(src).diagnostics.length, 0);
  const chs = parseMixerChannels(src);

  const groups = chs.filter(ch => ch.group);
  assert.deepEqual(groups.map(ch => ch.defName), ['one', 'two']);
  assert.equal(groups[0].volume.allSpans.length, 1);
  assert.equal(groups[0].volume.value, 0.5);
  assert.equal(groups[1].volume.value, 0.25);
  assert.equal(groups[1].volume.allSpans.length, 1);
  assert.ok(groups[1].label.includes('two'));

  const literal = chs.find(ch => !ch.group);
  assert.ok(literal);
  assert.equal(literal.defName, 'lit');
  assert.equal(literal.volume.value, 3);
});

test('a Stria-style 17-argument instrument yields one fader and keeps its calls distinguishable', () => {
  const src = [
    '!spk[[1 -1 0 -1] [2 1 0 -1] [3 1 0 1] [4 -1 0 1]]',
    'gena=[0:0 0.25:0.33 0.5:1 0.75:0.33 1:0]',
    'genc=[0:1 0.091552734:0.4 0.152587891:0.2 0.196533203:0.15 0.257568359:0.08 0.333496094:0 1:0]',
    'gene=[0:-1 0.199951172:0.08 0.399902344:0.16 0.599853516:0.02 0.999755859:0.06 1:0]',
    "vln=s*:[s*i*>*[gena;*,*] s*i*>*[genc;*5,*6]]%*[gene;*5,*6]v*[gena;*5,*6]p[o* * * *]'*r*",
    '0vln1000,2000,0.3,0.5,2,3,1500,0,1.2,0.1,0.6,1.5,2,2,0,8,0.5',
    '1vln1200,2400,0.2,0.4,1.5,2.5,1600,0,1.1,0.08,0.3,0.5,1,1,0,7,0.4'
  ].join('\n');
  assert.equal(compile(src).diagnostics.length, 0);

  const chs = parseMixerChannels(src);
  assert.equal(chs.length, 1);
  const ch = chs[0];
  assert.equal(ch.group, true);
  assert.equal(ch.defName, 'vln');
  assert.equal(ch.volume.value, 0.6);
  assert.equal(ch.volume.allSpans.length, 2);

  const res = updateMixerGroupVolume(src, ch, 4);
  assert.equal(compile(res.source).diagnostics.length, 0);

  const before = src.split('\n');
  const after = res.source.split('\n');
  assert.equal(after.length, before.length);
  const amps: number[] = [];
  for (let i = 0; i < before.length; i++) {
    if (/^\d/.test(before[i]) && before[i].includes('vln')) {
      const b = before[i].split(',');
      const a = after[i].split(',');
      assert.equal(a.length, b.length);
      for (let k = 0; k < b.length; k++) if (k !== 10) assert.equal(a[k], b[k]);
      assert.notEqual(a[10], b[10]);
      amps.push(Number(a[10]));
    } else {
      // Definition, GEN tables and comments are byte-identical.
      assert.equal(after[i], before[i]);
    }
  }
  assert.equal(amps.length, 2);
  assert.ok(amps[0] > amps[1] && amps[1] > 0, 'both calls stay audible and distinguishable');
  assert.equal(amps[0], 4);
  assert.equal(amps[1], 2);

  const reparsed = parseMixerChannels(res.source);
  assert.equal(reparsed.length, 1);
  assert.equal(reparsed[0].group, true);
  assert.equal(reparsed[0].volume.value, 4);
  assert.equal(reparsed[0].volume.allSpans.length, 2);
});
