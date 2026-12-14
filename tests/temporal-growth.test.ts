import test from 'node:test';
import assert from 'node:assert/strict';
import {compile, eventData} from '../src/core/parser';
import {temporalSection} from '../src/core/temporal-growth';

test('temporal growth appends varied sections and preserves the human phrase', () => {
  const src = "!b100\ns100:s50i2v1e0'1&3\n";
  const first = temporalSection(src, src, 3181, 3);
  assert.ok(first);
  if (!first) return;
  assert.equal(compile(first.source).duration, 2);
  const second = temporalSection(first.source, src, 3181, 3);
  assert.ok(second);
  if (!second) return;
  assert.equal(compile(second.source).duration, 3);
  const before = compile(src), after = compile(second.source);
  assert.deepEqual(after.diagnostics, []);
  assert.equal(JSON.stringify(eventData(before)), JSON.stringify(eventData(after).slice(0, before.events.length)));
  assert.ok(after.events.length > before.events.length);
});
