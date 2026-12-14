import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTableDomain,resolveTable} from '../src/core/table-domain';
import {compile} from '../src/core/parser';
import {syntaxSpans} from '../src/editor/syntax';

test('TABLE domain parses table harmonics, frequency, shifter and scale', () => {
  const ast = parseTableDomain('T[1 .5 .25](110)o30*200');
  assert.deepEqual(ast, {
    kind: 'binary', op: '*',
    left: {
      kind: 'binary', op: 'o',
      left: {kind: 'table', harmonics: [1, .5, .25], freq: {kind: 'number', value: 110}},
      right: {kind: 'number', value: 30},
    },
    right: {kind: 'number', value: 200},
  });
});

test('TABLE domain parses a frequency expression and local ratio', () => {
  const ast = parseTableDomain('T(100+t1)o3%30');
  assert.equal(ast.kind, 'binary');
  if (ast.kind !== 'binary' || ast.op !== '%') return assert.fail('expected %');
  assert.equal(ast.right.kind, 'number');
  assert.equal(ast.left.kind, 'binary');
  if (ast.left.kind === 'binary') assert.equal(ast.left.op, 'o');
});

test('TABLE domain rejects an incomplete table', () => {
  assert.throws(() => parseTableDomain('T[1 .5'), /T\[/);
  assert.throws(() => parseTableDomain('T[1 .5 .25](110)o'), /cannot end/);
});

test('TABLE domain resolves a constant table into an executable modulator', () => {
  const score = compile('s220:[T[1 .5 .25](110)*200]', 3181);
  assert.deepEqual(score.diagnostics, []);
  assert.deepEqual(score.events[0].tableModulator, {harmonics: [1, .5, .25], frequency: 110, scale: 200});
  const pm = compile('s220::[T[1 .5 .25](110)*6.3]', 3181);
  assert.deepEqual(pm.diagnostics, []);
  assert.equal(pm.events[0].phaseModulation, true);
  assert.equal(pm.events[0].tableModulator?.scale, 6.3);
  const ordinary = compile('s220:[s110i2 t165i1]', 3181);
  assert.deepEqual(ordinary.diagnostics, []);
  assert.equal(ordinary.events[0].tableDomain, undefined);
});

test('TABLE frequency shifter resolves; LFOs are still diagnosed', () => {
  const resolved = resolveTable(parseTableDomain('T[1 .5 .25](110)o30*200'));
  assert.deepEqual(resolved, {harmonics: [1, .5, .25], frequency: 110, scale: 200, shifter: 30});
  const shifted = compile('s220:[T[1 .5 .25](110)o30*200]', 3181);
  assert.deepEqual(shifted.diagnostics, []);
  assert.equal(shifted.events[0].tableModulator?.shifter, 30);
  const lfo = compile('s220:[T(100+t1)*200]', 3181);
  assert.deepEqual(lfo.diagnostics, []);
  assert.deepEqual(lfo.events[0].tableModulator?.frequency, {base: 100, lfos: [{wave: 't', frequency: 1, amplitude: 1}]});
  const deep = compile('s220:[T(100+t1*10)o30+t1*2*200+t1]', 3181);
  assert.deepEqual(deep.diagnostics, []);
  const frequency = deep.events[0].tableModulator?.frequency;
  assert.equal(typeof frequency === 'object' && 'base' in frequency ? frequency.lfos[0].amplitude : undefined, 10);
});

test('TABLE domain has its own highlight', () => {
  const source = 's220:[T[1 .5 .25](110)o30*200]';
  const spans = syntaxSpans(source);
  assert.ok(spans.some(span => span.cls === 'syno-table-body' && source.slice(span.from, span.to).startsWith('[T')));
  assert.ok(spans.some(span => span.cls === 'syno-table' && source.slice(span.from, span.to) === 'T'));
  assert.ok(spans.some(span => span.cls === 'syno-table-op' && source.slice(span.from, span.to) === 'o'));
});

test('TABLE frequency, shifter and scale sweeps resolve', () => {
  const resolved = resolveTable(parseTableDomain('T[1 .5 .25](110>20)o30>60*200>0'));
  assert.deepEqual(resolved, {
    harmonics: [1, .5, .25],
    frequency: {start: 110, end: 20, direction: '>'},
    scale: {start: 200, end: 0, direction: '>'},
    shifter: {start: 30, end: 60, direction: '>'},
  });
  const score = compile('s220:[T[1 .5 .25](110>20)o30>60*200>0]', 3181);
  assert.deepEqual(score.diagnostics, []);
  assert.deepEqual(score.events[0].tableModulator?.frequency, {start: 110, end: 20, direction: '>'});
  assert.deepEqual(score.events[0].tableModulator?.shifter, {start: 30, end: 60, direction: '>'});
});

test('TABLE LFOs work in frequency, shifter and scale', () => {
  const score = compile('s220:[T(100+t2)o(30+t1*2)*(200+t1)]', 3181);
  assert.deepEqual(score.diagnostics, []);
  const spec = score.events[0].tableModulator;
  assert.equal(typeof spec?.frequency, 'object');
  assert.equal(typeof spec?.shifter, 'object');
  assert.equal(typeof spec?.scale, 'object');
  const noise = compile('s220:[T(100+n1)*200]', 3181);
  assert.match(noise.diagnostics[0].message, /Noise LFOs/);
});

test('TABLE harmonics morph across the gate', () => {
  const resolved = resolveTable(parseTableDomain('T[1>.2 .5>.7 .25>.1](110)*200'));
  assert.deepEqual(resolved, {
    harmonics: [
      {start: 1, end: .2, direction: '>'},
      {start: .5, end: .7, direction: '>'},
      {start: .25, end: .1, direction: '>'},
    ],
    frequency: 110,
    scale: 200,
  });
  const score = compile('s220::[T[1>.2 .5>.7 .25>.1](110)*6.3]', 3181);
  assert.deepEqual(score.diagnostics, []);
  assert.equal(score.events[0].tableModulator?.harmonics.length, 3);
});
