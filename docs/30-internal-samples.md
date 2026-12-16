# Internal sample instruments — piano, choir and bandoneon

The piano, choir and bandoneon are sample **instruments**: their generator heads,
aliases, defaults, vowel/mode banks, timecodes and dynamic layout come from the folder beside their audio
specification. The audio itself is still delivered by the same-origin sample
service at `/samples/lib/<library>/`; syNo clients name only that neutral path.

## Folders and source of truth

- `library/orchestral/04-keyboard/piano/` — catalogue **04 keyboard**, instrument
  `piano`, alias `pno`.
- `library/orchestral/05-free-reeds/bandoneon/` — catalogue **05 free reeds**,
  instrument `bandoneon`, alias `ban`.
- `library/orchestral/10-vocal/choir/` — catalogue **10 vocal**, instrument
  `choir`, alias `cho`.

The numbers 04, 05 and 10 are fixed catalogue numbers; they are not aliases and
must not be renumbered. Each folder contains its native `instrument.json`, README
and executable study. The JSON is the source of truth for the catalogue number,
aliases, default bank/volume, vowel/voice/mode facets, layer anchors, bank map
and, for sprites, every individual start/duration timecode.
`scripts/sync-library.mjs` reads those folders, writes the runtime registry and
copies the same JSON to `public/library/...`, so the browser fetches the folder
manifest itself rather than a hand-maintained duplicate.

`instrument.json` starts with the ordinary Strudel pitched-map shape. Its top-level
keys are sample banks, and `_base` points to the audio service. The `_syno` block
adds syNo's musical metadata:

```json
{
  "_base": "/samples/lib/piano/",
  "piano": { "C1": "C1.mp3", "C2": "C2.mp3" },
  "_syno": {
    "name": "piano",
    "aliases": ["pno"],
    "catalogue": "04",
    "kind": "sample",
    "defaultBank": "piano",
    "defaultVolume": 3,
    "defaultFacets": {},
    "facets": {},
    "layerAnchors": {},
    "dynamics": { "ppp": 1, "pp": 2, "p": 3, "mp": 4, "mf": 5, "f": 6, "ff": 7, "fff": 8, "ffff": 9 },
    "banks": { "piano": {} }
  }
}
```

The choir's `_syno.banks` labels every bank with `voice`, `vowel` and `layer`.
The `_syno.facets` lists the available vowel/voice facet values, `layerAnchors`
maps a dynamic layer to its approximate volume, and `dynamics` keeps the
ppp…ffff names that correspond to 1…9. The generated runtime registry quotes all
of this data; the folder remains the only place to edit it.

The bandoneon extends the same schema with a `mode` facet and timecodes:
`_syno.banks.<bank>.slices.<root>` gives the recorded `midi`, `start` and
`duration` inside its sprite file. Unpitched FX banks use `variants` (numbered
alternative takes) and `unpitched: true`. The top-level sample maps still name
the original sprite files, so the JSON remains compatible with the Strudel
sample shape.

The old glip `strudel.json` files and the full glip choir manifest stay available
for other clients as compatibility exports. syNo's internal sample aliases now
point at the folder `instrument.json` paths (`/library/.../instrument.json`).
External/user sample repositories still use the Strudel `strudel.json` format.

## What the audio service contains

- `/opt/glip/lib/vocals/choir/` — the existing glip choir: 1,201 recordings (male and
  female sustains, releases, staccato, syllables, consonants, clusters, 69 MB of Ogg Vorbis),
  its `manifest.json` and `choir.js` resolver.
- `/opt/glip/lib/keys/piano/` — C1–C8 MP3 roots imported from musiki's
  `public/inc/samples-piano/`. glip itself had no piano asset before this addition.
- `/opt/glip/lib/bandoneon/` — the bandoneon sample sprites: sustain 1–5,
  staccato, tremolo, salto-octave, repetition and mechanical FX.
- `/opt/glip/lib/samples.json` — the named library catalogue: `piano`, `choir`,
  `bandoneon`.

The piano exposes recorded roots C1–C8. The choir exposes the sustained vowels:
`choir` is male ah forte, `choir_m_<vowel>_<f|p>` covers male ah eh ee ih oh oo
uh mm (`mm` has p only), and `choir_f_ah`, `choir_f_oh`, `choir_f_oo` are the
female sustains. Releases, staccato, consonants, clusters and sustain loops are
not mapped yet. The bandoneon exposes SUSTAIN (P/MF/F), STACC (P/F), three
tremolo modes, OCTAVE short/long, SALTOS, REP and seven unpitched FX
categories. `.oct` uses the short octave takes, matching the source's actual
selection; `.oct.l` exposes the recorded long takes.

