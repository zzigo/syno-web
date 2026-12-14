import test from 'node:test';
import assert from 'node:assert/strict';
import { compile, eventData } from '../src/core/parser';
import { compactDomainNumbers } from '../src/core/agent-numbers';
import { audibleIdentity } from '../src/core/audible-identity';
import { buildHydraContext } from '../src/agents/context/hydra';
import { CAPABILITY_REGISTRY, TIMING_RULES, capabilitiesForStage } from '../src/agents/context/capabilities';
import { analyzeCompiledScore } from '../src/agents/context/score-analysis';
import { chooseNextDevelopment, DEFAULT_COMPLEXITY_PROFILE } from '../src/agents/development/stages';
import {
  assembleDevelopmentMessages,
  parseDevelopmentProposal,
  developmentProtocolError,
  applyAndEvaluateDevelopment,
} from '../src/agents/composition/development-protocol';

test('compactDomainNumbers preserves feedback delays and GEN tables while formatting standard controls', () => {
  const input = "amp=[0:0 5.5:0.75 511:0]\n{n1v0.025'0.02e0}d0.0135g0.925f6.123x0.355v1.25'1.5";
  const out = compactDomainNumbers(input);
  assert.ok(out.includes('amp=[0:0 5.5:0.75 511:0]'), 'GEN table precision must remain untouched');
  assert.ok(out.includes('d0.0135'), 'feedback delay keeps 4 decimals');
  assert.ok(out.includes('g0.925'), 'feedback gain keeps 3 decimals');
  assert.ok(out.includes('f6.12'), 'filter keeps 2 decimals');
  assert.deepEqual(compile(out).diagnostics, []);
});

test('audibleIdentity distinguishes cascade FM, formant vowels, and precise feedback delays', () => {
  const s1 = compile("s220:s55i2:t82.5i1v1'1");
  const s2 = compile("s220:s55i2:t82.5i4v1'1");
  assert.notEqual(audibleIdentity(s1.events[0]), audibleIdentity(s2.events[0]));

  const v1 = compile("a110f[a e]v1'1");
  const v2 = compile("a110f[i o]v1'1");
  assert.notEqual(audibleIdentity(v1.events[0]), audibleIdentity(v2.events[0]));

  const fb1 = compile("{n1v0.02'0.02e0}d0.013g0.9v1'1");
  const fb2 = compile("{n1v0.02'0.02e0}d0.029g0.9v1'1");
  assert.notEqual(
    audibleIdentity(fb1.events[0], { feedback: fb1.feedback[0] }),
    audibleIdentity(fb2.events[0], { feedback: fb2.feedback[0] })
  );
});

test('Hydra context is derived from catalogue without JS arrow functions or unauthorized camera capture', () => {
  const manual = buildHydraContext(false);
  assert.match(manual, /osc\(3\)/);
  assert.match(manual, /modulateScale\(2\)/);
  assert.match(manual, /\$o:/);
  assert.match(manual, /NEVER write arrow functions/);
  assert.match(manual, /Do NOT emit initCam/);
});

test('capability registry and score analysis provide accurate compiled timing and complexity vectors', () => {
  assert.ok(CAPABILITY_REGISTRY.length >= 16);
  assert.match(TIMING_RULES, /4 \* 0\.8 = 3\.2 seconds/);
  assert.ok(capabilitiesForStage(3, 'process').some(c => c.id === 'feedback.nonlinear'));

  const score = "!b144 !sa\nG234& (\ns[165 220 330 220]:n8\n)";
  const parsed = compile(score, 3181);
  const region = parsed.mutations![0];
  const analyzed = analyzeCompiledScore(score, region, 3181);

  assert.equal(analyzed.score.bpm, 144);
  assert.ok(Math.abs(analyzed.score.duration - 0.8333) < 0.01);
  assert.equal(analyzed.eventsSummary.length, 4);
  assert.ok(analyzed.analysis.unusedCapabilities.includes('feedback'));
  assert.ok(analyzed.analysis.complexityVector.organological < DEFAULT_COMPLEXITY_PROFILE.organological);

  const decision = chooseNextDevelopment(analyzed, DEFAULT_COMPLEXITY_PROFILE, [], false);
  assert.ok(['branch', 'process'].includes(decision.operation));
  assert.ok([3, 6].includes(decision.stage));
});

