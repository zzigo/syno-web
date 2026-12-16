# Hybrid systems and constrained agency in syNo
Research design log — 2026-12-15. Historical prototype specification.

Update 2026-12-16: finite audio `Y`/`Yddd` grammar and transport replay are now
implemented. `Y&` now has regime/rail/genealogy admission through the existing
append agent and loop-boundary commit. See [current implementation and foundation](hybrid-systems/README.md)
for exact semantics, defaults, limits and the original conversation PDF. The
proposals and initial limitations below are retained as a dated research record.

## Research lineage
The TENOR 2027 v0.8 manuscript, *SyNo: A 1-character synthetic notation for bio-inspired music structures*, establishes density, operativity, deterministic score identity, genealogy and biological operators. The EvoMusArt/agentic and Spatial/Fyrdrøm lines are related but their exact publication numbering must be checked against the author's local papers directory. This is a candidate fourth paper if Spatial remains third, not a confirmed submission or a replacement for any manuscript.

Working title: **Hybrid Scores: Context-sensitive dynamics and constrained agentic growth in syNo**.

Claim to test: a score can specify the conditions under which an instrument changes its own operational regime without making the underlying implementation obligatory notation. The novelty sought is grammatical economy plus inspectable, context-dependent constraints, not DSP functionality unavailable in other languages. A SuperCollider patch is a comparative case, not an adversarial benchmark.

## 1. Grammar design (proposed, NOT accepted by parser)
```text
Y(s110 | n2)
Y738(s110 | n2)
Y550[drive,.5]{n2 n1v.3}(fb700,4d.12r3 | fb3200,1.11d.192r5)
```
Y is a candidate uppercase process operator, to be collision-checked against all dialects before integration. | separates regimes only inside Y; it is not a new global sequence separator. The braces form above would apply alternatives to the same shared source; an ordinary parenthesized Y would switch between processes. Neither is executable yet. No new presets enter the Library or model prompt until parser, DSP and tests are integrated.

Three digits: sensitivity, memory, plasticity. Default 555. Sensitivity maps to hysteresis half-width; memory maps logarithmically to a time constant; plasticity maps to bounded adaptation. Zero plasticity means a fixed threshold, not absence of state. The three digits are independent control dimensions, not three phenotype labels. Explicit arguments override their packed defaults. All numbers are provisional and must be versioned.

The grammar must distinguish a process definition from an instance. A named instance has one state and one clock; repeated invocations have distinct identity unless explicitly shared. Named formulas in current syNo remain recipes and must not silently gain global state.

## 2. Formal model and current kernel
For normalized stimulus x, memory m, threshold theta, regime q:
- dm/dt = (x-m)/tau_m.
- dtheta/dt = (theta0 + alpha*(m-theta0)-theta)/tau_theta.
- Upward and downward thresholds use hysteresis around the adapted boundary.
- A refractory interval gates transitions; convex mixing weights approach one-hot regime occupancy exponentially.

Prototype: src/core/hybrid-systems.ts, tests/hybrid-systems.test.ts. Pure fixed-step controller at 100 Hz; no browser, IO, agent, audio integration, or implicit random draws. Default autonomous stimulus is a deterministic pair of sinusoids, not the original SC LFNoise. Two to sixteen ordered regimes; adjacent transitions only. Each boundary shifts with the adaptive threshold and is clamped to the normalized domain. The current sensitivity mapping is heuristic. Default context for the prototype is autonomous; external stimulus is supplied explicitly to the step function.

## 3. Scaffolds, rails, and growth types
The agent does not receive an unconstrained imperative to compose. The composer specifies a space of admissible developments. The runtime validates a proposal before it can change a score or state.

Separate three layers:
1. Scaffold: initial topology, allowed growth operators, available instruments, inherited identities, pitch/timbre domains, initial conditions.
2. Rails: admissibility constraints, including genealogy, regime, structural budgets, allowed parameter domains, density, energy, onset/timing, mutation limits, protected voices and allowed transitions.
3. Growth: an operation within the scaffold, constrained by rails. Existing G/A/S/H/R/K/B/L mechanisms remain meaningful; do not collapse them into generic text completion.

Growth types to distinguish:
- accretive: add descendants without rewriting existing material;
- clonal: inherit structure with bounded mutation;
- branching: extend topology through permitted parent edges;
- competitive/inhibitory: suppress or redistribute resources without deleting protected identities;
- adaptive: modify admissible parameters in response to context;
- metamorphic: switch between permitted growth operators, while preserving genealogy;
- higher-order: propose changes to rails themselves within a separately authored immutable meta-policy.

