# timed comb and exponential pitch sources

Open **Library → Timbre → Modulation → 13–16**. The same scores and teaching notes are available from **? → guide → timbre & effects**. In **commands**, search `dc` or `o` with the Audio context selected. Clicking `dc` or `o:` in the contextual command footer opens the relevant lesson; Ctrl+H does the same.

## 13 · timed comb

```syno
s440'0.03e0v3dc.2,1
```

The short burst makes successive returns easy to hear. Start with a 200 ms period and one-second T60. Change only the second argument to `3`, then to `-1`. The latter reverses feedback polarity, giving alternating return signs.

`dc<delay>,<decay>` is an undamped, noninterpolating comb return. Delay is 0.001–9 seconds; scalar decay is -60–60 seconds and defaults to one second. Zero decay silences the return. The delay rounds to the nearest sample, and each channel owns separate history. It does not include a dry path:

`D = round(delay × sampleRate)`

`g = sign(decay) × 0.001^(delay / abs(decay))`

`y[n] = g × (x[n-D] + y[n-D])`

For zero decay, `g = 0`. T60 declares a 60 dB amplitude decrease, rather than the total time until mathematical silence. The finite render tail allows `abs(decay) + delay` seconds after the input.

Compare ordinary `d.2`: it retains the earlier mixed echo with its existing feedback, dry and wet gains. `jc[...]` remains the damped, pitch-based comb bank. The stereo delay commas of explicit feedback circuits also keep their original meaning; `dc` applies to a voice or an ordered plain output bus. Use an outer plain bus to process a feedback circuit with `dc`.

## 14 · exponential pitch

```syno
s220o:s.2i12o:s2i3'5v2e0
```

The slow source spans one octave either side of 220 Hz. The faster source adds three semitones of motion. Their offsets sum in pitch space:

`frequency(t) = nominalFrequency(t) × 2^(sum(source(t) × depth(t)) / 12)`

Depth is in semitones and defaults to one. Up to eight independent `o:` sources can coexist. Negative depth reverses a source's contribution. Existing periodic, noise, input, named voice and audio-formula sources use the same colon grammar as other modulable parameters. A named voice tap still introduces its declared one-render-quantum delay.

The formula version of the two periodic sources is:

```syno
s220o:[=12*sin(tau*.2*$t)+3*sin(tau*2*$t)],1'5v2e0
```

These are sample-rate sources connected to the carrier's detune parameter, rather than sampled 100 Hz frequency-control curves. Existing `s220:s55i2` remains linear FM, and `s110o220` still sets frequency to 220 Hz. Combining linear FM and `o:` uses the native oscillator relationship: detune scales the frequency input, including its linear-FM deviation.

The route takes plain `s/t/a/q` carriers. Samples, lyrics, cloud grains and `v[]` are outside this implementation. Eligible `!sc` sequences keep one voice and fit source rate/depth paths to the entire phrase. Separate auditions and global loop executions still create new voices; section selection keeps the existing slicing and restart policy.

## 15 · bubble motion

Two 880 Hz carriers share a deterministic 0.4 Hz saw trajectory with 24-semitone depth. Faster saw sources at 8 and 7.23 Hz contribute three semitones independently to left and right channels. A shared `dc.2,4` follows the stereo image.

Change the fast rates first; then compare comb period and decay independently. The twelve-second input is followed by a written 4.2-second wait, so the complete intended return fits inside a fixed-duration dome export. The sound retains native syNo oscillator antialiasing, level and phase conventions; it is not a bit-identical SAPF rendering.

## 16 · pulse, filter and comb

This extends lesson 12 with a shared `dc.27,2`. Both continuous pitch sequences last twelve seconds, separated by 0.5 Hz. PWM runs at 0.2 Hz, and the resonant low-pass traverses approximately 100–6000 Hz at 0.14 Hz with Q 10. A final 2.27-second wait keeps the return inside the written form.

For either complete example, audition the whole score with Loop off before editing individual sections. Keep the final wait when exporting a fixed-duration audiovisual master; a regular audio-only render may also include the engine's additional tail allowance.

## verification

`tests/timed-comb-pitch.test.ts` checks grammar, legacy compatibility, return coefficients and phrase slicing. `tests/signal-source-lessons.test.ts` checks Library registration, served files, Help and commands. `tools/simulation/verify-timed-comb-pitch.mjs` checks actual worklet impulse responses, exponential pitch, continuity, deterministic complete patches and channel isolation, including 5.1. Reports are written to `output/timed-comb-pitch/`.
