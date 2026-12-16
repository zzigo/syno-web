# Development log

## 2026-12-16 — Systems view as the Hybrid Library default

At the composer's request all nine library/hybrid-systems studies now explicitly select !vsystems. Existing plot-view messages were replaced, missing view messages added, and teaching comments updated. The explicit alternative plot comment in SubFilterSwitch remains available. sync-library regenerated the public files and catalogue. Each study compiles as systems; eventData and musicalCanonical match the saved pre-change source for all nine, and public copies match the source byte-for-byte. Focused hybrid-agent, system-network and systems-view tests pass. No runtime or gain changes.

## 2026-12-16 — Observation budget after reported audio breakup

The composer reported new clipping-like breakup and suspected resource load. Inspection found 14 observer worklets after automatic Systems probing versus four before. Reduced automatic probes to four, capped drawing at 20 Hz, and cached layout/Path2D connector geometry. No gain, limiter, distortion, delay or source algorithm was changed. A six-second excerpt plus tails is rendered with/without Systems and with a repeated plain baseline, measuring PCM error, peak and invalid samples. The first strict bit-null assertion failed at 1.1920928955078125e-7; this is retained in the failure log and the comparison now reports baseline repeat error and uses a 1e-6 float tolerance. This does not prove the user's real-time failure was an underrun; the resource explanation remains a hypothesis. Whole suite 1,289 tests passes, type errors zero/six existing UI warnings, anonymous build passes. Results in results/2026-12-16-systems-audio-cost.json.

## 2026-12-16 — Explicit systems without Y

The composer asked whether !vsystems could show 08-SubFilterSwitch.syn. Inspection confirmed its switching lives in explicit step/cross/complement formulas rather than a Y descriptor. Added a generic compiled-dependency projection within the same canvas view, with living signals, voice modulation, feedback self-edges and output-bus parent routing. Automatic stateless probes reuse existing plot observation for up to 16 nonconstant living signals when Systems is compiled. No second controller or waveform simulation is created. The existing SubFilterSwitch opens the network; no Y wrapping changes its sound. A browser run with no Y finds 33 nodes, 49 edges and live captured traces. Comparators are diamonds, distinct from active-state double rings in Y. Unobserved nodes have no invented activity and the non-Y view exposes only the two supported subpanels. Validation finished with 1,289 passing tests, zero type errors, six existing warnings and a passing anonymous production build; results and source hashes are in results/2026-12-16-system-network.json.

## 2026-12-16 — Systems as a circuital FOLD background

The composer clarified that !v views are primarily graphical backgrounds on the right, and supplied UPPAAL/TIGA/ECDAR and distribution-plot images. Replaced the initial text inspector with four canvas subpanels inside the existing FOLD render loop, retaining the pure compiled-state projection. Regime nodes, directed guarded links, mix arcs, Σ, transition particles, x/m/θ curves, temporal lanes and admitted genealogy use actual runtime/compiled data. Compact controls live in the footer and FOLD pod like vplot. No probability distributions are fabricated. Real-browser checks cover 380×820 layout, live ticks, panel visibility, exact graph/source/history preservation, queued edits and a clear editor region at 1280×820. The first isolated graphical capture lacked app CSS and compressed the canvas to its HTML default height; the harness now loads production styling and asserts canvas height. This was a fixture defect, not a controller change. Evidence is results/2026-12-16-systems-graphic-view.json.

## 2026-12-16 — Executable Systems view in FOLD

Implemented !vsystems with parser/highlighting/help, selector and palette support. The existing Growth pod hosts a responsive read-only inspector of compiled snapshots, regimes, weights, guards, trace, current host genealogy and decision records. Drawing performs no controller replay. Systems/geometry switches change local UI state during Play to preserve exact-source agent tickets and queued edits; stopped choices write the usual view message. Host inspection now exposes its bound source to avoid showing genealogy for another score. A real-browser 380 px check verifies advancing audible time, no horizontal overflow, unchanged audio graph/source/host history and preserved pending edits across view changes. The focused test initially tried !vplot without a formula, which correctly failed and was removed from that fixture. A Library count assertion was updated for the ninth Hybrid study. No self-reconfiguration or formal verifier is implied. Results are in results/2026-12-16-systems-view.json.

