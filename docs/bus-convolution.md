# Bus convolution · `{…}c[ir]`

A plain output bus can be convolved with a sample used as impulse response:

```syno
@v = /samples
{ s220 s330 }c[@v glass]
```

`c` is a bus processor. The bus is passed through a `ConvolverNode` with the
named sample; the IR is preloaded with the score samples. `c` can appear before
or after `f`, `v`, `p`, `h`, `d` and `r`, in written order.

```syno
# Filter first, then convolve, then set the bus output gain.
{ s220 s330 }f2>8c[@v glass]v9@0>0@8
```

## Crossfades

Convolution is fully wet. To move between dry and convolved material, write two
parallel buses and crossfade their `v` paths:

```syno
{ s[220 277 330 392]'16v2e0f4 }v9@0>0@8
{ s[220 277 330 392]'16v2e0f4 }c[@v glass]v0@0>9@8
```

The same for two convolved layers, different filters, or a cloud:

```syno
{ M?24(s?[220:440]'o20p?)'16 }c[@v glass]v0@0>9@12
{ s[55 82.5 110]'16v2e0f4 }v9@0>0@12
```

## Limits

- One IR per bus; the IR is a sample, not another bus.
- There is no continuous IR morph and no IR interpolation.
- A feedback circuit (`{…}g…`) keeps its own filter/delay topology; put bus
  convolution on a plain `{…}` bus.
- The IR is preloaded and cached; a missed network/sample load falls back to
  pass-through. Live score edits queue at the next phrase, as other bus edits.
- Convolution tails are approximated as 2 s for bus duration/tail accounting;
  the actual ConvolverNode tail follows the impulse response.

Library → Timbre → Effects → Convolution contains five executable studies.
