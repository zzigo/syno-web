# Convolution — the mirror of the colon

syNo reads `:` by the type of its right-hand operand:

| left   | right            | meaning                              |
|--------|------------------|--------------------------------------|
| tonal  | tonal (`s100`)   | FM — the modulator drives frequency  |
| sample | tonal (`s82.5`)  | vocoder — the break voices a carrier |
| any    | sample (`[…]`)   | convolution — convolve with that sample as impulse response |

So `s440'2:[yaxu/clean-breaks amen]` convolves a 440 Hz tone with the amen
break: the tone is stamped with the break's spectrum (cross-synthesis). The
left side can be tonal, a sample, FM, or a live input; the right side is always
a bracketed sample acting as the impulse response.

```
s440'2:[yaxu/clean-breaks amen]        tone × break
s[yaxu/clean-breaks think]:[sw/pad x]  break × pad (long, reverb-like)
s110:s277i5'3:[yaxu/clean-breaks sport] FM timbre, then convolved
```

The IR is written like any sample: `[repo name]`, `[repo name:index]`,
`[@aliasRepo name]`, or `[github:owner/repo name]`. It streams from the repo's
`strudel.json` on first play. The convolver is normalized, so levels stay
sane regardless of IR energy.

Convolution composes with FM and the cascade: the FM/vocoder colon shapes the
source, then `:[ir]` convolves the result. One impulse response per sound.

## Not yet

A live input as the IR (`:[i1]`) is future work — the impulse response must be
a static buffer for now. Partitioned/low-latency convolution and an explicit
IR trim length are also future work; long IRs simply play their full tail.

See library/effects/convolution/00-Colon-mirror.syn.