Validation for !vsystems completed with 1,285 passing tests, zero type errors, six existing UI warnings and a passing anonymous production build. The live browser probe observes tick progression, source/graph/history preservation and queued-edit retention at 380 px. The view record includes source digests.

## 2026-12-16 — Y& como reconfiguración y referencia UPPAAL

La pregunta del compositor precisa que la agencia puede incluir transformar el propio sistema híbrido. Documentada la diferencia respecto del Y& acumulativo actual. agentic-reconfiguration-and-fold.md propone cambios tipados de mecanismos y rieles compositivos, revisiones con procedencia, y una lectura de estados/transiciones/tiempo integrada en FOLD. Consultadas las fuentes oficiales de UPPAAL y su simulador. No se implementó aún el nuevo contrato ni se atribuye verificación formal a la visualización.

## 2026-12-16 — Genealogías históricas y corpus de Micaela Trombini

Revisados README y 25 archivos SC de la copia local de Glitch Systems. Registrado el inventario con hashes, sin ejecutar ni modificar sus prototipos. historical-lineages.md distingue sistemas híbridos formales, continuidad, feedback, caos y autonomía, y propone afinidades documentadas con hardware, obras e instrumentos de programación. El aporte de Trombini se reconoce como intervención conceptual y técnica. No se reproducen su correspondencia privada ni sus datos personales. Las relaciones históricas son propuestas analíticas, sin atribuirle influencias no declaradas. No hubo cambios al runtime ni tests nuevos.

## 2026-12-16 — Review of the integrated implementation

Read the newer shared-signal, full SubFilterSwitch and limiter work before
continuing. The review reproduced a real pre-boundary audio cut, corrected shared
instance retirement, recovered existing oscillator-function parsing/highlighting,
fixed zero-delay identity, and budgeted the limiter's 20 ms delayed output.
Strict type errors and a stale catalogue expectation were corrected as well.
Measurements, compatibility decisions and remaining fidelity limits are recorded
in [integration-review.md](integration-review.md). The review preserves current
local work and adds no second runtime.


## 2026-12-16 — SubFilterSwitch · unitary Library patch

`library/hybrid-systems/08-SubFilterSwitch.syn` is one Loop-on instrument that
maps Trombini's `subFilterSwitch` SynthDef defaults (amp.85, fb.55, delay.12,
FreeVerb room.85/damp.30, distAmt.4, noiseAmt.7) onto the matched living-signal
graph: shared Pink+.3 White, BPF crossfade, cleanclip, feed-forward
`d.12g.55` (sum→tanh→block), stereo 11 ms fold, FreeVerb + f7000, ducked sub.
Comments list remaining gaps versus the SC freeze. Continuous/NRT/Emergent stay
as pedagogy; 08 is the unitary reading. Registry/Help/docs/tests updated via
`sync-library`. Still not sample-identical.

## 2026-12-16 — tanh in the feed-forward return

Feed-forward circuits (`{…}dTg…`) now saturate like SC LocalIn: predelay → sum →
tanh → one-block return. Web Audio WaveShaper clips ±1, so the path presses by
1/4 and applies an 8193-point curve encoding tanh over ±4 (4× oversample). LP `f`
moves to the heard path after tanh; it no longer softens the recursive sum.
Classic `{…}g…d…` keeps the unity curve. Continuous/Emergent study comments,
hybrid README and the fidelity audit progress table updated. Tests:
`feedForwardTanhCurve` + audio-routing graph shape. Still open: persistent DSP
history migration, master Limiter/amp, SC-identical BPF/Pink.

## 2026-12-16 — Emergent delay organisms (Library 07)

