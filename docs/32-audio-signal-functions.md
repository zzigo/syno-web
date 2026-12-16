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

## Living signals

`$drive=[=…]` defines one transport-owned audio-rate instance. Every reader of
`$drive` shares that stream (one clock, one memory). A recipe `drive=[=…]`
still expands per reader. Living names are free: they cannot also be recipes,
voices or scalars. Define living signals before use; a living signal may read
an earlier living signal, never itself. Play resets; Stop clears; each Loop
window starts a fresh instance for that cycle. See Library → Signals 12 and
Hybrid systems → Continuous · threshold memory.

### Controls and the console (SC `.set`)

A living signal that is a bare number, `$switchRate=[=.35]`, is a **control**:
one constant node for the whole run, like a SynthDef argument. It survives Loop
windows. Changing its number glides over the hot-edit time and keeps all DSP
state. That covers a hot edit, a queued Loop edit and a Write-mode edit.
Changing any other living formula still rebuilds. Play restarts controls from
the score.

`⌃C` opens a one-line console under the score. In the prompt, `⌃C` drops
the typed line (terminal ^C); on an empty line it returns to the score, and
`⌃C` there closes the console. `⌃⇧C` toggles full height. `↑/↓` recall
history. `Esc` stays the global panic stop. ``⌃` `` is avoided because it is macOS
dictation. Off macOS, Ctrl+C over a selection still copies.

**Commands inside the score (as in SC).** A comment line `#> set rate .12` is a
console command and the compiler ignores it. `Shift-Enter` runs the line under
the cursor. `⌘↵` on a `#>` line runs its block, meaning the contiguous `#>` lines up to a
blank line, like an SC `( … )` block. With a selection it runs every `#>` line
in it. Anywhere else `⌘↵` plays as before. See Hybrid systems → SubFilterSwitch
for Trombini's `.set` presets written this way.

Controls count apart from the 16-formula cap (up to 32), and noise seeds count
formulas only. Adding a control never changes the randomness of the others.

| Command | Effect |
|---|---|
| `switchRate.12` · `switchRate .12` · `switchRate=.12` | Glide a running control (50 ms); `set` in front is optional; the score is not changed |
| `subFreq36 subLevel.7` | Several controls; a known name followed by digits splits as in the score |
| `subLevel.7'2` · `subLevel.7'n4.` | Glide over 2 s, or over a figure (`n1` whole, `n4.` dotted quarter, `b2` two beats) at the score tempo `!b` |
| `switchRate.12>.9'n1` · `subFreq>36'n1` | Jump to .12, then glide to .9 over a whole note; without the first value, glide from where it is |
| `$scUnit=[=3]` · `~x.set(\\rate, 0.12);` | Score spelling and the SuperCollider literal, as written |
| `a.1; b.2; ? a` | `;` runs several commands in order |
| `lag 2` | Default glide time for the bare values of the same command |
| `?` / `? rate` | Current values |
| `params` · `listParameters` | What moves while playing: controls (set), circuits and buses (edit in the score, glide), formulas (read only) |
| `keep` | Write current values into the `$name=[=…]` lines |
| `play` `stop` `loop` `clear` `help` | Transport and console |

`Tab` completes the word at the caret from the same list as `params` (controls
anywhere, commands as the first word). Matches show under the prompt with their
values and can be clicked.

## Sample-rate functions

