# SubFilterSwitch: fidelity audit and continuous-process updates

2026-12-16. Code/specification audit, not an acoustic equivalence result.
The author's complete original SynthDef was supplied again in this conversation.
Existing implementation and foundational discussion are retained; no DSP behavior
was changed during this audit. SuperCollider 3.14.1 is installed locally:
`/Applications/SuperCollider.app/Contents/MacOS/sclang -v` reports tag Version-3.14.1,
commit 426edf6. No SC-versus-syNo comparison render has yet been run.

The findings below describe the **initial** audit. Subsequent same-day work is
recorded under Progress and in [integration-review.md](integration-review.md),
including the measured FreeVerb comparison and current lifecycle corrections.

## Initial findings

Y/Y& established compact regime notation, a bounded adaptive controller, inspected
defaults, structural/musical admission, genealogy and transport replay. These are
usable infrastructure, not a completed port of this SynthDef. Earlier informal
75–85% perceptual estimates are not measurements and should not be used to judge
distance from exact implementation. The finite Y bus adapter evaluates independent
branches; this SC patch processes one shared excitation through both filters.

| SC block | Existing syNo facility | Fidelity gap |
|---|---|---|
| SinOsc + LFNoise1 drive, threshold .5 | Formula sin, Y controller | Y uses a second sinusoid rather than LFNoise1; hysteresis/refractory/adaptation do not match the plain comparator |
| Delay1.kr, both crossing directions, Trig1 | Stateful edge/decay/hold readers | edge emits on the high crossing and rearms low; not both crossings; no exact timed trigger/Decay2 chain |
| Shared PinkNoise + .3 WhiteNoise, parallel BPFs | Noise atoms, named voice taps, buses, bandpass Q | Current noise is a seeded loop buffer; n2 is a one-pole approximation. Need shared nonrestarting excitation, SC-compatible filters and routing |
| Lag.kr, variable time | One-pole lag and 100 Hz Y ramps | Local lag uses a time constant; SC uses a 60 dB settling time. Y fades are symmetric .14 s, SC uses .08/.33 depending on regime |
| Sub glide, LPF and transition duck | Sine, filter, formula modulation | Need exact common regime/transition state, LFNoise2 and audio-rate Decay2 driven by the K2A pulse |
| DelayC + LocalIn/LocalOut + tanh | Native DelayNodes, feedback circuits, saturation | Delay placement, interpolation, block feedback, internal DC filtering and channel decorrelation differ |
| Clean + clipped parallel paths, stereo fold | Existing nonlinear processors | Need this exact order, gains, hard clip and fold; generic drive is not equivalent |
| FreeVerb2(room,damp), wet LPF | Seeded convolution reverb | Different algorithm and parameter meaning; current roomSize is IR seconds, not FreeVerb's normalized room control |
| LeakDC, Limiter(.95,.01), amp=.85 | Highpass/guard/compressor/ceiling | Different filters/dynamics/latency and master scaling; ceiling .95 alone does not establish equivalence |
| One indefinitely running Synth, live argument updates | Compatible hot edits, finite voices, Y replay | No shared transport-owned DSP identity with complete delay/filter/reverb state migration yet |

Read against src/core/signal-functions.ts, src/audio/signal-kernel.js,
src/audio/signal-functions.ts, src/audio/feedback.ts, src/audio/engine.ts,
src/audio/output-bus.ts and src/core/hybrid-systems.ts/hybrid-process.ts.

## Details that materially change the sound

