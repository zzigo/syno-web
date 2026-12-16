# pulse width, resonance and phrase clocks

Start at **Library → Timbre → Modulation → 08 · Pulse width**. Lessons 08–12 build from a fixed pulse shape to two detuned continuous voices. The same editable scores appear in Help under Timbre & effects; commands retains its compact command / explanation / type / where format.

## width

On a plain `q` oscillator, `w` is the fraction of the cycle occupied by the positive pulse. The ordinary square oscillator remains unchanged when `w` is omitted. Explicit width uses a sample-rate pulse worklet with PolyBLEP edge correction and removal of the duty-dependent DC component. This reduces edge aliasing; it is not a claim of perfect band limitation under arbitrary modulation.

```syno
q110w.2'4e0
q110w.1>.9>.1'8e0
q110w.5:s.2i.49'10e0
q110w.5:[=sin(tau*.2*$t)],.49'10e0
```

The last two examples move between width 0.01 and 0.99. The written centre and path values must lie in 0–1; incoming modulation is clamped at that range. Exact 0 and 1 produce silence after DC removal. Width accepts paths, GEN/control expressions, numeric lists and open instrument parameters. A named call can override width: `pulse=q*w*'*` followed by `pulse110,.2,4`; `pulse110,.2,4w.3` overrides it at the call site.

`w` keeps its existing 0–9 wet/dry meaning on sampled or vocoded voices, including a `q` vocoder carrier. Native visual `v[]` is unchanged. Width on an FM carrier works; width on individual FM modulators and inside microsound cloud grains is outside this implementation. Unsupported grain width is rejected rather than silently ignored.

## filter resonance

```syno
q110w.35f1000,10'4e0
s220fh1000,2'4
{q110'4 q165'4}f1000,4
```

The optional cutoff comma now accepts ordinary resonance factor Q for `f`, `fh` and `fb`, on voices, buses, named-call suffixes and conditional filter transformations. Q must be greater than zero and at most 36. It is a scalar; this slice does not add Q trajectories or a separate resonance modulation target. Cutoff paths and colon modulation remain available.

Explicit Q is not reciprocal Q and is not written in decibels. The backend converts it to Web Audio's low/high-pass Q representation using `20*log10(Q)`; band-pass Q is already linear. With Q omitted, the previous backend settings remain unchanged, preserving existing scores. High resonance changes gain around the cutoff; the examples use a restrained input level and do not normalize different Q conditions to equal loudness.

## continuous sequences

```syno
!sc
q[48 54 64]w.5:s.2i.49f1000,4:s.14i500:4v2e0
```

This is one twelve-second voice with pitch steps at 0, 4 and 8 seconds. The oscillator, width LFO and filter LFO continue through the steps. Modulator rate/depth paths now span the complete merged phrase rather than the first cell. Formula `$t` and `$u` refer to that voice's elapsed time and normalized duration.

The existing continuous mode merges eligible sequences; it is not an independent infinite-loop operator. Chords, sampled sequences, explicit articulation, changing per-cell delay/reverb, and other per-cell structures can require separate voices. Existing control-expression cases that remain articulated retain that behavior. New sections, a fresh audition and global loop executions create new voices; this does not preserve oscillator or filter history between separate executions. Selected sections retain the existing control slicing policy.

Use lesson 11 to compare a retriggered and continuous version. Lesson 12 combines two pitch sequences separated by 0.5 Hz with 0.2 Hz PWM and a 0.14 Hz resonant cutoff sweep. The cutoff centre `4.3657040831` and modulation depth `3.0158461055` use syNo's exponential perceptual filter scale to cover approximately 100–6000 Hz. This is an original study of the synthesis relationships: it omits the reference patch's random initial phases and comb delay.

Continue with lessons **13–16** for the timed comb, exponential pitch sources and both complete stereo studies. See [timed comb and exponential pitch sources](signal-sources.md).

## verification

`tests/pwm.test.ts` checks grammar, bounds, overloads, filter units and continuous phrase durations. `node tools/simulation/verify-pwm.mjs` measures actual offline worklet samples, start/stop silence, DC mean, filter response and deterministic output. Its continuity comparison renders a constant-pitch sequence against a held voice with identical evolving modulation and checks their PCM equality. Reports are written to `output/pwm/verification.json`.
