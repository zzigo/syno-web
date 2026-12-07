# Audio formulas and local trigger memory

Audio formulas extend the existing control-source colon. They reuse the typed
`[= ...]` expression grammar and named analytic definitions:

```syno
roll=(n1v0e0'6)
pressure=[=lp($roll,8)]
slip=[=edge(pressure,.015,-.015)]
roll {n1v0:[=decay(slip,.004)],4'6e0}j[127 286:0.65 493:0.4],0.2,0.05
```

The muted `roll` voice still supplies its raw waveform. `lp` conditions those
samples; a high crossing triggers a short exponential release, and the group
resonator receives the resulting noise contacts. No timer or UI message places
the impulses. They are generated inside the AudioWorklet at sample rate.

## Compatibility

- `:` still modulates the control immediately to its left. The number before
  it remains the centre; depth defaults to that centre. After a formula, a
  comma supplies explicit depth: `v0:[=pressure],3`.
- Oscillator FM, `:voice,depth`, `:i1,depth`, held noise `n1:q4`, and MIDI
  sources retain their existing meanings. The formula is a separate source
  choice after `:`, not a postfix that could consume a rate/depth formula.
- `$roll` reads the same raw, post-envelope/pre-volume tap as `:roll`. Output
  filtering on the source voice does not change that tap. Each voice input
  retains the existing 128-sample delay, including feedback rings.
- `$i1` through `$i8` read live input channels. Offline export rejects them;
  it does not silently replace them with a simulated input. Named voices must
  actually be called to generate sound, even if their output is muted.
- Named formulas use their bare name inside expressions (`pressure`), while
  named waveform inputs use `$name`. Numbers, `pi`, `tau`, arithmetic,
  `sin`, `cos`, `abs`, `min`, `max` and `clip` reuse the expression vocabulary.
- `$t` is elapsed reader time in seconds; `$u` is its normalized gate phase.
  These are local audio clocks. Ordinary analytic controls keep their existing
  control-rate timing and variables. `>` still interpolates source/depth paths,
  for example `s220'6v0:[=pressure],3>1'6`.
- `W`, its genome/mutation notation, `M`, and the visual/world grammars are
  unchanged. This extends the signal foundations discussed alongside layers
  1/2 of the SC Book compatibility document without adding a biological letter.

## Sample-rate functions

| Function | Meaning and units |
| --- | --- |
| `lag(x,seconds)` | One-pole smoothing; the time is an e-folding time |
| `f(x,hz)` / `lp(x,hz)` | One-pole low-pass; cutoff limited below Nyquist |
| `fh(x,hz)` / `hp(x,hz)` | Input minus the corresponding one-pole low-pass |
| `follow(x,attack,release)` | Rectified amplitude follower; attack/release in seconds |
| `edge(x,high,low)` | One-sample impulse at/above high; rearms at/below low |
| `e(trigger,seconds)` / `decay(trigger,seconds)` | Rising positive trigger resets output to 1; exponential e-folding decay |
| `hold(x,trigger)` | Holds x on a positive trigger edge; initially 0 |
| `since(trigger)` | Seconds since the latest positive edge; 0 before the first |
| `interval(trigger)` | Holds the completed interval between positive edges; 0 until the second |

`edge` starts armed, so a reader starting above its high threshold fires once.
Thresholds use raw signal units. Keep `low < high`; a dead band prevents chatter.
Triggers for `hold`, `since`, `interval`, and `decay` are rising transitions from
nonpositive to positive, not repeated firings during a positive plateau.

`interval` makes waiting time available at the next release:

```syno
energy=[=clip(5*interval(slip),.15,1)]
# In the example above, replace the audio formula with:
# v0:[=decay(slip,.004)*energy],4
```

Products can read multiple synchronized sources, e.g. `[=$air*$rotor]`.
Filters and followers may be nested with nonlinear arithmetic. Times of zero
bypass smoothing/decay; dynamic negative times are treated as zero. Non-finite
arithmetic becomes zero and runaway numeric values are limited to ±1,000,000.
These numeric bounds protect state from corruption, not output loudness.

Formula aliases preserve the canonical operation: `f` → `lp`, `fh` → `hp`,
`e` → `decay`, and `|x|` → `abs(x)`. Bars also work in ordinary arithmetic
controls; the filter/envelope functions remain audio-rate operations.

## State ownership and current limits

Each modulation reader owns its state. Naming a formula reuses its definition;
it does not create a persistent global DSP bus. Two readers starting together
with the same inputs and formula perform the same operations. Readers starting
at different times have different filter/trigger histories. Duplicate stateful
calls inside one formula have separate, deterministic state.

State resets for a new event, loop, graph replacement, or selected-section
render. Seeking into a voice starts fresh state at that entry; it does not
reconstruct the earlier audio history. Inputs from named voices retain their
one-block latency. Every node is gated to its reader's scheduled frame range.

The expanded AST is bounded to 256 nodes, 32 named dependency levels and eight
distinct input sources per reader. Random draws are rejected inside formulas;
use an existing seeded noise voice as input. No score string becomes JavaScript.
Large overlapping formulas still consume audio CPU.

This first slice generates DSP impulses and envelopes, not new score notes,
grain events, dynamic cloud density or per-grain recipes. Triggered impulses
can excite a shared resonator by putting `j[...]` after the containing group;
on a single voice, `j[...]` precedes its modulated output volume.

## Learning and observation

The progressive guide is in [Signals and arithmetic](signals/README.md).
Library and Help both expose eleven lessons in **Signals & arithmetic**.
`!vplot[pressure slip release]` replaces the FOLD view with synchronized signal
rows. The [plot guide](signals/04-Plot.md) explains clocks, scales and controls.

## Studies and verification

Library → Simulation contains `12-Conditioned-signals` (raw modulation,
amplitude following, coupled pressure) and `13-Threshold-contacts` (fixed versus
waiting-time-dependent release energy). All source, comments and documentation
use English.

```sh
npx tsx --test tests/signal-functions.test.ts tests/param-mod.test.ts
node tools/simulation/verify-signals.mjs
```

The browser check compares actual worklet output sample by sample with the
reference kernel, verifies three exact threshold frames, renders the engine
twice, probes muted live playback after a structural edit, checks Stop, and
renders every study section independently. WAVs and measured results go to
`output/simulation-review/`.