test('development protocol handles differentiation, Talea, feedback, macroform branch, suspend and Hydra visual', () => {
  const base = "!b120\nG234& (\ns220v1e0253'2\n)";
  const region = compile(base, 3181).mutations![0];

  // Protocol error & parsing
  assert.match(developmentProtocolError('{"content":"bad"}')!, /Expected/);
  assert.equal(developmentProtocolError('{"operation":"process","intent":"resonance"'), undefined);
  assert.ok(parseDevelopmentProposal('{"operation":"differentiate","intent":"cascade FM","code":"t330:s82.5i2:s41.25i1v0.6\'2"}'));

  // 1. Differentiation (GEN + cascade FM) inside region
  const diffRes = applyAndEvaluateDevelopment(
    base,
    region,
    { operation: 'differentiate', intent: 'cascade FM', code: "t330:s82.5i2:s41.25i1v0.6e0253'2" },
    3181
  );
  assert.equal(diffRes.ok, true);
  if (!diffRes.ok) return;
  assert.ok(diffRes.afterVector.spectral > diffRes.beforeVector.spectral);

  // 2. Develop (Talea isorhythm fitting exact 2s loop)
  const taleaRes = applyAndEvaluateDevelopment(
    base,
    region,
    { operation: 'develop', intent: 'talea pattern', code: "t[n4 c e g]'[x . X x]'2v0.6e0242" },
    3181
  );
  assert.equal(taleaRes.ok, true, taleaRes.ok ? '' : taleaRes.error);

  // 3. Organogenesis (bounded nonlinear feedback inside 2s)
  const procRes = applyAndEvaluateDevelopment(
    base,
    region,
    { operation: 'process', intent: 'waveguide feedback', code: "{n1v0.02'0.02e0}d0.013g0.92f6x0.35v0.6'2" },
    3181
  );
  assert.equal(procRes.ok, true, procRes.ok ? '' : procRes.error);

  // 4. Macroform branch extends score cleanly at top-level section without touching earlier events
  const branchRes = applyAndEvaluateDevelopment(
    base,
    region,
    { operation: 'branch', intent: 'new resonance section', section: 'resonance', code: "a110:s55i3v0.7e0253'4" },
    3181
  );
  assert.equal(branchRes.ok, true, branchRes.ok ? '' : branchRes.error);
  if (branchRes.ok) {
    const afterBranch = compile(branchRes.source, 3181);
    assert.equal(afterBranch.duration, 6);
    assert.ok(afterBranch.sections?.some(s => s.name === 'resonance'));
  }

  // 5. Visual operation updates Hydra cue while preserving 100% of musical audio eventData
  const visRes = applyAndEvaluateDevelopment(
    base,
    region,
    { operation: 'visual', intent: 'spectral modulation', code: "!vh h[osc(24 .02 $p).modulate(noise(4+$n*12) $f3*.2).out(o0)]" },
    3181
  );
  assert.equal(visRes.ok, true, visRes.ok ? '' : visRes.error);
  if (visRes.ok) {
    assert.deepEqual(eventData(compile(visRes.source, 3181)), eventData(compile(base, 3181)));
  }

  // 6. Unauthorized camera capture is blocked
  const badCam = applyAndEvaluateDevelopment(
    base,
    region,
    { operation: 'visual', intent: 'cam', code: "!vh h[s0.initCam()\nsrc(s0).out(o0)]" },
    3181
  );
  assert.equal(badCam.ok, false);

  // 7. Context assembly includes compiled summary and respects compact SmolLM profile
  const fullMsgs = assembleDevelopmentMessages(base + "\n!vh h[osc(8).out()]", region, 3181, DEFAULT_COMPLEXITY_PROFILE, [], '', 'deepseek:deepseek-chat');
  assert.match(fullMsgs.messages[0].content, /HYDRA VISUALS/);
  assert.match(fullMsgs.messages[1].content, /Compiled score analysis:/);
  const smallMsgs = assembleDevelopmentMessages(base, region, 3181, DEFAULT_COMPLEXITY_PROFILE, [], '', 'ollama:smollm2:1.7b');
  assert.ok(smallMsgs.messages[0].content.length < fullMsgs.messages[0].content.length);
});

test('slot values coerce a bare filter vowel and name the received token on failure', () => {
  const source = 's100f&[dark]';
  const score = compile(source, 3181);
  const region = score.mutations![0];
  assert.equal(region.target, 'filter');

  // `a` is the vowel form, but `fa` would read as a modifier: the host brackets it.
  const vowel = applyAndEvaluateDevelopment(source, region, {operation: 'slot', intent: 'vowel', code: 'a'}, 3181);
  assert.equal(vowel.ok, true, vowel.ok ? '' : vowel.error);
  if (vowel.ok) assert.equal(vowel.source, 's100f[a]');

  // The echoed control letter is stripped, not inserted twice.
  const echoed = applyAndEvaluateDevelopment(source, region, {operation: 'slot', intent: 'value', code: 'f6'}, 3181);
  assert.equal(echoed.ok, true, echoed.ok ? '' : echoed.error);
  if (echoed.ok) assert.equal(echoed.source, 's100f6');

  // A real error keeps the token and the expected form for the correction turn.
  const bad = applyAndEvaluateDevelopment(source, region, {operation: 'slot', intent: 'x', code: 'loud'}, 3181);
  assert.equal(bad.ok, false);
  if (!bad.ok) {
    assert.match(bad.error, /Slot "filter" received "loud"/);
    assert.match(bad.error, /vowels \[a e i o u\]/);
  }
});

test('the weight digit is the prompt: no inline directive is needed', () => {
  const src = 's200&3';
  const region = compile(src, 3181).mutations![0];
  const {messages} = assembleDevelopmentMessages(src, region, 3181, DEFAULT_COMPLEXITY_PROFILE, []);
  assert.match(messages[0].content, /MUTATION WEIGHT: &3 = 33%/);
  assert.match(messages[1].content, /MUTATION WEIGHT/);

  const slotSrc = 's100f&3';
  const slot = compile(slotSrc, 3181).mutations![0];
  const slotMessages = assembleDevelopmentMessages(slotSrc, slot, 3181, DEFAULT_COMPLEXITY_PROFILE, []);
  assert.match(slotMessages.messages[0].content, /Move this value by about 33%/);
});
