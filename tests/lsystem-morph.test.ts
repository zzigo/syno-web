import test from 'node:test';
import assert from 'node:assert/strict';
import { compile, eventData } from '../src/core/parser';

test('constant L1 bindings remain identical and backward compatible', () => {
  const score = compile("bark=n2v0>*>0f*>*e0'*\nL335:F F>F[+A][-B]F A>AB B>BA @F=bark0.5,2,5,0.3 @A=bark0.3,4,8,0.15 @B=bark0.2,8,3,0.08");
  assert.deepEqual(score.diagnostics, []);
  assert.ok(score.events.length > 0);
  const fEvents = score.events.filter(e => e.symbol === 'F');
  const aEvents = score.events.filter(e => e.symbol === 'A');
  const bEvents = score.events.filter(e => e.symbol === 'B');
  assert.ok(fEvents.every(e => Math.abs(e.dur - 0.3) < 1e-9 && e.lSegmentArgs === undefined));
  assert.ok(aEvents.every(e => Math.abs(e.dur - 0.15) < 1e-9));
  assert.ok(bEvents.every(e => Math.abs(e.dur - 0.08) < 1e-9));
});

test('dynamic morphogenetic bindings resolve $len, $depth, $x, $y, $z, $heading, $path, $order', () => {
  const score = compile("bark=n2v0>*>0f*p*e0'*\nL322:F F>F[+F]F[-F]F @F=bark$len[0:1],$depth[2:9],$x[-1:1],$len[.05:.3]");
  assert.deepEqual(score.diagnostics, []);
  assert.equal(score.events.length, 125);

  // Root segment (depth 0, len 1)
  const root = score.events[0];
  assert.equal(root.lSegment, 0);
  assert.ok(Math.abs(root.dur - 0.3) < 1e-9);
  assert.ok(Math.abs(root.filter!.start - 2) < 1e-9);
  assert.ok(Math.abs(root.volume.points![1].value - 1) < 1e-9);

  // Depth 1 segment (taper = 0.55)
  const branch1 = score.events[1];
  assert.equal(branch1.lSegment, 1);
  assert.ok(Math.abs(branch1.dur - (0.05 + 0.25 * 0.55)) < 1e-9);
  assert.ok(branch1.filter!.start > 2 && branch1.filter!.start < 9);

  // Verify $y, $z, $heading, $path, $order all compile and produce valid values in [0, 1]
  const allSources = compile("voice=s*:s55i*v*p*f*d*r*e0'*\nL225:F F>F[+F][-F] @F=voice$y[220:880],$heading[0:8],$order[0:4],$z[-1:1],$path[1:9],$depth[.01:.5],$len[0:9],$order[.05:.2]");
  assert.deepEqual(allSources.diagnostics, []);
  assert.ok(allSources.events.length > 0);
  // Planar turtle has z=0 everywhere -> normalized z=0.5 -> midpoint of [-1:1] is 0
  assert.ok(allSources.events.every(e => Math.abs(e.pan.start) < 1e-9));
  // $order[0:4] starts at 0 and ends at 4
  assert.ok(Math.abs(allSources.events[0].volume.start - 0) < 1e-9);
  assert.ok(Math.abs(allSources.events.at(-1)!.volume.start - 4) < 1e-9);
});

test('reversed intervals and repeated morphogenetic references work', () => {
  const score = compile("cell=s*:s55i*v*p*e0'*\nL335:F F>F[+F][-F]F @F=cell$depth[1760:110],$depth[12:0],$len[0:3],$x[1:-1],$len[.3:.05]");
  assert.deepEqual(score.diagnostics, []);
  const root = score.events[0];
  // Root has depth 0 -> $depth[1760:110] = 1760, $depth[12:0] = 12, $len[0:3] = 3, $len[.3:.05] = 0.05
  assert.ok(Math.abs(root.freq.start - 1760) < 1e-9);
  assert.ok(Math.abs(root.index.start - 12) < 1e-9);
  assert.ok(Math.abs(root.volume.start - 3) < 1e-9);
  assert.ok(Math.abs(root.dur - 0.05) < 1e-9);

  const deepest = score.events.find(e => score.lSystems[0].turtle!.segments[e.lSegment!].depth === 3)!;
  assert.ok(Math.abs(deepest.freq.start - 110) < 1e-9);
  assert.ok(Math.abs(deepest.index.start - 0) < 1e-9);
});

