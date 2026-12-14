# Gödel weights: a bounded self-tuning loop for agentic `&` mutation

12 Dec 2026 · design note and dry run. Source: `tools/godel/`. Output:
`output/godel/` (`L1.syn`–`L9.syn`, `report.json`, `prompt-patch.md`).

This note turns the composer's `&1`–`&9` proposal — "mutate the seed by 10 %,
with 10 % temporal growth and 10 % behavioural mutation" — into a measurable
pipeline that can later be transferred to the agentic `&` scopes. It is a
proposal. No parser, score or model prompt in the application was changed.

## 1. What this is, and what it is not

A literal Gödel Machine rewrites its own code after proving that the rewrite
improves expected utility. That is neither feasible nor desirable for a
deterministic instrument: the compiler, the grammar, the metric and the
benchmark must stay frozen, or a score stops meaning the same thing twice.

The loop built here is Gödelian in a smaller, safer sense. The mutable object is
the **agent policy**: a table of operator costs plus the prompt patch that
carries them. The immutable objects are the compiler, the metric, the level
table and the benchmark. A policy revision is a text diff; it is accepted only
when its measured error over the whole benchmark improves, and every revision is
archived with the scores that produced it. The score is the genome; the prompt
patch is the epigenome; the evaluator is the fitness function.

## 2. The two dials and the level table

`&k` (k = 1…9) means a symmetric budget:

- **Form (F)** grows the written duration by `w`: every written gate in seconds
  and every onset prefix is multiplied by `1 + w`. This is augmentation, a
  classical form operation and a continuous one.
- **Behaviour (B)** moves the parameters by `w` of the material's measured
  capacity: pitch, volume, pan, FM index, delay, FM ratio and timbre.

The level table is a single constant in the simulator:

```
w = k / 9        // &9 = 100 %, &1 = 11.1 %
```

The composer's "1 = 10 %, 9 = 100 %" cannot be linear: `k × 10 %` gives 90 % at
`&9`. Two consistent options:

1. `w = k/9` (used here): uniform, `&9` is exactly 100 %, `&1` is 11.1 %.
2. A ten-value table `0, 10, …, 90` with `&0` = 0 % and a separate spelling for
   full mutation (e.g. `&9` plus a structural operator).

Pick one constant; do not let the prompt and the parser disagree. An asymmetric
split (form ≠ behaviour) is a later extension, not part of this note.

## 3. Measuring change instead of asserting it

A percentage in a prompt is a wish. The host measures:

```
F = after.duration / before.duration − 1

B = RMS over seven normalised dimensions:
    pitch   |Δ semitones| / 24
    volume  |Δ mean v|    / 9
    pan     |Δ |pan||    / 2
    index   |Δ mean i|    / 20
    delay   |Δ mean d|    / 8
    fm      |Δ log2(mod/carrier)| / 2
    timbre   0.5 if the wave signature changed, else 0
```

RMS, not a mean of percentages: a mean over ten parameters dilutes one real
change into 1/10th and makes "10 %" unreachable. RMS keeps the magnitude of the
strongest displacement without letting one dimension dominate.

**Capacity.** The same material cannot be stretched to an arbitrary B: the seed
already sits at `v9` and `p±1`, so those dimensions have no headroom. The host
first applies every operator at its own maximum and measures the resulting B —
the material's parametric horizon. `&9` targets that horizon, not an abstract
1.0. On this seed the horizon is B ≈ 0.57: a 24-semitone transposition, a 4.5 v
drop, pan narrowed to 10 %, +15 index, +5.5 s delay, ×2.8 FM ratio and a timbre
swap. That is the honest meaning of 100 % for this material.

The simulator is explicit that B is a **notation descriptor**, not a perceptual
measurement. It predicts that something audible changed, not how much.

## 4. The loop

```
P ← guessed operator costs
repeat
  for each seed, for k = 1…9
    plan ← units(k, P)              // desired displacement / cost
    daughter ← execute(plan)        // pure text edits, compile() validates
    measure F, B, per-dimension Δ
    error ← mean(|F − w| + |B − w·capacity| / capacity)
  P′ ← running average of Δ / units          // the calibration
  accept P′ only if error(P′) < error(P)
  archive (plan, daughter, measurement, cost table)
```

No randomness and no model are required in this loop. That is deliberate: the
calibration must be reproducible before a language model is allowed into it.
The dry run improves the mean error from 0.0208 to 0.0166 in one revision; the
modest gain is the point — the table is being fitted, not tuned by taste.