## Generator syntax

The names are built in; they need no `@` alias. Family names and aliases are
generator heads:

```syno
piano                       # bare head: the default already sounds
pno220                      # direct target pitch
choir                       # default male ah forte
cho200                      # direct target pitch
choir_m_ah_f[n c a]         # every full bank name is also a head
choir.oh [n c a f]          # head vowel for the phrase
ban[n4 c4 a4 f4]            # bandoneon: timecoded register mode, MF default
ban.oct[n4 c3 a3]           # OCTAVE (short)
ban.tro[n4 c4 a4]           # TREM OCT
ban.stacc[n4 c4 a4]         # STACC; MF falls back to F
ban.breath                   # unpitched unique mechanical sound
```

Bare `piano`, `choir` and `ban` sound immediately. Material follows the usual atom
grammar: one target number, a frequency list, note clef `n4`, chord clef `c`,
random `?`, rhythm and gate suffixes. Chords use the ordinary global behaviour,
including the pad default and the explicit `'alberti` pattern. Calls can appear
in groups, growth, definitions and named calls, and inherit filters, pan,
volumes, convolution, modulation, rhythm and conditions like other sound atoms.
Ordinary sound suffixes attach after the material, or directly to a bare head
when no material is written (`choirv3`, `pianof300>1200`); a user definition
whose name merely begins with a head keeps its own name. A score mark after the
head (`choir_[n ...]`, `choir.oh_[n ...]`, `ban_[pc ...]`) sends pitched
notes to the Score pod. Unpitched samples remain excluded.

The low-level sample syntax remains compatible:

```syno
s[piano]oC4'1
s[choir_f_ah]oC5'1
s[pno]oC4'1
s[ban]oD4'1
s[ban_breath]'1
```

`o` on a low-level sample sound keeps the sample sequence and selects a target
pitch. Internal sprite banks also attach the nearest recorded root's timecode,
including for low-level `s[ban]`/full-bank names. The generator heads use their
written frequency directly. Playback picks the nearest recorded root by MIDI distance and sets
`playbackRate = targetHz / rootHz`; without a target, the root nearest 220 Hz
plays at rate 1. There is no WSOLA or Paulstretch transposition.

## Dot articulations and modes

A dot vowel selects a choir vowel. It can be written on the head or on a note
or chord token:

```syno
choir.oh [n c a f]             # vowel for every note of the phrase
choir[n4 c.ah d.oh f g a.ah]   # stateful: each selection holds until changed
choir[c cm fm.oh g.ah a.#9.oh] # chord alterations and vowels share the dot
```

The state is per call/sequence and starts from the head selection. Selections
persist across later unmarked notes; a later selection replaces them. Bare `?`
inside a list remains a random pitch. `.?` is a wildcard that chooses a new
available vowel for every note. At the head, `choir.?v?` combines wildcard vowels
with random volume.

The parser dispatches dot segments before note/chord parsing: `.d.2` stays the
existing local delay, chord alterations such as `.#9` stay chord text, and only
known vowel tokens become sample articulations. Non-sample sound lists keep their
old interpretation (a chord token such as `c.oh` is still an error outside a
sample instrument). The piano has no vowel layers; a vowel selector on the piano
is an error.

The full bank names are explicit heads. Their `voice` and `layer` are fixed; a
per-note vowel may select another bank with the same voice and layer (for
example `choir_f_ah[n c.oh a]` uses `choir_f_oh`). A requested vowel with no bank
for that voice/layer is a diagnostic.

Bandoneon dot selectors choose the recorded register or mechanical sound:

| Selector | Bank / source | Layer |
| --- | --- | --- |
| `.sus` | SUSTAIN (default) | P / MF / F |
| `.stacc` | STACC | P / F |
| `.oct`, `.oct.l` | OCTAVE short / long | n |
| `.tro`, `.trw`, `.trh` | TREM OCT / WHOLE TONE TREM / HALF TONE TREM | n |
| `.jmp` | SALTOS | n |
| `.rep` | REP | n |
| `.breath`, `.btn.l`, `.btn.r`, `.blow`, `.lija`, `.tacon`, `.vomito` | unpitched FX | n |

