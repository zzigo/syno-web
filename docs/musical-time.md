# Musical time: figure shifts and silent gaps

Onsets used to be seconds only. Written figures now work as time too.

```
s100
n4s100        # a quarter note later: 1 s at 60 BPM, .625 s at 96 BPM
n8s100        # an eighth later
n4(s100)2     # shift a whole group
n1)10~        # a silent gap of ten whole notes (n1 = whole note); ~ closes it
n4)2          # a silent gap of two quarters
```

Rules:

- `n` is a note figure (n1 whole, n2 half, n4 quarter, n8 eighth…), `b` is
  a beat figure; both resolve with the written tempo `!b`.
- A figure immediately followed by an action (`n4s100`) is a **shift**.
- A figure followed by `)N` is a **gap**: N copies of that figure of silence,
  an optional trailing `~` is accepted.
- A noise atom alone (`n1'0.2`) is still a noise atom: the figure rule only
  applies when a sound follows the figure directly.

Deterministic, like every written time. No new operator: this is the existing
temporal header with figures instead of seconds.
