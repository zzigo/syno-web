# Composable control functions

Implemented syntax, December 2026. Library → **Control functions** contains eight executable studies.

```syno
accent=[=?]
vel=[=clip(.3+.4accent+.1sin($n*.07),.2,1)]
pitch=[=20sin($n*.03)+15cos($n*.07)]
rate=[=.2+.8accent]
prob=[=clip(.5+.4sin($n*.2),.05,.95)]
(s[=220+pitch]v[vel]p[=sin(2*pi*rate*$t)]e1354'.4~?[1-prob])64
```

`[=…]` introduces a scalar formula. It is deliberately distinct from a musical body `name=(…)`, a collection `name=[n1 3 5]`, or a GEN table `name=[0:0 1:1]`. Define a named control with `name=[=…]`; use `[name]` or an inline `[=…]` in a parameter slot. Existing magnitude/endpoint mappings work: `v2[shape]` multiplies by 2; `v.2>1[shape]` maps 0–1 into .2–1. Define names before binding them to musical parameters. Bare `accent=?` retains its earlier musical meaning; it does not define a scalar random control.

## Algebra and GEN

Supported: finite numeric constants, `pi`, `tau`, named numeric scalar definitions, named controls, GEN tables, parentheses, `+ - * / ^`, and implicit multiplication (`20sin(…)`, `.4accent`). Powers associate to the right; `-2^2` means `-(2^2)`. Math functions: `sin`, `cos`, `abs`, `min`, `max`, `clip(value,min,max)`. Angles are radians. `sin(2*pi*rate*$t)` expresses a frequency in cycles per second.

```syno
shape=[0:0 .2:1 .7:.4 1:0]
pointer=[=$u^2]
s220v2[shape;pointer]'2
s330v[=.5shape($u)^2]'2
```

A bare GEN name in a formula reads its normalized local coordinate. `shape(pointer)` reads an explicit normalized coordinate, clamped to 0–1; table knot coordinates are normalized across their written first/last times. `control(pointer)` substitutes the named control's local `$u`. Existing GEN LINEN/time-warp spellings remain available.

No JavaScript evaluation, arbitrary properties, arbitrary function calls, object literals, strings or assignment inside formulas. Unknown names/sources, cycles, division by zero, nonfinite results and out-of-domain parameter values give compiler diagnostics. Use `clip` deliberately; the evaluator does not silently repair a bad control.

## Clocks and scope

| Source | Meaning |
| --- | --- |
| `$t` | Absolute musical transport seconds: elapsed previous cycles + current onset + local event time. It is not wall-clock time. |
| `$n` | Zero-based candidate index in deterministic expansion order within this transport cycle. |
| `$u` | Local event time, 0–1 over the actual gate. |
| `$c` | Zero-based transport cycle number; enable Loop to develop it. |
| `$x $y $z` | Growth-node or L-system segment coordinates, when supplied by that generator. |
| `$depth $len $heading $path $order $rand` | Existing normalized L-system segment morphology, when supplied by the turtle. |

Calls, finite loops, scoped growths and sections share the cycle's candidate counter. Simultaneous layers have independent indices in expansion order, even if their onsets coincide. This order is defined before final time sorting. A later written section does not reset `$n`; a new transport cycle does. Internal finite repetitions advance `$n` but do not advance `$c`. Silent probability-gated candidates still consume an index. Ordinary written sequence rests remain empty slots rather than synthesized candidates. Literal sounds in a chord are individual candidates. Control-bearing sequences keep their candidates articulated so per-event identity and trajectories survive; ordinary sequences retain the existing continuous mode.

A group adds no synthetic event of its own. Shared bus/feedback processors capture the next candidate index at their entry and use their own onset and lifetime for `$t`/`$u`; inner sounds still have their own event frames. A named control definition is a reusable formula, not a mutable global variable. Definitions follow the compiler's existing named-definition scope. Recursive musical calls retain the same candidate counter and existing expansion limits.

Growth geometry still determines when nodes are born. A duration control changes a node's gate; it does not recursively move already established geometry birth times. Morphological coordinates require a growth/L-system context; using `$depth` on an ordinary oscillator is an error. Existing FOLD axis remapping still processes the resulting event values; select `@___` when the analytic formulas should determine the parameters alone.

## Correlated seeded randomness

`?` in a formula draws uniformly from 0–1. `?[low:high]` selects a bounded scalar. The draw is held for the event, not regenerated for every control sample.

