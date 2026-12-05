import test from 'node:test';
import assert from 'node:assert/strict';
import { syntaxSpans } from '../src/editor/syntax';

function has(source: string, text: string, cls: string): boolean {
  return syntaxSpans(source).some((span) => source.slice(span.from, span.to) === text && span.cls === cls);
}

test('a per-cell arp keeps the note, the operator, the value and the unit colours', () => {
  const source = "s[n5 c'arp5 e'arp5 f#'arp5'/4]";
  assert.ok(has(source, 'c', 'syno-note'));
  assert.ok(has(source, 'e', 'syno-note'));
  assert.ok(has(source, 'f#', 'syno-note'));
  assert.ok(has(source, "'arp", 'syno-arp'));
  assert.ok(has(source, '5', 'syno-arp-number'));
  assert.ok(has(source, "'/4", 'syno-arp-unit'));
});

test('interval lists, counts and negative intervals stay in the arp family', () => {
  const list = "s[n5 c'arp[0 7 14]]";
  for (const value of ['0', '7', '14']) assert.ok(has(list, value, 'syno-arp-number'), value);
  const full = "s[n 1 2 3 4'arp-12'/2)3]:n1";
  assert.ok(has(full, '-12', 'syno-arp-number'));
  assert.ok(has(full, "'/2", 'syno-arp-unit'));
  assert.ok(has(full, ')3', 'syno-arp-count'));
});

test('the conditional cell colours its head and the inner arp', () => {
  const source = "s[n 1 2 3 4?1['arp5']]:n1";
  assert.ok(has(source, '4', 'syno-pitch'));
  assert.ok(has(source, '?', 'syno-clef'));
  assert.ok(has(source, "'arp", 'syno-arp'));
  assert.ok(has(source, '5', 'syno-arp-number'));
});

test('the sound-level chord arp is unchanged', () => {
  const source = "s[cm gm]'arp5s";
  assert.ok(has(source, "'arp", 'syno-arp'));
  assert.ok(has(source, '5', 'syno-arp-number'));
  assert.ok(has(source, 's', 'syno-arp-mode'));
});
