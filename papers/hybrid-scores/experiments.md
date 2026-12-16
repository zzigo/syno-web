# Experimental scaffold — v0.1

Preliminary protocol; results blank. Commit and date each run. Keep failures.

| ID | Intervention | Baseline | Measurements | Status |
|---|---|---|---|---|
| E01 | Adaptive threshold | Plasticity=0 | Transition times, dwell, occupancy, theta trace | controller run 2026-12-16; below |
| E02 | Same probe after two context histories | identical initialization | q, theta and latency during probe | controller run 2026-12-16; below |
| E03 | Y switching two processing regimes | explicit SC patch | matched signal topology, spectral energy, transients, character count | planned |
| E04 | Restricted agent growth | same proposals, relaxed rails | acceptance, rejection reasons, lineage, invariant violations | musical append replay + existing-agent integration tested; live-model evaluation pending |
| E05 | G/S regime switching | static G and S | topology, lineage continuity, event density | planned |
| E06 | Shared audio/visual state | independent evaluation | snapshot alignment, audio invariance to view changes | planned |
| E07 | Live edits preserving state | reset on edit | discontinuities, state migration, replay | planned |

## Run record
- ID, date, source commit, runtime/compiler version, seed, context trace and units.
- Complete expanded defaults, initial state, clock, duration and solver version.
- Candidate proposal stream and policy version, accepted and rejected operations.
- Raw CSV/JSON traces and any audio; record environment and sample rate.
- Analysis script and numerical tolerance, comparison baseline, deviations.
- Interpretation, failures, next change.

## Acceptance
No claim of acoustic equivalence before matched rendering. No claim of improved
agency from shorter text alone. No claim of deterministic live LLM generation:
replay the logged proposal stream. For E04 an invalid proposal must leave the
original graph unchanged. For E06 changing view/camera cannot change music.

## 2026-12-16: preliminary executable evidence

Reproduce with `npx tsx tools/hybrid-systems/experiment.ts`. The complete
[controller record](results/2026-12-16-controller.json) includes source commit,
dirty status, source-file SHA-256 digests, Node/platform, configurations, initial
states, normalized inputs, every tick and proposal/rejection. No model or sensor
was used. Solver: original exponential relaxation, dt=.01 s; deterministic
two-sinusoid fallback, without LFNoise equivalence.

| Case | Recorded result | Interpretation |
|---|---|---|
| E01, 30 s, Y730 vs Y738 | Both have 21 transitions. Regime-1 occupancy 15.64 vs 15.46 s. Fixed theta=.5; adaptive theta spans .3641825264–.6443752229. Transition ticks differ. | Adaptation changes timing/threshold, not transition count in this case. No claim of superior musical behavior. |
| E02, 20 s history at .9 vs .1, then identical .5 probe, Y559 | First probe tick: q=0/theta=.8999753469 after high history; q=1/theta=.1000246531 after low history. | Same present input produces different decisions after different histories. This is a controller demonstration, not a perceptual result. |
| E04, three identical structural proposals at tick 0 | maxPerTick=1 accepts first, then rejects tick-budget/inactive-regime; maxPerTick=2 accepts two, then rejects stale-revision. | Rails change the graph trajectory and later validation context. All rejected graphs remain unchanged. No musical/LLM agency has been evaluated. |

Tests additionally exercise genealogy across actual regime changes, clonal
inheritance, frozen host ownership, no budget consumption on rejection, fractional
window continuity, nested process buses, scoped grammar, section mapping and
explicit rejection of unsupported agent/time-rescaling cases.

The [audio record](results/2026-12-16-audio.json) is an integration smoke test,
not E03: two identical six-second Y738 oscillator scores rendered through the
existing AudioEngine at 48 kHz give maximum PCM difference 0, no nonfinite samples,
peak .05008900165557861 and different left/right energy trajectories. The live
scheduler advanced to the next .4 s window with initial tick 40. Reproduce with
`node tools/hybrid-systems/verify-audio.mjs` using the existing local Chrome harness.
The existing Event stream inspector exposes defaults/state and fits at 380 px
(measured scroll width 380 px). These are window snapshots, not a sample-rate
monitor. The JSON export includes process descriptors.
The [first attempt](results/2026-12-16-audio-first-attempt.log) failed a short live
polling assertion; see development-log.md for the unresolved timing observation.