Selectors follow the same state rules as vowels: a head selection applies to the
phrase, a note/chord selection persists, and state resets per call. `.sus`
returns to the default. Compound names such as `.btn.l` are one selector token.
`d` remains delay and `.#9` remains a chord alteration. The bandoneon has no
vowel banks, so `.?` is not a bandoneon wildcard.

## Timecoded sprites and unique sounds

The bandoneon audio files are sprites: one file contains many takes. Each
event's sample bank is selected by mode and dynamic layer, the nearest recorded
root is chosen by MIDI distance, and the engine starts its buffer at the
recorded `slice.start` for at most `slice.duration` seconds. The written event
gate still controls the voice, so shorter gates cut the take. The pitch method
is the ordinary nearest-root plus `playbackRate` law.

FX banks have no note roots. They select a numbered variant deterministically
from the score seed, event id and cycle. Without a written gate an unpitched
event keeps the selected take's duration; a written gate cuts it. The user-facing
names are dot modes (`ban.breath`, `ban.btn.l`, ...) or full bank heads
(`ban_breath`, `ban_btn_l`, ...).

## Dynamics

`v` is volume/dynamics (0–9). `d` remains delay, never dynamics. The instrument's
spec maps the available recorded layers to volume anchors:

- piano: no dynamic layers; `v` is sample gain;
- choir: male `p` and `f` layers, female one `n` layer; the anchors are `p = 3`
  and `f = 6`.
- bandoneon: SUSTAIN layers `p`/`mf`/`f` anchored at 3/5/6; STACC has `p`/`f`
  and maps the MF range to F; tremolo, octave, jump, rep and FX banks have a
  single `n` layer (gain only).

The closest available layer to the event's written volume is used. If the vowel
has no bank for that layer, the nearest available matching layer is used, and the
volume still supplies the gain. For example `choir[n c e g]v3` uses the male ah
`p` layer, `v5`/`v7` use the `f` layer (the base `choir` bank), and
`choir_m_mm_p` is p-only. `v?` randomizes the volume per event and the layer
choice follows that resolved value. A full bank head such as `choir_m_ah_f` or
`choir_f_ah` keeps its named layer; its `v` changes amplitude rather than
swapping the sample bank.

The bank is selected when the event is compiled from the instrument's written
volume. A volume ramp, a group/bus volume gain, or a conditional volume change
still changes the output amplitude, but it does not swap a recorded layer
mid-note. This is the fallback law: use a nearer available sample when one
exists, and let volume cover the gaps.

## Serving and anonymity

On the identified VPS, `syno.Caddyfile` maps `/samples/lib/piano/*`,
`/samples/lib/choir/*` and `/samples/lib/bandoneon/*` to the glip audio directories. In the anonymous Pages
deployment, `functions/samples/lib/[[path]].ts` proxies JSON manifests and audio
bytes for the same three libraries. The instrument manifests themselves are static
Library files at `/library/orchestral/.../instrument.json`, so the review bundle
contains no upstream domain or service name. Local `vite` development serves the
Library files and proxies the audio routes.

The direct glip routes remain available to other projects:

```
https://glip.zztt.org/lib/keys/piano/strudel.json
https://glip.zztt.org/lib/vocals/choir/strudel.json
https://glip.zztt.org/lib/bandoneon/
https://glip.zztt.org/lib/samples.json
```

## Verification

- `tests/instruments.test.ts` covers family/alias heads, full bank heads, bare
  defaults, direct targets, chords, stateful vowels, chord alterations, delay,
  wildcards, dynamics/layer fallback, definition composition, score marks and
  the 04/05/10 folder metadata.
- `tests/bandoneon.test.ts` covers the 05 folder, alias, all mode selectors,
  stateful dot modes, P/MF/F and STACC fallback, nearest-root timecodes,
  deterministic unpitched variants, low-level compatibility and highlighting.
- `tests/internal-samples.test.ts` covers every built-in sample alias, nearest
  root choice, playback-rate ratios and manifest registration.
- `tests/samples-audio.test.ts` mocks the Library `instrument.json` manifest and
  checks that low-level `s[piano]oD4` plays the C4 root at `2 ** (2/12)` and
  that a sample slice starts at its timecode and keeps its duration.
- Before publishing, confirm the rights/provenance of the musiki piano files,
  the glip choir recordings and the bandoneon source recordings for every
  intended destination.
