# SC tweet → worklet prototype

`{a=LocalIn.ar;LocalOut.ar(Mix.ar(x=SinOsc.ar((Decay.ar(Impulse.ar([4,4.005]),1e3*a.abs)*50), a).distort));x;}.play`

- `sc-tweet.worklet.js` — the original prototype copy. The production worklet now lives in
  `src/audio/sc-tweet.worklet.js` (registered by the engine for live and offline render).
- `tweet-probe.html` — live play, sliders, offline 6 s WAV render.
- `reference-sc.wav` — the original rendered by SuperCollider 3 (48 kHz, 16-bit,
  local A/B artifact only; not part of the library or the build).
- `prototype-worklet.wav` — the worklet's offline render of the same 6 s.
- `comparison.png` — spectrograms (SC left, worklet right).

Facts measured while porting: SuperCollider's `.distort` is `x / (1 + |x|)`;
`Decay` is a leaky integrator (`env = impulse + coef*env`) whose decayTime is
the 60 dB time, so the envelope ACCUMULATES the 4 Hz impulses and the sine
frequency climbs (50, 100, 150 … Hz); `SinOsc` phase is in radians; `LocalIn`
adds one control block (64 samples) of latency.

Nothing here is wired into the syNo engine, parser or Library.