1. **Feedback topology.** Let B be the SC audio block size and D the cubic
   feed-forward delay. The relevant recurrence is approximately
   `z[n] = tanh(D(switched)[n] + fb[n] * z[n-B])` per channel. The .12–.192 s
   delay precedes the sum; the return itself is one block old. Putting .12 s
   inside a generic feedback loop produces a different system. A 64-sample block
   at 48 kHz would be 1.333 ms, but the actual reference configuration must be
   recorded, not assumed. [SC LocalIn](https://doc.sccode.org/Classes/LocalIn.html),
   [SC DelayC](https://doc.sccode.org/Classes/DelayC.html).
2. **Lag calibration.** Existing syNo uses `exp(-1/(tau*rate))`. Matching SC's
   documented 60 dB time requires a coefficient based on `log(.001)` instead.
   With the same written .08 seconds, local tau reaches -60 dB after about .553 s,
   not .08 s. Preserve existing semantics and add an explicit calibrated profile;
   do not silently reinterpret existing scores. [SC Lag](https://doc.sccode.org/Classes/Lag.html).
3. **Regime versus trigger.** SC's .08 s Trig1 pulse drives ducking. It does not
   impose .08 s refractoriness on the threshold decision. Y's current refractory
   interval does. Plasticity zero alone does not reproduce the SC comparator.
   [SC Trig1](https://doc.sccode.org/Classes/Trig1.html).
4. **Envelope/filter semantics.** SC Decay2 is the difference of two integrating
   decay filters, here driven by an 80 ms K2A pulse; it is not a rising-edge
   envelope reset. BPF arguments .25/.9 are reciprocal Q, so Q=4 and 1.111…;
   matching Q alone does not establish identical coefficients/gain.
   [SC Decay2](https://doc.sccode.org/Classes/Decay2.html),
   [SC BPF](https://doc.sccode.org/Classes/BPF.html).
5. **Nonlinear routing.** In regime A, `clean=glitchBus` and the clipped path is
   still added: for small amplitudes their sum is twice glitchBus. In B, clean
   gain is .84 and clipping drive is 2.6. The right-channel 11 ms delay and 1.6×
   fold occur in both regimes. Retain these facts rather than simplifying A to
   an assumed dry-only branch. Values follow the supplied code at distAmt=.4.
6. **Reverb/output.** FreeVerb room .85/.90 and damp .30/.22 are normalized controls,
   unrelated to a convolution IR duration. Limiter dur=.01 implies .02 s of SC
   latency. The instantiated amp is .85, not the SynthDef default .5. Account for
   syNo's additional master compressor/ceiling when comparing rendered output.
   [SC FreeVerb2](https://doc.sccode.org/Classes/FreeVerb2.html),
   [SC Limiter](https://doc.sccode.org/Classes/Limiter.html).

## Continuous-process update requirement

Named formulas are currently recipes: each audio modulation reader allocates its
own state. Y state continuity is fixed-grid transport replay. Recompiling changed
Y digits replays the past under the new configuration; this is not migration of
the state that actually existed before the edit. Voices/noise/feedback/reverb are
still owned by finite scheduled graphs. Compatible hot parameter edits exist,
but they do not establish SC Synth.set semantics for this complete process.

The next core increment should separate a process definition from its persistent
instance, reusing the bounded AST, worklet kernel, routing, scheduler and host
ownership rules already present. One instance must own source RNG streams, control
history/clock, oscillator phase, filter/lag states, delay buffers, causal feedback
memory, reverb memory and limiter history. Parameter edits change coefficients or
targets while retaining compatible state; topology edits need an explicit migration
and crossfade rule. Stop resets; pause/seek/offline horizons must be specified.
Audio/visual/agent readers observe that instance without advancing it independently.

## Progress since the audit (same day)

| Gate | Status |
|---|---|
| FreeVerb2-compatible `rMix,room,damp[,return]` | Implemented; impulse timings checked against SC; Library → Effects → FreeVerb |
| Living `$name=[=…]` shared instance | Implemented; Play/Stop/Loop window ownership; recipes unchanged |
| `step` / `cross` / `pulse` / `decay2` / `settle` / `fold` / `tanh` / `n(rate,order)` | Implemented in the signal kernel; `lag` e-folding preserved |
| `{body}dTgA` feed-forward + one-block return | Implemented; `{body}gAdT` keeps delay inside the loop |
| Saturate inside the return (`sum→tanh→block`) | Done — feed-forward presses 1/4 then WaveShaper encodes tanh over ±4 (4× OS); LP `f` post-tanh on wet only; classic `{…}g…d…` unchanged |
| Freeze SC NRT reference stems | Done — `tools/hybrid-systems/subfilter-reference.scd` + `verify-subfilter.mjs` → `results/2026-12-16-subfilter-nrt.json` (48 kHz / block 64 / 8 s; six stems) |
| Shared noise into both BPFs | Done — muted `src` + `bp($src,hz,Q)` on unity carrier `s0` into both bands (Library continuous study) |
| Parallel clean + hard-clip | Done — `cleanclip(x,regime[,dist])` (dist default `.4`); Continuous/NRT studies; order vs SC delayMix still approximate |
| Stereo fold + 11 ms R | Done — `delay(x,s)` + `fold(1.6*delay($gl,.011),-1,1)` on `s0p1` |
| Pink + 0.3 White excitation | Done — muted `n2`/`n1` taps as `$exc=[=($pink+.3*$white)*.7*(.4+.6*(.5+.5*n(.15,2)))]` |
| Compatible live migration of full DSP state | Partial — living identity is part of hotUpdate compatibility; FreeVerb room/damp and circuit `d`/`g` already migrate; full delay/filter/limiter history migration still open |
| Adaptive Y on the matched graph | Still open; do not claim on Y alone |
| Unitary Library instrument | Done — `library/hybrid-systems/08-SubFilterSwitch.syn` (Loop on, seed 3181); maps SynthDef defaults onto the matched graph; gaps listed in the score header |

## Proposed executable sequence and acceptance gates

1. **Freeze SC reference.** Use installed SC in a finite NRT render with recorded
   sample rate/block size, initialization, seed and controls. Export p/q/crossing/
   blend traces plus switched/sub/feedback/wet stems. Keep the original full-noise
   reference and a separately labelled controlled-input comparison.
2. **Persistent control/source instance.** Shared stimulus and excitation; exact
   fixed-threshold/both-crossing/Trig1/Decay2 semantics; seeded LFNoise1/LFNoise2;
   calibrated lag. Test controls before the whole sound. Extend existing core;
   avoid a standalone SubFilterSwitch-only architecture or changing Y555 defaults.
   **Partial:** living signals + primitives + settle + shared `bp($src,…)` excitation.
3. **Matched audio graph.** Shared-source BPFs, sub, cubic delay and explicit
   block-late feedback, parallel clipping/fold, FreeVerb2-compatible reverb and
   output dynamics. Check stage impulse/step responses and complete stems.
   **Partial:** FreeVerb + feed-forward `d`/`g` with in-loop tanh(±4) + `bp` +
   `cleanclip` + Pink+.3 White `$exc` + stereo `fold(1.6*delay($gl,.011))`.
   cleanclip still precedes delayMix sum vs SC order. SC-identical BPF/Pink
   algorithms and master Limiter path still open.
4. **Stateful updates.** Edit rates, gains, cutoffs, lag and feedback while running;
   verify that phase, RNG position, delay/reverb tails and controller history
   survive compatible edits. Keep current Y& ticket/source invariants in force.
   **Partial:** controls (`$name=[=number]`) take SC `.set` (console, hot edit,
   Loop edit) with state kept; other living expression changes force a queued rebuild; FreeVerb and
   circuit coefficient hot edits retain living taps within the Play window.
5. **Adaptive variant.** Only after the fixed reference is validated, enable
   contextual memory/plasticity on the same audio graph and compare histories.

"Faithful" should mean a matched documented graph and measured behavior. Sample-
identical output additionally requires identical noise streams, UGen algorithms,
initial states, rates and arithmetic. Independent random runs cannot be validated
by a PCM null test. With shared recorded inputs, measure waveform/latency errors;
with native stochastic inputs, also compare spectra, modulation statistics and
transition distributions. No equivalence or compression percentage is claimed.

## 2026-12-16 (late) — the duck burst, limiter and sub routing

Comparing the author's SC recording (`SC_261216_024356.wav`, defaults then the six
`.set` variations) with the syNo export showed the earlier port implemented what the
code *says*, not what SC *does*. `Decay2.ar(K2A.ar(Trig1.kr(x,.08)),.01,.25)` is two
unnormalised integrators: the held 80 ms gate accumulates to ≈1.5e3, so
`subDuck = 1-.45*Decay2` swings to ≈ −650 after every crossing. The frozen NRT stems
already showed it (`sub` peak 197, `wetL` peak 110). `Limiter(.95,.01)` flattens the
burst and pumps the noise underneath; the 1.6× fold of dryR (which contains the sub)
decorrelates the low end.

| Change | syNo |
|---|---|
| SC Decay2 | `decay2sc(x,a,d)` in the signal kernel (`decay2` unchanged for existing scores) |
| Gliding sub inside formulas | `osc(hz)` phase accumulator; `$sub=[=lp(osc(settle(48*(1+.5B),.15)),80+60B)*…*$duck]` |
| Sub routing | `$sub` summed into dryL and inside `fold(1.6*($sub+delay($gl,.011)))` |
| Limiter(.95,.01) | bus `l.95`: SC algorithm (per channel, two `dur` lookahead buffers, linear gain ramp; latency .02 s) |

Offline renders, 48 kHz, seed 3181, same harness as the earlier export
(`tools/hybrid-systems/render-subfilter.mjs`; the old render reproduces the Desktop export's
statistics exactly). SC column is the live recording, which includes the variations, so
it is a direction check, not a null test:

| Measure | SC recording | syNo before | syNo now |
|---|---|---|---|
| Energy 20–60 Hz | 92 % | 52 % | 88 % |
| L/R correlation | −0.12 | +0.35 | −0.28 |
| Side/mid 20–60 Hz | +1.2 dB | −21.9 dB | +2.3 dB |
| Sub fraction, median 0.1 s | .46 | .00 | .53 |
| 2–7 kHz median | −44 dB | −51 dB | −43 dB |
| 0.5–1 kHz median | −39 dB | −56 dB | −48 dB |
| RMS | −8.7 dBFS | −41 dBFS | −16 dBFS |

Remaining gaps: the delay return is a separate voice (SC: inside cleanclip and the R fold),
which likely explains the weaker 0.5–1 kHz band; delay/fb are not lagged by regimeB; f7000
filters dry and wet; no LeakDC; syNo's master compressor and the render's .6 master gain
follow the limiter. Next check: an SC NRT render of the full mix at defaults, to compare
like for like instead of against a recording with variations.

### NRT 1:1 at SynthDef defaults

`tools/hybrid-systems/subfilter-mix.scd` renders the full stereo `Out` (defaults, amp .85,
seed 3181, 48 kHz, block 64, 48 s) with scsynth NRT; syNo renders the Library score
through `render-subfilter.mjs`; first 48 s compared. Noise/LFNoise streams are independent,
so this compares distributions, not samples.

Two gain-staging findings while matching: syNo voices **and** feedback circuits output
.16 at v9 (`volumeScale` in engine.ts, `.16/9` in feedback.ts). The delay circuit at its
default v2 was ≈ −68 dB below the dry mix, i.e. effectively absent in every earlier
render. The score now runs the whole mix at .16 × SC units with `l.152` (= .95 × .16),
feeds the delay ×6.25 so its tanh sees SC level, and sets the return `v5.4` (delayMix ≈ .6).

| Measure | SC NRT | syNo |
|---|---|---|
| Centroid | 640 Hz | 648 Hz |
| L/R correlation | −0.12 | −0.10 |
| Side/mid | +1.1 dB | +0.9 dB |
| Crest | 11.9 dB | 11.5 dB |
| 50 ms RMS range p10–p90 | 11.2 dB | 9.4 dB |
| Switching (centroid modulation) | 0.353 Hz | 0.354 Hz |
| Energy 20–60 / 60–120 Hz | 67 / 19 % | 66 / 15 % |
| Energy 2–4 / 4–7 kHz | 6.1 / 3.8 % | 8.5 / 4.8 % |
| Energy 7–12 / 12–20 kHz | 1.4 / 0.4 % | 0.6 / 0.0 % |
| Low-end peaks (2 s Welch) | 43, 59 Hz | 43, 59 Hz |
| RMS | −10.3 dBFS | −26.3 dBFS (house .16 scale × render .6) |

Remaining: absolute level (house convention), missing air above 7 kHz (f7000 also filters
the dry), slightly more 0.6–2 kHz (delay return outside cleanclip/fold), no LeakDC,
delay/fb not lagged by regimeB.

**Wet-only LPF.** The score now splits dry and wet like SC: a dry bus `v5.85` (1−.35) and a
wet bus `r9,0.85,0.30,0.7f7000v3.15` (FreeVerb mix 1, return .7, LPF on the wet only, ×.35),
both re-reading the same living signals, summed into `l.152v7.7`. Air returns:
7–12 kHz 0.6 → 1.1 % (SC 1.4), 12–20 kHz 0.0 → 0.3 % (SC 0.4), 4–7 kHz 3.6 % (SC 3.8),
20–60 Hz 67.4 % (SC 67.2), centroid 646 Hz (SC 640). Cost: voices/circuit run twice.