The current growthAllowed predicate validates only integer budgets, parent existence and depth, current regime and proposed node count. It is an experimental structural admission predicate, not the actual agent validator. It does not parse scores, enforce operator classes, enforce musical density or energy, mutate rails, or commit changes. Validation alone is not selection; adoption is an explicit runtime transaction.

Proposed next interface: Y scopes regime-specific growth policy; & requests agentic proposals using the existing agent service and validation path. Do not invent a second model gateway. Candidate additions undergo parser validation, canonical identity/deduplication, structural and musical bounds, then explicit commit. Rejected proposals remain logged with reasons. Existing accumulate semantics preserve accepted voices; destructive or higher-order edits require separately authorized policy.

## 4. Hidden defaults and ownership
Default behavior must be hidden in notation, not hidden from inspection. The following are semantic requirements, not current features of the prototype:
- transport-owned logical clock; persistent identity and state across compatible edits/loops;
- seeded independent streams for stochastic context; no wall-clock dependency;
- bounded refractory period, smoothing, hysteresis and normalized context;
- state initialization, reset, migration and snapshot/replay semantics;
- causal feedback, no algebraic cycles; explicit delayed edges where required;
- local context inherited from the enclosing growth/process; autonomous fallback with no implicit microphone/camera or external agent activation;
- audio/visual consumers read one authoritative snapshot at their own rates; view/UI state cannot change music;
- explicit stop, cleanup and finite offline rendering horizon; document pause and seek semantics.
- immutable upper-level safety rails; an agent cannot grant itself additional budget or rewrite its validation policy.

Potential context adapters: acoustic envelopes/spectral features, node age and energy, genealogy, spatial contact and distance, harmonic field, aggregate population activity, and explicit live/agent inputs. Each adapter declares units, range, latency, sampling, and missing-data behavior. Live data must be recorded for replay; deterministic claims hold conditional on the same input stream and runtime version.

## 5. Implementation milestones
A. Pure controller and budget predicate (experimental files present). Test deterministic traces, mixing, plasticity, hysteresis, refractory intervals and admission bounds.
B. Grammar/IR: contextual Y parsing and defaults; preserve old score hashes; typed instance references; tests for scoped separators and collisions.
C. Scheduler/DSP: persistent process ownership, shared state/taps, bounded transitions, state migration, offline replay. Same-source parallel filtering, correlated LF noise, feedback topology, sub ducking and saturation as explicit comparative studies. SC LocalIn block feedback differs from a delay inside a syNo feedback loop.
D. Growth rails: connect typed proposals to existing agent accumulation pipeline; tests for rejected invalid or duplicate material, budgets, operator whitelists, immutable rails and log replay. Add explicit selection criteria and transactional adoption.
E. Cross-media context: read-only audio-to-visual snapshots, deterministic morphology providers, explicit external inputs. Validate that camera state does not affect sound.
F. Differential systems: synchronous state vectors, fixed-step solver with explicit initial state and numerical stability checks; no implicit instantaneous recursion. Coupled oscillators, bistability and bifurcation case studies.
G. Documentation: update Help, canonical examples and current Library taxonomy, not a generic Synthesis bucket; integration tests, real offline render comparison and anonymous build verification. No public deployment from this research branch without author review.

## 6. Paper evidence protocol
Three research layers:
- Analytical: which minimum grammar and runtime primitives express hybrid dynamics and constrained growth?
- Critical/synthetic: how do implicit defaults trade density against inspectability, predictability and intervention?
- Abductive/speculative: a score can specify how an instrument changes its own operational laws; test a bounded instance, not unqualified autonomy.

Evidence to record:
- exact source versions, seed, input traces, runtime defaults and state snapshots;
- non-comment character counts and line counts for matched behaviors, with explicit distinction between full fidelity and perceptual approximation; never claim 100-to-6 as measured unless the same behavior is demonstrated;
- transition times, regime occupancy, dwell distributions, threshold adaptation and switching response to identical stimuli under different histories;
- agent proposals/acceptances/rejections, rejection reasons, growth lineage, bounded resource use, and protected-state invariants;
- offline/live comparisons for reproducible inputs and numerical tolerances;
- composer interventions, readability and learnability observations, baseline against fixed-threshold and unconstrained-generation systems.

Research question for experiments: whether different rails generate distinguishable compositional trajectories under matched seed and context, and whether an agent can produce variation without crossing composer-defined invariants. Include negative cases, unexpected behavior, and limitations.

## 7. Decision log
2026-12-15: retain one-character inspiration and implicit defaults; propose Y as a hybrid operator; require contextual adaptation; agency is growth within a structured space, not unconstrained generation. Prototype kept on research/hybrid-systems, separate from main. Existing local papers directory could not be located from the available repository/file access; paper number remains provisional. No syntax migration, published manuscript change, or audio-engine integration in this first increment.