E03 (matched SC rendering), E05 (mechanism selection with genealogy continuity),
E06 (shared audio/visual consumers) and E07 (compatible live edits) remain pending.
Compiling G/S audio branches alone does not establish metamorphic growth.

## 2026-12-16: Y& musical admission through the existing agent

Reproduce E04's musical extension with
`npx tsx tools/hybrid-systems/experiment-agent.ts`.
The [complete record](results/2026-12-16-agent-rails.json) contains matched source,
seed 3181, three append strings, virtual clock tick 0, configurations, source
SHA-256 digests, event IDs, sources, graphs and rejections. No live model is used.
With maxNodes=1 every proposal fails node-budget. With maxNodes=3 two are admitted
and the third fails node-budget. The authored root counts toward the limit;
each admission is one layer/group node, with its actual new event IDs recorded.
Both runs replay identically. Rejected proposals keep the same graph object.

`node tools/hybrid-systems/verify-agent.mjs` exercises the existing OrfPod,
parseAddition, validateAccretion, commitMutation and AudioEngine together, using
recorded response fixtures on the existing stream method. Inventory is mocked;
no inference request is made and no substitute model service is started. The
[browser record](results/2026-12-16-agent.json) includes source digests and:

| Intervention | Result |
|---|---|
| Immediate valid regime-1 append with global Directed selected | Y& uses the append contract; one node admitted at tick 50, next window origin .5 s; both original event IDs/data identical |
| Response delayed 1.8 s across a transition | Inactive-regime rejection; accepted source retained |
| Valid response queued before a different regime at the 2 s adoption boundary | Boundary rejects; source unchanged, graph revision 0 |
| Explicit Stop before queued adoption | Pending operation settles false; source unchanged, graph revision 0 |
| Pause before queued adoption | Boundary rejects cancelled-or-edited; source unchanged, graph revision 0 |

Unit tests additionally check phase/epoch expiry after re-entry, forged/stale
tickets, source/seed changes, depth/node/tick rails, scope escapes, duplicate
descendants, attempts to rewrite generators or add agents, and immutable G/S node
IDs/parents/positions. Layer genealogy survives an actual regime change, with
parent n1 preserved when the next layer n2 is admitted in the other branch.

The first browser fixture attempted its next request before the scheduler had
retired its pending-update marker; it now waits for that marker. A later capture
returned Svelte proxies as empty CDP objects; JSON serialization before transfer
fixed the harness. Their logs are retained as agent-harness-1/2.log. These are
verification-harness observations; the expected policy rejections above are
successful tests, not audio failures.

Current result: 1,221 tests pass; type check zero errors/four pre-existing warnings;
anonymous build/asset scan passes. Live-model latency/quality, permanent genealogy
storage across reloads, selected-node genome inheritance and mechanism/rail
self-revision have not been evaluated or implemented by this increment.


## 2026-12-16 — Integration review after the full patch

The [integration review](integration-review.md) checks the newer complete patch
and corrects lifecycle, parser and delayed-tail defects. All 1,251 tests pass,
type errors are zero (six UI warnings), anonymous build and fixture Y& admission
pass. The real-browser living probe failed before correction with 31–32 silent
blocks inside each tested loop and passed with zero silent blocks afterward.
FreeVerb wet PCM matches the SC probe within 4.6566128730773926e-9 for the recorded
48 kHz cases. Full-source/audio/artifact digests are in
[the validation record](results/2026-12-16-integration-review.json). These checks
establish stage behavior and continuity, with the remaining complete-graph
fidelity and loop-state limitations documented explicitly.
