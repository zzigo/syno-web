import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compile } from '../src/core/parser';
import { accretionCapacity } from '../src/core/accretion';
import { lyricRanges, stripScoreComments } from '../src/core/lyrics';
import { numberRoles } from '../src/core/number-roles';
import { compactDomainNumbers } from '../src/core/agent-numbers';
import { syntaxSpans } from '../src/editor/syntax';
import { contextCommandAt } from '../src/core/context-command';
import { describeAt } from '../src/core/context-description';
import { DEFAULT_COMPLEXITY_PROFILE } from '../src/agents/development/stages';
import {
  assembleDevelopmentMessages,
  applyAndEvaluateDevelopment,
} from '../src/agents/composition/development-protocol';

test('liberated & parses free, growth, formal, parametric, lyric, and hydra agentic loci', () => {
  const freeScope = compile("&[dense polyrhythm](s[220 330]'n4v3)");
  assert.deepEqual(freeScope.diagnostics, []);
  assert.equal(freeScope.mutations?.length, 1);
  assert.equal(freeScope.mutations?.[0].algorithm, '&');
  assert.equal(freeScope.mutations?.[0].target, 'free');
  assert.equal(freeScope.mutations?.[0].directive, 'dense polyrhythm');

  const suffixFree = compile("(s220'1 t330'1)&[metallic sheen]r3");
  assert.deepEqual(suffixFree.diagnostics, []);
  assert.equal(suffixFree.mutations?.[0].algorithm, '&');
  assert.equal(suffixFree.mutations?.[0].directive, 'metallic sheen');

  const growthDir = compile("G234&[shimmering canopy](s220v2'1)");
  assert.deepEqual(growthDir.diagnostics, []);
  assert.equal(growthDir.mutations?.[0].algorithm, 'G');
  assert.equal(growthDir.mutations?.[0].directive, 'shimmering canopy');

  const sections = compile(";intro\ns220'1\n;&\n;&bridge\n;&[contrast bridge]\n;coda&[dissolve slowly]");
  assert.deepEqual(sections.diagnostics, []);
  assert.equal(sections.mutations?.length, 4);
  assert.deepEqual(
    sections.mutations?.map(m => [m.algorithm, m.target, m.seedText ?? '', m.directive ?? '']),
    [
      [';', 'form', '', ''],
      [';', 'form', 'bridge', ''],
      [';', 'form', '', 'contrast bridge'],
      [';', 'form', 'coda', 'dissolve slowly'],
    ]
  );

  const paramChain = compile("s100'&[talea 7/8]v&f&p&d&r&h& s220:s&i&");
  assert.deepEqual(paramChain.diagnostics, []);
  assert.deepEqual(
    paramChain.mutations?.map(m => m.target),
    ['time', 'volume', 'filter', 'pan', 'delay', 'reverb', 'chop', 'freq', 'index']
  );
  assert.equal(paramChain.mutations?.[0].directive, 'talea 7/8');

  const hydraDirect = compile("!vh h&[osc(4).out()] s220'1");
  assert.deepEqual(hydraDirect.diagnostics, []);
  assert.equal(hydraDirect.mutations?.[0].algorithm, 'h');
  assert.equal(hydraDirect.mutations?.[0].target, 'hydra');

  const hydraWithDirective = compile("!vh h&[amber nebula][osc(8,.1).color(1,.7,.3).out()] s220'1");
  assert.deepEqual(hydraWithDirective.diagnostics, []);
  assert.equal(hydraWithDirective.mutations?.[0].target, 'hydra');
  assert.equal(hydraWithDirective.mutations?.[0].directive, 'amber nebula');

  const hydraSuffix = compile("!vh h[osc(4).out()]&[kaleid bloom] s220'1");
  assert.deepEqual(hydraSuffix.diagnostics, []);
  assert.equal(hydraSuffix.mutations?.[0].target, 'hydra');
  assert.equal(hydraSuffix.mutations?.[0].directive, 'kaleid bloom');
});

