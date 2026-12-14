# syNo · Offline fulldome

Local implementation for fixed audiovisual scores. No live physical audio bridge is needed.

## Entry points

- `npm run dev`, then WORLD → **E**: the integrated export modal selects outputs, name, folder, size and fps. No separate export tab. `/fulldome.html` remains the CLI/browser-test endpoint.
- `npm run fulldome -- --help`: local sequential export, driven by headless Chrome and the existing Vite configuration. The CLI uses the installed ffmpeg for its optional review MP4. Set `SYNO_CHROME` to override the installed browser executable.
- `node tools/fulldome/verify.mjs`: real browser tests, including 90 s audio / pulse AudioWorklet, feedback reset, repeated PNGs, black corners and independent channel signals. Portable test fixtures live in tests/fixtures/fulldome; the editable artwork lives in the sibling dome project.

```sh
npm run fulldome -- --score ../27-dome-planetario-LP/scores/pilot.syn --out ../27-dome-planetario-LP/renders/pilot-4k --size 4096 --preview
npm run fulldome -- --score ../27-dome-planetario-LP/scores/channel-check.syn --out ../27-dome-planetario-LP/renders/check-4k --size 4096 --diagnostic --preview
```

An existing output directory is rejected, never overwritten. Frames are written one at a time. A failed job keeps its partial files and a `failed` manifest; rerun to a new directory. Manifest hashes cover source, every PNG, every WAV and the optional MP4. PNG frame zero and audio sample zero share time zero. Duration must contain an integer number of frames. No calibration leader or sync pip is inserted into the artwork.

## WORLD export modal

Five independent checkboxes select: MP4 domemaster with stereo audio, 5.1 WAV, PNG sequence, stereo WAV reduction, and the exact `.syn` source. Default size is 4096 square; 2048 and 512 are available. Frame rate starts from WORLD (60 or 30 fps). Export renders one full score execution with the captured source, seed and current master level, independently of transport and spectator pose.

Choose or create a parent folder in the browser's folder picker, then enter the export name. A new named child folder contains `<name>-domemaster.mp4`, `<name>-5.1.wav`, `frames/<name>_000000.png…`, `<name>-ST.wav` and `<name>.syn`, according to the selections. Existing child folders are rejected without overwriting. `export.json` records source SHA-256, seed, format, geometry, gain and completion/failure/cancellation. Partial files remain marked incomplete. No output is labelled complete until encoding and writing finish.

Folder access streams MP4 and writes one PNG at a time. Browsers without folder picking download a ZIP containing the same named folder; this fallback is limited to 256 MiB. MP4 uses browser WebCodecs via lazy-loaded Mediabunny: prefer H.264, fall back to HEVC when the selected size/rate is unsupported by the H.264 encoder, and pair either with AAC stereo. The actual video codec is recorded in export.json. On the development Mac, 2048² supports H.264 at 30/60 fps; 4096² requires HEVC. Unsupported codec/size combinations stop with a clear error; PNG/WAV/source exports remain available by deselecting MP4. No WebM substitute or realtime screen recording is used.

The MP4 preserves the selected square resolution, circular 180° equidistant fisheye, front at bottom, black corners and exact frame timestamps. The same master canvas feeds PNG and video. Both WAVs are PCM24 / 48 kHz. A single six-channel render supplies all sound outputs. Stereo uses Lo/Ro: L/R direct, centre and respective surround at -3 dB, LFE omitted, fixed headroom gain `1/(1+sqrt(2))`. The stereo WAV and MP4 use the same reduced samples. Mediabunny corrects encoder priming; encoded AAC packet presentation durations are clipped to the movie end. An audible effect tail extends the picture and the audio together to the next whole frame. A buffer shorter than the picture is filled with silence. There is no independent channel normalization.

WORLD now shows transparent **D/M**, **60 fps / 30 fps**, **E**, plus spectator seat/reset. Its private timeline, frame stepping, Save PNG and pipeline label are removed. The main transport owns playback. Inspect individual frames in the exported PNG sequence.

`node tools/fulldome/verify-world-export.mjs` exercises the modal and all five outputs in real Chrome, validates MP4 frame count/geometry/codecs and both PCM WAVs with ffprobe, decodes AAC to check zero cue offset against the stereo WAV, verifies selected-only output, refuses overwrites, cancels an in-progress render, checks ZIP fallback and tests the 380 px layout. Evidence is stored in `output/world-export/`. This modal retains the audio engine's 384 MiB render limit described below; it does not yet solve continuous 15-minute audio rendering.

