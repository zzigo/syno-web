// SPDX-License-Identifier: 0BSD
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {compile} from '../src/core/parser';
import {rampValueAt} from '../src/core/curves';
import {emitQuiltShader, quiltSignals} from '../src/core/quilt';
import {musicalCanonical} from '../src/core/visualization';
import {syntaxSpans} from '../src/editor/syntax';
import {contextCommandAt} from '../src/core/context-command';
import {quiltStripeXZ} from '../src/visuals/webgpu-quilt';

const source = readFileSync(new URL('../library/world/32-Tunnel-quilt.syn', import.meta.url), 'utf8');

test('the quilt stripe holds still while offset and spin cancel', () => {
  const score = compile(source);
  assert.deepEqual(score.diagnostics, []);
  assert.equal(score.duration, 30);
  assert.equal(score.events.length, 1);
  assert.equal(score.quilt, undefined);
  const tunnel = score.world?.props.find(prop => prop.tunnel);
  assert.equal(tunnel?.texture?.source, 'q');
  assert.equal(tunnel?.texture?.repeat[0], 1);
  const offset = tunnel!.texture!.offset[0], spin = tunnel!.spin!;
  const place = (time: number) => quiltStripeXZ(rampValueAt(offset, time), rampValueAt(spin, time));
  for (const time of [0, 10, 15, 20]) {
    const [x, z] = place(time);
    assert.ok(Math.abs(x + 1) < 1e-9 && Math.abs(z) < 1e-9, `t=${time} stripe should sit at -X, got ${x},${z}`);
  }
  for (const time of [5, 25]) {
    const [x, z] = place(time);
    assert.ok(x > .9 && Math.abs(z) < 1e-9, `t=${time} stripe should have rolled to +X, got ${x},${z}`);
  }
});

test('texture[q] needs neither native material nor Hydra', () => {
  const score = compile('x[dome[room0] tunnel[room0,4,texture[q]]]');
  assert.deepEqual(score.diagnostics, []);
  assert.equal(score.world?.props[0].texture?.source, 'q');
  const rejected = compile('x[dome[room0] tunnel[room0,texture[z]]]');
  assert.match(rejected.diagnostics[0]?.message ?? '', /texture\[q\]/);
});

const onset = readFileSync(new URL('../library/world/33-Tunnel-quilt-onset.syn', import.meta.url), 'utf8');

test('q[] is one expression and $o follows the written attacks', () => {
  const score = compile(onset);
  assert.deepEqual(score.diagnostics, []);
  assert.equal(score.events.length, 8);
  assert.equal(score.duration, 16);
  assert.deepEqual(score.events.map(event => event.t), [0, 2, 4, 6, 8, 10, 12, 14]);
  assert.ok(score.quilt);
  assert.deepEqual(score.quilt?.signals, ['o', 't']);
  const wgsl = emitQuiltShader(score.quilt!.expr);
  assert.match(wgsl, /sig\.o/);
  assert.match(wgsl, /fn band/);
  assert.doesNotMatch(wgsl, /\?/);
  const attack = quiltSignals(score, 0).o, decay = quiltSignals(score, 1.9).o, next = quiltSignals(score, 2).o;
  assert.ok(attack > .2 && decay < .01 && next > .2, `onset ${attack}, before the next note ${decay}, next note ${next}`);
  const sameNotes = onset.replace('q[band(u-$t*.0625, .02+.06*$o)]', 'q[v]');
  assert.equal(musicalCanonical(score.canonical), musicalCanonical(compile(sameNotes).canonical));
  assert.notEqual(score.canonical, compile(sameNotes).canonical);
});

test('q[] stays out of the oscillator and rejects a second shader', () => {
  const tone = compile("q110'1");
  assert.deepEqual(tone.diagnostics, []);
  assert.equal(tone.events.length, 1);
  assert.equal(tone.events[0].wave, 'q');
  assert.equal(tone.quilt, undefined);
  assert.match(compile('v[q[$z]]\ns220\'1').diagnostics[0]?.message ?? '', /\$z/);
  assert.match(compile('v[q[]]\ns220\'1').diagnostics[0]?.message ?? '', /needs an expression/);
  assert.match(compile('v[q[u]]\nv[q[v]]\ns220\'1').diagnostics[0]?.message ?? '', /One q\[\]/);
  const folded = compile('v[q[min(1,2,3)]]\ns220\'1');
  assert.deepEqual(folded.diagnostics, []);
  assert.match(emitQuiltShader(folded.quilt!.expr), /min\(min\(1,2\),3\)/);
  const spans = syntaxSpans(onset);
  const head = onset.indexOf('q[band');
  assert.ok(spans.some(span => span.cls === 'syno-message' && span.from === head && ['q','q['].includes(onset.slice(span.from, span.to))));
  assert.ok(spans.some(span => span.cls === 'syno-hydra-signal' && onset.slice(span.from, span.to) === '$o'));
  assert.equal(contextCommandAt(onset, head + 3)?.section, 'Quilt shader · q[] · $ signals');
  const atom = syntaxSpans("q110'1");
  assert.ok(atom.some(span => span.cls === 'syno-atom' && span.from === 0));
  assert.equal(atom.some(span => span.cls === 'syno-message'), false);
});

