# Experimental scaffold — v0.1

Preliminary protocol; results blank. Commit and date each run. Keep failures.

| ID | Intervention | Baseline | Measurements | Status |
|---|---|---|---|---|
| E01 | Adaptive threshold | Plasticity=0 | Transition times, dwell, occupancy, theta trace | kernel available; run pending |
| E02 | Same probe after two context histories | identical initialization | q, theta and latency during probe | planned |
| E03 | Y switching two processing regimes | explicit SC patch | matched signal topology, spectral energy, transients, character count | planned |
| E04 | Restricted agent growth | same proposals, relaxed rails | acceptance, rejection reasons, lineage, invariant violations | planned |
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
