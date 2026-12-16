# Hybrid systems: conversation and executable increment

For the distance from the original SC SynthDef and continuous live-update
requirements, see the [SubFilterSwitch fidelity audit](../../papers/hybrid-scores/sc-fidelity-audit.md).

The current integration review and measured continuity fixes are recorded in
[papers/hybrid-scores/integration-review.md](../../papers/hybrid-scores/integration-review.md).

This is the local home of the foundational conversation. The independent paper
remains in [papers/hybrid-scores](../../papers/hybrid-scores/README.md). Preserve
the earlier [specification](../hybrid-systems.md) and
[normalized dialogue](../../papers/hybrid-scores/research-dialogue.md) as historical
records, with their proposals distinguished from implemented behavior.

The author-supplied **Evaluar código SuperCollider en SYNO.pdf** (39 pages,
exported 15 December 2026) contains the original `subFilterSwitch` SynthDef,
missing from the normalized dialogue's opening reconstruction. The PDF is
unchanged. `foundation-text.txt` is a Poppler `pdftotext -layout` extraction,
including page breaks; diagrams, wrapping and shortened links are not a faithful
layout export.

## Executable grammar, 16 December 2026

```text
Y(s110e0'8 | n2e0'8)
Y738(G234(s110'1) | S432(n2'1))
organism=Y(s110'8 | t220'8)
organism
```

`Y`/`Y555` and `Yddd` accept 2–16 finite audio regimes. `|` separates immediate
Y branches only. Comments, brackets and nested groups retain their own grammar.
Each invocation has an independent descriptor. Named expressions remain recipes:
two calls create two instances rather than a shared global signal.

The compiler reuses the scoped emitter, generators and output buses. One
controller trace drives all branch gains. Both source voices run: this is a
crossfade of authored regimes, not in-place switching of generator mechanisms,
shared-source filtering or an equivalent SC port. The longest branch determines
the window. Shorter branches stop at their written gates. Effect tails retain the
existing bus semantics and the final held hybrid gain.

## Inspectable defaults, version Y/1

`compile(source).hybrids` exposes source range, ID, onset/duration, bus IDs,
expanded configuration, grid snapshots, transitions and absolute transport origin.
`outputBuses[id].volume` contains the finite automation. Grid snapshots bracket
fractional window boundaries; weights interpolate the same neighbors there.
In the instrument, open the existing **Event stream** pod and expand **Y · defaults
and window snapshots**. While playing, this follows the applied window. Export
JSON includes the authored process descriptors beside the existing event/bus data.

| Property | Default / mapping |
|---|---|
| Sensitivity | first digit / 9 |
| Hysteresis half-width | `(.19-.18*sensitivity)/(regimes-1)` |
| Memory relaxation | `.1 * 100 ** (second digit / 9)` seconds |
| Plasticity | third digit / 9; zero fixes theta=.5 |
| Threshold relaxation / reference | 1.5 seconds / .5 |
| Mixing / refractory interval | .14 / .08 seconds |
| Logical clock | .01-second fixed ticks |
| Initial state | q=0; x=m=theta=.5; weights=[1,0,…] |
| Autonomous stimulus | clipped `.5+.3*sin(tau*.35*t)+.12*sin(tau*.07*t)` |

These retain the original kernel's equations. The fallback is deterministic and
identical across seeds; musical sources retain their own seeded semantics. It is
not SC LFNoise. No microphone, camera or model starts implicitly.

The existing transport recompiles time-sensitive scores with elapsed time. Grid
replay preserves memory, threshold and mixing across loops and silent gaps.
Fresh Play resets history; Stop retains its existing cleanup semantics. A later
invocation observes autonomous transport history from zero. This is finite
deterministic replay, not a resident audio-rate signal registry. Compatible live
edit migration and user-controlled seek semantics are not implemented.

