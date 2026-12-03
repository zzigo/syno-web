# `~` · phase modulation and `i` · index

```
z<base>[rates]~<source>i<index>
```

`~` selects where the carrier's **phase modulation** comes from; `i` is its
index (0–20, rampable). Omitted `~` means no phase modulation.

| form | source |
|---|---|
| `~` | the loop itself (the tweet's `a`) |
| `~m` | the memory value |
| `~n` | seeded noise |

## The sources

```
z[4]~i1'6                     loop phase modulation, index 1 (the tweet)
z[4]~i4'6                     deeper: a harsher, more metallic tone
z[4]~i0'6                     index 0: no modulation, a plain carrier
z[4]~mi2'6                    the memory modulates the phase instead of the loop
z[4]~ni2'6                    seeded noise modulates the phase
z[4]~n'6                      noise with the default index
z[4]~i0>6'8                   the index sweeps from 0 to 6 over eight seconds
z[4]~i0>12>0'12               up and back down
```

No pulses at all: a quiet carrier phase-modulated by noise or memory, which is
the cleanest way to hear the phase part alone:

```
z330[]~ni2'4                  noise → 330 Hz carrier
z330[]~mi2'4                  memory → 330 Hz carrier (the memory is empty here)
z330[]~i1'4                   the loop → 330 Hz carrier
```

## Combined with the rest of the sentence

```
z220[4]j50y.4~i1'8            climbing carrier, self phase modulation
z220[4]j50y.4~mi3'8           memory phase modulation, larger index
z220[4 4.005]j-30y~1000~ni2'10  falling, loop-following memory, noise phase
z[4]~i1x6'6                   the loop is distorted inside (x also on the output)
z[4]~i1i0>6'8                 the last index wins: 0→6 (write one i per stage)
```

The tweet's chain, written with the commands:

```
z[4 4.005]j50y~1000~i1'10     pulses, memory, jump, self PM, index 1
```
