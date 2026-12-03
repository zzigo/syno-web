# `y` · the memory

```
z<base>[rates]y<T60>        fixed 60 dB time in seconds
z<base>[rates]y~<κ>         T60 follows the loop: T60 = κ · |loop|
```

The memory is a **leaky integrator** over the pulses: each pulse adds something,
the value decays with the given 60 dB time (`coef = exp(ln(0.001)/(T60·sr))`).
That is the tweet's `Decay` with a time of 1000 (`y~1000`). The remembered value
both feeds the jump (`j × memory`) and can phase-modulate the carrier (`~m`).

- Fixed form: `y0.001` … `y100000` seconds. Default `y1000`.
- Follow form: `y~κ`, κ 0–100000, T60 becomes κ times the loop length in seconds.
  That is what makes the tweet self-similar at any gate.
- `y` without pulses has nothing to integrate; it still exists as a value for
  `~m`.

## Fixed memory, from a click to a long swell

```
z[4]y0.001'6                  1 ms: each pulse is a click, nothing accumulates
z[4]y0.01'6                   10 ms
z[4]y0.05'6                   50 ms: a short kick
z[4]y0.2'6                    200 ms
z[4]y0.5'6                    half a second
z[4]y1'6                      one second
z[4]y2'6                      two seconds
z[4]y10'6                     ten seconds: the envelope keeps rising
z[4]y1000'6                   the tweet's 1000: the classic climbing carrier
z[4 4.005]y1000'10            two trains, long memory
```

The same memory with a jump makes the climb audible:

```
z[4]j50y1'8                   one-second memory, 50 Hz per pulse
z[4]j50y10'12                 ten-second memory: it rises for much longer
z[4]j-50y2'8                  falling
z[4]j50y0.05'6                a fast, short rise
```

## Interpolation

Both memory forms take a ramp over the gate:

```
z[4]y3.5>1'8                  T60 3.5 s → 1 s: the climb tightens
z[4]y1>10'8                   T60 1 s → 10 s: the climb opens up
z[4]y1000<10'8                reverse form
z[4]y.4^8'8                   exponential change
z[4]y~1000>50'8               loop-following: κ 1000 → 50
z[4]y~50>1000'8               the other way
z[4]j50y3.5>1'8               the user-facing case: jump plus tightening memory
```

The memory ramp is an AudioParam curve in the worklet, so it changes per block
(128 samples) and stays in step with the gate.

## Following the loop

```
z[4]y~1000'10                 tweet: T60 = 1000 · |loop|
z[4]y~50'8                    T60 = 50 · |loop|
z[4]y~1'8                     T60 = the loop length itself
z[4]y~0.5'8                   T60 = half the loop
z[4]j50y~1000'10              the same, with the jump written
z220[4 4.005]y~1000'10        start high, follow the loop
```

## Interaction with the gate

A fixed `y` is in seconds, so a short gate cuts the climb; a loop-following `y~`
scales with the gate and sounds the same shape at any length:

```
z[4]y1'2                      two seconds: the climb is cut short
z[4]y1'16                     sixteen seconds: the climb completes
z[4]y~1000'2                  loop-following: same shape, short
z[4]y~1000'16                 loop-following: same shape, long
```