## 5. Where the model enters, and what "mini fine-tuning" means

The deterministic planner produces the budget and the operator menu. The model's
job is to choose *which* musical gesture realizes that budget — a transposition
direction, a different delay contour, a timbre neighbour — and to write the
daughter when the budget is structural.

The model receives the **prompt patch** (`output/godel/prompt-patch.md`):

- the contract: two dials, `w = k/9`, one-decimal writing;
- the **learned cost table** (fraction of B per unit of each operator);
- the level table with the measured outcome of every level;
- a worked example;
- the rejection bands: compile valid, F within ±0.05, B within ±0.03, no
  duplicate voice, no parameter claimed but absent from the table.

That is the mini fine-tune: the numbers in the prompt are learned from measured
deltas, not adjectives. It is a prompt-level adaptation, not a weight update. If
a real adapter is wanted later, the archive is already the dataset
(parent → daughter → measured delta), but it must be evaluated for determinism
and licence before it touches the instrument.

The host follows the same priority as the prompt. A rejected proposal is fed
back for one or two correction turns; if it still fails, the host repairs the
region locally with a safe slot value or a validated local mutation. The agent
never pauses automatically — only the performer does, and only the user's
Pause button sets that state. At the expression limit, the host stops adding
new layers but keeps varying the existing material instead of stopping the
music. The contract is deliberately soft: the digit states the budget, the
host repairs the result, and the score remains the source of truth.

The prompt carries the composer's three laws, in priority order:

1. Keep making music — never stop the transport, never leave the score silent,
   never refuse to grow because a proposal failed.
2. Compose with the human formulas — preserve the written material, tuning,
   tempo, loop, effects and instructions unless they conflict with law 1.
3. Protect the music's existence and its formal growth — never delete earlier
   events, never reduce the score to nothing, never escape the mutable region
   unless law 1 or law 2 requires it.

## 6. Grammar: `&k` is the weight (implemented 12 Dec 2026)

`&k` now carries the change weight and needs no prose. The body stays in
parentheses (or the agent owns the rest of its block); a bracket remains a prose
directive.

```syno
s200&3                  // weight 3: the sound is the agentic scope
s100f&3                 // weight 3 on a parameter slot, no prompt
&3:2[dark]              // weight 3, 2 expressions, prose "dark"
&0:3[dark]              // legacy count: no weight, 3 expressions
&12                     // legacy count 12 (10..24 keep their old meaning)
&0                      // explicit unweighted agent
```

Rules:

```
&k            weight k (1…9), w = k/9; no prompt required
&k:n          weight k and n expressions (n = 1…24)
&k[...]       weight k plus a prose directive
&0            unweighted (explicit), count from !&exp / default
&0:n          count only, no weight  ← migration for old &n
&10..&24      count only (legacy, unambiguous because a weight is one digit)
&             unchanged
```

`k = 0` is a real state: the agent runs, no weight is imposed. Single digits
1..9 are weights; two digits 10..24 remain counts, so no old score using `&10`
or `&12` changes meaning. `&3[...]` in old material now means "weight 3 with a
prompt", not "3 expressions"; the one library example and the agent tests were
migrated to `&0:3[...]` / `&0:2'5[...]`.

The digit is the instruction. `s200&3` produces a free region whose prompt says
"grow the written duration by ~33 % and displace behaviour by ~33 % of its
range" in Development; in Accumulate, where the loop duration must not change,
the same digit asks for new material occupying ~33 % of the existing loop.
`s100f&3` says "move this value by ~33 % of its span". No bracket, no prose. The host still validates the proposal, and a slot keeps its value-only
contract: a bare `a` for a filter is bracketed to `[a]`, an echoed `f` is
stripped, and a rejection names the received token and the expected form so the
next turn can correct it. A rejected slot correction gets one visible automatic
retry before the agent pauses.

Brackets remain prose: a bracket that parsed as a score would give one delimiter
two meanings. The body stays in parentheses so the seed is explicit.

The patch may also declare its **agent behavior**: `!&dir`, `!&accu` or `!&dev`
select Directed, Accumulate or Development. The last declaration wins, the
declarations compose with `!&dpsk` / `!&ollama` / `!&exp` / `!&int` / `!&prompt`,
and the Agents select follows the score. A manual selection in the pod lasts
until the score text changes again; if the patch declares no mode, the current
selection is kept.

