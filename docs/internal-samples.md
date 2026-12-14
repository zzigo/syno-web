# Internal sample banks — piano and choir

syNo loads named banks from the same-origin sample service at `/samples/lib/<lib>/`.
The service lives on the glip VPS; syNo clients name only the neutral path, never its host.

## What the service contains

- `/opt/glip/lib/vocals/choir/` — the existing glip choir: 1,201 recordings (male and female
  sustains, releases, staccato, syllables, consonants, clusters, 69 MB of Ogg Vorbis),
  its `manifest.json` and `choir.js` resolver.
- `/opt/glip/lib/keys/piano/` — C1–C8 MP3 roots imported from musiki's
  `public/inc/samples-piano/`. This is the piano set we had; glip itself had no piano
  asset before this addition.
- `/opt/glip/lib/samples.json` — the named library catalogue: `piano`, `choir`.

The two new `strudel.json` files use Strudel's pitched-map shape, without `_base` so
each client resolves files against the manifest URL it fetched:

```json
{
  "piano": {
    "C1": "C1.mp3",
    "C2": "C2.mp3"
  }
}
```

For the choir the manifest exposes the sustained vowel banks. The bank name is also
the manifest key:

- `choir` — male `ah`, forte (glip's default resolver voice/vowel/dynamic choice);
- `choir_m_<vowel>_<f|p>` — male `ah eh ee ih oh oo uh mm`; `mm` only has `p`;
- `choir_f_ah`, `choir_f_oh`, `choir_f_oo` — female sustains.

The original voice/kind/vowel/dynamic/midi manifest remains at
`/opt/glip/lib/vocals/choir/manifest.json` for clients that want the richer data.

## syNo syntax and names

The names are built in (`src/core/internal-samples.ts`), so no alias is needed:

```syno
s[piano]oC4'1
s[choir]oA4'1
s[choir_f_ah]oC5'1
keyC=(s[piano]oC4'0.5) keyE=(s[piano]oE4'0.5) keyC keyE
```

`o` on a sample sound sets the target pitch. It keeps the sample sequence and sets
`sampleExplicitFreq`; a pitch *sequence* such as `o[C4 E4]` is rejected because the
bank sequence and the melody sequence would need independent clocks. Name one sound
per note for a melody. The existing conditional sample transforms (`?[o-1]`, `?[oC4]`)
continue to work.

Without `o`, a pitched bank chooses the recorded root nearest 220 Hz and plays it at
rate 1. With `o`, it chooses the nearest recorded root (by MIDI distance) and sets
`playbackRate = targetHz / rootHz`. This is the plankton/musiki transposition method:
resampling only, never WSOLA or Paulstretch. The written gate still controls the
event; the current slice does not loop the choir sustains or trigger their release
samples. Preload warms every recorded root of a used bank, so a long choir bank can
download more than the one file a note will select.

## Serving and anonymity

On the identified VPS, `syno.Caddyfile` maps `/samples/lib/piano/*` and
`/samples/lib/choir/*` to the glip directories. In the anonymous Pages deployment,
`functions/samples/lib/[[path]].ts` proxies only JSON manifests and audio bytes for the
same two libraries. Keeping this server-side means the review bundle contains no
upstream domain or service name. Local `vite` development proxies the same two paths
to `/opt/glip/lib`'s public Caddy routes.

The direct glip routes remain available to other projects:

```
https://glip.zztt.org/lib/keys/piano/strudel.json
https://glip.zztt.org/lib/vocals/choir/strudel.json
https://glip.zztt.org/lib/samples.json
```

## Verification

- `tests/internal-samples.test.ts` checks the built-in names, `o` retaining a sample,
  rejected melodic sample sequences, Strudel note parsing, nearest-root choice and the
  playback-rate ratio.
- `tests/samples-audio.test.ts` mocks the manifest and files, then checks that
  `s[piano]oD4` plays the C4 root at `2 ** (2/12)`.
- Before publishing, confirm the rights/provenance of both the musiki piano files and
  the glip choir recordings for every intended destination.
