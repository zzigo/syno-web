# Hybrid Scores: Context-Sensitive Hybrid Systems and Constrained Growth in syNo

Working draft v0.3 — 2026-12-16. Not submitted. Preliminary controller and audio
integration results are recorded separately; no perceptual or SC-equivalence
results are claimed.

## Abstract (working hypothesis)
This research investigates a compositional notation in which continuous dynamics,
discrete regimes and constrained generative processes can coexist. Rather than
specifying each signal-processing operation explicitly, syNo proposes compact
operators with inspectable semantic defaults. An experimental hybrid operator Y
selects among authored regimes according to contextual stimuli, adaptive thresholds
and internal memory. The agent proposes developments within an authored scaffold
and a set of admissibility constraints (growth rails). The study distinguishes
changes to musical material, changes to generative mechanisms, and bounded changes
to the conditions governing these mechanisms. Experimental studies will compare
fixed and adaptive switching, constrained and unconstrained proposal generation,
and explicit and compact notations. The intended contribution is a grammar of
regulated autonomy, not the claim that hybrid dynamics are unavailable in other
programming languages.

## 1. Introduction
From score as event prescription to score as specification of admissible development.
Continuity with density and operativity in the TENOR manuscript; do not duplicate
its claims. Distinguish compositional agency from automated output.

Research questions:
- Analytical: What minimal grammar and state semantics support hybrid dynamics and constrained growth?
- Critical: Under which conditions do implicit defaults increase operativity rather than obscure control?
- Abductive: Can an instrument alter its operational identity within authored constraints?

## 2. Related work
Hybrid automata; dynamical systems and adaptive regulation; developmental biology
as operational inspiration (not a claim of biological equivalence); live coding,
notation and constraints. Contrast SuperCollider's explicit DSP graph with the
candidate grammar; compare expressivity and readability, not raw line counts alone.

## 3. Formal model
S=(x,q,m,theta,G,R) comprises continuous variables, discrete regime, memory,
threshold, genealogical structure and rails. Continuous evolution dx/dt=F_q(x,c).
Transition q'=delta(q,x,m,c). Growth proposal p changes G only if V(p,G,q,R)=true
and a separately specified selection step adopts it. Higher-order change to R
requires an immutable meta-policy. Context c can be endogenous or externally
sampled; log the input and clock for replay. Distinguish threshold adaptation from
homeostatic regulation: the prototype adjusts thresholds, not an independently
verified homeostatic controller.

## 4. Grammar and semantic defaults
Finite audio syntax implemented 2026-12-16 (Y/1):
```text
Y(s110 | n2)
Y738(G234(s110) | S432(n2))
```
`Y738&(G234(s110) | S432(n2))` now delegates accretive audio additions to the
existing agent stream. Host tickets bind regime, transition epoch, source, seed
and genealogy revision. Musical preservation and structural rails are checked
at response receipt and actual loop-boundary adoption. Leaving and re-entering
the same regime invalidates the old request. Models cannot grant themselves
policy, parent, identity or active regime.
The finite adapter compiles every audio branch through existing generators/buses,
then mixes their outputs from one adaptive controller trace. It therefore does
not yet choose or rewrite the active growth mechanism. Defaults and snapshots are
inspectable in the compiled process descriptor. Loop continuity uses fixed-grid
transport replay; persistent named DSP signals and compatible live-edit migration
remain future work. See docs/hybrid-systems/README.md for bounds and exclusions.
Describe sensitivity/memory/plasticity, scope, instance identity, context inheritance,
persistence, clock, initialization, reset and introspection. Defaults must be
versioned, deterministic where input permits, and inspectable. The operator
selection, compact digit mappings and pipe delimiter are proposals to test.

## 5. Scaffolds, rails and development
Scaffold defines initial topology, inherited material and regime-specific permitted
operators. Rails define admissible operations, budget, depth, timing, invariants
and protected identities. Growth defines how new material is proposed. Selection
is separate from validation; rejected proposals must not mutate state. Distinguish
accretion, clonal, branching, competitive, adaptive, metamorphic, and meta-regulatory
growth. Do not claim all are implemented. Model proposals are untrusted structured
data; runtime commits are deterministic conditional on a recorded proposal trace.

## 6. Case studies
A: SubFilterSwitch, matched topology and explicitly identified approximations.
B: identical stimulus after distinct histories (context sensitivity).
C: G/S regime switching and genealogy continuity.
D: identical agent proposals with different rails, acceptance and structural diversity.
E: shared state read by sound and visual consumers, no camera-to-audio leakage.
See experiments.md. Matched SC, perceptual and morphological case results remain
pending; deterministic integration evidence is reported below.

Preliminary executable evidence (16 December 2026): the original controller
produces different thresholds and decisions under the same probe after two
different histories; a matched 30-second fixed/adaptive run changes transition
timing and occupancy while both produce 21 transitions. Host-owned structural
admission yields different accepted graphs under different per-tick rails and
identical proposals. These are small deterministic demonstrations, not musical
or perceptual evaluations. A six-second integration test confirms repeatable
offline PCM and advancing live loop state through the existing engine. Raw
traces, negative attempts and limitations are preserved in experiments.md/results.

The next increment connects Y& to the existing append agent and scheduler. A
recorded response fixture adds one layer at tick 50 while retaining both original
events; delayed responses, regime changes before boundary adoption, Stop and Pause
leave source and genealogy unchanged. The same three musical append proposals
under maxNodes=1 and maxNodes=3 yield zero and two admissions respectively. These
tests establish constrained transaction behavior, not quality of live model output,
genome inheritance or autonomous rewriting of growth mechanisms.

## 7. Evaluation
Measure transition times, dwell distributions, threshold trajectories, density,
constraint violations, proposal rejection reasons, normalized source characters,
and intervention cost. Record runtime version, defaults, inputs, seeds, proposals,
and failures. Evaluate perceived legibility with musicians separately from brevity.
Use matched behaviors for compression claims.

## 8. Discussion
Ontological distinction between instrument, regime, mechanism, and rule set.
Compare fixed instruments with bounded transformations of operational identity.
Consider opacity, loss of control, false biological analogy, computational budget,
and the need for reproducibility. The evidence may support only a restricted form
of the broader speculative-organological thesis.

## 9. Conclusion
To be written after experimental results. No publication venue selected.