`hybrid-systems/07-Emergent-delay-organisms.syn`: one living climate `$sky` and
Pink+.3 White bed feed three glitch instances (`$glA/B/C`) with divergent BPF /
cleanclip / fold+delay; garden mixes feed-forward vs in-loop `d`, stereo fold,
`x` clip drive, G spores gated by `$storm`, H drones ducked by `$a`, plus a
misrouted second FreeVerb on `$glC`. Loop ON. Integrates stages as music, not
an SC null test.

## 2026-12-16 — Stereo fold + Pink/.3 White excitation

`delay(x,seconds)` (0–1 s circular buffer) enables the SC right path
`fold(1.6*delay($gl,.011),-1,1)` on `s0p1`. Excitation is shared
`$exc=[=($pink+.3*$white)*.7*(.4+.6*(.5+.5*n(.15,2)))]` (n2+n1 taps, noiseAmt /
LFNoise2-ish depth). Continuous + NRT Library studies updated; `$gl` is living.

## 2026-12-16 — cleanclip parallel saturation

Signal function `cleanclip(x,regime[,dist])` matches the SC glitchBus algebra
(`dist` default `.4`: A ≈ 2× soft; B drives then clips ±0.9). Continuous and NRT
Library studies route `bp($src,…)` through `cleanclip` on `s0` before
feed-forward delay, with higher bus levels (`v5`). Order note: SC sums
switched+delayMix then cleanclips; syNo cleanclips the switched mix into the
delay for this cut. Stereo fold still open.

## 2026-12-16 — Library: FreeVerb + NRT listening stages

Polish `effects/06-Freeverb.syn` (named sections, A/B rooms from the SC freeze).
Add `hybrid-systems/06-NRT-listening-stages.syn`: six named sections matching
NRT stem order (parameter·regime·switched·sub·delay·wet), seed 3181, Loop off;
comments point to `verify-subfilter.mjs` / results JSON without claiming
sample identity. Sync/Help/tests updated (six Hybrid studies).

## 2026-12-16 — Drop Dynamics shell; Hybrid systems is the systems peer

Library map: remove category Dynamics (ChatGPT interim). Promote Hybrid systems
to a flat systems peer beside Randomness/Growth/Autocode/Routing. Physical
files stay in `library/hybrid-systems/` (01–05). Help/sync/tests/docs/AGENTS
paths updated. No commit/push/deploy.

## 2026-12-16 — SC NRT freeze, shared bp excitation, living hotUpdate

Next fidelity gates after living signals / feed-forward delay:

1. SC 3.14.1 NRT freeze: `tools/hybrid-systems/subfilter-reference.scd` writes a
   Score with `RandSeed.ir(1, 3181)`; `verify-subfilter.mjs` renders 8 s at 48 kHz /
   block 64 into six stems (parameter, regimeB, switched, sub, delayMix L, wet L)
   and records bit-stable hashes in
   `papers/hybrid-scores/results/2026-12-16-subfilter-nrt.json` (same SC build).
2. Shared excitation: formula `bp(x,hz,Q)` (RBJ band-pass) plus muted `src` voice;
   unity carrier `s0` hears the formula as audio (ConstantSource × volume formula);
   continuous study routes one tap into both bands; FreeVerb wraps switched path + sub.
3. `hotUpdate` requires livingSignals identity; changing a living expression queues
   rebuild; FreeVerb/circuit coefficient edits keep living taps.
4. Docs/Help/audit updated. Adaptive Y on the matched graph still open.
   No commit/push/deploy.

## 2026-12-16 — Living signals, feed-forward delay, FreeVerb link

Continuation of the fidelity roadmap after FreeVerb landed. Implemented the
agreed continuous-process cut without mocking SuperCollider or changing Y555/lag
defaults:

1. `$name=[=…]` living audio-rate instances compiled onto `CompiledScore.livingSignals`;
   engine owns one process per transport window; readers tap `$name` one block late.
2. Signal primitives: `step`, `cross`, `pulse`, `decay2`, `settle` (−60 dB time),
   `fold`, `tanh`, `n(rate,order)` seeded; `lag` remains e-folding.
3. Bus order `{…}d.12g.55` sets `feedForward`: predelay into the sum, recursive
   return of one render quantum; `{…}g.55d.12` unchanged (delay inside the loop).