Bounds: 120 seconds per window, 16 Y executions, the existing 32 output buses,
128,000 automation points per score, and 1,000,000 replay ticks (10,000 seconds
at the default clock). Exceeding a limit is an error. A checkpointed host is needed
before long unattended operation. Measured repeats and call-duration overrides
containing Y are rejected to avoid desynchronizing process and bus clocks.

## Growth and agency

`HybridProcess` composes the original controller and `admitGrowth`. It owns clock,
active regime, copied/frozen scaffold and rails, graph revisions and a proposal
log. Reading snapshots never advances time. Proposals cannot supply host policy,
clock or active regime. Rejection keeps the exact graph and consumes no budget.
Accepted nodes preserve ancestry across regime changes. Reset clears all state.

This is structural admission, not musical selection or notation insertion.
`Y&` now connects to the existing OrfPod append stream, accretion validator,
audible identity checks and AudioEngine loop-boundary commit. Ordinary `&`
semantics remain unchanged. No second model gateway. Free nested agent markers
inside Y remain rejected.

## Y& integrated contract, 16 December 2026

```text
Y550&(s110v1e0'1 | t220v1e0'1)
Y550&(G234(s110v1e0'0.1) | S432(t220v1e0'0.1))
```

Play with Loop on and an existing installed model selected. Each branch is an
append scope, eligible only while its discrete controller regime q is active.
During crossfades both branches can sound; q determines agency eligibility.
Y& always uses Accumulate. The model still returns `{"append":"..."}`; it cannot
supply host time, regime, policy, identity, revision or parent. The host chooses
the newest parent with depth/child capacity. The whole Y is the authored root.

Tickets bind exact source, seed, process, regime, transition epoch, graph revision
and parent. Leaving and re-entering a regime invalidates the old ticket. Validate
the response with the existing loop, audibility, duplicate and protected-event
checks plus hybrid admission. At the next loop boundary, recompile at the actual
cycle/origin and repeat the musical and regime checks. The logical boundary is
evaluated in the existing 120 ms scheduler lookahead. Text/history/graph are
published only after admission; ordinary explicit Stop still cancels sound.

Stop cancels queued adoption. Pause, source/seed edits, source-document changes,
regime changes, expired revisions and exhausted rails reject without adding a
descendant or consuming budget. Rejection retains the playing music. Generic
local mutation, temporal expansion and repairs cannot bypass this contract.
Other automatic whole-score mutations are held while agentic Y is present;
manual editing remains the performer's way to author a new scaffold.

Each accepted append is one genealogy node, possibly linking several new event
IDs. Limits combine default rails (128 nodes including root, depth 8, four children
per parent, two admissions per tick) with existing musical bounds. G/S labels
identify authored regime scaffolds. Proposals are audio accretions, not G/S rule
replacement or inherited genomes of a selected generator node. Existing generated
node IDs, parent links, positions and growth-instance identities are preserved.

Stable per-process/branch event IDs prevent early-regime additions from renumbering
later protected voices. If an addition would still alter deterministic draws,
topology or outside voices, it is rejected. Acceptance is therefore conservative,
not guaranteed for every valid score. An agentic recipe can be called once per
score. Nested agentic Y is rejected because editable source ownership is ambiguous.

Event stream exposes rails/scaffold/graph. JSON export includes request source,
seed, clock, revisions, parents, accepted event IDs and rejection reasons. Host
commits retain genealogy; manual source/seed changes rebase it. Fresh Play starts
a new run and archives the previous snapshot for export. Stop retains the latest
snapshot. Logs are not hidden in score comments and do not restore genealogy
after a page reload.

Eight examples are registered in **Library → Hybrid systems**, sourced from
`library/hybrid-systems/`: Y context/memory, fixed/adaptive, agentic lineage,
protected G/S, continuous threshold, NRT listening stages, emergent delay
organisms, and **08 · SubFilterSwitch · Trombini** (unitary SC SynthDef reading).
FreeVerb rooms live in **Library → Timbre → Effects → 06 · FreeVerb**. Y,
emergent and SubFilterSwitch open with Loop on; continuous and NRT are Loop off.
SC NRT stems stay offline under `tools/hybrid-systems/` and
`papers/hybrid-scores/results/`. Local/public build assets; no push or deployment.

