# Integration review, 16 December 2026

Reviewed the current working tree after the shared-signal, FreeVerb, feed-forward
feedback, SC-style decay/oscillator/limiter and unitary SubFilterSwitch work. The
initial audit remains a historical baseline. The current implementation already
contains those stages. The review preserves the other local work, including
instrument variants, Ligeti studies and documentation moves.

## Corrections

- **Audible loop cut.** The scheduler prepares the next window 120 ms ahead.
  `ensureLivingSignals` disconnected the previous shared instances immediately,
  although their readers were still audible. A real-browser DC probe found
  31–32 silent render blocks inside each tested half-second loop. Superseded
  nodes now retire against the audio clock after their window or rebuild fade.
  Stop and offline cleanup dispose both active and retired instances. The same
  probe found zero silent blocks in three subsequent loops, with constant RMS
  0.006285393610596657. See the before/after JSON artifacts and
  `tools/hybrid-systems/verify-living-lifecycle.mjs`.
- **Function/variant ambiguity.** `takeInstrumentVariant` intercepted existing
  oscillator functions such as `tone=s*v*`, discarded their frequency parameter,
  and sometimes consumed the following statement as modifiers. Named oscillator
  recipes retain the established argument grammar. Self-overrides and sample
  instrument variants remain supported. Editor classification follows the same
  distinction. Existing function, onset, mixer, filter-Q and comb tests recovered.
- **Zero delay.** `delay(x,0)` read the circular buffer before writing and returned
  one buffer's old audio. It now returns the current input, while continuing to
  record history for later nonzero delay values.
- **Limiter tail.** The final bus-tail recomputation omitted the limiter latency
  and could stop before its last 20 ms reached the output. The compiler now includes that
  latency in ordered and nested bus tails. A production-worklet probe preserves
  a last-sample impulse at frame 4799, delivering it at frame 5759 at 48 kHz with
  unchanged amplitude 0.5. See `verify-limiter-tail.mjs` and its JSON artifact.
- **Validation.** Removed a reference to a nonexistent AST property, made the
  WaveShaper curve's ArrayBuffer type precise, fixed strict test imports/types,
  and included the existing Ligeti folder in its catalogue expectation. Invalid
  `pcH` is rejected as a malformed pitch-class clef instead of becoming a sample
  name. The first review run had seven type errors and 15 failing tests.

## Reverb decisions and measurements

`r1`–`r9` and `rMix,seconds` keep their existing seeded-convolution semantics.
`rMix,room,damp[,return]` selects FreeVerb. The third value disambiguates normalized
FreeVerb room size from an impulse duration, including existing fractional values
such as `r8,0.4`. This compatibility decision was made during implementation.
FreeVerb mix is linear, with 0 dry and 9 fully wet. Room, damping and return are
0–1; return defaults to 1 and affects wet audio alone. Thus
`r3.15,0.85,0.30,0.7` gives 0.65 dry + 0.245 wet for room A of the supplied SC patch.
The descriptor exposes all three resolved fields. An explicit room changes the
algorithm, while a mix-only suffix inherits the room.

The independently implemented Freeverb banks use the published Jezar topology,
with fixed sample counts and feedback history calibrated against SC 3.14.1. The
actual AudioWorklet was compared with an SC NRT impulse at 48 kHz, block 64,
for room A, room B and an A→B parameter edit at 0.5 seconds during the same tail.
Across all six wet output channels the maximum absolute PCM error was
4.6566128730773926e-9 over three seconds. This is a stage-specific result for the
recorded settings and rate. The unitary score's complete output has independent
noise, other filter/feedback algorithms and syNo master processing.

The FreeVerb wet response to a left-only excitation already reaches both output
banks. The score header's claim that the shared wet excitation contradicted SC
was removed. SC's dry path still retains separate left/right channels.
[SC FreeVerb2](https://doc.sccode.org/Classes/FreeVerb2.html) documents its normalized
controls. The [published Freeverb topology](https://www.dsprelated.com/freebooks/pasp/Freeverb.html)
describes its comb/allpass banks and shared excitation.

The early NRT probe crashed in SC cleanup when a Synth remained allocated at
termination. The probe now explicitly frees it before the final timestamp.
The resulting complete WAV is validated and compared only after successful
process completion. This harness change does not alter the rendered test interval.

## Remaining limits

The unitary Library score is executable, with a complete 48-second production
render checked for browser errors. It remains an approximation of the SC graph.
The delay return is outside cleanclip and the right fold, delay/feedback do not
follow the regime-dependent SC lags, and the current score fixes the FreeVerb room
at A. Pink noise and BPF/LPF algorithms differ. Native feedback uses the browser's
128-sample render quantum, while the SC reference uses block 64. No LeakDC stage
or complete persistent state migration across changed definitions is established.
The retired-node fix preserves the current window until it finishes. Living
signals still create new instances at loop boundaries.

The existing Y& integration probe was rerun using recorded model replies through
the real append/admission/transport path. It checks active regime, stale replies,
Stop/Pause and boundary rejection. It does not measure real-model proposal quality.

## Verification result

All 1,251 tests pass. `npm run check` reports zero errors and six UI warnings
(Editor, DomeExport and App). The anonymous production build and asset scan pass.
The full patch renders 2,657,503 stereo frames at 48 kHz including its tail,
without browser exceptions. Recorded-fixture Y& admission checks pass again.
The [review validation record](results/2026-12-16-integration-review.json) contains
source/artifact digests and audio statistics. Earlier evidence remains dated;
the review's agent fixture is saved separately as `2026-12-16-agent-review.json`.
The original agent record was restored from its preserved verification log and
its original recorded source digests after the fixed-path harness overwrote it.

Reproduce the focused checks from the project root with
`node tools/hybrid-systems/verify-living-lifecycle.mjs`,
`node tools/hybrid-systems/verify-limiter-tail.mjs` and
`node tools/hybrid-systems/verify-freeverb.mjs`. The latter needs the installed
SC application or SCLANG/SCSYNTH overrides. The unitary patch is rendered with
`node tools/hybrid-systems/render-subfilter.mjs library/hybrid-systems/08-SubFilterSwitch.syn /tmp/subfilter-review.wav`.
No commit, push or deployment was performed by this review.