test('inline lyric &[directive] speaks seed words immediately while preserving nested bracket safety', () => {
  const src = "l[ shine force life &[write a lyric about the sun with these three first seed-words]]";
  const score = compile(src);
  assert.deepEqual(score.diagnostics, []);
  assert.equal(score.events.length, 1);
  assert.equal(score.events[0].lyrics?.text, 'shine force life');
  assert.equal(score.mutations?.length, 1);
  assert.equal(score.mutations?.[0].target, 'lyrics');
  assert.equal(score.mutations?.[0].seedText, 'shine force life');
  assert.equal(score.mutations?.[0].directive, 'write a lyric about the sun with these three first seed-words');

  const captioned = compile("l_[shine force &[solar radiance]]:s[c4 e4]w5v3'2");
  assert.deepEqual(captioned.diagnostics, []);
  assert.equal(captioned.events[0].lyrics?.captions, true);
  assert.equal(captioned.events[0].lyrics?.text, 'shine force');
  assert.equal(captioned.mutations?.[0].target, 'lyrics');

  const shorthand = compile("l&[whisper about drifting clouds]'3");
  assert.deepEqual(shorthand.diagnostics, []);
  assert.equal(shorthand.events[0].lyrics?.text, 'hum');
  assert.equal(shorthand.mutations?.[0].target, 'lyrics');

  for (const bad of ['l[a [nested]]', 'l[]', 'l[unterminated', "s220'&[unclosed"]) {
    assert.ok(compile(bad).diagnostics.length > 0, `Expected error for: ${bad}`);
  }
});

test('literal protection and syntax spans cover &[directive] inside and outside lyrics', () => {
  const src =
    "l_[shine force #1 &[keep 3.14159 words #tag]]:s220w4\n" +
    "s[c4 e4]'&[use 7/8 talea #fast]\n" +
    "!vh h&[glow $o #1][osc(4).out()]";
  const stripped = stripScoreComments(src);
  assert.ok(stripped.includes('#tag'));
  assert.ok(stripped.includes('#fast'));
  assert.ok(stripped.includes('3.14159'));

  // Numbers inside &[...] directives must never become editable parameter roles or get rounded
  assert.equal(compactDomainNumbers(src), src);
  assert.deepEqual(numberRoles(src).map(r => r.text), ['220', '4', '4', '4']);

  const ranges = lyricRanges(src);
  assert.equal(ranges.length, 3);
  assert.equal(ranges[1].kind, 'directive');
  assert.equal(ranges[2].kind, 'hydra');

  const spans = syntaxSpans(src);
  assert.ok(spans.some(s => s.cls === 'syno-agent' && src.slice(s.from, s.to) === '&['));
  assert.ok(spans.some(s => s.cls === 'syno-directive' && src.slice(s.from, s.to).includes('keep 3.14159 words')));
  assert.ok(spans.some(s => s.cls === 'syno-directive' && src.slice(s.from, s.to).includes('use 7/8 talea')));
  assert.ok(spans.some(s => s.cls === 'syno-directive' && src.slice(s.from, s.to).includes('glow $o')));

  const dirIdx = src.indexOf('use 7/8');
  assert.equal(contextCommandAt(src, dirIdx)?.name, 'Agent directive · &[…]');
  assert.ok(describeAt(src, dirIdx, compile(src)).startsWith('Agent directive · use 7/8'));
});