```syno
accent=[=?]
(n2v[=.2+.6accent]f[=2+6accent]p[=2accent-1]'.5)16
```

Every reference to `accent` within one event reuses exactly the same draw, including references through other controls and the duration/probability expression. The next candidate gets a new draw. Two separately written `?` expressions remain independent. The seed, source locus, named control, candidate index and cycle determine each stream. Random bounds should be event-rate expressions; a shared draw is taken at onset, even when its first parameter consumer is a continuous curve.

## Duration and probability

```syno
gate=[=.1+.02*$n]
!sa s[220 330 440]'[gate]

prob=[=clip(.5+.45sin($n*.17),.05,.95)]
(n2v.5f6'.12~?[1-prob])64
s[220 330 440]'.2?[$n/2][v0]
```

Duration controls return seconds, sampled once at onset; they must be .001–86400. In a sequence they advance the next slot's clock. A mathematical gate is applied once per realized leaf; it overrides written subdivision lengths for that leaf. `$u` is 0 during a duration/probability decision.

`~?[expression]` is a **silence** probability in 0–1. `?[expression][transformations]` is a transformation probability in 0–1. Thus an attack probability `prob` becomes `~?[1-prob]`. Literal `~?4` still means 40%; formulas use fractions, not the shorthand digits.

A sound/sequence's dynamic silence probability is sampled per candidate; a parenthesized group's postfix probability is one shared gate for that execution. Conditional transforms retain the existing onset-group semantics (an intact chord rolls together). Rejected attacks retain candidate IDs and intended time; they are omitted by the scheduler, never replaced by a zero-duration event. Values of 0 and 1 are supported.

## Evaluation and audio

Dependencies determine the rate: constants, cycle-only, event-rate, or continuous (`$t`, `$u`, a GEN reader, or a dependency on these). Event random variables hold while continuous expressions move. Duration and probability always sample at onset, regardless of dependency rate.

Continuous expressions compile to the existing `Ramp`/points automation used by both real-time and offline Web Audio. Nominal resolution is 100 Hz, capped at 8193 points per curve; long events therefore use a coarser resolution. Curves interpolate linearly between points. This is a control system, not audio-rate synthesis: do not use it for an audio-frequency oscillator or alias-free FM. Native oscillator/FM DSP remains responsible for audio-rate synthesis.

Supported existing setting slots include carrier/modulator frequency, FM index, gain, filter, pan/spatial coordinates, delay, chopper, reverb, distortion, blend and feedback settings. A spatial modulation rate is simply another shared control inside the position formula. Parameter ranges and units remain those of the original operator; `f` still uses its normalized/Hz mapping and `d` remains seconds. Bus curves use the bus lifetime; circuit curves use the circuit lifetime. Late portions of those curves are validated too.

Limits: 1024 tokens and 64 parser nesting levels per expression; 32 named dependency levels; bounded analysis/evaluation work; 8193 points per curve; 262144 evaluated automation points per compilation (including preliminary passes). Existing score/event/polyphony/recursion limits remain.

## Integration boundary

`src/core/control-functions.ts` owns the portable typed AST, dependency analysis, seeded evaluation and curve construction. It does not import Web Audio, Three.js, Hydra or MIDI. `ControlContext` accepts morphology and an optional external scalar-source provider. The parser adapts GEN tables and L-system binding arguments (`@F=voice[=220+110*$depth]`) to that same evaluator. Audio and graphics remain separate consumers.

Hydra currently keeps its existing expression grammar and signal meanings: notably Hydra `$n` is voice density and `$c` is cycle phase. Those meanings are not replaced by the audio control clocks. Sharing the new AST with Hydra requires an explicit adapter for its namespace and frame snapshot. `$f0`–`$f7`, MIDI, Agent and scene/avatar providers are extension points, **not wired into musical formulas in this version**; unavailable sources produce diagnostics. No live analysis values are baked silently into deterministic scores. Future provider integration must specify sampling rate, offline behavior and recording/replay semantics first.

## Verification

- `npx tsx --test tests/control-functions.test.ts`: algebra, safety, rates, seeded correlation, durations, clocks, probability distribution, identity, GEN composition, morphology, buses/circuits and syntax colors.
- `node tools/control-functions/verify-render.mjs`, then open `http://127.0.0.1:5203` and click **Render audio checks**: actual OfflineAudioContext rendering under production CSP. Checks continuous pan, silence probability, seeded repeatability, noise, FM and feedback; writes `output/control-functions-browser.json`.
- The complete existing test suite and anonymous build must also pass.
