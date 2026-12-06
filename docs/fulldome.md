# syNo · Offline fulldome

Local implementation for fixed audiovisual scores. No live physical audio bridge is needed.

## Entry points

- `npm run dev`, then `/fulldome.html`: paste/import a `.syn`, inspect a frame and save a PNG. The same `h[]` materials also run in the existing editor with `!vh`.
- `npm run fulldome -- --help`: local sequential export, driven by headless Chrome and the existing Vite configuration. No new runtime dependency. Set `SYNO_CHROME` to override the installed browser executable.
- `node tools/fulldome/verify.mjs`: real browser tests, including 90 s audio / pulse AudioWorklet, feedback reset, repeated PNGs, black corners and independent channel signals. Portable test fixtures live in tests/fixtures/fulldome; the editable artwork lives in the sibling dome project.

```sh
npm run fulldome -- --score ../27-dome-planetario-LP/scores/pilot.syn --out ../27-dome-planetario-LP/renders/pilot-4k --size 4096 --preview
npm run fulldome -- --score ../27-dome-planetario-LP/scores/channel-check.syn --out ../27-dome-planetario-LP/renders/check-4k --size 4096 --diagnostic --preview
```

An existing output directory is rejected, never overwritten. Frames are written one at a time. A failed job keeps its partial files and a `failed` manifest; rerun to a new directory. Manifest hashes cover source, every PNG, every WAV and the optional MP4. PNG frame zero and audio sample zero share time zero. Duration must contain an integer number of frames. No calibration leader or sync pip is inserted into the artwork.

## Material and geometry

Two native Hydra sources are parsed through the existing data-only whitelist, never eval:

- `domeGrating(frequency, phase, azimuth, altitude)`: cosine of the hemisphere ray projected onto a directional axis. Frequency is cycles per two units of ray projection; angles and phase are radians.
- `domeRings(frequency, phase)`: cosine of zenith angle × frequency + phase. Frequency is angular radians of pattern phase per radian of zenith angle.

Each image point represents an equidistant ray over a hemisphere: image centre = zenith, lower rim = front, upper rim = back, right rim = right. Materials are evaluated in this geometry before the circular mask; this is not a rectangular image cropped to suggest dome projection. Regular Hydra sources remain planar and are not converted into a 3D scene by this exporter. The default master is 4096² / 30 fps, 180°, black outside the circle, 8-bit RGB PNG. Final delivery, colour and projector slicing must be agreed with the venue.

Every offline run has fixed dimensions, a newly created Hydra and explicitly cleared feedback buffers. Frames advance exactly once at `index/fps`, including all prior history. Seeking backward requires reload. Reproducibility is verified on the same browser/GPU; cross-GPU bit identity is not promised. The current offline bridge supports `$t`, `$b`, `$c`, `$s`. Measured/named/live signals, FOLD input and external media are rejected instead of silently returning zero. Audio-analysis baking is an extension point, not implemented. Keep external footage and analysis out of this pilot.

## Sound and compatibility

The existing offline DSP renders `spk5.1` at 48 kHz. The order is L, R, C, LFE, Ls, Rs. The preset writes mask `0x60f` (side surround WAVE roles); room geometry and physical output assignment remain distinct. A rear-surround mask or alternate order must be confirmed with the venue rather than guessed. Mono files name the intended roles explicitly.

The 5.1 file keeps WAVE_FORMAT_EXTENSIBLE PCM24. Six companion mono files use classic PCM `fmt=16` for older importers. Linked peak protection runs ONCE across all channels before either encoding; no independent channel normalization. Exact length is achieved by removing only silent engine padding or padding with zero. Audible tails beyond the picture cause an error: extend the score/video instead of truncating them. Metadata records gain and peak.

The pilot LFE contains only dedicated low sine tones, no automatic bass management, boost or feed from positional panning. The review MP4 has a stereo FFmpeg downmix and is not the 5.1 master. Audition/Logic re-export and playback compatibility are still manual validation stages; these generated files are never labelled as produced by those applications.

The existing 384 MiB float audio limit remains. The 90 s pilot fits; the proposed full 15-minute work needs a later state-preserving long-render implementation. Independent section renders cannot be joined blindly across feedback/reverb boundaries or normalized separately.

## Verify an exported package

`node tools/fulldome/verify-package.mjs /path/to/render` verifies every artifact hash, PNG dimensions/numbering, exact audio length, sample-for-sample mono/5.1 identity and optional MP4 frame rate/count/duration. It writes `verification.json` into that completed render. It does not mark physical playback or venue compatibility as approved.

## Native visual fields

The exporter also accepts the native v[] field layer described in [visual-grammar.md](visual-grammar.md). It uses the same NativeVisualTexture implementation as WORLD, evaluated at exact frame times; spectator preview pose is absent from that render path. Choose one master source, or explicitly route v[] through h[] with src(v). The processed final master is exported. Authored x[] scenes and their final fulldome camera render remain unsupported. Native scores retain the existing spk5.1 packaging requirement; visual-only scores can produce silent six-channel audio. Library → Visuals → Native · threshold study provides an executable 30-second audiovisual example.

Native/Hydra wired scores use fixed-step history replay with cleared feedback buffers. Frame iteration is one return step at the chosen fps; arbitrary-second video delay remains future work. The manifest records visualPipeline and feedbackStepSeconds. Preview and export share the same circular master; spectator poses do not affect it. See [hydra.md](hydra.md#native-visual-wiring-and-feedback).
