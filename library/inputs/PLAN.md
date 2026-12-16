# MIDI IN inside syNo · syntax plan and current status

Goal: bring the HYON IMPRO situation into syNo — a live MIDI device feeds the
score, and each incoming note becomes notation: pitch, velocity and gate, plus
the echo/arpeggio transformations of the old impro pod. This document is about
**syntax and semantics**, not code.

## 1. Devices

```
!mlist                 # write the MIDI input list as # comments under the command
!mdev1 / !mdev=1       # select input 1 (the index in the !mlist order)
!mdev="Klais"          # select by a unique part of the device name
!mdev0                 # no MIDI input (default)
```

- `!mlist` is an ordinary score-level message: it produces no sound; on
  evaluation it writes `# MIDI inputs · !mlist` … `# /MIDI inputs` comments
  directly under the command. No separate console is opened.
  Each line: `1  Klais console (input)`, `2  IAC Driver Bus 1`.
- `!mdev` is score-level configuration. Selection is a browser choice
  (Web MIDI permission is asked once, per site, and only when a MIDI score is
  evaluated). The selected device persists per editor document.
- A score with `!mdev` but no permission shows a precise status message and
  plays the rest of the score unchanged.
- Devices are numbered in the order Web MIDI reports them; names are matched
  case-insensitively and the shortest unique name wins.

## 2. The MIDI source

`m1` … `m16` are **MIDI channel sources**: `m1` is channel 1, `m15` channel
15. One device is selected by `!mdev`; the channel comes from the score, not
from the device. Each source carries the incoming note event: pitch, velocity,
gate, channel.

```
m1                    # channel 1 of the selected device
m16                   # channel 16
sm1nvm1v              # a sine at the channel-1 note, volume from its velocity
```

`m1` alone is an **action**: each incoming note sounds as one voice with the
default timbre (a sine, like `s`). It is not a number, so it does not collide
with the numeric grammar. In a written score with no device it is silent (and
`!mlist` tells you why).

## 3. Field access · dotted canonical

The chosen syntax uses a dot between the channel and the field:

```
m1.n   note (MIDI number; in a pitch position A4 = 440)
m1.N   normalized note (0–9)
m1.v   velocity (0–9)
m1.V   raw velocity (0–127)
m1.g   gate (held seconds; note-off releases)
m1.c   channel (1–16)
m1.b   pitch bend (−1…1)
m1.B   raw pitch bend (−8192…8191)
m1.a   aftertouch (0–9)
m1.A   raw aftertouch (0–127)
m1.p   program (0–127)
m1.cc  last CC (0–9)
m1.cc74 CC 74 (0–9)
```

The compact `m1n`, `m1v`, `m1g` remain aliases. Fields can appear in any
numeric parameter position (frequency, volume, gate, pan, filter, reverb,
delay, index, chopper), so cross-mapping is deliberate:

```
instA=sm1.nvm1.v        # pitch from note, volume from velocity
instB=sm1.Vvm1.N        # pitch from raw velocity, volume from normalized note
```

`!` inverts inside the field's domain: `m1.n!` = `127 − note`, `m1.v!` =
`9 − velocity`, `m1.b!` = `−bend`. `+ - * /` and `sin/cos` are the next stage.

## 4. Instruments and live transforms (no `P`)

The composer dropped the separate proliferation operator: `'arp` itself covers
tap and arpeggio from a note (see `docs/25-plan-arp-rhythm.md`). There is no `P`.


An instrument is an ordinary named definition over the source:

```
instA=sm1nvm1v'*        # sine, note and velocity from the key, gate from the key
instB=am1nv0.4          # ramp, fixed velocity
instA'P3'n8             # play it with three echoes (see proliferation plan)
```

- **tap = `'arp0`** — interval 0, the note repeated (see the arp/rhythm plan).
- **arpeggio from the note**: `'arp5`, `'arp7`, `'arp-12` — accumulating
  semitone steps.
- **passes and spacing**: `'arp7'/2)3` = fifths, each step half the parent gate,
  three times (the composer's default).
- **hold**: arpeggiate the *held notes*, not one note; the held set is what is
  sounding, so this is a later phase with its own semantics.
- The old `division` destinations map to **buses**: echoes can go to another
  timbre; without a target they stay in the same voice.

## 5. Local transforms inside sequences

The composer also wants a transform to apply **locally**, per cell, e.g.

```
s[n3 1 2 3 4'arp5'.1]'n1
```

The intent: only one cell of the pitch list is arpeggiated (or transformed), and
`.1` is a probability. This needs a cell-level transform grammar:

- a transform written **after a list cell** applies to that cell only;
- a `?` before it gives the probability (reuse the conditional grammar):
  `[n3 1 2 3 4?4['arp5']]` or the short `'arp5?4` inside the cell;
- the resulting notes stay inside the cell's own time slot.

Implemented spelling (2026-12-04): the conditional form
`s[n3 1 2 3 4?1['arp5']]` is live and seeded per cell and cycle; the
unconditional form is `s[n 1 2 3 4'arp5]`. See `tests/local-arp.test.ts`.

## 6. Live input is not score data

A live performance cannot be rendered offline or shared as a score. The design
keeps the written score canonical:

1. **Play**: MIDI events feed `m1` live; `P`/proliferation transforms them.
2. **Freeze**: like the director's `#& take` freeze, a live take can be written
   as ordinary events (`m1` → explicit `s`/`@` notes with the same seed), so it
   replays, renders offline and can be deployed. This is the bridge to the
   written operator.
3. Sharing a score never shares the device; `!mdev` only names a chosen input.

## 7. Browser reality

- Web MIDI works in Chromium and Firefox behind a permission; Safari support is
  recent/partial; the site must degrade to "MIDI unavailable" with a precise
  message and keep the written score working.
- Permission is asked only when a score contains `!mdev` and the user presses
  play or evaluates, never on page load.

## 8. Phases

1. **Spike**: `!mlist` + `!mdev` + `m1` emitting events (no transforms), live
   display of incoming notes; one written instrument `instA=sm1nvm1v`.
2. **Field access**: the chosen suffixes, tests, and the instrument mapping.
3. **`'arp` from a note**: interval echoes and taps (see the arp/rhythm plan).
4. **Local transforms** in sequences (`?` per cell).
5. **Hold** and **freeze a take**.
6. **Buses/divisions** for echo timbres.

## 9. Questions for the composer

1. Field syntax: `m1nvm1v` (suffixes) or `@n v@v` (event variables) or both?
2. Is `m1` a device (one input) or a channel of the selected device? (proposal:
   device; `m1c2` filters a channel)
3. `!mdev` numeric vs name: keep both, or only the list number?
4. The live transforms: should `instA'P…` be the only surface, or also a
   shorthand like `'arp3` that means "three proliferation echoes"?
5. Local cell transforms: reuse `?N[…]` (recommended) or the raw `.1` fraction?
6. Freeze a take: needed in phase 1 or later?
