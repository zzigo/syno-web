# Phase modulation and table modulators

## `::` — explicit phase

`:` is FM; for a sine modulator it is already the phase-equivalent path
(deviation = index × modulator Hz, phase deviation = index). `::` makes the
intent explicit:

```
s220::s110i1        # phase index 1, the sapf 220 (110 0 sinosc) sinosc patch
s220::[s110i2 t165i1]
```

The parser records `phaseModulation` on the event. The engine uses
`phase-osc.worklet.js`: its input is a phase signal in radians, so `i` is the
phase deviation, not a frequency deviation. Sine/triangle/saw/square carriers,
cascades and parallel modulators are true PM. If AudioWorklet is unavailable,
the engine falls back to the phase-equivalent FM path.

## `[T …]` — the table domain

A table modulator follows `:` (FM) or `::` (PM):

```
s220:[T[1 .5 .25](110)*200]       # table at 110 Hz, scaled to ±200 Hz
s220::[T[1 .5 .25](110)*6.3]      # the same table as phase, ±6.3 rad
```

- `T[harmonics]` is a one-cycle table; `[1 .5 .25]` means harmonics 1, 2 and 3.
- `(110)` is the table's fundamental.
- `*` / `/` scale the table signal; `+` / `-` offset its frequency; `%30` is a
  local ratio ×1.30.
- `o30` is a **frequency shifter**: every partial moves by +30 Hz through a
  Hilbert/SSB worklet, so 110, 220, 330 becomes 140, 250, 360. `o-12` shifts
  down.
- `i` stays outside: it is the FM/PM index.

`s[100+s1]` and `s[t 100+s1]` are not this grammar: the first is a sequence or
sample list, the second is a triangle plus a sequence. Use `::[T …]`.

## Table carrier · IOS-like

At the start of a statement, `T[harmonics](f0)` is a carrier rather than a
modulator. It reads the table as its waveform and keeps `f0` fixed while the
harmonic weights move:

```
T[1 .5 .25](110)'4v0.5
T[1>.2 0>.5](110>20)'6p-0.3
```

Normal suffixes (`v p r f d e`) apply. A carrier also takes an onset prefix:

```
0.18T[1](220)'4v0>9>0
```

That is the spectral-grating approximation: each harmonic is its own table
carrier entering after the previous one. It is not a per-harmonic delay inside
one table, but it lets the partials appear in time order. The Risset byscores
live in `library/pieces/1969-Jean-Claude-Risset-Mutations/`; 06 is the forward
and reverse harmonic delay.

## Sweeps

Frequency, shifter and scale accept one-shot interpolation over the event gate:

```
s220:[T[1 .5 .25](110>20)o30>60*200>0]
```

- `>` linear, from the written value to the end.
- `<` reverses the written endpoints.
- `^` exponential; endpoints must be positive.
- `o30>30` is a no-op; write `o30>60` for movement.

## LFOs

`T(100+t1)` adds a 1 Hz triangle of amplitude 1 to the table frequency.
`t1*10` is amplitude 10; `t2` is 2 Hz. The same signal language works on the
shifter and scale, but parenthesise it there:

```
T(100+t2)o(30+t1*2)*(200+t1)
```

Without parentheses a trailing `+` belongs to the table frequency, not to the
shifter or the scale. `s/t/a/q` work; noise LFOs are rejected. Range and LFO
cannot share one operand yet.

## Harmonic morphing

Harmonic amplitudes can interpolate across the gate:

```
s220:[T[1>.2 .5>.7 .25>.1](110)*200]
```

The engine builds the start and end `PeriodicWave`s and crossfades them over the
event. The morph is linear; `>` and `<` are accepted, while `^` is rejected for
harmonics. Static harmonics keep their values; only amplitudes written as ranges
move.

## FOLD scope

When the compiled score contains a table modulator, FOLD shows a small TABLE
scope inset: harmonic start/end bars with the current value, frequency, shifter
and scale curves, and a playhead. It is a reading aid for the local domain, not
a second audio engine; it uses the compiled `tableModulator` data.

## After Risset · JCR513

`library/table/09-Risset-JCR513.syn` is an *after* study of JCR513,
“Endless glissandi with 3 IOs”, from Risset's catalogue as compiled in
[zzigo/m5live](https://github.com/zzigo/m5live)
(`server/musicV/scores/cat513.txt`). Lazzarini restored `IOS` as an
interpolating oscillator: a table-lookup carrier. syNo has no IOS carrier; `T`
is a table modulator, so the study keeps the ten-component glissando cluster and
renders it as phase modulation with table modulators. The phase offsets are
approximated by detuning and table-frequency/shifter offsets; the third IOS
cross-modulation becomes the high PM layer. It is an affectionate port, not a
reconstruction. Its ten entries are staggered in time because syNo has no
per-event phase; the original starts all ten at t = 0 with phase offsets. The
stagger also keeps the phase-coherent sum and the shifter worklets within the
browser's real-time budget.

The original instrument and notes are in the m5live repository; the syNo file
documents the mapping in its comments.

## Worklets

- `phase-osc.worklet.js`: oscillator with a phase input, for true `::`.
- `freq-shift.worklet.js`: 255-tap Hilbert transform + complex modulation for
  `o`.
- The table source itself is a `PeriodicWave` oscillator; harmonic morphing
  crossfades two of them.

## In SuperCollider / sapf

Both expose the signal graph, so a wavetable and a frequency shifter can be
patched into frequency or phase. SC: `Osc.ar(table, 110)`,
`FreqShift.ar(mod, 30)`, then `SinOsc.ar(220 + shifted * 200)` (FM) or
`SinOsc.ar(220, shifted * 2pi)` (PM). sapf's `(freq phase --> out) sinosc`
accepts the same kind of patching; the exact unit names depend on its catalogue.

syNo writes the graph as data and compiles it to those worklets.
