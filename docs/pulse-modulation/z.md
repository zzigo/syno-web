# `z` · pulses and carrier

```
z<base>[r1 r2 … r8]
```

- `base`: carrier frequency, 0–20000 Hz. `z[]` (no base) starts at 0.
- `[r1 … r8]`: one to eight impulse trains, each 0.01–2000 Hz. One channel per
  train: two trains sit hard left/right, more are spread equal-power. `[]` = no
  pulses (plain carrier, useful with `~n`).
- The bracket form selects the **open** sentence; the positional form
  `z<rate1>,<rate2>,…` is the legacy tweet configuration (see [tweet.md](tweet.md)).

## Examples, from a single pulse to a wall

```
!b96
z[4]'6                        a 4 Hz pulse train, no carrier movement
z[4 4.005]'6                  the tweet's two trains: left 4 Hz, right 4.005 Hz
z[0.5]'6                      one pulse every two seconds
z[0.01]'6                     one pulse per 100 s: a slow envelope, not a rhythm
z[2000]'6                     at the ceiling: a tone-like buzz
z220[4]'6                     carrier 220 Hz, pulsed at 4 Hz
z55[1 2 3 4]'6                four trains in four channels
z[4 4.005 4.01 4.015]'6       four slightly detuned trains: beating
z[]'6                         no pulses: a silent carrier at 0 Hz
z330[]~ni2'2                  no pulses at all: noise phase-modulates a 330 Hz carrier
z[8 8.03 12]'4                8 Hz gallop with a 12 Hz accent
```

Base frequencies are not limited to the audible middle:

```
z55[4]'6                      a low carrier
z2000[4]'6                    a bright carrier
z20000[4]'6                   at the top of the range
z0[4]'6                       base 0: pulses only (the legacy default)
```

## What the bracket does to the rest of the sound

The usual suffixes still apply after the pulses:

```
z[4]v2'6                      volume
z[4]r6'6                      reverb
z[4]f4'6                      low-pass
z[4]p-.6'6                    pan
z[4]j50y.4~i1x6'6             everything at once
z[4 4.005]'10                 long gate: the memory keeps climbing past the gate
```

Rules: the rates are fixed (no `z4>8` sweep — write a second `z`), at most eight
trains, every train 0.01–2000 Hz. `z` is not notated in the score pod because it
is a rate, not a pitch.
