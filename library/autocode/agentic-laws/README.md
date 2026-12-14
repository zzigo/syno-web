# The 3 and 8 laws of agentic syNo

A small library of law studies for `&k` writing. Each `.syn` file is a playable
seed plus an agentic invitation. The static score demonstrates the law; the
`&k` scope asks the agent for the same law at a chosen weight.

The eight musical laws (abstracted, not style rules) are probed by
`tools/laws/analyze.ts`; the three host laws (music first, human formulas,
protect growth) are implemented by the repair policy. See
`docs/agents/musical-laws.md` for the critique and the algorithms.

- `01` law 1.1: variation and repetition
- `02` law 2: deviation and return
- `03` law 3: saturation and reset
- `04` law 4: Shannon information with context
- `05` law 5: order → entropy → new order
- `06` law 6: strategic silence
- `07` law 7: articulation and ornament
- `08` law 8: mass/tutti
- `09` host law 1: keep making music (the one-second vertical seed)
- `10` host law 2: compose with the human formulas (a delegated slot)
- `11` host law 3: protect the music's growth (a scoped group)

Run `npx tsx tools/laws/analyze.ts library/autocode/agentic-laws/01-*.syn` to see
the probe, or `npx tsx tools/laws/check.ts` for the minimal unit matrix.
