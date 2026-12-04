import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';

test('a written figure shifts time: n4s100 is a quarter-note onset', () => {
  const score=compile("!b60\ns100\nn4s100");
  assert.deepEqual(score.diagnostics,[]);
  assert.equal(score.events.length,2);
  assert.equal(score.events[1].t,1);
  const eighth=compile("!b60\ns100\nn8s100").events;
  assert.equal(eighth[1].t,.5);
});

test('figures keep their own tempo: the same shift follows !b', () => {
  const score=compile("!b96\ns100\nn4s100");
  assert.equal(score.events[1].t,.625);
  assert.equal(score.events[1].t,60/96);
});

test('a repeated figure is a silent gap: n1)10~ waits ten whole notes', () => {
  const score=compile("!b60\ns100\nn1)10~");
  assert.deepEqual(score.diagnostics,[]);
  assert.equal(score.events.length,1);
  assert.equal(score.duration,40);
  assert.equal(compile("!b60\ns100\nn4)2").duration,2);
});

test('a noise atom without a following action is still a noise atom', () => {
  const score=compile("!b60\nn1'0.2");
  assert.deepEqual(score.diagnostics,[]);
  assert.equal(score.events.length,1);
  assert.equal(score.events[0].wave,'n');
});
