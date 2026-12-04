# MIDI IN inside syNo · syntax plan (not implemented)

Goal: bring the HYON IMPRO situation into syNo — a live MIDI device feeds the
score, and each incoming note becomes notation: pitch, velocity and gate, plus
the echo/arpeggio transformations of the old impro pod. This document is about
**syntax and semantics**, not code.

## 1. Devices

```
!mlist                 # evaluate: list the MIDI input devices in the info area
!mdev=1                # select input 1 (the index in the !mlist order)
!mdev="Klais"          # select by a unique part of the device name
!mdev=0                # no MIDI input (default)
```

- `!mlist` is an ordinary score-level message: it produces no sound; on
  evaluation its list appears below the editor (like `!mon`, `!spk` messages).
  Each line: `1  Klais console (input)`, `2  IAC Driver Bus 1`.
- `!mdev` is score-level configuration. Selection is a browser choice
  (Web MIDI permission is asked once, per site, and only when a MIDI score is
  evaluated). The selected device persists per editor document.
- A score with `!mdev` but no permission shows a precise status message and
  plays the rest of the score unchanged.
- Devices are numbered in the order Web MIDI reports them; names are matched
  case-insensitively and the shortest unique name wins.

## 2. The MIDI source

`m1` is **device input 1** (the selected device), an event source:

```
m1                    # the incoming note: pitch, velocity, gate, channel
m1c2                  # only channel 2 (default: all channels)
m1c1-4                # channels 1–4
```

`m1` alone is an **action**: each incoming note sounds as one voice with the
default timbre (a sine, like `s`). It is not a number, so it does not collide
with the numeric grammar. In a written score with no device it is silent (and
`!mlist` tells you why).

## 3. Field access — the open question

The composer wants to map any relation between note and velocity, e.g.

```
instruA= s{midiNote}v{midiVelocity}
```

Dots are not syNo. Candidates:

**A. Context-resolved `m1`** — in a frequency position `m1` is the note; in a
velocity position (`v`) it is the velocity; in a gate position (`'`) the gate:

```
instA=sm1vm1            # sine at the incoming note, velocity follows the key
```

Reads confusing (both sides identical) and breaks as soon as velocity has to
drive something else, e.g. a filter.

**B. Field suffixes, single letters** — the event fields are selected by one
letter after the source, like syNo's one-character values:

```
m1n   note number            m1v   velocity (0–127)
m1g   gate seconds           m1c   channel
```

```
instA=sm1nvm1v          # sine at note, volume from velocity
instB=sm1nvm1vf(m1v)    # velocity also opens the filter
```

Explicit, composable, no dots. The cost is that `sm1n` can read as "sine of
midi note" only after the reader knows the convention.

**C. Field prefixes** — `nm1` = note of m1, `vm1` = velocity of m1:

```
instA=s nm1 v vm1       # same mapping, fields read first
```

**D. Event variables** — inside a MIDI-driven scope the event fields are bound
as scalars, like the existing `@name` values:

```
instA=s@n v@v f@v        # note, velocity, velocity again for the filter
```

`@n`, `@v`, `@g`, `@c` exist only while an event is being played; outside a MIDI
scope they are a precise error. This is the most general (any field can drive
any parameter) and reads like syNo's `@name` values.

**Recommendation: D as the general form, B as the short form.** The common
case is `instA=sm1nvm1v` (or `s@n v@v` inside the MIDI scope); when a field
drives a non-obvious parameter, `@n/@v/@g/@c` is unambiguous. To decide before
coding.

## 4. Instruments and live transforms

An instrument is an ordinary named definition over the source:

```
instA=sm1nvm1v'*        # sine, note and velocity from the key, gate from the key
instB=am1nv0.4          # ramp, fixed velocity
instA'P3'n8             # play it with three echoes (see proliferation plan)
```

- **tap = one echo**: `instA'P` (bare proliferation: one +7 st echo).
- **arpeggio from the note** (the impro `arpU/D/B`): the proliferation ladder
  `P4`, `P4d<`, `P4b`.
- **passes and spacing** (impro `rep`, `every`, `stretch`, `decay`, `tail`):
  `P4rep3every1.5stretch1.25decay.8tail3`, all on the proliferation operator.
- **hold** (impro `holdU/D/B/R`): arpeggiate the *held notes*, not one note.
  In syNo the held set is what is sounding; that reads the engine state, so
  `Ph`/`Phold` is a later phase with its own semantics.
- The old `division` targets (other manuals) map to **buses**: echoes can go to
  another timbre with `P4bus[choir]`; without a target they stay in the same
  voice.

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

Exact spelling to decide: keep the raw `.1` fraction, or reuse `?N[…]`
conditional modifiers (`[n3 1 2 3 4?1['arp5']]`). The conditional form already
exists and is deterministic, so it is the recommendation.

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
2. **Field access**: chosen syntax, tests, and the instrument mapping.
3. **Proliferation**: `P` written transforms (per the proliferation plan),
   applied to live notes and to written notes.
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
