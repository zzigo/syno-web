# Live `.set` and an editor console — design study (2026-12-16)

**Status (same day): A and B implemented.** `engine.ts` (`isControl`,
`setControls`, masked `livingSame`, Loop-boundary glide), `core/console-commands.ts`,
`components/Console.svelte`. Tests: `tests/console-commands.test.ts` and
`audio-routing` "controls …". Checked in the browser: control node identity kept
across set, keep and Loop windows. Deviations from the plan: `Esc` stays the
global panic (capture-phase), so `⌃C` toggles focus (terminal ^C clears a typed line; ``⌃` `` is macOS dictation); in Manual update mode
`⌘↵` restarts as before, so score edits glide only in Loop or Write mode or via
`keep` and the console. C is still open.

Prompted by Micaela Trombini's feedback (SC thinks in continuous flows; syNo in
events and measured time) and her `glitch-systems` corpus: 25 scripts, 21
SynthDefs, and **202 `.set(...)` lines — the only live verb she uses**. Each
script is: define once, start one Synth, then perform by sending `.set`.

## 1. What syNo does today when a value changes during playback

| Edit while playing | Path | Result |
|---|---|---|
| Voice/circuit/bus number (`v`, `f`, `d`, `g`, `r…`) | `engine.hotUpdate` | Glides over `hotEditSeconds`, graph and state kept. Close to `.set`. |
| Any change inside a living signal `$x=[=…]` | `livingSame` false → `queuedScore` | Waits for the next boundary and rebuilds. **Not** `.set`. |
| MIDI CC / bend / aftertouch | `engine.midiSignal` → `ConstantSourceNode`, `setTargetAtTime` ≈10 ms | Exactly `.set` semantics, but only for MIDI input. |

Also: living signals are instantiated **per transport window**
(`ensureLivingSignals`, age 0 each cycle), so loop restarts reset their state.
This is the definition/instance gap noted in `sc-fidelity-audit.md`.

In SC, `.set` writes a control input of a running node; nothing is rebuilt, so
phase, RNG, delay lines, reverb and limiter history all survive. The cheapest
faithful equivalent already exists in syNo: the MIDI `ConstantSourceNode`.

## 2. Proposal A — controls: settable constants (no new syntax)

A living signal whose expression is a pure number is a **control**:

```
$switchRate=[=.35]
$fbAmt=[=.55]
$parameter=[=settle(.5+.5*n($switchRate,1),.05)]   // readers unchanged
```

- Engine: a constant living becomes one `ConstantSourceNode` per context
  (same pattern as `midiSignal`), created once and kept across windows, not a
  `syno-signal` worklet.
- `hotUpdate`: compare `livingSignals` with control values masked. If only
  control values differ, do `offset.setTargetAtTime(v, now, lag)` and stay on the
  hot path. Topology stays identical, so no rebuild.
- The SC default-argument block maps 1:1 onto a block of `$name=[=value]`
  lines at the top of the score (as `08-SubFilterSwitch.syn` already does with
  `$scUnit`).
- Out of scope here: persisting non-constant living state across loop windows
  (proposal C).

Acceptance: editing `$switchRate=[=.35]`→`.12` during Play changes the
crossing rate with no click, and a probe on the delay/reverb tail shows no
reset. The existing `living-signals` tests stay green.

## 3. Proposal B — console inside the editor (no new pod)

A one-line prompt docked at the bottom of the existing CodeMirror view (a CM6
`showPanel`, Emacs-minibuffer style); the score stays visible above and flashes
the numbers that change. A toggle can grow it into a full-height transcript
view: the same command engine with a different layout.

- `>` prompt, single line, `Enter` runs, `↑/↓` history (localStorage,
  per document), `Esc` returns focus to the score, `Ctrl-R` later.
- Post lines above the prompt, like the sclang post window:
  `switchRate .35 → .12 (lag .15)`, or the parser diagnostic.
- Commands (first set, deliberately tiny):
  - `set switchRate .12 fbAmt .75` — ephemeral, like SC (does not touch the score)
  - `set switchRate .12 lag 4` — explicit glide time
  - `keep` — write current control values back into the `$name=[=…]` lines
  - `?` / `? switchRate` — current values
  - `play`, `stop`, `loop`, `seed N` — the existing actions
  - SC literal accepted verbatim: `~x.set(\switchRate, 0.12, \fbAmt, 0.75);`
    (one regex: `\\(\w+),\s*(-?[\d.]+)`), so Mica's 202 preset lines can be pasted.
- Values that fail validation (out of range, unknown name) print an error and
  change nothing.

Why not a separate TUI pod: everything needed (keymap, panel, history,
`engine` access through `state.svelte.ts`) is already inside `Editor.svelte`.
A pod would duplicate focus handling and the score view, which is what makes
syNo different from a bare terminal.

## 4. Proposal C — persistent instance (later)

Living signals that survive loop windows: one instance owns phase, RNG, filter,
delay, reverb and limiter state, with readers sharing it (audit §"Continuous-process
update requirement"). Only needed for indefinitely running processes; A and B
do not depend on it.

## 5. Order

1. A (engine controls + masked compare + test).
2. B minimal: panel, `set`/`?`/history, SC literal.
3. `keep`, transcript view, lag syntax.
4. C when a piece needs state across loop boundaries.