test('development protocol executes lyric, slot, form, and hydra visual fine-tuning end-to-end', () => {
  // 1a. Lyric with full seed-prefixed model output
  const lyricSrc =
    "l[ shine force life &[write a lyric about the sun with these three first seed-words]]\n" +
    "s220v1.5'3";
  const lyricScore = compile(lyricSrc, 3181);
  const lyricRegion = lyricScore.mutations![0];
  const { decision: lDec, messages: lMsg } = assembleDevelopmentMessages(
    lyricSrc,
    lyricRegion,
    3181,
    DEFAULT_COMPLEXITY_PROFILE,
    []
  );
  assert.equal(lDec.operation, 'lyric');
  assert.ok(lMsg[0].content.includes('shine force life'));
  assert.ok(lMsg[0].content.includes('write a lyric about the sun'));

  const lyricRes1 = applyAndEvaluateDevelopment(
    lyricSrc,
    lyricRegion,
    {
      operation: 'lyric',
      intent: 'expand solar seed words',
      code: 'Shine force life across the waking golden sky',
    },
    3181
  );
  assert.equal(lyricRes1.ok, true);
  if (lyricRes1.ok) {
    assert.ok(lyricRes1.source.startsWith('l[Shine force life across the waking golden sky]'));
    assert.equal(compile(lyricRes1.source, 3181).diagnostics.length, 0);
  }

  // 1b. Lyric with continuation-only model output preserves seed words without duplication
  const lyricRes2 = applyAndEvaluateDevelopment(
    lyricSrc,
    lyricRegion,
    {
      operation: 'lyric',
      intent: 'continue from seed words',
      code: 'golden horizon burns away the frost',
    },
    3181
  );
  assert.equal(lyricRes2.ok, true);
  if (lyricRes2.ok) {
    assert.ok(lyricRes2.source.startsWith('l[shine force life golden horizon burns away the frost]'));
  }

  // 2. Slot realization on '& (with accidental leading apostrophe stripped cleanly)
  const slotSrc = "s[n a3 c4 e4 g4]'&[polyrhythmic talea]v2\nt110v1'2";
  const slotScore = compile(slotSrc, 3181);
  const slotRegion = slotScore.mutations![0];
  const { decision: sDec } = assembleDevelopmentMessages(slotSrc, slotRegion, 3181, DEFAULT_COMPLEXITY_PROFILE, []);
  assert.equal(sDec.operation, 'slot');
  const slotRes = applyAndEvaluateDevelopment(
    slotSrc,
    slotRegion,
    {
      operation: 'slot',
      intent: 'apply 7-step talea',
      code: "'[(x . x X . _ .)]'n8",
    },
    3181
  );
  assert.equal(slotRes.ok, true);
  if (slotRes.ok) {
    assert.ok(slotRes.source.includes("s[n a3 c4 e4 g4]'[(x . x X . _ .)]'n8v2"));
    assert.equal(compile(slotRes.source, 3181).diagnostics.length, 0);
  }

  // 3a. Formal variation on directed ;&[directive]
  const formDirected = ";seed\ns220v2'1\n;&[add sparse metallic FM bridge]";
  const formDirScore = compile(formDirected, 3181);
  const formRes1 = applyAndEvaluateDevelopment(
    formDirected,
    formDirScore.mutations![0],
    {
      operation: 'branch',
      intent: 'add FM bridge',
      section: 'bridge',
      code: "t330:s165i4v1.8'1.5p0.4r4",
    },
    3181
  );
  assert.equal(formRes1.ok, true);
  if (formRes1.ok) {
    assert.ok(formRes1.source.includes(';bridge\n'));
    assert.ok(!formRes1.source.includes(';&['));
    assert.equal(compile(formRes1.source, 3181).sections?.length, 2);
  }

  // 3b. Formal variation on bare ;& keeps ;& active at end
  const formLive = ";seed\ns220v2'1\n;&";
  const formLiveScore = compile(formLive, 3181);
  const formRes2 = applyAndEvaluateDevelopment(
    formLive,
    formLiveScore.mutations![0],
    {
      operation: 'branch',
      intent: 'grow formal section',
      section: 'canopy',
      code: "a440:s110i3v1.6'2",
    },
    3181
  );
  assert.equal(formRes2.ok, true);
  if (formRes2.ok) {
    assert.ok(formRes2.source.includes(';canopy'));
    assert.ok(formRes2.source.trimEnd().endsWith(';&'));
  }

  // 4. Visual Hydra h&[directive][...] preserves h& wrapper, blocks unchanged, and blocks unauthorized initCam
  const visSrc = "!vh h&[amber trails][osc(4).out()]\ns220v2'2";
  const visScore = compile(visSrc, 3181);
  const visRegion = visScore.mutations![0];
  const visSame = applyAndEvaluateDevelopment(
    visSrc,
    visRegion,
    { operation: 'visual', intent: 'noop', code: 'h[osc(4).out()]' },
    3181
  );
  assert.equal(visSame.ok, false);

  const visCam = applyAndEvaluateDevelopment(
    visSrc,
    visRegion,
    { operation: 'visual', intent: 'cam', code: 'h[s0.initCam() src(s0).out()]' },
    3181
  );
  assert.equal(visCam.ok, false);

  const visGood = applyAndEvaluateDevelopment(
    visSrc,
    visRegion,
    { operation: 'visual', intent: 'evolve amber modulation', code: '!vh h[osc(8,.1).modulate(noise(3),$o*.3).color(1,.75,.35).out()]' },
    3181
  );
  assert.equal(visGood.ok, true);
  if (visGood.ok) {
    assert.ok(visGood.source.includes('h&[amber trails][osc(8,.1).modulate(noise(3),$o*.3).color(1,.75,.35).out()]'));
    assert.equal(compile(visGood.source, 3181).diagnostics.length, 0);
  }
});