test('q[48] stays the oscillator while q[band(…)] is the shader',()=>{
 const tone=compile("q[48]'1");
 assert.deepEqual(tone.diagnostics,[]);
 assert.equal(tone.events[0].wave,'q');
 assert.equal(tone.quilt,undefined);
 const shader=compile("s220'1\nv[q[band(u-$t*.0625,.02+.06*$o)]]");
 assert.deepEqual(shader.diagnostics,[]);
 assert.equal(shader.events[0].wave,'s');
 assert.equal(shader.quilt?.signals.includes('o'),true);
  assert.match(emitQuiltShader(shader.quilt!.expr),/fn band/);
});

test('quilt gates are or, and, diff, xor and blend', () => {
  const score = compile("s220'1\nv[q[blend(or(and(.2,.5),diff(.8,.1)),xor(.4,.4),$u)]]");
  assert.deepEqual(score.diagnostics, []);
  const wgsl = emitQuiltShader(score.quilt!.expr);
  assert.match(wgsl, /fn qOr\(a: f32, b: f32\) -> f32 \{ return max\(a, b\); \}/);
  assert.match(wgsl, /fn qAnd\(a: f32, b: f32\) -> f32 \{ return a \* b; \}/);
  assert.match(wgsl, /fn qDiff\(a: f32, b: f32\) -> f32 \{ return abs\(a - b\); \}/);
  assert.match(wgsl, /fn qXor\(a: f32, b: f32\) -> f32 \{ return a \+ b - 2\. \* a \* b; \}/);
  assert.match(wgsl, /fn qBlend\(a: f32, b: f32, t: f32\) -> f32 \{ return a \* \(1\. - t\) \+ b \* t; \}/);
  assert.match(wgsl, /qBlend\(qOr\(qAnd\(0\.2,0\.5\),qDiff\(0\.8,0\.1\)\),qXor\(0\.4,0\.4\),sig\.su\)/);
  assert.match(compile("v[q[or(1)]]\ns220'1").diagnostics[0]?.message ?? '', /2/);
  assert.match(compile("v[q[blend(1,2)]]\ns220'1").diagnostics[0]?.message ?? '', /3/);
});

test('a q[] path is 2–16 points across the score', () => {
  const drawn = "s220'1\nv[\n q[max(1-smoothstep(.18,.22,max(abs(fract((u+$u*(band(u*1+v*1,.8)-5)*.3)*2)-.5),abs(fract(v*8)-.5))),band(u*6+v*100+$t*.4,.005>1)*$u)]\n]";
  const score = compile(drawn);
  assert.deepEqual(score.diagnostics, []);
  assert.deepEqual(score.quilt?.signals, ['t', 'u']);
  const wgsl = emitQuiltShader(score.quilt!.expr);
  assert.match(wgsl, /fn qPath2\(p0: f32, p1: f32\) -> f32 \{ return mix\(p0, p1, clamp\(sig\.su, 0\., 1\.\)\); \}/);
  assert.match(wgsl, /qPath2\(0\.005,1\)/);
  const ordered = compile("s220'1\nv[q[1+2>3*4>5]]");
  assert.deepEqual(ordered.diagnostics, []);
  assert.match(emitQuiltShader(ordered.quilt!.expr), /qPath3\(\(1\+2\),\(3\*4\),5\)/);
  assert.match(emitQuiltShader(ordered.quilt!.expr), /if \(seg >= 1\.\)/);
  assert.deepEqual(compile("s220'1\nv[q[2^3>4]]").quilt?.signals, ['u']);
  assert.match(compile('q[1>2]').diagnostics[0]?.message ?? '', /inside v\[\]/);
  assert.match(emitQuiltShader(compile("s220'1\nv[q[.2<1< .05]]").quilt!.expr), /qPath3\(0\.05,1,0\.2\)/);
  assert.match(compile("v[q[1>2<3]]\ns220'1").diagnostics[0]?.message ?? '', /one direction/);
  assert.match(compile("v[q[1>]]\ns220'1").diagnostics[0]?.message ?? '', /value after >/);
  assert.match(compile(`v[q[${Array.from({length: 17}, (_, index) => index).join('>')}]]\ns220'1`).diagnostics[0]?.message ?? '', /2–16/);
});