## Material and geometry

Two native Hydra sources are parsed through the existing data-only whitelist, never eval:

- `domeGrating(frequency, phase, azimuth, altitude)`: cosine of the hemisphere ray projected onto a directional axis. Frequency is cycles per two units of ray projection; angles and phase are radians.
- `domeRings(frequency, phase)`: cosine of zenith angle × frequency + phase. Frequency is angular radians of pattern phase per radian of zenith angle.

Each image point represents an equidistant ray over a hemisphere: image centre = zenith, lower rim = front, upper rim = back, right rim = right. Materials are evaluated in this geometry before the circular mask; this is not a rectangular image cropped to suggest dome projection. Regular Hydra sources remain planar and are not converted into a 3D scene by this exporter. The default master is 4096² / 30 fps, 180°, black outside the circle, 8-bit RGB PNG. Final delivery, colour and projector slicing must be agreed with the venue.

Every offline run has fixed dimensions, a newly created Hydra and explicitly cleared feedback buffers. Frames advance exactly once at `index/fps`, including all prior history. Seeking backward requires reload. Reproducibility is verified on the same browser/GPU; cross-GPU bit identity is not promised. The current offline bridge supports `$t`, `$b`, `$c`, `$s`, `$e`, `$u`. Measured/named/live signals, FOLD input and external media are rejected instead of silently returning zero. Audio-analysis baking is an extension point, not implemented. Keep external footage and analysis out of this pilot.

## Sound and compatibility

The existing offline DSP renders `spk5.1` at 48 kHz. The order is L, R, C, LFE, Ls, Rs. The preset writes mask `0x60f` (side surround WAVE roles); room geometry and physical output assignment remain distinct. A rear-surround mask or alternate order must be confirmed with the venue rather than guessed. Mono files name the intended roles explicitly.

The 5.1 file keeps WAVE_FORMAT_EXTENSIBLE PCM24. Six companion mono files use classic PCM `fmt=16` for older importers. Linked peak protection runs ONCE across all channels before either encoding; no independent channel normalization. Exact length is achieved by removing only silent engine padding or padding with zero. Audible tails beyond the picture cause an error: extend the score/video instead of truncating them. Metadata records gain and peak.

The pilot LFE contains only dedicated low sine tones, no automatic bass management, boost or feed from positional panning. The review MP4 has a stereo FFmpeg downmix and is not the 5.1 master. Audition/Logic re-export and playback compatibility are still manual validation stages; these generated files are never labelled as produced by those applications.

The existing 384 MiB float audio limit remains. The 90 s pilot fits; the proposed full 15-minute work needs a later state-preserving long-render implementation. Independent section renders cannot be joined blindly across feedback/reverb boundaries or normalized separately.

## Verify an exported package

`node tools/fulldome/verify-package.mjs /path/to/render` verifies every artifact hash, PNG dimensions/numbering, exact audio length, sample-for-sample mono/5.1 identity and optional MP4 frame rate/count/duration. It writes `verification.json` into that completed render. It does not mark physical playback or venue compatibility as approved.

## Native visual fields

The exporter also accepts the native v[] field layer described in [visual-grammar.md](visual-grammar.md). It uses the same NativeVisualTexture implementation as WORLD, evaluated at exact frame times; spectator preview pose is absent from that render path. Choose one master source, or explicitly route v[] through h[] with src(v). The processed final master is exported. Authored x[] scenes and their final fulldome camera render remain unsupported. Native scores retain the existing spk5.1 packaging requirement; visual-only scores can produce silent six-channel audio. Library → Visuals → Native · threshold study provides an executable 30-second audiovisual example.

Native/Hydra wired scores use fixed-step history replay with cleared feedback buffers. Feedback simulation runs at 60 Hz independently of output fps; arbitrary-second video delay remains future work. The manifest records visualPipeline, visualSimulationFps, feedbackStepSeconds and scene timing/memory. Timed h[] can own the master without v[]. Preview and export share the same circular master; spectator poses do not affect it. See [hydra.md](hydra.md#native-visual-wiring-and-feedback).