A mode at the **start of a line** scopes only that line: `!&dev s100&2` marks the
sound's region Development, `!&accu s100&5` marks it Accumulate, and the next
line keeps the patch default. A bare mode on its own line sets the patch default.
Routing still respects the target: a parameter slot (`s100f&2`) is a Development
locus, so write a frequency (`s100&5`) or a group for a free line regime.

## 7. Dry-run results

Seed: `tools/godel/seed.syn` (two gestures, 10 s, 2 events), seed 3181.
Capacity B = 0.567. Final round:

| k | w | duration | F | B | error | plan |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 0.11 | 11.2 s | +0.12 | 0.07 | 0.014 | ×1.1 · +3 st · v −0.5 · pan ×0.9 · i +2 · d +0.5 · FM ×1.2 |
| 2 | 0.22 | 12.2 s | +0.22 | 0.13 | 0.004 | ×1.2 · +5 st · v −1 · pan ×0.8 · i +3 · d +1 · FM ×1.4 |
| 3 | 0.33 | 13.4 s | +0.34 | 0.20 | 0.010 | ×1.3 · +8 st · v −1.5 · pan ×0.7 · i +5 · d +2 · FM ×1.6 |
| 4 | 0.44 | 14.4 s | +0.44 | 0.26 | 0.008 | ×1.4 · +11 st · v −2 · pan ×0.6 · i +7 · d +2.5 · FM ×1.8 |
| 5 | 0.56 | 15.6 s | +0.56 | 0.36 | 0.041 | ×1.6 · +13 st · v −2.5 · pan ×0.5 · i +8 · d +3 · FM ×2 · timbre |
| 6 | 0.67 | 16.6 s | +0.66 | 0.41 | 0.032 | ×1.7 · +16 st · v −3 · pan ×0.4 · i +10 · d +3.5 · FM ×2.2 · timbre |
| 7 | 0.78 | 17.8 s | +0.78 | 0.46 | 0.021 | ×1.8 · +19 st · v −3.5 · pan ×0.3 · i +12 · d +4.5 · FM ×2.4 · timbre |
| 8 | 0.89 | 18.8 s | +0.88 | 0.50 | 0.006 | ×1.9 · +21 st · v −4 · pan ×0.2 · i +13 · d +5 · FM ×2.6 · timbre |
| 9 | 1.00 | 20.0 s | +1.00 | 0.55 | 0.014 | ×2 · +24 st · v −4.5 · pan ×0.1 · i +15 · d +5.5 · FM ×2.8 · timbre |

The calibration halves the guessed cost of volume, pan, index and delay. It is
not a bug: `v9>0` only exposes its first value to a nudge (the ramp target 0 is
already at the floor), and `i1>9` lives in one of the two events, so the mean
across the score moves half as much as the operator does. The table learns the
material's actual sensitivity. That is precisely the mini fine-tune.

## 8. Limits and next steps

1. **Saturation.** Levels 7–9 mostly exhaust the parametric horizon. Above it,
   the operator must change: compose a contrasting gesture/section, or use the
   existing `A&` accretion path, and report the change as structural rather than
   a parameter nudge. The patch says so explicitly.
2. **One form operator.** Only augmentation is modelled. Inserting a section,
   changing a repeat count, reordering phrases and rewriting an L-system rule
   need their own costs and their own measured deltas.
3. **One seed.** Fit the table on 8–16 seeds before treating it as a policy;
   material-specific costs must not become a universal law.
4. **Notation, not perception.** The next metric should be measured descriptors
   (centroid, attack time, roughness) with the same determinism and the same
   frozen evaluator. Until then, B is a writing-side proxy.
5. **Model in the loop.** Let the model fill the plan's free choices, measure
   the result, and reject with the measured error. The model never writes the
   weight table and never changes the metric.
6. **Real fine-tuning.** The archive is a dataset; a small adapter could be
   trained on it. That is phase 2, and it must not break determinism, the
   one-decimal writing rule or the 0BSD licensing of the laboratory.

## 9. Files

- `tools/godel/run.ts` — measurement, operators, planner, calibration, reports.
- `tools/godel/seed.syn` — the human seed, two gestures.
- `output/godel/L1.syn`–`L9.syn` — the ladder, each a valid score.
- `output/godel/report.json` — hashes, costs, per-level measurements.
- `output/godel/prompt-patch.md` — the patch to inject into `&k` (generated).

Run: `npx tsx tools/godel/run.ts`.
