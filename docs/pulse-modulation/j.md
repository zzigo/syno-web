# `j` · the jump

```
z<base>[rates]j<Hz>
```

Each pulse leaks into the memory; the **jump** adds `j × memory` to the carrier
frequency. It is the `*50` of the tweet, made a command.

- Signed: −8000 … 8000 Hz. Negative jumps fall.
- Default: 50 when pulses are written, 0 when there are none.
- The result is per pulse: the carrier climbs by `j × memory`, so a longer memory
  or a denser pulse train makes it climb faster.

## Positive jumps

```
z[4]'6                        default j = 50
z[4]j50'6                     explicit: the tweet's 50
z[4]j100'6                    twice as fast a climb
z[4]j10'6                     a gentle rise
z[4]j1'6                      a slow drift of just one Hz per pulse
z[4]j0.5'6                    half a hertz per pulse
z220[4]j50'6                  start at 220 and keep climbing
z[4 4.005]j50'6               two trains: left and right climb at slightly different rates
```

## Negative jumps, and j = 0

```
z[4]j-50'6                    falls by the same amount
z[4]j-200'6                   a fast fall
z[4]j-8000'6                  at the negative limit
z[4]j0'6                      no jump: the carrier stays put
z[]j0'6                       no pulses, no jump: a plain carrier
```

## j without pulses

With no pulses there is nothing to leak, so the default jump is 0; an explicit
jump still works against a memory fed by nothing (it stays at the initial value),
which is useful when the memory is written to by `~m`:

```
z[]~mi2'4                     no pulses: the memory modulates the phase instead
z[]j0~mi2'4                   the same, made explicit
z[]j50~mi2'4                  a jump with no pulses: constant offset
```

## Interpolation

`j` takes a ramp over the event gate, like any continuous control:

```
z[4]j50>10'6                 50 → 10 Hz per pulse across six seconds
z[4]j-50>50'6                from falling to rising through zero
z[4]j0>100'6                 starts with no jump, opens to 100
z[4]j100<0'6                 the reverse form: 100 → 0
z[4]j10^200'8                exponential rise
z[4 4.005]j50>10y1'6         ramp the jump with a one-second memory
z[4]j50>10~i2'6              the phase part unchanged while the jump falls
```

The ramp is written after `j` and covers the whole gate; `'` stays the last
suffix.

## Jump and memory together

The jump is multiplied by the memory, so `y` decides the shape:

```
z[4]j50y1000'10               the tweet: 1 s memory, many pulses, fast climb
z[4]j50y.4'6                  short memory: a shorter climb, then a plateau
z[4]j50y2'8                   longer memory: a longer climb
z[4]j-30y.4'6                 fall, short memory
z[4]j50y~1000'10              the tweet's T60 follows the loop instead of seconds
z[4]j50y~50'8                 follow the loop with a much shorter time
```