4. FreeVerb (`rMix,room,damp[,return]`) retained from the earlier same-day work;
   continuous study uses regime-A room numbers as musical FreeVerb, not a claim of
   full SynthDef equivalence.
5. Library: Signals 12 · Living threshold; Dynamics → Continuous · threshold memory
   (Loop off). Docs: audio-signal-functions.md, hybrid-systems/README.md, this
   audit progress table. Tests: `tests/living-signals.test.ts`.

Open at that point: SC NRT stem freeze, shared noise→dual BPF, full live state
migration, Y-on-matched-graph (see next entry).

## 2026-12-16 — SubFilterSwitch fidelity audit

The user returned to the original SC source and asked how close the implementation
is, including continuous-process updates. Compared the actual current signal
kernel, feedback/reverb/output paths and Y lifecycle with the complete source and
official SC 3.14.1 documentation. SC 3.14.1 was also confirmed installed locally;
no comparative render was run. Findings and staged acceptance gates are recorded
in sc-fidelity-audit.md, with primary references.

The main gaps are common excitation and persistent shared DSP identity, exact
control/trigger/lag semantics, SC's feed-forward-delay plus block-feedback topology,
and FreeVerb2/output matching. Y& admission does not fill those DSP gaps. Crucially,
local lag's tau is not SC's 60 dB time, Trig1 pulse width is not regime refractoriness,
and plasticity zero does not remove Y's hysteresis/refractory behavior. Editing Y
currently replays the past under the new configuration rather than migrating the
actual prior DSP state. The original's clipped parallel path is present in A too.

Decision: validate the fixed-reference DSP graph before making adaptive-context
claims on the same graph. Reuse the existing core/worklet/scheduler with persistent
instance ownership and compatible-state migration. Avoid an isolated one-patch
backend, silent changes to Y555/lag defaults, percentages of acoustic fidelity or
claims that the original SynthDef has been ported. This turn changed documentation
only; the previous 1,221-test result is not an acoustic equivalence result.

## 2026-12-16 — Increment 4: Y& in the existing agent and transport

User requested musical adoption respecting the active regime, rails and genealogy,
and asked whether examples were uploaded. Previous examples were documentation
only. This increment adds four registered local/public-build Library studies;
there has been no push, deployment or submission. Existing concurrent local work,
including unrelated navigator/talea/bandoneon changes, is retained.

Decisions and implementation:

1. Parse bare Y&/Yddd& as one append scope per authored regime. Preserve ordinary
   &. Reuse OrfPod's streaming JSON append protocol, existing gateway, compiler,
   accretion checks and scheduler. Y& always accumulates, regardless of the global
   Directed/Development selector. Preserve existing provider retry/backoff.
2. Compose a host admission coordinator from the existing HybridProcess controller
   and admitGrowth transaction. Model output remains append text; host owns copied
   frozen rails/scaffold and tickets with exact source/seed, process, regime,
   transition epoch, graph revision, identity and parent. Re-entry into the same
   regime cannot revive a request. New parents are chosen among the newest graph
   nodes with depth/child capacity. Root is the authored Y, not a fabricated
   generator-node parent. One accepted layer/group is one admission node.
3. Register eligibility from the authoritative compiled window without replay on
   every UI frame. Confirm host context at request, validate the response, then
   revalidate against actual cycle/elapsed time at the next loop boundary. A fresh
   replay of time-sensitive automation prevents the queued edit from resetting Y.
   The boundary is evaluated in the existing .12 s audio lookahead.
4. Stage text, graph and journal until the guarded scheduler accepts. Rejection,
   stale source/seed/revision, inactive process/regime, Stop and Pause cannot consume
   admission budget or publish a daughter. Stop settles a queued promise promptly.
   Generic directed/temporal/local repair paths cannot bypass this contract. For
   now other whole-score automatic mutations are held while Y& is present.
5. Preserve actual musical events and generated ancestry. Reserve stable event-ID
   ranges per agentic process/branch, then compare protected music at receipt and
   adoption. Also compare original node IDs/parents/positions/growth instances.
   Deterministic changes that cannot satisfy preservation are rejected. No claim
   that every syntactically valid append can be admitted.