## Continuous process cut (16 December 2026)

Executable grammar for shared DSP identity and feed-forward delay, without
porting SuperCollider UGens or changing `Y555` / `lag` defaults:

```text
# Unitary instrument: library/hybrid-systems/08-SubFilterSwitch.syn
$exc=[=$pink+.3*$white]
$switched=[=(bp($exc,700,4)*$blend+bp($exc,3200,1.11)*(1-$blend))*$depth*.7]
$gl=[=cleanclip($switched,$regimeB,.4)]
{ {s0v0:[=$switched],6}d.12g.55
  s0p-1v0:[=$gl],5
  s0p1v0:[=fold(1.6*delay($gl,.011),-1,1)],5
  s48f80v0:[=$regimeA*$duck*$subEnv],2.5 }r3.15,0.85,0.30,0.7f7000v7.7
```

| Form | Meaning |
|---|---|
| `$name=[=…]` | One living audio-rate instance for the transport window |
| `$name` in a formula | Shared tap of that instance (one block late) |
| `name=[=…]` | Recipe: each reader still owns its own state |
| `s0` | Unity carrier: volume formula is heard as audio (no tone AM) |
| `$pink+.3*$white` | SC-like Pink + 0.3 White shared excitation |
| `bp` / `cleanclip` / `delay` / `fold(1.6·,…)` | Matched-graph stages (BPF, saturation, R 11 ms + fold) |
| `step` / `cross` / `pulse` / `decay2` / `settle` / `tanh` / `n(rate,order)` | Threshold and memory primitives |
| `{body}d.12g.55` | Predelay → sum → tanh(±4) → one-block return; LP `f` is post-tanh wet only |
| `{body}g.55d.12` | Delay remains inside the recursive path (unchanged) |
| `rMix,room,damp[,return]` | FreeVerb2-compatible room (mix 0–9, others 0–1) |

SC NRT stems are frozen in
`papers/hybrid-scores/results/2026-12-16-subfilter-nrt.json`
(`node tools/hybrid-systems/verify-subfilter.mjs`). Living signals, shared
`bp($src,…)` excitation and `d`-before-`g` continue the roadmap without claiming
acoustic equivalence to `subFilterSwitch`. Compatible hot edits keep living
identity and FreeVerb/circuit coefficients; changing a living expression queues
a structural rebuild. Adaptive Y on this graph remains open. See
[sc-fidelity-audit.md](../../papers/hybrid-scores/sc-fidelity-audit.md).

## Foundation roadmap, retained

1. Comparator, crossing and correlated-noise primitives — **done** (`cross`, `step`, `n`).
2. Pulse, decay and saturation primitives — **done** (`pulse`, `decay2`, `tanh`, `fold`, `settle`).
3. Shared signal identity — **done** (`$name=[=…]`); full live state migration still open.
4. Transport lifecycle/checkpoints and compatible state migration — partial (Play/Stop/Loop windows).
5. Causal recursive graphs — **partial** (`d` before `g` feed-forward + block return).
6. Recorded context and read-only cross-media snapshots; camera cannot alter music.
7. Synchronous differential state vectors and bounded fixed-step solvers.

External `Y[drive]`, common-source braces and higher-order/adaptive rails remain
proposals. Library → Timbre → Signals 12 teaches the primitives; Hybrid systems →
Continuous · threshold memory binds them to shared `bp`, feedback and FreeVerb.

## Reproduction

```sh
npx tsx --test tests/hybrid*.test.ts tests/growth-rails.test.ts
npx tsx tools/hybrid-systems/experiment.ts
npx tsx tools/hybrid-systems/experiment-agent.ts
node tools/hybrid-systems/verify-audio.mjs
node tools/hybrid-systems/verify-agent.mjs
npm run check
npm test
npm run build
```

