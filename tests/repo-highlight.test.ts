import test from 'node:test';
import assert from 'node:assert/strict';
import { syntaxSpans } from '../src/editor/syntax';

const spans = (source: string) => syntaxSpans(source).map((s) => ({ text: source.slice(s.from, s.to), cls: s.cls }));

test('repository aliases on the right of = are one repo link', () => {
  const source = '@br = yaxu/clean-breaks\n@pad = switchangel/pad';
  const found = spans(source);
  assert.ok(found.some((s) => s.text === 'yaxu/clean-breaks' && s.cls === 'syno-repo'));
  assert.ok(found.some((s) => s.text === 'switchangel/pad' && s.cls === 'syno-repo'));
  assert.ok(!found.some((s) => s.text === 'x' && s.cls === 'syno-modifier'));
});

test('github: shorthands and quoted URLs are repo links', () => {
  assert.ok(spans('@x = github:owner/repo').some((s) => s.text === 'github:owner/repo' && s.cls === 'syno-repo'));
  assert.ok(spans('break="https://example.com/x.wav"').some((s) => s.text === 'https://example.com/x.wav' && s.cls === 'syno-repo'));
});

test('slash chords and numeric ratios are not mistaken for repositories', () => {
  assert.ok(!spans('s[c/e g7/f]').some((s) => s.cls === 'syno-repo'));
  assert.ok(!spans('pulso=1/3').some((s) => s.cls === 'syno-repo'));
});