6. Expose scaffold, rails, graph and proposal records in Event stream/JSON export,
   including request source/seed/tick, admission tick, parent, revision and event
   IDs. Host commits retain ancestry; manual rebases/new Play archive previous
   snapshots. These are session records, not hidden score-comment semantics or
   persistent genealogy restoration after reload.
7. Keep source ownership explicit: repeated calls of one editable Y& recipe and
   nested agentic Y are rejected. Bare & controls are currently supported at Y;
   higher-order transformations and named-node genome inheritance are not.
8. Register Hybrid systems as a systems-domain peer category (five studies:
   context/memory, fixed/adaptive, agentic lineage, protected G/S, continuous
   threshold). An interim “Dynamics” shell was dropped: it clashed with musical
   `v`/dynamics and only wrapped one child. Y studies load with Loop on;
   continuous with Loop off. Taxonomy, registry, Help and generated copies stay
   in sync. G/S remain authored mechanisms; appends do not rewrite their
   algorithms or clone their genomes.

Evidence:

- Full suite **1,221/1,221 passes**; type check **zero errors/four existing
  warnings**; anonymous build/asset scan passes with the usual chunk-size advisory.
- Existing OrfPod integration with recorded stream fixtures: valid regime-1 layer
  admitted at tick 50 with original event IDs/data intact; model contract carries
  host context even with global Directed selected. No inference request was made.
- A delayed response crossing a regime transition is rejected. A timely response
  queued before a different regime at the actual 2 s adoption boundary is also
  rejected. Stop and Pause leave source unchanged and graph revision zero.
- E04 musical replay: identical source/seed/proposals/tick, maxNodes=1 accepts zero;
  maxNodes=3 accepts two then rejects the third. Graph objects are unchanged on
  rejection; repeat runs are identical. This is admissibility evidence, not an
  evaluation of musical quality or live LLM agency.
- Unit tests cover lineage n1→n2 across an actual regime change, frozen ancestry,
  forged/stale tickets, source/seed changes, epoch expiry, node/depth/tick limits,
  duplicate descendants, escaping scopes and G/S node preservation.

Failed verification attempts are retained: the first browser fixture sent the next
request before the previous scheduler pending marker retired; wait for the marker
instead. A later CDP capture failed to serialize Svelte proxy fields; serialize as
JSON before transfer, as the production exporter already does. These harness
corrections are distinguished from intentional admission rejections in the trace.

Scripts: tools/hybrid-systems/experiment-agent.ts and verify-agent.mjs. Complete
fixtures, source hashes, graph/event traces and failed harness logs are in results/;
interpretation is in experiments.md. Live model latency/quality, SC equivalence,
per-node genotype inheritance, persistent shared DSP context and higher-order
growth/rail revision remain open. No venue or deadline determines these claims.

## 2026-12-16 — Increment 3: local continuity, host ownership and finite audio Y

Recovered origin/research/hybrid-systems at c6129ad. Its eleven additive files
were compared with local main 3a0c5fa before a conflict-free fast-forward. Existing
tracked edits were saved as a binary patch and untracked files as a tar archive
under `/tmp/syno-hybrid-20261216/`; no stash, reset or deletion. Continuation is
on `codex/hybrid-continuation`, retaining the user's parser/rhythm/library work.
No commit, push or deployment. Concurrent changes to deployment.json, the
bandoneon study, its registry description and its tests were observed and retained.
The saved pre-session patch/tar permit reconstruction of the original local work;
the foundational PDF was also compared byte-for-byte and is unchanged. Synthetic
AppleDouble entries created by macOS tar are metadata, not missing source files.

Read the Hybrid Scores dossier/dialogue, NIME agentic-writing manuscript and spatial
performance-lecture draft first. Continuity: notation as contract/operative medium;
host validation differs from aesthetic judgment; readable defaults expose the
distribution of control. This paper investigates adaptive operating regimes,
without repeating NIME's weight/calibration/critic results or the spatial world's
claims. No paper number or venue; xCoAx is only a possible call.