The browser test reuses the existing Chrome/Vite harness and AudioEngine.
Evidence and limitations are in the
[development log](../../papers/hybrid-scores/development-log.md) and
[experimental record](../../papers/hybrid-scores/experiments.md).


## Systems view

`!vsystems` opens the read-only Systems view inside FOLD. More → View → systems
and the palette select the same mode. `!vc` selects the room view.

```syno
!vsystems
Y550&(G234(s110v1e0'1) | S432(t220v1e0'1))
```

Choose a Y process to inspect its active discrete regime, independent mix weights,
transition guards, refractory timer, context, memory, adaptive threshold and
compiled regime trace. The cursor follows audible transport time. Compilation
retains its existing fixed-grid snapshots in `window.samples`; drawing does not
step or replay the controller. The existing point/window limits also bound these
samples. Section cuts regenerate the same clipped inspection window.

The genealogy and agent record come from the current host inspection, bound to
source musical identity, seed and run. Empty, nonagent and not-yet-proposed
processes have explicit states. The list shows the latest 20 decisions, including
reasons for rejections. Full records remain available in Events/JSON. Global
working/queued indicators do not imply a candidate graph has been adopted.

During Play selecting Systems or returning from Systems to geometry changes local UI state and keeps source bindings,
queued edits and the audio graph intact. A stopped selection writes the !v message
into the source. Editing source directives directly retains the normal editor
validation and source-change behavior. Existing Y& admission remains unchanged;
controller self-reconfiguration is still a documented future capability.

Library → Hybrid systems → Systems · regimes and genealogy is a Loop-on example
without automatic agent requests. Add & when agent proposals are wanted.


### Graphical Systems surface

The subsequent visual revision replaces the text inspector with four canvas
subpanels in the existing FOLD background/right-side area, using the same editor
inset as !vplot. The pod and the footer expose compact process selection and four
independent visibility buttons (◎ circuit, ∿ signals, ↦ time, ⋔ lineage).

The circuit draws authored adjacent-regime edges, current numerical guards,
active-state double rings, mix-weight arcs and the actual weighted-sum symbol Σ.
A short particle follows the most recent recorded transition. The second panel
plots compiled x/m/θ samples up to the audible cursor. The third draws regime
lanes and the current time with admission dots and rejection crosses. The last
uses admitted parent/child edges; an empty agent graph has a root and a question
mark, without a fabricated descendant. This remains read only. Reconfiguration,
formal verification and probability estimation are not implied by these symbols.
Detailed policies and full text records remain in Events/JSON.


### Explicit systems without Y

!vsystems also projects compiled living-signal dependencies, voice modulation,
feedback circuits and ordered output buses. 08-SubFilterSwitch.syn opens this
network directly, retaining its explicit SC-derived formulas. It does not gain a
Y controller. Comparators use diamonds and ≥; bus stages use squares, feedback
has loop edges. Filled signal nodes indicate an observed nonzero value, with no
claim about unobserved activity. The network has circuit and signal subpanels;
Y-specific genealogy and regime-history controls are hidden.

When !vsystems is compiled, up to four nonconstant living signals receive existing
stateless plot observers. Readers observe shared DSP taps; the renderer never
evaluates the formulas. Existing explicit !vplot requests remain authoritative.
A live view-only switch reuses already prepared probes; signals without probes
remain structural until a score with observation descriptors is prepared. The
curves and node readings use only captured points up to audible transport time.
The four visible curves are the first four prepared traces. No arbitrary DSP
patch is inferred to be a formal hybrid automaton merely from its names.


### Systems observation cost

After audible breakup was reported with the explicit patch, the automatic probe
budget was reduced from 16 (14 instantiated in SubFilterSwitch) to four, matching
the previous explicit plot's worklet count. The existing audio signal graph,
levels, feedback and nonlinear operations are unchanged. System canvases redraw
at most 20 Hz. Graph layout and Path2D connectors are cached and rebuilt only
for changed score/viewport/layout settings. These measures reduce observation
cost; they do not establish an absence of audio underruns on every device.
