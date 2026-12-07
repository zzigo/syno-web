# Observing actual DSP with !vplot

```syno
wave=[=sin(tau*0.8*$t)]
pulse=[=edge(wave,0.5,0)]
release=[=decay(pulse,0.08)]
!vplot[wave pulse release]
s220'8v0:[=release],3e0
```

`!vplot` belongs to the view-message family `!vc`, `!vp`, etc. It does not
allocate a synthesis letter or change `v` volume / `v[]` visual notation.

- `!vplot[wave pulse release]` inspects up to four named audio formulas.
- `!vplot[$roll]` reads a raw named waveform. `$i1`…`$i8` require live input.
- Bare `!vplot` inspects up to four audio-source formulas already used by
  controls in the score; it reports an error if there are none.
- The graph replaces the existing **FOLD view**, in its background surface and
  FOLD pod. Each signal occupies its own row; rows share time and use independent
  vertical scales. Press Play to collect samples. Use the normal full FOLD view
  to hide the editor, or open the FOLD pod beside it. No floating window is used.
- The PLOT controls in the footer choose the time span and freeze drawing.
  **Command palette → Visual: signal plot** selects this view again.
- Choose 20 ms / 100 ms for waveform detail or 1–8 s for slower processes.
  Scales are independent per trace and include zero. Read the numeric extrema
  before comparing heights. **F** freezes drawing; it does not pause audio.

The DSP sends a minimum, maximum and last value per 128-sample render quantum,
in bounded batches. A one-sample edge survives this visual reduction. This is
an overview, not an audio-file oscilloscope: at very short spans extrema still
summarize render quanta. No frame-rate estimate substitutes for actual audio.

Plot traces have independent state, reset each transport cycle. Adding the
view during playback starts fresh observer state at that entry; it does not
restart the sounding voices. They read
the same raw inputs but do not inspect a particular destination's private
memory. Their clock starts at the cycle/selected-section origin; a sound that
starts later has a different reader history. They use a silent destination;
their output is never mixed into the audible signal. Stop disposes their
nodes and retains the final received history. Select another FOLD view to
replace the graph. Removing the message omits monitoring on the next playback.

Offline audio export ignores observation, including observation-only input
channels. Live input used by the sounding score still cannot render offline.
Dome masters and audio exports do not include the graph. Ordinary FOLD
screenshots/video follow the selected FOLD view.