The 39-page foundational PDF was read via text extraction and its opening source
page visually inspected. It recovers the original SC SynthDef missing from the
normalized export. Keep that export as history; preserve the PDF and machine
extraction in docs/hybrid-systems/. No acoustic-equivalence percentage or 100-to-6
compression ratio is promoted to an experimental result.

Decisions:

1. Compose HybridProcess from the existing controller and admitGrowth. Host owns
   copied/frozen policy, state, graph revision and current tick/regime. Reading
   snapshots has no clock side effects. Rejected transactions retain the identical
   graph and all proposal outcomes are logged. No model service is introduced.
2. Implement contextual Y/Yddd with 2–16 branches, direct named definitions and
   nesting. Pipe is only an immediate Y delimiter, preserving other lexical scopes.
3. Lower through existing scoped compilation and output buses. One trace produces
   convex gains at 100 Hz. All branches are evaluated; shorter branches retain
   authored gates. This is finite mixing, not morphological selection or common-
   source SC filtering. Effect tails hold the final hybrid bus gain.
4. Retain kernel defaults, version them as Y/1, expose CompiledScore.hybrids.
   Context is the deterministic sinusoidal surrogate. No implicit sensors/model.
5. Reuse elapsed-transport recompilation. Replay preserves memory and mixing
   across fractional windows and loops. Section inspection retains absolute
   origins and remaps bus identities. Live-edit migration remains unimplemented.
6. Bound windows to 120 s, executions to 16, buses to the existing 32, points to
   128,000 per score and replay to 1,000,000 ticks. Reject unsupported time
   rescaling. Replay cost requires future checkpointing for long-running use.
7. Reserve Y& explicitly. Agent scopes within Y, including indirect calls, fail.
   Ordinary free accretion would bypass active-regime and lineage admission.
   Structural proposals are executable/replayable, but musical admission,
   selection and commit must still connect to the existing agent service.
8. Add contextual Help, pipe highlighting and an expandable snapshot/defaults
   inspector in the existing Event stream pod, included in JSON export. It shows
   the applied window during playback, rather than claiming an audio-rate live
   monitor. Browser verification confirms visibility and no overflow at 380 px.
   Keep examples in docs until a
   suitable Hybrid Library domain is designed; no generic Synthesis bucket.

Validation and failed attempts:

- Historical CI run 49661417542: 79 errors/four warnings reproduced locally.
  A clean archive of pre-research main 3a0c5fa using the same installed dependencies
  also yielded 79/four. Attribution therefore has a measured baseline.
- Breakdown: 69 WebGPU declaration/derived typing errors, nine optional-uniform
  narrowing errors, one possibly-undefined THREE. Add locked dev dependency
  @webgpu/types 0.1.74 and a declaration reference, retain ShaderMaterial narrowing
  and guard THREE. Runtime GPU fallback behavior is unchanged. Package reference:
  https://www.npmjs.com/package/@webgpu/types .
- First full tests: 1,191/1,194 pass. The same three failures reproduced on clean
  pre-research main (17/20 focused tests). A real GEN-name ambiguity was fixed:
  unknown bracket names now reach function resolution, rather than chopper-partner
  parsing. Two stale expectations were updated: the intentional 266.49 s Sturmian
  piece had exceeded a 240 s browsing bound; period counts now admit .001 rather
  than the old .5 minimum. Keep an exact bound for that piece and distinguish
  invalid period counts from invalid resulting note gates.
- Final suite: **1,209/1,209 pass**. Check: **zero errors/four existing warnings**
  in DomeExport.svelte and App.svelte. Build and anonymous asset scan pass, with
  the existing Vite large-chunk advisory.
- Offline: two six-second oscillator renders are bit-identical, finite stereo,
  peak 0.05008900165557861; 290,400 frames at 48 kHz including the existing output
  tail. Live scheduling reached the next .4 s window with controller tick 40.