test('dynamic section &<weight>:<count>[<prompt>] and score !&exp/int/prompt persist in patch and cap expressions', () => {
  const src = ";seccion1\ns100\n;seccion2\n?400'? &0:3[add drums and pads to previous event]";
  const score = compile(src, 3181);
  assert.deepEqual(score.diagnostics, []);
  assert.equal(score.mutations?.length, 1);
  const region = score.mutations![0];
  assert.equal(region.target, 'section');
  assert.equal(region.sectionName, 'seccion2');
  assert.equal(region.maxExpressions, 3);
  assert.equal(region.directive, 'add drums and pads to previous event');
  assert.ok(region.sectionTime && region.sectionTime[0] === 1 && region.sectionTime[1] > 1);

  const cap0 = accretionCapacity(src, region, 3181, 12);
  assert.equal(cap0.expressions, 0);
  assert.equal(cap0.limit, 3);
  assert.equal(cap0.full, false);

  const { messages, decision } = assembleDevelopmentMessages(src, region, 3181, DEFAULT_COMPLEXITY_PROFILE, []);
  assert.equal(decision.operation, 'develop');
  assert.ok(messages[0].content.includes('EXACTLY 3 distinct sound expression(s)'));
  assert.ok(messages[0].content.includes('add drums and pads to previous event'));

  // Rejects if model exceeds the requested 3 expressions
  const tooMany = applyAndEvaluateDevelopment(
    src,
    region,
    {
      operation: 'develop',
      intent: '4 voices',
      code: "s[bd ~ sd ~]'n4v1.5\ns[hh hh oh hh]'n8v0.8\nt[n c3 g3 bb3]'2v0.9r3\na55v0.8'2",
    },
    3181
  );
  assert.equal(tooMany.ok, false);

  // Accepts 3 expressions, preserves &0:3[...] in the patch, keeps s100 & ?400'? intact, and marks section full
  const threeOk = applyAndEvaluateDevelopment(
    src,
    region,
    {
      operation: 'develop',
      intent: 'drums and pad around ?400',
      code: "s[bd ~ sd ~]'n4v1.5\ns[hh hh oh hh]'n8v0.8p0.2\nt[c cm7 fm7]'pad'2v0.9f5r4",
    },
    3181
  );
  assert.equal(threeOk.ok, true);
  if (threeOk.ok) {
    assert.ok(threeOk.source.includes('&0:3[add drums and pads to previous event]'));
    const nextScore = compile(threeOk.source, 3181);
    assert.deepEqual(nextScore.diagnostics, []);
    const capAfter = accretionCapacity(threeOk.source, nextScore.mutations![0], 3181, 12);
    assert.equal(capAfter.expressions, 3);
    assert.equal(capAfter.limit, 3);
    assert.equal(capAfter.full, true);
  }

  // Interval + count modifier &0:2'5[...] and score-level !&exp= !&int= !&prompt=
  const cfgSrc = "!&dpsk !&exp=4 !&int=6 !&prompt=[metallic sparse]\n;a\ns220'2 &0:2'5[sub pulse]";
  const cfgScore = compile(cfgSrc, 3181);
  assert.deepEqual(cfgScore.diagnostics, []);
  assert.equal(cfgScore.agentConfig?.expressions, 4);
  assert.equal(cfgScore.agentConfig?.interval, 6);
  assert.equal(cfgScore.agentConfig?.prompt, 'metallic sparse');
  assert.equal(cfgScore.mutations?.[0].maxExpressions, 2);
  assert.equal(cfgScore.mutations?.[0].interval, 5);
});

test('all new library/autocode 09..14 examples compile cleanly with agentic loci', () => {
  const files = [
    '09-Development-stages.syn',
    '10-Formal-macroform.syn',
    '11-Parametric-time-agent.syn',
    '12-Lyrics-seed-directive.syn',
    '13-Hydra-audiovisual-agent.syn',
    '14-Section-dynamic-agents.syn',
  ];
  for (const file of files) {
    const code = readFileSync(new URL(`../library/autocode/${file}`, import.meta.url), 'utf8');
    const score = compile(code, 3181);
    assert.deepEqual(score.diagnostics, [], `Diagnostics in ${file}`);
    assert.ok(score.events.length > 0, `No events in ${file}`);
    assert.ok((score.mutations?.length ?? 0) > 0, `No agentic mutations in ${file}`);
    assert.equal(score.agentConfig?.provider, 'deepseek');
  }
});

