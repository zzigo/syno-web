import test from 'node:test';
import assert from 'node:assert/strict';
import { compile, eventData } from '../src/core/parser';
import { syntaxSpans } from '../src/editor/syntax';
import { BYOA_MODELS, isByoaModel } from '../src/integrations/byoa';

test('!&dpsk and !api= system messages configure agentConfig without altering musical events', () => {
  const plain = compile("G234& (s220'1)", 3181);
  const byoa = compile("!&dpsk !api=sk-test-placeholder-1234\nG234& (s220'1)", 3181);
  assert.deepEqual(byoa.diagnostics, []);
  assert.deepEqual(byoa.agentConfig, {
    provider: 'deepseek',
    model: 'deepseek:deepseek-chat',
    apiKey: 'sk-test-placeholder-1234',
  });
  assert.deepEqual(eventData(byoa), eventData(plain));

  const reasoner = compile("!&dpsk:reasoner !api[sk-bracket-key]\ns220'1");
  assert.deepEqual(reasoner.diagnostics, []);
  assert.deepEqual(reasoner.agentConfig, {
    provider: 'deepseek',
    model: 'deepseek:deepseek-reasoner',
    apiKey: 'sk-bracket-key',
  });
});

test('!&dpsk and !api= highlight as syno-message and BYOA models are registered', () => {
  const code = "!&dpsk !api=sk-demo";
  const spans = syntaxSpans(code);
  assert.equal(spans[0].cls, 'syno-message');
  assert.equal(code.slice(spans[0].from, spans[0].to), '!&dpsk');
  assert.equal(spans[1].cls, 'syno-message');
  assert.equal(code.slice(spans[1].from, spans[1].to), '!api=sk-demo');

  assert.ok(BYOA_MODELS.some(m => m.id === 'deepseek:deepseek-chat' && isByoaModel(m.id)));
  assert.ok(BYOA_MODELS.some(m => m.id === 'deepseek:deepseek-reasoner' && isByoaModel(m.id)));
});

test('invalid !& provider or empty !api= reports clear diagnostics', () => {
  assert.ok(compile("!&unknown\ns220'1").diagnostics.length > 0);
  assert.ok(compile("!api=\ns220'1").diagnostics.length > 0);
});
