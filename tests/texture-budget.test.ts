// SPDX-License-Identifier: 0BSD
import assert from 'node:assert/strict';
import test from 'node:test';
import {domeCubeFace, TEXTURE_EXPORT, TEXTURE_PREVIEW} from '../src/visuals/texture-budget';
import {translateFieldGlsl} from '../src/visuals/glsl-field-wgsl';
import {fieldShader} from '../src/visuals/webgpu-field';
import {compile} from '../src/core/parser';
import {visualFields, visualProcessPaths} from '../src/visuals/native';
import {compositionPlan} from '../src/visuals/native-composition';
import {warpPlan} from '../src/visuals/native-warp';

test('working preview stays below the offline master', () => {
  assert.equal(TEXTURE_PREVIEW, 2048);
  assert.equal(TEXTURE_EXPORT, 4096);
  assert.equal(domeCubeFace(4096), 4096);
  assert.equal(domeCubeFace(2048), 1024);
  assert.equal(domeCubeFace(1024), 512);
  assert.equal(domeCubeFace(128), 64);
});

test('generated field plans become WGSL calls', () => {
  const fn = translateFieldGlsl('vec2 warpBody0(vec2 acc,vec2 p){float amount=amounts[0].x;vec2 at=p-vec2(amount,0.);acc=addLayer(acc,sampleField(0,transformAt(at,transforms[3])));return acc;}');
  assert.match(fn, /fn warpBody0\(accIn: vec2f, p: vec2f\) -> vec2f \{var acc=accIn;/);
  assert.match(fn, /var amount: f32 =u\.amounts\[0\]\.x/);
  assert.match(fn, /var at: vec2f =p-vec2f\(amount,0\.\)/);
  assert.match(fn, /u\.transforms\[3\]/);
  const score = compile("v[(p.08v9'2)W.25(b2,2v9'2)]");
  assert.deepEqual(score.diagnostics, []);
  const fields = visualFields(score.visual ?? [], 0);
  const paths = visualProcessPaths(score.visual ?? [], 0);
  const plan = warpPlan(paths);
  const shader = fieldShader(plan.functions, plan.glsl);
  assert.match(shader, /fn warpBody0/);
  assert.match(shader, /select\(moved,acc,/);
  assert.equal(shader.includes('?'), false);
  assert.match(shader, /var result: vec2f/);
  assert.match(shader, /u\.amounts/);
  assert.equal(shader.includes('vec2 '), false);
  const plainFields = visualFields(compile('v[s2v5]').visual ?? [], 0);
  const plain = compositionPlan(plainFields);
  const additive = fieldShader('', plain.glsl);
  assert.match(additive, /var layers: array<vec2f, 16>/);
  assert.match(additive, /var result: vec2f/);
});