test('&k is a change weight without an inline prompt; &k:n and &0:n keep counts', () => {
  const weighted = compile('s200&3', 3181);
  assert.deepEqual(weighted.diagnostics, []);
  assert.equal(weighted.mutations?.[0].weightLevel, 3);
  assert.ok(Math.abs((weighted.mutations?.[0].weight ?? 0) - 1 / 3) < 1e-9);
  assert.equal(weighted.mutations?.[0].maxExpressions, undefined);

  const both = compile('&3:2[dark]\ns200', 3181);
  assert.equal(both.mutations?.[0].weightLevel, 3);
  assert.equal(both.mutations?.[0].maxExpressions, 2);
  assert.equal(both.mutations?.[0].directive, 'dark');

  const counted = compile('&0:3\ns200', 3181);
  assert.equal(counted.mutations?.[0].maxExpressions, 3);
  assert.equal(counted.mutations?.[0].weightLevel, undefined);

  const legacy = compile('&12\ns200', 3181);
  assert.equal(legacy.mutations?.[0].maxExpressions, 12);
  assert.equal(legacy.mutations?.[0].weightLevel, undefined);

  const unweighted = compile('&0\ns200', 3181);
  assert.equal(unweighted.mutations?.[0].weightLevel, undefined);
});

test('weighted agent directives &k:n[…] highlight and protect their bracket text', () => {
  const src = "s100&0:3[add drums and pads to previous event]";
  const ranges = lyricRanges(src);
  assert.equal(ranges.length, 1);
  assert.equal(ranges[0].kind, 'directive');
  assert.equal(ranges[0].text, 'add drums and pads to previous event');
  const spans = syntaxSpans(src);
  assert.ok(spans.some(s => s.cls === 'syno-agent' && src.slice(s.from, s.to) === '&'));
  assert.ok(spans.some(s => s.cls === 'syno-directive' && src.slice(s.from, s.to).includes('add drums')));
  assert.equal(compactDomainNumbers(src), src);

  const weighted = compile("s100&3:2[sparse high]", 3181);
  assert.deepEqual(weighted.diagnostics, []);
  assert.equal(weighted.mutations?.[0].weightLevel, 3);
  assert.equal(weighted.mutations?.[0].maxExpressions, 2);
  assert.equal(weighted.mutations?.[0].directive, 'sparse high');
});

test('score-level !&dir !&accu !&dev select the agent behavior', () => {
  assert.equal(compile('!&dir\ns200', 3181).agentConfig?.mode, 'directed');
  assert.equal(compile('!&accu\ns200', 3181).agentConfig?.mode, 'accumulate');
  assert.equal(compile('!&dev\ns200', 3181).agentConfig?.mode, 'development');
  // The last declaration wins, and the provider flags still compose with it.
  assert.equal(compile('!&dev !&accu\ns200', 3181).agentConfig?.mode, 'accumulate');
  const both = compile('!&dir !&dpsk\ns200', 3181);
  assert.equal(both.agentConfig?.mode, 'directed');
  assert.equal(both.agentConfig?.provider, 'deepseek');
  const spans = syntaxSpans('!&dev\n!&accu\ns200');
  assert.ok(spans.some(s => s.cls === 'syno-message' && s.from === 0));
  assert.ok(spans.some(s => s.cls === 'syno-message' && s.from === 6));
});

test('a per-line !&mode scopes only that line', () => {
  const score = compile('!&dev s100&2\n!&accu s100&5\ns200&2', 3181);
  assert.deepEqual(score.diagnostics, []);
  assert.equal(score.agentConfig?.mode, undefined);
  const [dev, acc, plain] = score.mutations ?? [];
  assert.equal(dev.mode, 'development');
  assert.equal(dev.weightLevel, 2);
  assert.equal(acc.mode, 'accumulate');
  assert.equal(acc.weightLevel, 5);
  assert.equal(plain.mode, undefined);

  const global = compile('!&dev\ns100&2', 3181);
  assert.equal(global.agentConfig?.mode, 'development');
  assert.equal(global.mutations?.[0].mode, undefined);
});

test('a weighted suffix after the implicit 440 is a free sound scope', () => {
  const free = compile('10s&5', 3181);
  assert.deepEqual(free.diagnostics, []);
  assert.equal(free.events[0].freq.start, 440);
  assert.equal(free.mutations?.[0].target, 'free');
  assert.equal(free.mutations?.[0].weightLevel, 5);

  // A bracket or a bare & stays the frequency slot; an explicit frequency is free.
  assert.equal(compile('s&[dark]', 3181).mutations?.[0].target, 'freq');
  assert.equal(compile('s440&[dark]', 3181).mutations?.[0].target, 'free');

  const mode = compile('!&accu 10s&5', 3181).mutations?.[0];
  assert.equal(mode?.target, 'free');
  assert.equal(mode?.mode, 'accumulate');
});
