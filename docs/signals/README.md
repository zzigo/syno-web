# Signals and arithmetic: a progressive guide

Open **Library → Timbre → Signals & arithmetic**, choose lesson 01, and press Play.
Each lesson selects the signal plot in the existing FOLD view and changes one part of a small sounding model.
All eleven lessons also appear under **Help → Signals & arithmetic**. Their
Help examples are generated from the same `.syn` files, so edits stay in sync.

| Step | Lesson | Main question |
| --- | --- | --- |
| 01 | Time and plot | What is a signal, and how do I observe it? |
| 02 | Arithmetic and scaling | How do I shift, scale and invert its range? |
| 03 | Products and powers | How do two processes multiply? How does a power change a curve? |
| 04 | Math and limits | How do I rectify and bound a signal? |
| 05 | Lag | How does a signal remember its recent past? |
| 06 | Filters | How do I separate slow and fast components? |
| 07 | Amplitude follower | How do I read loudness instead of waveform polarity? |
| 08 | Edges and decay | How does a continuous process cause an excitation? |
| 09 | Sample and hold | How can an event capture an arbitrary signal? |
| 10 | Waiting time | How does a release depend on its preceding interval? |
| 11 | Coupled pressure | How can one process coordinate several consequences? |

Read the supporting pages in order:

1. [Arithmetic and the two expression contexts](01-Arithmetic.md)
2. [Conditioning and amplitude](02-Conditioning.md)
3. [Triggers and local memory](03-Triggers-and-memory.md)
4. [Observing actual DSP with !vplot](04-Plot.md)

The executable source lives in `library/signals/`. The earlier comparison
studies remain in Simulation; they are compositions rather than this tutorial.
For the complete implementation contract, see
[Audio formulas and local trigger memory](../audio-signal-functions.md).

Short and long forms remain interchangeable: `f` / `lp`, `fh` / `hp`,
`e` / `decay`, and `|x|` / `abs(x)`. Lessons 04, 06 and 08 plot both forms.
The [automatic command index](../command-index.md) lists both spellings and
keeps their formula context separate from score commands.