- First browser attempt failed initialTick>=40 after a two-second polling window;
  it did not print the actual tick. A second two-second run passed. The final
  eight-second allowance passed. Cause is an unresolved timing-sensitive harness
  observation, not evidence of a solved controller defect. Preserve the first
  error log and final JSON.
- Help source is consumed as JSON by sync-library. An initial TS-object insertion
  failed pretest/prebuild parsing. Serialize it as the existing JSON array and
  rerun the complete checks; no generated catalogue is hand-edited.
- The initial isolated inspector mount mixed raw Svelte source with Vite's
  optimized runtime and raised effect_orphan. The harness now mounts with the
  same optimized Svelte runtime as the component. The final browser inspector,
  type check and build passed. This was a harness module-identity error.

Results/scripts contain traces, defaults, environment, source SHA-256 digests,
proposals and outcomes. See experiments.md for interpretation. No claims of
SC equivalence, deterministic live LLMs, a user study, improved agency or rule
self-revision. The foundational DSP roadmap remains in docs/hybrid-systems/README.md.

## 2026-12-15 — Increment 2: scaffolds and rails

New prototype src/core/growth-rails.ts separates an authored scaffold (root and
regime-specific permitted operators) from host-owned rails, graph state and
untrusted growth intents. The transaction checks revision, regime, growth kind,
operator, parent, duplicate identity, depth, total nodes, children per parent,
and per-tick budget. Rejection returns the unchanged graph and a reason.
Successful admission produces a new graph revision. No code is executed from
model strings. The three initial growth kinds are accretive, branching and
clonal; only clonal currently has a distinct inheritance check. Full musical
material inheritance, canonical deduplication, selection, parser integration and
the agent service remain future work. Policy and graph must be host-owned; TS
readonly is not a runtime security boundary.

Default rails (provisional): 128 total nodes including root, depth 8, 4 children
per parent, 2 accepted additions per logical tick. These are experimental bounds,
not biologically derived constants. The agent cannot supply rails, host tick or
host regime through the proposal. Distinguish independent runtime scheduling
from model proposal latency. A valid proposal is not an artistic evaluation.

Candidate notation remains Y738&(G234(s110) | S432(n2)). Keep defaults implicit,
but inspectable. Current kernel does not yet connect Y state to the transaction:
the host must supply the current regime explicitly. No change to main or deployment.

Tests: tests/growth-rails.test.ts specifies four checks (immutability, rejection,
genealogy across regimes, clonal inheritance). Tests are written, not yet verified
by CI. The previous branch run 49661417542 failed at npm run check with 79 errors
and 4 warnings in 8 files, including missing WebGPU types; npm test and build
were skipped. These errors need independent diagnosis against main; do not
attribute or claim they are unrelated without a baseline run.

Next engineering step: integrate pure controller + admission through a host-owned
instance and recorded context/proposal stream; then add Y parser/IR and tests.
Do not create executable Library examples before integration.

Paper: venue-neutral Markdown/BibTeX dossier established. xCoAx remains only a
potential venue; no registration or submission. No access to local Mac path.

## 2026-12-16 (late) — SubFilterSwitch: duck burst, limiter, sub in the fold

Listening comparison against the author's SC recording showed the port missed the
defining behaviour: SC `Decay2` integrates the held 80 ms Trig1 gate (≈1.5e3), so the
"duck" is a ≈ −650× sub burst after each crossing, flattened by `Limiter(.95,.01)`.
Added `decay2sc` and `osc(hz)` to the signal kernel (existing `decay2` unchanged), a
bus limiter `l<level>` (SC Limiter algorithm, AudioWorklet in the FreeVerb module,
refused on feedback returns), and moved the sub into dryL and the dryR fold in
`library/hybrid-systems/08-SubFilterSwitch.syn`. Offline render tool:
`tools/hybrid-systems/render-subfilter.mjs`. Sub-band energy 52 → 88 % (SC 92 %),
L/R correlation +.35 → −.28 (SC −.12); numbers in sc-fidelity-audit.md. Tests: 1245/1246
(the failing `s[pcH 0 2]` clef test and the 5 type errors are outside these changes).