test('branch timing preserves clock save/restore and duration from longest branch', () => {
  const score = compile("seg=s220v1e0'*\nL1:F/45,0.5 F>F[+F]F @F=seg$len[.1:.5]");
  assert.deepEqual(score.diagnostics, []);
  // Word: F[+F]F -> seg 0 (depth 0, dur 0.5) at t=0; seg 1 (depth 1, dur 0.3) at t=0.5; seg 2 (depth 0, dur 0.5) at t=0.5
  assert.equal(score.events.length, 3);
  assert.ok(Math.abs(score.events[0].t - 0) < 1e-9);
  assert.ok(Math.abs(score.events[0].dur - 0.5) < 1e-9);
  assert.ok(Math.abs(score.events[1].t - 0.5) < 1e-9);
  assert.ok(Math.abs(score.events[1].dur - 0.3) < 1e-9);
  assert.ok(Math.abs(score.events[2].t - 0.5) < 1e-9);
  assert.ok(Math.abs(score.events[2].dur - 0.5) < 1e-9);
  assert.ok(Math.abs(score.duration - 1.0) < 1e-9);
});

test('degenerate and unbranched geometry normalizes safely without NaN', () => {
  // Single segment
  const single = compile("seg=s*p*v1e0'*\nL0:F F>F @F=seg$y[220:440],$x[-1:1],$order[.1:.2]");
  assert.deepEqual(single.diagnostics, []);
  assert.equal(single.events.length, 1);
  assert.ok(Math.abs(single.events[0].pan.start - 0) < 1e-9);
  assert.ok(Math.abs(single.events[0].dur - 0.1) < 1e-9);

  // Straight vertical unbranched line (maxX === minX)
  const straight = compile("seg=s*p*v1e0'*\nL2:F F>FF @F=seg$y[220:880],$x[-1:1],$depth[.1:.5]");
  assert.deepEqual(straight.diagnostics, []);
  assert.equal(straight.events.length, 4);
  assert.ok(straight.events.every(e => Number.isFinite(e.freq.start) && Math.abs(e.pan.start) < 1e-9));
});

test('$rand is deterministic per seed and differs across seeds', () => {
  const code = "seg=s*p*v2e0'0.1\nL225:F F>F[+F][-F] @F=seg$rand[220:880],$rand[-1:1]";
  const a1 = compile(code, 12345);
  const a2 = compile(code, 12345);
  const b = compile(code, 54321);
  assert.deepEqual(a1.diagnostics, []);
  assert.deepEqual(eventData(a1), eventData(a2));
  assert.notDeepEqual(eventData(a1), eventData(b));
});

test('invalid morphological sources, intervals, arg counts and destination domains fail cleanly', () => {
  assert.ok(compile("seg=s*v1\nL1:F F>FF @F=seg$bogus[0:1]").diagnostics.length > 0);
  assert.ok(compile("seg=s*v1\nL1:F F>FF @F=seg$len").diagnostics.length > 0);
  assert.ok(compile("seg=s*v1\nL1:F F>FF @F=seg$len[0]").diagnostics.length > 0);
  assert.ok(compile("seg=s*v1\nL1:F F>FF @F=seg$len[0:1],1").diagnostics.length > 0);
  // Destination domain violation: freq < 20 Hz
  assert.ok(compile("seg=s*v1\nL1:F F>FF @F=seg$order[5:100]").diagnostics.length > 0);
  // Destination domain violation: volume > 9
  assert.ok(compile("seg=s220v*\nL1:F F>FF @F=seg$len[0:12]").diagnostics.length > 0);
  // Destination domain violation: pan < -1
  assert.ok(compile("seg=s220p*\nL1:F F>FF @F=seg$order[-2:1]").diagnostics.length > 0);
});
