# Triggers and local memory

| Function | Behavior |
| --- | --- |
| `edge(x,high,low)` | One-sample impulse at/above high; rearms at/below low |
| `e(trigger,time)` or `decay(trigger,time)` | Positive trigger edge resets a decaying envelope to 1 |
| `hold(x,trigger)` | Capture x on a positive trigger edge; initially zero |
| `since(trigger)` | Elapsed seconds since the latest edge; initially zero |
| `interval(trigger)` | Hold the completed waiting interval; zero until two edges |

Keep `low < high`. The interval between them is the hysteresis band: hovering
near a threshold does not repeatedly fire. A reader starts armed, so starting
above high produces an initial impulse. A positive plateau fires the trigger
receivers once; it must return to zero or below before another positive edge.

```syno
pulse=[=edge(sin(tau*0.8*$t),0.5,0)]
release=[=decay(pulse,0.08)]
!vplot[pulse release]
s220'8v0:[=release],3e0
```

Events here are sample-clock DSP impulses. They do not create notes in SCORE
or schedule new grains. To let a contact excite a resonant body, put `j[...]`
after a containing bus; on an individual voice the modal bank precedes its
output volume modulation.

State resets per reader/event/loop and selected-section entry. Seeking does
not reconstruct prior trigger/filter history. `since` reports the ongoing
wait; `interval` makes the completed wait available at the next release.
For example, `clip(5*interval(pulse),0.15,1)` turns that wait into a release
energy factor. This is an authored procedural relation, not a contact solver.

Inside formulas, `e(trigger,time)` is an exact alias of `decay`. The score
envelope syntax (`eX`, `e0153`, etc.) is unchanged. Both names stay executable
and documented; no extra state or processing node is introduced by an alias.
