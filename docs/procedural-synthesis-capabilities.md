# Procedural synthesis: capability map and next functions

The current studies use executable syNo grammar. Priorities 1 and 2 now have
a first implementation through [audio formulas](audio-signal-functions.md),
using `:[= ...],depth`. The remaining capabilities below are design priorities.

## Existing structure

syNo already separates excitation, articulation, resonant body, output effects
and score form. Named expressions reuse gestures and numeric arguments;
GEN tables and analytic controls coordinate parameters. Noise, FM, AM, modal
banks, combs, feedback buses, synchronous/asynchronous clouds and voice taps
cover a substantial range of procedural synthesis.

`sin`, `cos`, `abs`, arithmetic, powers, `min`, `max` and `clip` already exist
in the analytic control evaluator. Time-varying controls are sampled at up to
100 points per second, with a bounded point budget. They are not arbitrary
audio-rate functions over the output samples of another voice.

Named voices can already drive other controls through `:name,depth`. The tap
is after the source envelope and before voice volume and output processing;
it arrives one audio block late. Thus this is genuine signal reuse, but a
filter written on the audible voice does not automatically condition its tap.

WORLD already has gravity, collisions, restitution, rolling and impact-driven
foley. A general stateful acoustic contact model remains a separate problem.

## Five comparisons

| Study | What remains constant | What changes | Structural boundary exposed |
| --- | --- | --- | --- |
| 07 Rebounds | Onsets and impact levels derived from one restitution recipe | Wood and metal modes | The recipe is written ahead of time; live contact forces require a state/event source |
| 08 Panel | Load, density trajectory, impulse width and modal body | Regular versus random slip arrivals | Release amplitude cannot yet read the time/energy accumulated since the previous slip |
| 09 Rotor | One normalized speed trajectory and source structure | Open versus screened sound | Shared trajectories work; one live phase clock controlling every branch requires more routing |
| 10 Footsteps | Six-step gait and heel-to-toe timing | Timber body versus granular gravel | A general composite event/grain recipe needs shared per-gesture state and parameters |
| 11 Bell | Mode frequencies, damping and two-hit gesture | Contact width, envelope and brightness | The modal bank is fixed for each strike; dynamic material coefficients need further DSP support |

Each file has two named sections and uses original parameters and gestures.
The rotor's phase relationship is an approximation: its AM oscillator and
tonal source read the same speed function but are distinct accumulators.
The rebound score deliberately displays the restitution recurrence instead
of claiming that a collision solver is running inside the score.

## Priorities

### 1. Conditioned, reusable signal functions

Implemented first slice: named analytic definitions expanded into audio-rate
formulas, one-pole conditioning, amplitude following, rectification, clipping
and products of up to eight waveform/input sources. Each reader has local
state; persistent shared processed buses remain future work.

Allow one named signal to be smoothed, rectified, multiplied, clipped, and
read by several destinations. Extend the current typed signal/modulation
graph with explicit processing stages and taps. Important operations include
low/high-pass conditioning, envelope following, nonlinear curves and products
of signals. Control-rate and audio-rate evaluation must remain explicit.

This would let a single turbulence or pressure process drive loudness,
brightness and event activity coherently, rather than sharing only an
authored trajectory or an unprocessed waveform. Current voice taps and
analytic functions supply useful foundations.

### 2. Signal-to-event triggers and local memory

Implemented first slice: hysteretic one-sample crossings, triggered exponential
decays, arbitrary-signal sample-and-hold, elapsed time and completed-interval
memory. These are sample-clock DSP events. They do not yet schedule new score
notes or grain recipes. New readers/loops/section entries reset local state.

Threshold crossings with hysteresis, edge detection, elapsed time since an
event, triggered envelopes, and sample-and-hold from an arbitrary signal
would connect continuous motion to discrete excitations. Existing held-noise
modulators already provide clocked random steps; a general threshold-driven
event source is a different capability.

For friction, the same state should determine waiting time, release energy,
pulse width and the next state. For a motor it should preserve phase while
speed changes. The DSP path must own sample-frame timing; UI messages and
JavaScript timers should not determine the sound's event positions. Live
and offline playback need the same deterministic state machine.

### 3. Named and composite grain recipes

`M` currently compiles its body independently and renders a compact grain row:
one tonal/noise source, one FM modulator, window, pitch, pan and amplitude.
It supports moving random bounds for pitch, duration and pan. Ambient named
definitions are not captured by that independent body compilation.

The next reusable layer would let a grain recipe capture explicit outer
parameters, contain multiple exciters and have its own filter/body state.
It should evaluate local functions once per grain so one random contact
strength can coherently set that grain's level, length and brightness.
Currently the planner redraws the supported pitch/length/pan fields, while
amplitude and FM depth are read from the compiled body's starting values.
Cloud density also needs a live signal route if it is to react continuously
to pressure or motion; current density paths are planned before playback.

For the present studies, filters and resonators are placed after the cloud.
The grain planner/worklet does not execute an arbitrary inner effect chain;
putting such fields in a grain body does not establish per-grain processing.
Explicit diagnostics for unsupported inner processors should precede that
extension so plausible notation cannot silently lose its intended DSP.

### 4. Time-varying material and feedback coefficients

`j[]` already supplies damped modal bodies with per-mode levels/ring times;
`jc[]` and feedback buses provide existing delay-based structures. Modal
coefficients and ordinary filter Q are currently fixed per instance. More
physical interactions would benefit from stable frequency/damping/Q control,
nonlinear feedback junctions and explicitly bounded sample-delay state.
These can extend existing families instead of adding object-specific atoms.

## Implementation evidence

- `src/core/control-functions.ts`: control expressions and bounded 100 Hz ramps.
- `src/audio/param-mod.ts`: oscillators, held noise and pre-output voice taps.
- `src/core/types.ts`: current modulation targets (volume, pan, filter, delay, reverb).
- `src/core/parser.ts`, `resolveCloud`: independent body compilation and one-source constraints.
- `src/audio/cloud.ts` and `cloud.worklet.js`: preplanned grain fields and renderer.
- `src/audio/resonator.ts`: modal coefficients constructed per instance.
- `src/packages/world/motion.ts` and `foley.ts`: existing motion/collision/foley path.

The first implementation slice should join conditioned named signals to
threshold/envelope triggers. Composite grains and dynamic material banks
then have a clear event/control foundation to reuse.