| Function | Meaning and units |
| --- | --- |
| `lag(x,seconds)` | One-pole smoothing; the time is an e-folding time |
| `settle(x,seconds)` | One-pole smoothing calibrated so a step reaches −60 dB in the written time |
| `f(x,hz)` / `lp(x,hz)` | One-pole low-pass; cutoff limited below Nyquist |
| `fh(x,hz)` / `hp(x,hz)` | Input minus the corresponding one-pole low-pass |
| `bp(x,hz,Q)` | Biquad band-pass; centre Hz and Q (SC `BPF` writes reciprocal Q). Hear a shared tap with unity carrier `s0v0:[=bp($src,hz,Q)],3` |
| `cleanclip(x,regime[,dist])` | Parallel clean + hard-clip sum (`dist` default `.4`). Regime A ≈ 2× soft signals; B drives then clips to ±0.9 |
| `delay(x,seconds)` | Sample delay 0–1 s (circular buffer); SC right channel uses `delay($gl,.011)` before `fold(1.6·,…)` |
| `follow(x,attack,release)` | Rectified amplitude follower; attack/release in seconds |
| `edge(x,high,low)` | One-sample impulse at/above high; rearms at/below low |
| `step(x)` | Heaviside: 1 when nonnegative, else 0 |
| `cross(x)` / `cross(x,k)` | One-sample impulse when `x` crosses `k` (default 0) in either direction |
| `pulse(trig,seconds)` | Holds 1 for the written time after each positive trigger edge |
| `e(trigger,seconds)` / `decay(trigger,seconds)` | Rising positive trigger resets output to 1; exponential e-folding decay |
| `decay2(trig,attack,release)` | Difference of two decays from a positive edge (attack faster → rise then fall) |
| `decay2sc(x,attack,release)` | SC `Decay2`: two unnormalised integrators fed by the input *level* (60 dB times). A held gate accumulates: an 80 ms gate at 48 kHz with `.01,.25` peaks ≈1.5e3 — the SubFilterSwitch duck burst |
| `osc(hz)` | Sine with accumulated phase, so a moving frequency (e.g. `settle`d glide) never jumps |
| `saw(hz)` | Sawtooth −1..1 with accumulated phase (SC `Saw`, not band-limited) |
| `dust(density)` | SC `Dust`: seeded random impulses of height 0..1, `density` per second on average |
| `comb(x,seconds,decay)` | SC `CombC`: delay 0–1 s, feedback reaching −60 dB in `decay` seconds (negative decay inverts it); linear interpolation |
| `allpass(x,seconds,decay)` | SC `AllpassC`: same delay and decay, unity gain at every frequency; phase smearing |
| `formlet(x,hz,attack,decay)` | SC `Formlet`: formant resonance at `hz`, the attack-time resonator subtracted from the decay-time one |
| `hold(x,trigger)` | Holds x on a positive trigger edge; initially 0 |
| `since(trigger)` | Seconds since the latest positive edge; 0 before the first |
| `interval(trigger)` | Holds the completed interval between positive edges; 0 until the second |
| `fold(x,low,high)` | Folds a value into `[low, high]` by reflection |
| `tanh(x)` | Soft saturation |
| `n(rate,order)` | Seeded interpolated noise; order 0, 1 or 2; rate in Hz |
| `mix(a,b,t)` | Crossfade: `a` at t=0, `b` at t=1 (SC `a*(1-t)+b*t`, each side computed once) |
| `x[lo:hi]` | SC `.range`: maps the atom before it from −1..1 onto lo..hi (`n(.05,1)[1:3]`, `(a+b)[0:1]`) |
| `Y950(x)` / `Y950(x,n)` | Regime location 0..n−1 (default 2) of a 0..1 context, with the Y/1 digits: sensitivity (hysteresis), memory, plasticity (adaptive threshold); 80 ms refractory |

`edge` starts armed, so a reader starting above its high threshold fires once.
`cross` fires on both directions and does not use a hysteresis rearm band.
Thresholds use raw signal units. Keep `low < high` for `edge`/`fold`/`clip`.
Triggers for `hold`, `since`, `interval`, `decay`, `decay2` and `pulse` are
rising transitions from nonpositive to positive.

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

### Regimes, ranges and organisms

A regime is a named location, not threshold arithmetic. `Y950($p)` is SC's bare
`step($p-.5)` with the Y/1 defaults made explicit: sensitivity 9 gives a ±.01
hysteresis band, plasticity 0 a fixed threshold, plus an 80 ms refractory time.
`Y555` widens the band and lets the threshold follow the context's memory; the
FOLD systems view draws every `Y` node as a double-circled location.

```syno
$parameter=[=osc($switchRate)[.2:.8]+.12n(.07,1)]
$regime=[=Y950($parameter)]
$blend=[=settle($regime,.08+.25*$regime)]
$switched=[=mix(bp($exc,700,4),bp($exc,3200,1.11),$blend)]
```

A recipe (`name=[=…]`, no `$`) may take arguments `$1…$9`; each call is its own
instance (its own filter and noise state), and costs no living-signal slot:

```syno
formant=[=formlet(.4*saw($voiceFreq)+.05*$pink,$1,.003,.22)]
$voice=[=formant(700)+formant(1200)+formant(2600)]
```

### Stereo pairs and sends

`p±w` (or `p+-w`) writes one voice that sounds twice, panned −w and +w; inside its
formula `lr(left,right)` picks each side. `}A+B` after a bus sends the same body to a
second processor chain (A+B+C chains further); living signals are shared instances,
so the copies are identical:

```syno
{
  {s0v0:[=$scUnit*$switched],9e0'48}d.12g.55v5.4
  s0p±1v0:[=lr($sub+$gl,fold(1.6*($sub+delay($gl,.011)),-1,1))],9e0'48
}v5.85+r9,0.85,0.30,0.7f7000v3.15
```

Formula aliases preserve the canonical operation: `f` → `lp`, `fh` → `hp`,
`e` → `decay`, and `|x|` → `abs(x)`. Bars also work in ordinary arithmetic
controls; the filter/envelope functions remain audio-rate operations.

## State ownership and current limits

Recipe formulas (`name=[=…]`) expand per reader: each modulation reader owns
its state. Living signals (`$name=[=…]`) are the opposite: one instance per
transport window, shared by every `$name` tap (one-block late, like voice taps).
Duplicate stateful calls inside one expanded recipe still have separate state.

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
