# Sturmian constellation (Rohrhuber, 2007) — a syNo reading

The source is the 2007 patch `sturmian constellation`: the morphism
`0 → 01`, `1 → 0`, axiom `00101`, eight channels at rewrite depths 4–11.
With `implied = true` the step is 0.27 s. That clock is a beat, so the
word is an L-system, not a demand-rate UGen.

`Sturmian-constellation.syn` keeps the morphism, the eight depths, the
resonator chord `f · 1.2f · 1.5f`, a ring that lengthens with the channel,
a band of noise on `f`, and a pan that moves when the previous voice
strikes. It plays one pass. The short words end; 190 Hz is the last voice.

Left in SuperCollider, on purpose:

| Patch | Why it stays there |
| --- | --- |
| `MouseX`, `scramble`, `TChoose` | The hand at play time. The score keeps the frequencies in written order. |
| `Crackle`, `Dust`, `AmpCompA` | UGen recipes. Air is a bandpassed noise; loudness is written per voice. |
| `ToggleFF` | A flip-flop between voices. The pan cascade uses `follow`, `edge`, `hold` and `lag`, which already exist. |
| `Dseq(..., inf)` on each channel | Each word would need its own clock. `(…)*` is not executable. One pass is the form. |
| `Limiter`, `Line.kr` | The instrument's master already fades and limits. |
| 1.5 × 13664 Hz | 20496 Hz is above the resonator ceiling. That voice has two modes. |

The half-speed second word (`dt/2`) is the same morphism on a faster beat.
It is not a second grammar.
