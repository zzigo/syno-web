# Conditioning and amplitude

| Function | Parameters and behavior |
| --- | --- |
| `lag(x,time)` | One-pole smoothing; time in seconds |
| `f(x,hz)` or `lp(x,hz)` | One-pole low-pass; literal Hz |
| `fh(x,hz)` or `hp(x,hz)` | Input minus the matching low-pass |
| `follow(x,attack,release)` | Rectified amplitude follower with separate times |

`lag` and `follow` times are e-folding constants. A step reaches about 63% of
its destination after one time constant; an exponential decay retains about
37%. They are not durations at which the movement finishes. Zero bypasses
smoothing. Cutoffs are limited below Nyquist.

```syno
roll=(M4(n1'0.12eX)'8v0e0)
amplitude=[=follow($roll,0.005,0.08)]
!vplot[$roll amplitude]
roll s220'8v0:[=amplitude],3e0
```

The named source must be called (`roll`) even when its output volume is zero.
Its raw tap is after the source envelope and before output volume/filtering or chopper processing. The cloud above supplies amplitude changes inside the source itself.
It arrives one render quantum late (128 samples). A filter on the audible
voice does not condition that tap; use `lp` or `hp` explicitly in the formula.

Naming a formula reuses a recipe. Each destination and each plot trace owns
its own filter/follower state. Readers starting together with identical input
perform the same operations; readers starting later have different histories.
This first layer is not a persistent shared processed-signal bus.

The short and long filter spellings produce the same DSP program. They are
formula aliases; `n1f300fh100` keeps the existing score filter syntax.
