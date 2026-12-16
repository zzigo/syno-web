# Living threshold

`$name=[=…]` creates one audio-rate instance for the transport window. Readers of
`$name` share that stream. A recipe `name=[=…]` still expands per reader.

New sample-rate companions of `edge` / `lag` / `decay`:

| Function | Role |
|---|---|
| `step(x)` | Heaviside |
| `cross(x)` / `cross(x,k)` | Both-direction threshold crossings |
| `pulse(trig,t)` | Hold high for `t` seconds after a trigger |
| `decay2(trig,a,r)` | Attack/release difference |
| `settle(x,t)` | Lag calibrated to −60 dB in time `t` |
| `fold` / `tanh` / `n(rate,order)` | Fold, soft clip, seeded interpolated noise |

Executable study: Library → Timbre → Signals & arithmetic → 12 · Living threshold.
The Hybrid systems continuous study binds the same living drive to feed-forward
`{…}d.12g.55` and FreeVerb rooms.