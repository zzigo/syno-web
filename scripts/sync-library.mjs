import {signalSourceLessons} from './signal-source-lessons.mjs';
import {perceptionLessons} from './perception-lessons.mjs';
import {languageCatalog} from './language-catalog.mjs';
import {LIBRARY_CATEGORY_ORDER, classifyLibraryFile} from '../src/core/library-taxonomy.mjs';
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
 const entries=[
  ['table/01-One-table.syn','01 · One table','T[harmonics](frequency) · FM : and PM ::'],
  ['table/02-Table-shifter.syn','02 · Table shifter','o30 moves every partial · inharmonic up and down'],
  ['table/03-Table-sweeps.syn','03 · Table sweeps','Frequency, shifter and scale interpolation over the gate'],
  ['table/04-Table-LFOs.syn','04 · Table LFOs','Periodic t/s/a/q LFOs on frequency, shifter and scale'],
  ['table/05-Harmonic-morph.syn','05 · Harmonic morph','Each harmonic amplitude interpolates across the gate'],
  ['table/06-Table-choir.syn','06 · Table choir','Three fundamentals, ratios, shifts and morphs'],
  ['table/07-Table-monster.syn','07 · Table monster','Table material left for an agent to grow the form'],
  ['table/08-Complex-table.syn','08 · Complex table','PM 6.3 + harmonic morph + o15: the complex one'],
  ['table/09-Risset-JCR513.syn','09 · After Risset · JCR513','10 IOS components and a high cross-mod layer, ported to PM tables'],
  ['pieces/1969-Jean-Claude-Risset-Mutations/01-Mutations-mode-1.syn','Mutations · mode 1 · odd harmonics','Table carrier: harmonics 1, 3, 5 grow from a fixed fundamental'],
  ['pieces/1969-Jean-Claude-Risset-Mutations/02-Mutations-mode-2.syn','Mutations · mode 2 · second harmonic','Fundamental plus second harmonic, three fixed fundamentals'],
  ['pieces/1969-Jean-Claude-Risset-Mutations/03-Mutations-mode-3.syn','Mutations · mode 3 · seventh harmonic','T7 Chebyshev table carrier, low/high/shimmer'],
  ['pieces/1969-Jean-Claude-Risset-Mutations/04-JCR513-Endless-glissandi.syn','JCR513 · endless glissandi','After Risset cat513: 10 IOS components + high layer'],
  ['pieces/1969-Jean-Claude-Risset-Mutations/05-Table-carrier-IOS.syn','Table carrier · IOS-like','T[harmonics](f0) as a carrier, not a modulator'],
  ['pieces/1969-Jean-Claude-Risset-Mutations/06-Risset-spectral-grating.syn','Risset · spectral grating','Harmonic table carriers entering 180 ms apart, forward and reverse'],
  ...signalSourceLessons.map(({file,name,detail})=>[file,name,detail]),
  ['modulation/08-Pulse-width.syn','08 · Pulse width','Half pulse / narrow pulse / continuous width sweep'],
  ['modulation/09-PWM.syn','09 · PWM','Periodic and formula sources / depth / duty cycle'],
  ['modulation/10-Resonant-filter.syn','10 · Resonant filter','Explicit Q / fixed cutoff / shared bus'],
  ['modulation/11-Continuous-controls.syn','11 · Continuous controls','Retriggered versus one phrase clock / !sc / phase continuity'],
  ['modulation/12-Pulse-filter-study.syn','12 · Pulse-filter study','Two detuned voices / PWM / resonant exponential cutoff motion'],
  ...perceptionLessons.map(({file,name,detail})=>[file,name,detail]),
  ['00-start/01-White-belt.syn','01 · White belt · a piano of sound','One letter sounds / pitch, volume, pan, onset / chance / echo / paths / colours / a melody'],
  ['00-start/02-Brown-belt.syn','02 · Brown belt · scales, chords, rhythm','Modes and Bohlen–Pierce / chord arps / euclid and talea / drums / struck body / voice / FM / modulation / chance'],
  ['00-start/03-Black-belt.syn','03 · Black belt · grows, listens, illudes','L-system / growth / forest / formulas / Shepard descent / a clink made bell / clink flock / everything moving / feedback / Hydra'],
  ['modulation/01-Tremolo-to-timbre.syn','01 · Tremolo to timbre','v3:s4i2 tremolo / full depth / rate crossing 20 Hz / AM sidebands'],
  ['modulation/02-Filter-drift-and-held-noise.syn','02 · Filter drift and held noise','f5:s0.3i2 sweep / f5:n3 drift / f5:n1:q4i3 held steps'],
  ['modulation/03-Pan-delay-reverb.syn','03 · Pan, delay, reverb','p:t0.1 orbit / d0.01:s0.2i0.005 flanger / r3:s0.2i2 breathing'],
  ['modulation/04-Chains.syn','04 · Chains','v3:s4:s0.1 wandering rate / three-level chains / FM index on links'],
  ['modulation/05-Player-as-modulator.syn','05 · Player as modulator','v:i1 ring modulation / f5:i1,3 filter played by the input'],
  ['resonators/01-Struck-modes.syn','01 · Struck modes','j[220 607 1189],4 / a bar / a bell / ring times / dry and wet'],
  ['resonators/02-Exciters.syn','02 · Exciters','click / breath / pulse train / rain cloud / sweep / held noise'],
  ['resonators/03-Tuned-resonators.syn','03 · Tuned resonators','j[n1 3 5] in Dorian and Bohlen–Pierce / chords of resonance / drums through j on a bus'],
  ['resonators/04-Combs.syn','04 · Combs','jc[110] plucked string / strings in a scale / bowed / tuned kit / a cloud of plucks'],
  ['wavesets/01-The-genome.syn','01 · The genome','W(s220) restored / ×3 same pitch / /2 / :q point mutation / < retrograde, ! inversion'],
  ['wavesets/02-Wishart-on-glass.syn','02 · Wishart on glass','table 16.1 on the Imago clink: stretching, omission, shuffle, harmonics, averaging, substitution'],
  ['wavesets/03-Lineage.syn','03 · Lineage','W<N><U><D>: generations per loop, mutation, gene size'],
  ['wavesets/04-Voice-genomes.syn','04 · Voice genomes','W(name): a drum pattern, a chord, a melody as genomes'],
  ['hybrid-systems/01-Context-and-memory.syn','Y · Context and memory','two regimes / adaptive threshold / inspectable defaults'],
  ['hybrid-systems/02-Fixed-and-adaptive.syn','Y · Fixed and adaptive','matched sensitivity and memory / stereo plasticity comparison'],
  ['hybrid-systems/03-Agentic-lineage.syn','Y& · Regime-bound lineage','Loop on / existing agent / immutable scaffold / admission at transport boundary'],
  ['hybrid-systems/04-Protected-growth.syn','Y& · Protected G/S scaffolds','Loop on / preserve generated ancestry / accretive layers in the active branch'],
  ['hybrid-systems/09-Systems-view.syn','Systems · regimes and genealogy','Read-only FOLD view / states, weights, guards, timeline and Y& records'],
  ['hybrid-systems/05-Continuous-threshold.syn','Continuous · threshold memory','Pink+.3 White / cleanclip / stereo fold / d before g / FreeVerb'],
  ['hybrid-systems/06-NRT-listening-stages.syn','NRT · listening stages','seed 3181 / $exc+$gl / stereo wet / SC freeze companion'],
  ['hybrid-systems/07-Emergent-delay-organisms.syn','Emergent · delay organisms','shared climate / three glitch instances / G+H / fold+x / illogical rooms'],
  ['hybrid-systems/08-SubFilterSwitch.syn','SubFilterSwitch · Trombini','unitary SC SynthDef reading / Pink+.3 White / d→tanh→block / FreeVerb / seed 3181'],
  ['hybrid-systems/10-Holographic-degeneration.syn','Holographic degeneration · Trombini','parameterDegeneration_Holographic / two banks + degeneration / FM·Dust·Latch / comb+3 allpass / Formlet voice / 28 controls'],
  ['growth/01-Cloud-organism.syn','Advanced 01 · Cloud organism','G + M: every node a grain cloud / @fdr filter, delay, reverb by place'],
  ['growth/02-Murmuration-of-clouds.syn','Advanced 02 · Murmuration of clouds','Boids with speed: each bird a cloud, @pof trajectories during the grains'],
  ['growth/03-Clonal-genomes.syn','Advanced 03 · Clonal genomes','A + W: one glass genome, a population of mutated clones, one per node'],
  ['growth/04-Stolon-lineage.syn','Advanced 04 · Stolon lineage','S + W generations: runners in space, a lineage per loop in time'],
  ['growth/05-One-body-many-strikers.syn','Advanced 05 · One body, many strikers','K + j: pulse trains whose rate grows, one modal body'],
  ['growth/06-Resonant-canopy.syn','Advanced 06 · Resonant canopy','{G …}j[?…]: the whole organism inside a body whose modes change each loop'],
  ['growth/07-Morphogenetic-tremolo.syn','Advanced 07 · Morphogenetic tremolo','L $depth → audio-rate tremolo, $y → pitch, $len → gate'],
  ['growth/08-Twelve-tone-phyllotaxis.syn','Advanced 08 · Twelve-tone phyllotaxis','G + [pc] + u12: every node the op. 24 row at its own transposition'],
  ['growth/09-Apical-brassage.syn','Advanced 09 · Apical brassage','H + scrub: random slices of glass per node, a brassage over the organism'],
  ['growth/10-Microsound-ecosystem.syn','Advanced 10 · Microsound ecosystem','forest of four species: clouds, resonant moss, glass clones, a row'],
  ['growth/11-The-hand-turns.syn','Advanced 11 · The hand turns','@pvf>mjr,0.45,0.2: one organism turns from pan, intensity and filter toward density, resonator and reverb'],
  ['growth/12-Body-axes.syn','Advanced 12 · Body axes','m cloud density, w grain size, j resonator stretch; t symmetric transposition'],
  ['growth/13-A-field-of-clouds.syn','Advanced 13 · A field of clouds','grain body reads its node: $x grain length, $z grain level, one cloud per node'],
  ['growth/14-Genealogy.syn','Advanced 14 · Genealogy','$gen climbs two octaves, $born shortens the gate, $energy from tropism, $kin from apomixis'],
  ['growth/15-Genomes-per-node.syn','Advanced 15 · Genomes per node','W inside a growth: each node renders its own waveset genome from $y'],
  ['growth/16-Inheritance.syn','Advanced 16 · Inheritance','G^: children inherit the mother timbre, blend toward their own sound, mutate with U'],
  ['growth/17-Clonal-inheritance.syn','Advanced 17 · Clonal inheritance','A^: clones inherit a waveset genome and its mutation rate; each clone renders its own genome'],
  ['growth/18-Hand-turn-pov-to-mfj.syn','Advanced 18 · The hand turns · @pov>mfj','two tissues: pan/pitch/intensity crossfade to density/filter/resonator at 45% of the birth span'],
  ['growth/19-Slot-inheritance.syn','Advanced 19 · Slot inheritance','^[f r]: the child inherits only the named slots; the rest stays written'],
  ['rows/01-The-row.syn','01 · The row','Schoenberg op. 25 / [pc …] pitch classes / P I R RI as suite, suite!, suite<, suite<! / P+6 / B-A-C-H'],
  ['rows/02-Webern-trichords.syn','02 · One cell, four forms','Webern op. 24 / a row built from rows: tri, tri<!+7, tri<+6, tri!+1 / Klangfarben / aggregate'],
  ['rows/03-Palindrome.syn','03 · The palindrome','Webern op. 21 / R = P+6 heard in unison / P then R / canon by inversion'],
  ['rows/04-Berg-triads.syn','04 · Triads inside the row','Berg, Violin Concerto / four triads on open strings / whole tones / the same row as tonal chords'],
  ['modulation/06-Voices-reading-voices.syn','06 · Voices reading voices','f5:roll,3 / a silent conductor / a two-voice ring, one block late'],
  ['modulation/07-Live-MIDI.syn','07 · Live MIDI','}r2fm1.b wheel on a bus filter / f5:m1.cc74,2 knob / v3:m1.a,2 pressure'],
  ['microsound/01-Gabor-grain.syn','01 · The Gabor grain','\'o20 periods / the pitch threshold / windows eG eH eX eR'],
  ['microsound/02-Clouds.syn','02 · Clouds','M40 synchronous / M?40 asynchronous / density 5→400 / band / suffix shaping'],
  ['microsound/03-Glissons.syn','03 · Glissons','falling grains / random glides / converging and diverging clouds'],
  ['microsound/04-Pulsars.syn','04 · Pulsars','fundamental = density / formant = grain / masking ~? / vowels of trains'],
  ['microsound/05-Grain-matter.syn','05 · Grain matter','FM grains / noise rain and sand / a breathing cloud / a cloud reading a voice'],
  ['signals/01-Time-and-plot.syn','01 · Time and plot','1. Define a sample-rate formula. $t is reader time in seconds.'],
  ['signals/02-Arithmetic-and-scaling.syn','02 · Arithmetic and scaling','+ adds; - subtracts; * multiplies; / divides. Parentheses group operations.'],
  ['signals/03-Products-and-powers.syn','03 · Products and powers','^ is exponentiation inside formulas; outside it remains exponential interpolation.'],
  ['signals/04-Math-and-limits.syn','04 · Math and limits','wave=[=sin(tau*0.5*$t)]'],
  ['signals/05-Lag.syn','05 · Lag','drive=[=clip(8*sin(tau*0.7*$t),-1,1)]'],
  ['signals/06-Filters.syn','06 · Filters','Call one silent expression containing low and high components.'],
  ['signals/07-Amplitude-follower.syn','07 · Amplitude follower',"roll=(n1v0h4e0'8)"],
  ['signals/08-Edges-and-decay.syn','08 · Edges and decay','wave=[=sin(tau*0.8*$t)]'],
  ['signals/09-Sample-and-hold.syn','09 · Sample and hold','wave=[=sin(tau*0.37*$t)]'],
  ['signals/10-Waiting-time.syn','10 · Waiting time','Increasing phase speed produces progressively shorter waiting intervals.'],
  ['signals/11-Coupled-pressure.syn','11 · Coupled pressure',"roll=(n1v0e0'8)"],
  ['signals/12-Living-threshold.syn','12 · Living threshold','$drive=[=…] shared instance / cross pulse decay2 settle'],
  ['control-functions/01-Independent.syn','01 · Independent grains','Independent random draws / per-event duration / probability rests'],
  ['control-functions/02-Correlated.syn','02 · One accent, three consequences','One seeded accent per candidate / correlated gain, filter and pan'],
  ['control-functions/03-Two-waves.syn','03 · Two slow waves','Event-index pitch offset / continuous envelope / GEN composition'],
  ['control-functions/04-Breathing-probability.syn','04 · Breathing probability','Periodic silence probability / candidates retain their temporal slots'],
  ['control-functions/05-Accent-orbits.syn','05 · Accent orbits','Shared accent controls amplitude AND continuous pan speed'],
  ['control-functions/06-Noise-FM.syn','06 · Shared weather, different clocks','Event-rate FM index / continuous filter and gain / separate layers'],
  ['control-functions/07-Cycle-garden.syn','07 · Cycle garden','Transport-cycle macroform / enable Loop / gradual spectral evolution'],
  ['control-functions/08-Morphology.syn','08 · Morphological controls','L-system morphology and GEN share the analytic control evaluator'],
  ['world/01-First-world.syn','01 · First world','Metre coordinates / cube and sphere / free wireframe navigation'],
  ['world/02-Hearing-radius.syn','02 · Hearing radius','hear[12,2] / full-gain reference / finite listening reach'],
  ['world/03-Physical-speakers.syn','03 · Physical speakers','x[spk] / shared metre coordinates / four discrete DBAP outputs'],
  ['world/04-Octophony.syn','04 · Octophony','Eight fixed speakers / mono objects / DBAP / stereo monitor'],
  ['world/05-L-rooms.syn','05 · L rooms and passages','Existing rewriting / metric turtle / connected sound rooms / free travel'],
  ['world/06-Ten-objects.syn','06 · Ten scattered instruments','Ten distinct sound identities / octophonic DBAP / listener reach'],
  ['world/07-Canvas-mode.syn','07 · Original Canvas','!xcanvasmode / preserved pure wireframe renderer'],
  ['world/08-Sims-genetic.syn','08 · Sims genetic creatures','Seeded articulated chains / fixed-step evolution / ordinary DBAP sound'],
  ['world/09-Asset-drop.syn','09 · Drop a GLB','Local IndexedDB originals / fitted named instances / optional animation clips'],
  ['world/10-Sims-parts.syn','10 · Sims moving sound parts','Play-driven motor bodies / gravity / independent moving DBAP voices per segment'],
  ['world/11-Schlemmer-triadic.syn','11 · Triadic ballet, three rooms','Library GLB kunstfigur01 / clip programs on the score clock / siren partials 5:6:7'],
  ['pieces/2026-syNo-Kunstfigur-film/Kunstfigur-film.syn','Kunstfigur · a small film','Six theatrical scenes as sections / cam[] shots as staged listening / z pulse and x distortion'],
  ['world/13-View-light.syn','13 · View 1 · light and fades','view[] / v ramps: fade in, burn, fade to black on the score clock'],
  ['world/14-View-colour.syn','14 · View 2 · colour','view[] / s saturation, c hue rotation, k colorize (self-made tint)'],
  ['world/15-View-focus.syn','15 · View 3 · focus, contrast, invert','view[] / f blur, x contrast, i invert'],
  ['world/16-View-strobe-disruption.syn','16 · View 4 · strobe and disruption','view[] / h strobe locked to the beat, d displacement glitch'],
  ['world/17-Credits.syn','17 · Credits','credits[] / static screens or scroll, role and name lines, shared logos'],
  ['world/18-Three-figures-speak.syn','18 · Three figures speak','Three Library figures / one voice and language per phrase l[@dora:es …] / sprechen while speaking'],
  ['world/19-A-day.syn','19 · A day','env[] sunrise, sunshine, sunset, night: sky, light and soundscape / prosody l[@/whisper …] l[@/shout …] l[@/sad …]'],
  ['world/20-Chimera-face.syn','20 · Chimera, a face timeline','procedural wireframe head / face[] jaw, lips, spread, tongue, tonguey, velum, brow / expression on the score clock'],
  ['world/21-Singing-chimera.syn','21 · Singing chimera','y[hello world] text to vowels / painted articulators / face timeline on the phrase'],
  ['world/21-Director.syn','21 · x& director','One prompt, one scene per loop / bounded operations validated by code / state and hash-chained log in the score'],
  ['world/22-Klee-circulating.syn','22 · Klee, circulating through six planes','klee[] planes on a ring, one continuous square-spiral line, twist/tilt/grow, tubes, a travelling pen with its sound, cam follow[]'],
  ['world/23-Kreislauf-Knaeul.syn','23 · vom Kreislauf zum Knäul','klee[] from the 1931 circuit to the 1932 loose coil and back: gap, coil, noise, smooth as ramps travelling in space and time'],
  ['world/24-Camera-instrument.syn','24 · the camera as instrument','WASD performance: @cam.speed, turn, yaw, y, near, facing map onto pitch, filter, level and feedback; listen[] on entities'],
  ['world/25-Bodies-in-flight.syn','25 · bodies in flight','move[] gravity, bounce, drag and rolling; foley[] materials on every impact; @name.y, @name.hit as written control signals'],
  ['world/26-Kick.syn','26 · kick','bodies bounce off each other and standing things; a walking figure kicks; kick[cam] lets the camera push them; T writes the take as push[]'],
  ['world/27-Terrain.syn','27 · terrain','the ground as a sound read in space: 1 Hz = 1 cycle per km, v metres, p direction; noise, FM warping, terraces; @cam.ground, @cam.slope'],
  ['world/28-Voxel.syn','28 · voxel','a grid as a 3D score: seq[] sculpture played back by scan[], L-system tree under life[], a bitcrushed terrain; note blocks under feet and bouncing bodies'],
  ['world/29-Tunnel-native-texture.syn','29 · Tunnel · native surface','30 s / Loop off / dome camera follows the Blender tunnel / texture[v] scrolls on the surface UV'],
  ['world/30-Tunnel-Hydra-reflections.syn','30 · Tunnel · Hydra reflections','30 s / Loop off / Hydra is the metal environment, not a UV map / roughness and metallic'],
  ['world/31-Helix-Hydra-texture.syn','31 · Helix · Hydra surface','30 s / Loop off / texture[h] on a helix / geometry spin and UV offset share the score clock'],
  ['world/32-Tunnel-quilt.syn','32 · Tunnel · quilt continuity','30 s / Loop off / texture[q] GPU stripe / offset rolls, spin holds the middle third / pan keeps three turns'],
  ['world/33-Tunnel-quilt-onset.syn','33 · Tunnel · quilt onset','16 s / Loop off / q[] stripe / $t scrolls, $o widens each written attack'],
  ['images/dome/particles/01-Grid-size.syn','Particles 01 · dot grid · 1 px to grain','16 s / q[] dot grid / $o widens the dots on each attack / tunnel surface / loop off'],
  ['images/dome/particles/02-L-bursts.syn','Particles 02 · L-system bursts','8 s / L2 tree, 25 events / every attack blooms the dot field / detuned FM bark / loop off'],
  ['images/dome/particles/03-Dots-to-lines.syn','Particles 03 · dots become lines','16 s / $u dissolves the grid into a scrolling band / filter and reverb open with it / loop off'],
  ['images/dome/particles/04-Tunnel-z.syn','Particles 04 · particles in the tunnel','16 s / $t scrolls the dots in u and v / texture offset and tunnel depth move them in z / spatial pan / loop off'],
  ['images/dome/particles/05-Geometry-particles-lines.syn','Particles 05 · geometry → particles → lines','16 s / lines open, a dot field takes over and closes into faster lines / FM cascade and detuned fifth / loop off'],
  ['images/dome/shaders/01-Feedback.syn','Shader 01 · feedback','16 s / v[shader[]] GLSL layer / iChannel0 previous frame / $o and $v / detuned FM chain / loop off'],
  ['images/dome/shaders/02-Shadertoy-compatible.syn','Shader 02 · Shadertoy-compatible','16 s / mainImage + iGlobalTime + texture2D / iChannel0 feedback / eight-note filter phrase / loop off'],
  ['effects/convolution/01-Dry-to-convolved.syn','Convolution 01 · dry to convolved','16 s / two buses / glass IR crossfade / dry out, wet in'],
  ['effects/convolution/02-Convolved-to-dry.syn','Convolution 02 · convolved to dry','16 s / two buses / glass IR / wet out, dry in'],
  ['effects/convolution/03-Filter-before-IR.syn','Convolution 03 · filter before IR','16 s / two filtered buses / glass convolution / crossfade'],
  ['effects/convolution/04-Cloud-to-IR.syn','Convolution 04 · cloud to IR','16 s / M? cloud into glass convolution / dry bass floor'],
  ['effects/convolution/05-Two-convolved-layers.syn','Convolution 05 · two convolved layers','16 s / two convolved buses / filter and volume crossfade'],
  ['images/dome/transitions/01-Frontier.syn','Transitions 01 · frontier','24 s / $u is a place along v / dots ahead, scrolling band on the edge, helical stripe behind / index, filter and reverb share the gate / loop off'],
  ['images/dome/transitions/02-Shared-phase.syn','Transitions 02 · shared phase','24 s / tunnel ride arrives at a helix / one turn shared by stripe, UV offset and spin / loop off'],
  ['images/dome/transitions/03-Displacement.syn','Transitions 03 · displacement','24 s / the helical stripe shifts the dot grid inside one q[] / $u is the shift / loop off'],
  ['images/dome/transitions/04-Gates.syn','Transitions 04 · gates','40 s / or, and, diff, xor, blend / one dot grid and one helical stripe / five equal slices / loop off'],
  ['pieces/1934-Anton-Webern-op-24/00-Pitch-classes-first-steps.syn','Pitch classes · first steps','[pc 0] / twelve numbers, t and e / octave clef / + - / names / ! < +n / a row from one cell'],
  ['pieces/1934-Anton-Webern-op-24/Reihe.syn','REIHE · the row made audible','Webern op. 24 cell → row → four forms → the 144-note matrix → canon → aggregate / coda with Schoenberg and Berg / every form named where it sounds'],
  ['pieces/2026-syNo-Latensal/Latensal.syn','LATENSAL · a film','two minutes: English and Norwegian, terrain outside and a hall inside, @varda @godard @tarkovsky cameras, diegetic and extra-diegetic music, blackouts, one second of silence, title plate and credits'],
  ['effects/01-Reverb-roomsize.syn','01 · Reverb & roomsize','Independent wet mix and acoustic decay time / r1,12 cathedral / r8,0.4 chamber'],
  ['rhythm/13-Euclidean-breaks.syn','13 · Euclidean breaks','E(3, 8) tresillo on synthesized drumset / directional rhythm operators'],
  ['rhythm/14-Strudel-layers.syn','14 · Strudel layers','Remote GitHub strudel.json repository samples / parallel polyphonic layer comma'],
  ['rhythm/15-Soli-drumset.syn','15 · Soli drumset, bass & pads','Discriminated drumset stems, [m …] clef bass / per-cell filter sweep 31f9>1 / Cmd+\' § soloing'],
  ['effects/02-Tuning-root-pitches.syn','02 · Tuning root note names','oC3 / oC4 / oA220 / oEb3 / oF#2 root definitions with uMIN / uMAJ / uDOR'],
  ['effects/03-Strudel-triangle-study.syn','03 · Strudel triangle study','Tidal/Strudel pattern in syNo / uMIN oC3 / 10s roomsize decay'],
  ['effects/04-Bus-room-and-delay.syn','04 · Bus room & delay','Shared bus / 12s room / tempo-synced eighth-note echo'],
  ['effects/05-Chopper-partner-crackle.syn','05 · Chopper partner and crackle','Closed half plays another sound / talea clock / n4 crackle'],
  ['effects/06-Freeverb.syn','06 · FreeVerb','convolution vs FreeVerb A/B rooms / damp and wet return / SC NRT rooms'],
  ['effects/07-Measured-delay.syn','07 · Measured delay','dn1 / dn8 / dn3 / dotted figures / additive meter / buses and ramps'],
  ['chords/10-Biomorphic-growth.syn','10 · Biomorphic growth in chords','G phyllotaxis / A apomixis / H apical dominance / S stolon in harmonic fields'],
  ['chords/11-Arpeggio.syn','11 · Arpeggio orders',"'arp straight / down / looped / written order / obbligato / seeded random"],
  ['chords/09-Random-and-unions.syn','09 · Random chords and unions','?/? random chord and bass / ?+? chord union / c+g/e composite collections'],
  ['chords/vogler/01-Diminished-departure.syn','01 · Diminished departure','Four fixed voices / chromatic bass / diminished-first schema'],
 ['chords/vogler/02-Omnibus-comparison.syn','02 · Omnibus comparison','Ordinary vs diminished links / identical registers / independent lines'],
 ['chords/vogler/03-Alberti-wheel.syn','03 · Alberti wheel','Same harmonic path / redistributed hands / d7'],
 ['chords/vogler/04-Three-in-one.syn','04 · Three in one','Trinitarian harmony / 1:3:5 / emerge, fuse, unfold'],
 ['chords/08-Suspended-alterations.syn','08 · Suspended alterations','Two supplied progressions / sus2 bass / minor11 / major9 / #9+#5'],
 ['chords/07-Named-collections.syn','07 · Named collections','chordTym=[n ...] / active tuning / reusable harmony'],
 ['chords/macroharmony/01-Remembered-fields.syn','01 · Remembered fields','Same chords / different order / seven-note regions vs rapid circulation'],
 ['chords/macroharmony/02-Whole-pent-whole.syn','02 · Six five six','Whole-tone -> pentatonic -> whole-tone / one reusable pattern'],
 ['chords/macroharmony/03-Gaps-and-options.syn','03 · Gaps and options','Diatonic / whole-tone / octatonic / hexatonic reservoirs'],
 ['chords/macroharmony/04-Polyphonic-reservoir.syn','04 · One reservoir three bodies','Three timbral layers / one Dorian field / independent controls'],
 ['chords/macroharmony/05-Growing-penumbra.syn','05 · Growing penumbra','Mother / apomictic daughters / phyllotaxis / just tuning'],
 ['chords/01-First-chord.syn','01 · First chord','One bar / pad default / 60 BPM'],
 ['chords/02-Bass-inversions.syn','02 · Bass and inversions','Slash bass / non-chord bass / nearby voices'],
 ['chords/03-Alterations.syn','03 · Altered chords','7 / 7+ / 9- / 5+ / 11+ / 13+ / flats'],
 ['chords/04-Timbral-hands.syn','04 · Timbral hands','FM / sustained controls / shared processing'],
 ['chords/05-Progression.syn','Chords · two hands','[c ...] / pad default / inversions / altered extensions'],
 ['chords/06-Growth.syn','Chords · harmonic growth','Growth inside a changing chord field / FM / shared return'],
 ['Effects-paths.syn','Control paths · through the middle','Three or more waypoints in frequency, FM, filter, pan, reverb, delay and chopper'],
 ['A-capsule-motif.syn','A · detached inheritance','A whole motif inside each maternal/daughter capsule · N/U/D'],
 ['autocode/08-A-rhythmic-birth.syn','A& · rhythmic and timbral births','Proportional daughter rhythm · probability rests · related new timbres'],
 ['autocode/09-Development-stages.syn','09 · Development (stages)','Ontogenetic growth · !&dev · free &[directive](...)'],
 ['autocode/10-Formal-macroform.syn','10 · Formal macroform (;&)','Formal branching · !&dev · ;&[directive] and living ;&'],
 ['autocode/11-Parametric-time-agent.syn','11 · Parametric & time (&)','In-place loci · !&dev · time \'& and parameters f& p& i&'],
 ['autocode/12-Lyrics-seed-directive.syn','12 · Lyrics & seed directive','Lyric realization · !&dev · l_[seed words &[instruction]] with vocoder'],
 ['autocode/13-Hydra-audiovisual-agent.syn','13 · Hydra audiovisual (&)','Audiovisual co-evolution · !&dev · h&[directive][...] + musical scope'],
 ['autocode/14-Section-dynamic-agents.syn','14 · Dynamic section &k:n[...]','Per-section regimes · !&dev · &0:3[prompt] and &0:2\'5[prompt]'],
 ['autocode/agentic-laws/01-Law-1-1-variation.syn','Law 1.1 · variation and repetition','A cell, its variations, and an &3 invitation'],
 ['autocode/agentic-laws/02-Law-2-deviation.syn','Law 2 · deviation and return','A A B A: contrast becomes form only when the return is audible'],
 ['autocode/agentic-laws/03-Law-3-saturation.syn','Law 3 · saturation and reset','Accumulate, saturate, then a new low premise'],
 ['autocode/agentic-laws/04-Law-4-information.syn','Law 4 · information and context','Period / varied motif / noise field: Galanter\'s middle complexity'],
 ['autocode/agentic-laws/05-Law-5-order-entropy.syn','Law 5 · order, entropy, new order','A plain cell, a dense field, a new plain cell'],
 ['autocode/agentic-laws/06-Law-6-silence.syn','Law 6 · strategic silence','A one-second gap at a phrase edge, not a fade'],
 ['autocode/agentic-laws/07-Law-7-articulation.syn','Law 7 · articulation and ornament','Same pitch, staccato then sustained, with one appoggiatura'],
 ['autocode/agentic-laws/08-Law-8-mass.syn','Law 8 · mass and tutti','Nine voices and a grain cloud: mass, not homophony'],
 ['autocode/agentic-laws/09-Host-law-1-keep-making-music.syn','Host law 1 · keep making music','The one-second vertical seed: a mass, not a form; repair creates span'],
 ['autocode/agentic-laws/10-Host-law-2-human-formulas.syn','Host law 2 · human formulas','Only the delegated slot may move; the phrase is the contract'],
 ['autocode/agentic-laws/11-Host-law-3-protect-growth.syn','Host law 3 · protect growth','A scoped group is editable and never replaced'],
 ['autocode/agentic-laws/12-Per-line-modes.syn','Per-line modes · !&dev, !&accu, !&dir','A mode prefix scopes one line; the next line keeps the patch default'],
 ['autocode/agentic-laws/13-Agentic-test.syn','Agentic test · dev form + accu layers','A 7-second playground: !&dev form region + !&accu per-line layers'],
 ['autocode/agentic-laws/14-Major-to-monster.syn','Major scale → panegyric monster','A simple 8-second C-major seed that Development must turn into a tutti monster'],
 ['spatial/07-Room-organism.syn','07 · Biome in a room','Metres / room-shaped growth / physical bodies + contour'],
 ['spatial/08-Raw-path.syn','08 · Four wires, three places','Multi-hop raw p / co-located speakers retain separate IDs'],
 ['spatial/09-Layout-desk.syn','09 · Layout desk','Stereo / raw rings / surround / overhead presets · compare roles'],
 ['spatial/01-Raw-speakers.syn','01 · Raw speakers','One signal per output · explicit IDs · no spatial algorithm'],
 ['spatial/02-Raw-crossfades.syn','02 · Across the wires','p[o1>2] · raw linear output crossfades'],
 ['spatial/03-XYZ-trajectories.syn','03 · XYZ trajectories','p[423>111] / component ramps / DBAP'],
 ['spatial/04-Output-matrix.syn','04 · Output matrix','Direct output gains · no normalization'],
 ['spatial/05-Shared-return.syn','05 · A return between objects','Whole feedback bus · reverb / chop / raw output crossfade'],
 ['spatial/06-Forest-and-room.syn','06 · Forest beside the room','Eight outputs · parameter mappings independent of spatial p'],
 ['Stocky-ramps.syn','Stocky · ramp rooms','Shared v contours / strong horizontal pinch / implicit section names / detachable FOLD'],
 ['Named-sections.syn','Three rooms · named sections','!t title / ;intro / Cmd brackets / Stocky score / F follow'],
 ['Random-choices.syn','Random · exact choices and ranges','Space = comma / colon = continuous / frequency, time and controls'],
 ['buses/04-Shared-duration.syn','Shared duration · seven tones','One bus gesture / missing gates inherit / written durations retained'],
 ['pieces/1953-1954-Karlheinz-Stockhausen-Elektronische-Studien/Studie-II-Hajdu.syn','II · Hajdu realization (approximate)','380 mixture events / 1,900 sinusoids / shared chamber / ~2:56'],
 ['pieces/1977-John-Chowning-Stria/examples/01-Parallel-FM.syn','01 · Parallel FM','Two modulators summed into one carrier · analysis'],
 ['pieces/1977-John-Chowning-Stria/examples/02-Nested-FM.syn','02 · Nested FM','Colon cascades inside a parallel group · five oscillators'],
 ['pieces/1977-John-Chowning-Stria/examples/03-Golden-Spectrum.syn','03 · Golden spectrum','uGOL9 / uGOL18 pseudo-octave · two golden modulators on 550 Hz'],
 ['pieces/1977-John-Chowning-Stria/examples/04-GEN-Time-Warp.syn','04 · GEN time warping','[func;attack,decay] LINEN pointer and an arbitrary pointer function'],
 ['pieces/1977-John-Chowning-Stria/examples/05-Frequency-Skew.syn','05 · Frequency skew','One multiplier moves the whole FM graph · contrast with carrier vibrato'],
 ['pieces/1977-John-Chowning-Stria/examples/06-T466-Reference.syn','06 · T466-1 reference','Baudouin Table 3 element · documented mapping · four raw gains'],
 ['pieces/1977-John-Chowning-Stria/examples/07-Quadraphony.syn','07 · Quadraphony','Four independent output gains · historical FL/FR/RR/RL values'],
 ['pieces/1977-John-Chowning-Stria/examples/08-Recursive-Event.syn','08 · Recursive event','EVENT2 relationships as an L-system · not the recovered SAIL source'],
 ['pieces/1977-John-Chowning-Stria/examples/09-Historical-Reverb.syn','09 · Historical reverb','Send structure and section timing · topology not reproduced'],
 ['pieces/1977-John-Chowning-Stria/examples/10-Quadraphony-stereo.syn','10 · Stereo fallback','The same two golden modulators without a speaker layout'],
 ['pieces/1977-John-Chowning-Stria/Stria-CCRMA.syn','Complete reconstruction · 383 elements / 949 s','383 elements · 949 s · four raw outputs · the full piece'],
 ['pieces/2007-Julian-Rohrhuber-Sturmian/Sturmian-constellation.syn','Sturmian constellation · a syNo reading','Morphism 0→01, 1→0 / eight depths / beat 0.27 s / resonators, not a UGen port'],
 ['pieces/2002-Trevor-Wishart-Imago/Imago-genome.syn','Imago · genome','0.089 s of glass / 223 wavesets / the material of the whole piece'],
 ['pieces/2002-Trevor-Wishart-Imago/Imago-spectral.syn','Imago · spectral','glass genome through X: freeze, blur, stack, scatter and a bus freeze ramp'],
 ['pieces/2002-Trevor-Wishart-Imago/Imago-stretches.syn','Imago · stretches','Paulstretch on the genome / progressive, bells, attack and tail, noise band'],
 ['pieces/2002-Trevor-Wishart-Imago/Imago-paragraph-1.syn','Imago · paragraph 1','Six phrases in current syntax / motif, circling, accelerando, fugu, cauldron, birds'],
 ['tunings/16-Absolute-Hz.syn','Absolute Hz · one table','u[f ...] / exact discrete frequencies / indexed voices / growth'],
 ['pieces/1953-1954-Karlheinz-Stockhausen-Elektronische-Studien/After-Studie-I.syn','After I · original syNo study','Original procedural study / pure sine spectra / 42 s / not a score reconstruction'],
 ['pieces/1953-1954-Karlheinz-Stockhausen-Elektronische-Studien/After-Studie-II.syn','After II · original syNo study','Five-tone mixtures / hear only the chamber tail / original schedule'],
 ['pieces/2026-syNo-Perceptual-growth/Perceptual-growth.syn','Perceptual growth · three-minute dome study','180 seconds / six linked scenes / advanced growth excitations and native perceptual fields / shared controls, direct audio sends and smooth fades'],
 ['pieces/2026-syNo-Soft-machines/Soft-machines.syn','Soft machines · lyric song','2:40 / 144 BPM / psytrance-vaporwave / original lyrics / cinema captions'],
 ['pieces/2026-syNo-Cancion-integrada/Cancion-integrada.syn','Cancion integrada · song architecture','120 BPM / 80 bars / verse-chorus-solo / chords, voice, lead and electronic layers'],
 ['lyrics/04-Cinema.syn','Cinema · yellow lyric subtitles','l_ / synchronized verse cues / raw-to-vocoder w blend'],
 ['lyrics/05-Gregorian-Kyrie.syn','Gregorian · Kyrie (approximation)','D dorian chant / y[] vowels, noise consonants, breath / cathedral bus reverb'],
 ['buses/01-Output-desk.syn','Output desk · named functions','Eight minimal chains / comment-uncomment / explicit feedback'],
 ['buses/02-Parallel-machines.syn','Parallel machines · nested chains','Three instruments / independent branches / shared output mix'],
 ['buses/03-Return-and-voice.syn','Return and voice · shared chain','Feedback / local singing / branch pan / post-return filter'],
 ['lyrics/01-Voice.syn','Voice · first verse','Local Kokoro / literal text / timed phrase / effects'],
 ['lyrics/02-Singing.syn','Singing · continuous verse','One verse across a tuned carrier melody / vocoder'],
 ['lyrics/03-Written-prosody.syn','Written prosody · word by word','Exact word or syllable gates / musical figures / relative waits'],
 ['pieces/2026-syNo-Pulse-rows/Pulse-rows.syn','Pulse rows · drum-and-bass primer','170 BPM / instrument rows / intro → groove → breaks → drops → outro'],
 ['PLAY-values.syn','PLAY · keyboard and touch','Cmd E / Q-A pairs / eleven values from cursor / custom faders'],
 ['Sections.syn','Sections · ; and relative waits','Parallel growths / finite repetitions / next section / overlapping tails'],
 ['G-generator-morph.syn','Generator morph · @g','Ordered harmonic blends · s/t/a/q and all 16 FM pairs'],
 ['Feedback-primer.syn','Start here · feedback desk','16 minimal comment/uncomment cases · one file · also in Help'],
 ['autocode/08-Growing-organism.syn','Growing organism · keep the past','Accumulate layers · !&accu · earlier music and loop remain intact'],
 ['Feedback-fm-output-fade.syn','FM feedback · whole-output fade','FM excitation / return / reverb / postfix bus volume'],
 ['Feedback-nested-group-chain.syn','Nested groups · shared chain','Two returns / shared chop / reverb / final fade'],
 ["autocode/01-G-phyllotaxis.syn", "G& · phyllotaxis", "Interlaced tuned cells · G234&"],
 ["autocode/02-A-apomixis.syn", "A& · apomixis", "Paired timbral clones · A143&"],
 ["autocode/03-S-stolon.syn", "S& · stolon", "Spatial cells, rests and echoes · S342&"],
 ["autocode/04-H-apical.syn", "H& · apical dominance", "Low stem and upper FM buds · H433&"],
 ["autocode/05-R-tropism.syn", "R& · tropism", "Opposing pan / frequency trajectories · R254&"],
 ["autocode/06-K-colonisation.syn", "K& · colonisation", "Sparse cells and noisy attractors · K354&"],
 ["autocode/07-L-living-grammar.syn", "L& · living grammar", "Mutate productions, turns and branches · FM / noise"],

 ['Growth-scoped.syn','Growth · parenthesized scopes','G234 and H123 grow only their own material'],
 ["Variables-pan.syn","Variables · crossing pans","Untimed transitions follow each note gate · two clonal growths"],
 ['Pitch-positions.syn', 'One n · pitch positions', 'One-based positions · nested subdivisions · octave registers'],
 ['Questions-in-cells.syn', 'Questions inside cells', 'Random pitch / time / chopper · nested rhythm'],
 ['Mutation-local.syn', 'Autocode · local G', 'Visible and reversible cell mutation · open Agents to monitor'],
 ['Mutation-agent.syn', 'Autocode · agentic &G', 'Opt-in AI region · existing gateway · monitor in Agents'],
 ['Input-delay.syn', 'Input · delay', 'i = i1 · input trim · 30-second microphone study'],
 ['Input-chop.syn', 'Input · chopper', 'ih3 · channel 1 · gated input and reverb'],
 ['inputs/01-MIDI-list.syn', 'MIDI · list and select an input', '!mlist comments · !mdev4 / !mdev=4 · activity LED'],
 ['inputs/02-MIDI-instrument.syn', 'MIDI · score-timbre instrument', 'instA=sm1nvm1v · call instA · note/velocity · \'m1g holds while the key is down'],
 ['inputs/03-MIDI-arp.syn', 'MIDI · arpeggiated instrument', 'arp inside the definition · live template'],
 ['inputs/04-MIDI-invert-note.syn', 'MIDI · invert the note', 'm1.n! · 127 − note'],
 ['inputs/05-MIDI-cross-map.syn', 'MIDI · cross-map note and velocity', 'm1.V pitch · m1.N volume'],
 ['inputs/06-MIDI-invert-velocity.syn', 'MIDI · invert velocity', 'm1.v! · 9 − velocity'],
 ['inputs/07-MIDI-live-controllers.syn', 'MIDI · live controllers', '}r2fm1.b wheel / f5:m1.b,2 / m1.cc74 knob / m1.a pressure / m1.v / m1.n'],

 ["A234-starter.syn","A234 · first compact growth","Three digits = N/U/D · exact equivalences in comments"],
 ["Compact-forest.syn","Compact forest · A234 G442 H532","Three tuning scopes · compact growth controls"],
 ["tunings/00-Scale-desk.syn", "00 · Scale desk", "All aliases + extended cents / ratios catalog · swap one u line"],
 ["tunings/01-One-growth.syn", "01 · One scale, one growth", "First quantized canopy · compare uJMA / uPTH / u31"],
 ["tunings/02-Degrees-and-space.syn", "02 · Hear the degrees", "Eight scale degrees, then the same tuning in an apical growth"],
 ["tunings/03-Comma-drift.syn", "03 · Comma drift", "Two clonal populations separated by 81/80"],
 ["tunings/04-Two-scales.syn", "04 · Two scales", "Pythagorean sine / just-major triangle · same root"],
 ["tunings/05-Three-scales.syn", "05 · Three scales", "19 EDO / 31 EDO / just minor · G / H / R"],
 ["tunings/06-Four-scales.syn", "06 · Four-scale forest", "Four simultaneous populations · G / A / S / K · s / t / a / q"],
 ["tunings/07-Pelog-Slendro.syn", "07 · Two unequal grids", "Pelog / Slendro cents · nearest eligible branch traversal"],
 ["tunings/08-Hexany.syn", "08 · Hexany branches", "Six just degrees · apical depth-first / breadth-first dialogue"],
 ["tunings/09-Tritave.syn", "09 · Beyond the octave", "Bohlen-Pierce versus 3/1 custom ratios · two roots"],
 ["tunings/10-Harmonic-noise.syn", "10 · Pitch and grain", "Harmonic tuning / noise timbre mapped by growth XYZ"],
 ["tunings/11-Custom-cents.syn", "11 · Build a tuning", "User cents in two contrasting growth traversals"],
 ["tunings/12-Polytuned-cells.syn", "12 · Four tuned cells", "Four scales / four pulse lengths / rests / nested tuplets"],
 ["tunings/13-Tuned-forest-and-cells.syn", "13 · Forest with rhythmic undergrowth", "Three quantized growths + three tuned cells · independent timing / FM / noise"],
 ["tunings/14-Four-worlds.syn", "14 · Four worlds in motion", "Advanced · four tuning systems / four growths / three time-warped cells"],
 ["rhythm/01-Pulse.syn", "01 · A pulse", "Four identical pitches · hear note durations"],
 ["rhythm/02-Rests.syn", "02 · Rests and accents", "A four-beat cell · ~ is silence · aligned intensity accents"],
 ["rhythm/03-Nested.syn", "03 · Divide a pulse", "Duple / triplet / quintuple subdivisions in one line"],
 ["rhythm/04-Three-against-four.syn", "04 · Three against four", "Both layers fill the same four beats · exact beat fractions"],
 ["rhythm/05-Spatial-cells.syn", "05 · Spatial cells", "Visible spacing as rhythm · ixi-inspired two-row score"],
 ["rhythm/06-Polymeter.syn", "06 · Five against eight", "Five-note pitch list / eight accents · 40-step return"],
 ["rhythm/07-Homorhythm.syn", "07 · Together / apart", "Three voices share onsets while their notes and timbres diverge"],
 ["rhythm/08-Continuous-timbre.syn", "08 · Rhythm inside a sustained sound", "No oscillator retriggers · volume cells / FM / smooth filter"],
 ["rhythm/09-Time-warp.syn", "09 · Time in transition", "Accelerando / ritardando · durations interpolate per cell"],
 ["rhythm/10-Rhythm-and-growth.syn", "10 · Cells beneath a canopy", "Two tuned arpeggiators + quantized growth + noise rhythm"],
 ["rhythm/11-Future-canon.syn", "11 · Mutable canon", "Three cells · two named future rotators · three tuning systems"],
 ["rhythm/12-Transitional-polyphony.syn", "12 · Moving matter", "Advanced · five voices / time warps / smooth FM, filter, pan and chop"],
 ["rhythm/16-Gradual-phase.syn", "16 · Gradual phase", "F slides a named cell in continuous time · whole cells equal !f rotation"],

 ['tuning/Equal-divisions.syn','31 EDO','Equal divisions · scale-degree sequences'],
 ['tuning/Just-major.syn','Just major','uJMA · exact ratios · articulated FM'],
 ['tuning/Custom-cents.syn','Custom cents','u[0 100 200 500 600] · continuous voice'],
 ['tuning/Bohlen-pierce.syn','Bohlen–Pierce','uBPJ · explicit 3:1 period'],
 ['tuning/Custom-period.syn','Custom period','Ratio list · explicit tritave'],
 ['sequences/Continuous.syn','Continuous timbre','!sc · living voice · independent parameter lengths'],
 ['sequences/Articulated.syn','Arpeggiator','!sa · one ADSR per step'],
 ['sequences/Tuplets.syn','Nested tuplets','Three inside one pulse · note-value durations'],
  ['sequences/Per-cell-effects.syn','Per-cell effects · sweeps inside a step','40f9>1 / 40p-1<1 / 40v3^7 / stepped ramps vs articulated voices / sample cells'],
  ['orchestral/04-keyboard/piano/piano.syn','Piano · sample instrument','04 keyboard / sample instrument / alias pno / pad chords / sample note list'],
  ['orchestral/05-free-reeds/bandoneon/bandoneon.syn','Bandoneon · sample instrument','05 free reeds / sample instrument / alias ban / register variabilities / p–mf–f dynamics / unique mechanical sounds'],
  ['orchestral/05-free-reeds/bandoneon/Fuga-y-Misterio.syn','Fuga y Misterio · Astor Piazzolla','144 BPM / sujeto completo hasta el contrasujeto / bandoneón / versión completa + comprimida por unidad mínima'],
  ['orchestral/06-plunged/18-gt.syn','18-gt · classical guitar','physical model · harmonic string modes / pluck position bridge→soundhole / nylon / strummed chords'],
  ['orchestral/10-vocal/choir/choir.syn','Choir · sample instrument','10 vocal / sample instrument / alias cho / stateful vowels / chord articulations / volume dynamics'],
  ['orchestral/20-string/19-vl.syn','19-vl · violin','bow-contact harmonic law / sul ponticello ↔ sul tasto / arco and pizz / marked phrase'],
 ['sequences/Spatial.syn','Spatial score','!sx · spaces as silent steps'],
 ['pieces/2026-syNo-Reich-future/Reich-future.syn','Reich · Piano Phase','Two piano cells · F gradual phase · 600 s full circle'],
 ['pieces/1985-Gyorgy-Ligeti-Desordre/Desordre.syn','Desordre pour piano','1064 eighths · held contour with v · rising eighths under each step · pno'],
 ['Growth-compact.syn','Growth writing','Compact and precise controls · XYZ routing · DFS / BFS'],
 ['L-compact.syn','L · compact','Three digits · generations / angle / taper'],
 ['pieces/2026-syNo-Linaje/Linaje.syn','Linaje · one cell, a swarm, a family','72 s · cell → 24-node swarm @pov>mj_ ^[f r] → five forms → resonator coda · loop off'],
 ['pieces/2026-syNo-Confluencias/Confluencias.syn','Confluencias','Six parts · 4:00 · 3–10 voices · play once'],
 ['pieces/2026-syNo-Corte-cero/Corte-cero.syn','Corte Cero','2:00 · 160 BPM · evolving feedback / sub pressure · play once'],
 ['pieces/2026-syNo-Oneiric-yaxu/Oneiric-yaxu.syn','Oneiric · full yaxu breaks','2:00 · 32 clean-breaks · vaporwave irregular euclid · just-intonation drift · vocoder · play once'],
 ['advanced/01-Functions.syn','Functions · reusable GEN time tables','name=[t:v ...] / apply as v4[amp] i8[bite] / MUSIC V GEN recovered'],
 ['advanced/02-Sample-vocoder.syn','Sample vocoder · break drives a carrier','s[...]:s110 / break as modulator / w dry-wet / tuned rhythmic drone'],
 ['advanced/03-After-Fracture.syn','After Fracture · three-operator cascade FM','carrier:mod:sub nested FM / GEN envelopes on both indices / play once'],
 ['advanced/04-Scrub-tape.syn','Scrub · read a sample like a tape loop','position list after a sample / hold, speed, repeat / github:owner/repo shorthand'],
 ['advanced/09-Stretch-paul.syn','Paulstretch · extreme spectral stretch','!stretch=paul / per-step ~factor / seeded phases'],
 ['advanced/10-Stretch-wsola.syn','WSOLA stretch · pitch-preserving','!stretch=wsola / per-step ~factor / moderate factors'],
 ['advanced/11-Scrub-glides-and-chance.syn','Scrub · glides and chance','speed glides > ^ / stretch+transpose ~f:s / per-step ~p ~w / seeded ?[...] / local /samples'],
 ['advanced/12-Inversion.syn','Inversion · one gesture on any structure','! flips polarity of a sound, sample, cloud, group or named call; two inversions restore'],
 ['advanced/13-Forms.syn','Forms · inheritance with slot overrides','child = base[f6 r2] inherits base and overrides only the written slots; base[] is an alias'],
 ['advanced/14-Form-family.syn','Form family · one phrase, five preparations','one phrase inherited by forms with filter, space, gate and pan overrides; t7/t12 transpose the family, then one form grows into a lineage'],
 ['advanced/15-Form-instrument.syn','Form instrument · a parameterized voice','base=s*\'*; bright=base[f7] plays bright220,0.5 at any pitch and gate; t composes'],
 ['effects/convolution/00-Colon-mirror.syn','Convolution 00 · the colon mirror','s440:[repo ir] convolves with a sample IR / cross-synthesis / coexists with FM'],
 ['advanced/06-Filters.syn','Filters · f / fh / fb + vowels','low/high/band-pass, 0..9 or Hz, sequenceable / f[a e i o u] formant filter'],
 ['advanced/07-Feedback-PM.syn','z · pulse PM and x · distortion','the SC tweet and the open z voice (j jump, y memory, ~ phase source, i index) / x curves 0–7 with amp, fuzz, octave and cabinet'],
 ['advanced/08-Metal-solo.syn','22-mt · classic heavy metal solo','18-gt steel string through x / gallops and power chords / pentatonic lead / black-metal drum grid after Live Eternal'],
  ['advanced/09-Live-eternal-generative.syn','live · seeded black-metal grid','After Live Eternal / seeded ? choices and ~? ghosts / repeat counts / random chord-tone melody'],
  ['advanced/10-Vocal-tract.syn','vocal · a reduced singing tract','y[vowels]pitch / glottal source + vowel formant tract / minimal slice before the waveguide'],
  ['rhythms/01-Discrete.syn','discrete · the smallest rhythm','four degrees, one per cell / total vs cells / the reference for every later study'],
  ['rhythms/02-Talea.syn','talea · grid independent from notes','x onset . rest X accent x. staccato / two parallel layers / LCM period'],
  ['rhythms/03-Euclidean.syn','euclidean · evenly spread onsets','k,n,rotation / the same notes as a distribution / articulation still applies'],
  ['rhythms/04-Repetition.syn','repetition · repeat and rotate','(…)N is repetition, not grouping / the pitch list is the memory'],
  ['rhythms/05-Portamento.syn','portamento · one gesture, not four attacks','!sc today / the line starts and stops / later a portamento mark on the group'],
  ['rhythms/06-Nested-randoms.syn','nested randoms · a local surprise','?N[…] is conditional on slots / seeded / cannot change how many slots exist'],
  ['rhythms/07-Hyper-speculation.syn','hyper-speculation · ruin the scale','euclidean + conditional octaves + growth density + glide / orthogonal layers, seeded'],
  ['simulation/00-Noise-bursts.syn','noise · continuous, periodic, irregular','Dry white noise / h chopper / asynchronous noise bursts / damped body comparison'],
  ['simulation/01-Friction-grasp.syn','friction · grasp and slide','Broadband contact impulses / damped modes / asynchronous slip density / pressure-controlled band-pass'],
  ['simulation/02-Rain-on-glass.syn','rain · drops on glass','Asynchronous short noise impacts / fixed glass modes / fine distant spray'],
  ['simulation/03-Fire-lapping.syn','fire · lapping, hiss and crackle','Shared heat contour / low turbulence / gas hiss / irregular exponentially decaying fractures'],
  ['simulation/04-Bubble-column.syn','bubbles · water column','Irregular damped cavity glides / moving water band / seeded size and location'],
  ['simulation/05-Insect-field.syn','insects · field chirps','Two asynchronous calling fields / longer chirps with internal 43 and 57 Hz amplitude motion'],
  ['simulation/06-Wind-around-a-corner.syn','wind · around a corner','Linked gust level and spectral opening / narrow corner resonance / continuous air'],
  ['simulation/07-Rebound-materials.syn','rebounds · wood and metal','One decreasing restitution gesture / two modal bodies / coupled written timing and impact levels'],
  ['simulation/08-Creaking-panel.syn','panel · regular and irregular slip','Same load and density paths / synchronous versus asynchronous impulses / fixed panel modes'],
  ['simulation/09-Rotor-distance.syn','rotor · open and screened','Shared speed contour / blade-pass amplitude modulation and motor pitch / open versus muffled room'],
  ['simulation/10-Footsteps-surfaces.syn','footsteps · timber and gravel','Same six-step gait and heel-to-toe timing / damped timber versus granular gravel'],
  ['simulation/11-Bell-contact.syn','bell · soft and hard contact','One modal body and strike gesture / longer dark contact versus short bright contact'],
  ['simulation/12-Conditioned-signals.syn','12 · Conditioned signals','Raw voice samples / amplitude follower / coupled pressure at audio rate'],
  ['simulation/13-Threshold-contacts.syn','13 · Threshold contacts','Hysteretic crossings / triggered release / energy from the previous waiting interval'],
  ['pulse-modulation/01-Pulses.syn','PM 01 · pulses and carrier','z[rates] / one to eight trains / no pulses / stereo pairs'],
  ['pulse-modulation/02-Jump.syn','PM 02 · the jump','j signed ±Hz per pulse / defaults with and without pulses'],
  ['pulse-modulation/03-Memory.syn','PM 03 · the memory','y T60 seconds / y~ follows the loop / feeds the jump'],
  ['pulse-modulation/04-Phase.syn','PM 04 · phase and index','~ self / ~m memory / ~n noise / i rampable'],
  ['pulse-modulation/05-Reference-tweet.syn','PM 05 · the reference tweet','legacy positional vs open commands / same audio'],
 ['physics/01-Bronze-key.syn','Bronze key · free–free bar modes','k588 / inharmonic modes 1 : 2.757 : 5.404 : 8.933 / strike position removes even modes'],
 ['physics/02-Key-rattle.syn','Key rattle · the seven parameters','f0 · modes · material · strike · ring · velocity · density / a sonaja of impacts'],
 ['physics/03-Materials.syn','Materials · bronze steel glass wood','one geometry, four dampings / the same key as clang, ring, bell and knock'],
 ['physics/04-Key-chorale.syn','Key chorale · a piece','just keys, rattle, pad and bass / four sections / Loop off'],
 ['physics/05-Sonaja-study.syn','Sonaja study · a piece','the key rack as a drum kit / wood drums, bronze bells, glass shimmer / five sections'],
 ['G-phyllotaxis.syn','Golden canopy','G · phyllotaxis'],
 ['B-boids-flock.syn','Boids · Reynolds flock','B · separation / alignment / cohesion in the FOLD cube · compact and full long form'],
 ['A-apomixis.syn','Clonal drift','A · apomixis'],
 ['S-stolon.syn','Stolon','S · runners and ramets'],
 ['H-apical.syn','Apical dominance','H · inhibited lateral buds'],
 ['R-tropism.syn','Tropism','R · moving attractor'],
 ['K-colonisation.syn','Roots','K · colonisation'],
 ['Forest.syn','Forest','Three parallel growths · FM canopy / noise roots / mutable vines · pinch zoom'],
 ['L-tree.syn','L · Tree','Bracketed grammar · branching noise and FM · 25°'],
 ['L-leaf.syn','L · Leaf','Bilateral veins · spine and tips · noise / complex timbres · 55°'],
 ['L-rewriting.syn','L-system','L · rewriting / musical bindings'],
 ['L-spectral-branching.syn','L · Spectral branching','Morphogenetic $depth -> Hz & filter / $len -> amplitude & gate'],
 ['L-rhythmic-contraction.syn','L · Rhythmic contraction','Taper 0.55 drives geometric & temporal contraction via $len'],
 ['L-spatial-differentiation.syn','L · Spatial differentiation','Canopy $x -> pan / $y -> Hz / $heading -> FM index'],
 ['L-fm-complexity.syn','L · FM complexity','Cumulative $path & $depth drive FM modulation'],
 ['L-multi-species.syn','L · Multi-species','Trunk F, branch B and leaf C with morphogenetic bindings'],
 ['L-correlated-morphology.syn','L · Correlated morphology','$order, $depth, $len, $x & deterministic seeded $rand'],
 ['rhythm/talea/01-Talea-isorhythm.syn','01 · Talea isorhythm','Decoupled color & talea (x X . _) with )N sugar, weights & n4*5 modulor'],
 ['rhythm/talea/02-Voice-talea.syn','02 · Voice talea','l_[hello world] vocoder sliced by \'[(x [x .])10]\'n.1 with seeded carrier & pan sweep'],
 ['rhythm/talea/03-Clefs-drums-and-isorhythm.syn','03 · Clefs, drum FX & cyclic talea','[c/d dm m60 62 nd5] clefs / sn.d.3 & hhp-1d.3 / X accent & x. staccato / ? random / \'n3 triplet'],
 ['conditional-randomness/01-Talea-and-drums.syn','01 · Talea & drums','?[o-1] half-speed hi-hats (sometimes) / ?4[d0.24p-0.75] dub throws (sometimesBy)'],
 ['conditional-randomness/02-Discrete-notes.syn','02 · Discrete notes','[n4 ...] / [n ...] / [m ...] · per-note ?3[o+1a f1800r4] / ?2[.] / ?2[~] probability chains'],
 ['conditional-randomness/03-Harmonic-chords.syn','03 · Harmonic chords','Intact pad Talea chords ?4[o+1r6,9] + cycle-level (…)?4[o-1fh380h4] (someCyclesBy)'],
 ['conditional-randomness/04-Experimental-electronics.syn','04 · Experimental electronics','Conditional FM fracture, sample cross-vocoder :a110w8 & Karplus waveguide octave jumps'],
 ['Rhythm-euclid-masks.syn','Rhythm · Euclid & masks','\'[5, 8] Bjorklund / \'[16] regular grid / \'[1 0 1 1 0 1] binary mask'],
 ['Chords-articulations.syn','Chords · Articulations & local FX','\'strum.02 / \'pad / local cd.3r4 modifiers / sequence glissando'],
 ['Shepard-continuous.syn','Shepard descent','Six overlapping voices · logarithmic glide'],
 ['Feedback-circuit.syn','Feedback circuit','Shared stereo return · bounded self-oscillation'],
 ['Feedback-two-bands.syn','No-input · two bands','Independent returns · drive · cross-coupled delays'],
 ['Feedback-output-bus.syn','Feedback · output reverb','Outer braces · shared post-chain processing'],
 ['Sound-solids.syn','Sound solids','Sphere · pyramid · ramp · cube · Perlin noise'],
 ['visuals/26-Dome-song-form.syn','Dome song · melody, chords and taleas','Two minutes / Intro, Bridge, Lineup, Chorus, Coda / three marked staves / shared beat, scene paths, reverb and unmarked noise'],
 ['visuals/25-Hydra-Z-tunnel.syn','Z-tunnel · six temporal studies','48 seconds / six sections / > scene paths, $u curvature, Voronoi, eased arrays and carried feedback / synchronized independent audio'],
 ['visuals/24-Native-displacement.syn','Coordinate displacement','W moves a complete receiver / horizontal signed displacement / fields, marks and composed branches / independent audio at 0, 4, 8'],
 ['visuals/23-Native-receiver-chains.syn','Receiver chains','(material)K(mask)D(other)O0>1>0 / left-to-right processing / independent audio at 0, 4, 8'],
 ['visuals/22-Native-masks-layers.syn','Masks and layers','K moving aperture / D small phase differences / O black-layer transparency / independent audio at 0, 4, 8'],
 ['visuals/21-Native-phase-motion.syn','Phase motion','Carrier and modulator phase positions / p paths in radians / independent audio at 0, 4, 8'],
 ['visuals/19-Native-Hydra-scenes.syn','Hydra scene director','Twelve-second audiovisual study / independent audio cues at 0, 4, 8 / two-second visual and sonic dissolve'],
 ['visuals/20-Native-Hydra-clocks.syn','Scene clocks','Pure Hydra score / global $t, scene $e and phase $u / independent scene duration'],
 ['visuals/16-Native-Hydra-wire.syn','Hydra wire','src(v) / native texture into Hydra / one circular master for WORLD and export'],
 ['visuals/17-Native-Hydra-feedback.syn','Hydra feedback orbit','Previous-frame return / scale, rotation and gain / fixed-step replay'],
 ['visuals/18-Native-Hydra-seed.syn','Feedback after the seed','A brief native injection / evolving digital image memory / independent sound'],
 ['visuals/12-Native-symmetry.syn','Cyclic symmetry','S6 sectors / nested rotation / localized points and bars'],
 ['visuals/13-Native-mirror.syn','Symmetry lost and recovered','M90 mirror / continuous fold strength / independent scope clocks'],
 ['visuals/14-Native-rotation.syn','One revolution','R0>360 / master-disc coordinates / fixed zenith reference'],
 ['visuals/15-Native-flash-lag.syn','Flash-lag alignment','Silent baseline / localized moving and flashed bars / exact 60 fps alignment'],
 ['visuals/08-Native-carrier.syn','Spatial carrier','v[] / sine field / angular density / WORLD dome and master'],
 ['visuals/09-Native-phase.syn','Spatial phase modulation','v[] / :s modulator / i depth in radians / zero-depth carrier'],
 ['visuals/11-Native-audio-send.syn','Coupled and independent','s! sends the native field to audio / unmarked video and independent sound meet at second 1'],
 ['visuals/10-Native-audiovisual.syn','Threshold study','v[] and electroacoustic audio / three sections / independent 5.1 master'],
 ['visuals/01-Hydra-first-light.syn','Hydra · first light','h[] material / !vh / $o onset pulse / live visual edits'],
 ['visuals/02-Hydra-anticipation.syn','Hydra · anticipation','$a breathes in before each written onset / $o at the attack'],
 ['visuals/03-Hydra-over-the-growth.syn','Hydra · over the growth','src(fold) / $x $y $z sounding centre / detach FOLD for a second screen'],
 ['visuals/04-Hydra-voices-and-sections.syn','Hydra · voices and sections','$kick.o / $pad / $b beat / $f spectrum / ;section visual cues'],
 ['visuals/05-Growth-linear-stem.syn','Hydra + syNo · growth, linear stem','G phyllotaxis SOUNDS / src(fold) / linear $c camera / $o node births'],
 ['visuals/06-Growth-apomixis-pulse.syn','Hydra + syNo · apomixis pulse','A clonal voices SOUND / $o births / $g density / $y pitch lean'],
 ['visuals/07-Hydra-camera.syn','Hydra · camera and the world','s0.initCam() / s1 screen / s2 image / s3 video / src(sN) / fold stays separate'],
 ['Mutable-timbre.syn','Mutable timbre','Seeded choice per node · ?[s a]'],
 ['Random-sweeps.syn','Random sweeps',"??>? · random pitch endpoints / pan / gate · chopper"],
 ['Random-time.syn','Random time',"s? pitch · '? duration · new phrase span per loop"],
 ['Random-pitch.syn','Random questions','s? pitch · ?165 atom · ?? both'],
 ['Effects-chain.syn','Effects in order','Reverb then chopper · chopper then reverb'],
 ['Common-delay.syn','Common delay','Seconds or n/b figures · tempo-synced echoes']
];
const loopEligible = file => {
  if (file.startsWith('hybrid-systems/') || file === 'effects/07-Measured-delay.syn') return true;
  if (file.startsWith('visuals/') && file.includes('-Native-')) return true;
  if (['control-functions/07-Cycle-garden.syn','Feedback-primer.syn','Sections.syn','B-boids-flock.syn'].includes(file)) return true;
  if (file.startsWith('perception/') || file.startsWith('world/') || file.startsWith('images/') ||
      file.startsWith('orchestral/') || file.startsWith('physics/') || file.startsWith('spatial/') ||
      file.startsWith('pieces/') || file.startsWith('buses/') || file.startsWith('lyrics/') ||
      file.startsWith('pulse-modulation/')) return true;
  if (/^modulation\/(?:08|09|10|11|12|13|14|15|16)-/.test(file)) return true;
  return ['advanced/03-After-Fracture.syn','advanced/04-Scrub-tape.syn','advanced/05-Convolution.syn',
    'advanced/06-Filters.syn','advanced/07-Feedback-PM.syn','advanced/08-Metal-solo.syn'].includes(file);
};
const loopFor = file => {
  if (file === 'hybrid-systems/05-Continuous-threshold.syn'||file === 'hybrid-systems/06-NRT-listening-stages.syn') return false;
  if (file.startsWith('hybrid-systems/')) return true;
  if (file.startsWith('images/') || file.startsWith('effects/convolution/')) return false;
  if (file.startsWith('world/')) return !['world/01-First-world.syn','world/07-Canvas-mode.syn','world/29-Tunnel-native-texture.syn','world/30-Tunnel-Hydra-reflections.syn','world/31-Helix-Hydra-texture.syn','world/32-Tunnel-quilt.syn','world/33-Tunnel-quilt-onset.syn'].includes(file);
  return file === 'pieces/2026-syNo-Reich-future/Reich-future.syn' ||
    file === 'pieces/2026-syNo-Kunstfigur-film/Kunstfigur-film.syn' ||
    file === 'control-functions/07-Cycle-garden.syn';
};
const presets=[];
const libraryCategories=new Set(LIBRARY_CATEGORY_ORDER);
await mkdir('public/library',{recursive:true});
async function writeIfChanged(file,content){let old;try{old=await readFile(file,'utf8');}catch{}if(old!==content)await writeFile(file,content);}
for(const [file,name,detail] of entries){
  const code=await readFile(`library/${file}`,'utf8');
  const {category,group}=classifyLibraryFile(file);
  if(!libraryCategories.has(category))throw new Error(`Library category "${category}" for ${file} is missing from LIBRARY_META_GROUPS.`);
  if(file.includes('/'))await mkdir('public/library/'+file.slice(0,file.lastIndexOf('/')),{recursive:true});
  presets.push({name,detail,file,code,category,...(group?{group}:{}),...(loopEligible(file)?{loop:loopFor(file),seed:3181}:{})});
  await writeIfChanged(`public/library/${file}`,code);
}
const naturalCompare=(a,b)=>a.localeCompare(b,undefined,{numeric:true,sensitivity:'base'});
 const categoryRank=category=>{const at=LIBRARY_CATEGORY_ORDER.indexOf(category);return at<0?LIBRARY_CATEGORY_ORDER.length:at;};
 presets.sort((a,b)=>categoryRank(a.category||'')-categoryRank(b.category||'')||naturalCompare(a.name,b.name)||naturalCompare(a.file||'',b.file||''));
await writeIfChanged('src/core/library.generated.ts','// Generated from library/*.syn by scripts/sync-library.mjs.\nexport const libraryStudies = '+JSON.stringify(presets,null,2)+';\n');
await writeIfChanged('public/library/index.json',JSON.stringify(presets.map(({code,...entry})=>entry),null,2)+'\n');
console.log(`Library: ${presets.length} executable .syn files synchronized.`);

// Written scores (sco package) are local-only: their own generated file, never in
// public/library, and read by presets.ts only in the dev server.
const scores=[];
for(const name of (await readdir('library/scores').catch(()=>[])).filter(n=>n.endsWith('.sco')).sort(naturalCompare)){
  const code=await readFile(`library/scores/${name}`,'utf8');
  const field=key=>code.match(new RegExp(`^!${key}[ \\t]+(.+)$`,'m'))?.[1].trim();
  scores.push({name:field('t')??name.replace(/\.sco$/,''),detail:[field('composer'),field('year'),field('for')].filter(Boolean).join(' · '),file:`scores/${name}`,code,category:'Scores'});
}
await writeIfChanged('src/core/library-scores.generated.ts','// Generated from library/scores/*.sco by scripts/sync-library.mjs. Local-only (dev server).\nexport const libraryScores = '+JSON.stringify(scores,null,2)+';\n');
console.log(`Library: ${scores.length} written score(s), local-only.`);

// Sample instruments are folders with a native instrument.json. The folder file is
// the source of truth; generated metadata binds it to the runtime and the static
// Library copy makes the same file the manifest the browser actually fetches.
const instrumentFiles=[];
async function collectInstrumentFiles(dir){
  for(const entry of await readdir(dir,{withFileTypes:true})){
    const path=dir+'/'+entry.name;
    if(entry.isDirectory())await collectInstrumentFiles(path);
    else if(entry.name==='instrument.json')instrumentFiles.push(path);
  }
}
await collectInstrumentFiles('library');
instrumentFiles.sort();
const FACETS=['voice','vowel','layer','mode'];
const instrumentSpecs=[];
for(const path of instrumentFiles){
  const raw=await readFile(path,'utf8');
  const doc=JSON.parse(raw);
  const meta=doc._syno;
  if(!meta||typeof meta!=='object')throw new Error(`${path}: add the _syno instrument block.`);
  const name=meta.name;
  if(typeof name!=='string'||!/^[a-z][a-z0-9_]*$/.test(name))throw new Error(`${path}: _syno.name must be a lowercase instrument name.`);
  const aliases=Array.isArray(meta.aliases)?meta.aliases:[];
  for(const alias of aliases){
    if(typeof alias!=='string'||!/^[a-z]{2,3}$/.test(alias))throw new Error(`${path}: aliases are 2–3 lowercase letters; found ${JSON.stringify(alias)}.`);
  }
  if(new Set([name,...aliases]).size!==aliases.length+1)throw new Error(`${path}: instrument name and aliases must be unique.`);
  const kind=meta.kind??'sample';
  const sampleKeys=Object.keys(doc).filter(key=>!key.startsWith('_'));
  const banks=meta.banks??{};
  if(kind==='sample'){
    if(!sampleKeys.length)throw new Error(`${path}: a sample instrument needs at least one top-level sample bank.`);
    for(const key of sampleKeys)if(!banks[key])throw new Error(`${path}: sample bank "${key}" is missing from _syno.banks.`);
    for(const key of Object.keys(banks))if(!sampleKeys.includes(key))throw new Error(`${path}: _syno.banks.${key} has no top-level sample map.`);
  }
  for(const [bank, metaBank] of Object.entries(banks)){
    if(metaBank.unpitched!==undefined&&typeof metaBank.unpitched!=='boolean')throw new Error(`${path}: _syno.banks.${bank}.unpitched must be boolean.`);
    if(metaBank.slices!==undefined){
      if(!metaBank.slices||typeof metaBank.slices!=='object'||Array.isArray(metaBank.slices))throw new Error(`${path}: _syno.banks.${bank}.slices must be an object.`);
      const roots=Object.keys(metaBank.slices);
      const top=doc[bank];
      if(!top||typeof top!=='object'||Array.isArray(top))throw new Error(`${path}: _syno.banks.${bank}.slices needs a top-level sample map.`);
      for(const root of roots){
        if(!(root in top))throw new Error(`${path}: _syno.banks.${bank}.slices.${root} has no top-level sample root.`);
        const slice=metaBank.slices[root];
        if(!Number.isFinite(slice.midi)||!Number.isFinite(slice.start)||slice.start<0||!Number.isFinite(slice.duration)||slice.duration<=0)throw new Error(`${path}: _syno.banks.${bank}.slices.${root} needs finite midi, start≥0 and duration>0.`);
      }
      for(const root of Object.keys(top))if(!(root in metaBank.slices))throw new Error(`${path}: _syno.banks.${bank} sample root "${root}" has no timecode in slices.`);
    }
    if(metaBank.variants!==undefined){
      if(!Array.isArray(metaBank.variants)||!metaBank.variants.length)throw new Error(`${path}: _syno.banks.${bank}.variants must be a non-empty array.`);
      for(const [index, variant] of metaBank.variants.entries())if(!Number.isFinite(variant.start)||variant.start<0||!Number.isFinite(variant.duration)||variant.duration<=0)throw new Error(`${path}: _syno.banks.${bank}.variants[${index}] needs finite start≥0 and duration>0.`);
    }
  }
  const defaultBank=meta.defaultBank??sampleKeys[0];
  if(!banks[defaultBank])throw new Error(`${path}: defaultBank "${defaultBank}" is not in _syno.banks.`);
  const defaultVolume=meta.defaultVolume??3;
  if(!Number.isFinite(defaultVolume)||defaultVolume<0||defaultVolume>9)throw new Error(`${path}: defaultVolume is a 0–9 volume.`);
  const facets=meta.facets??{};
  for(const facet of FACETS)if(facets[facet]!==undefined&&(!Array.isArray(facets[facet])||!facets[facet].every(value=>typeof value==='string')))throw new Error(`${path}: _syno.facets.${facet} must be an array of names.`);
  const defaultFacets=meta.defaultFacets??{};
  for(const [facet,value] of Object.entries(defaultFacets))if(!FACETS.includes(facet)||typeof value!=='string')throw new Error(`${path}: _syno.defaultFacets.${facet} is not a sample facet.`);
  for(const [facet,values] of Object.entries(facets))for(const value of values)if(!Object.values(banks).some(bank=>bank[facet]===value))throw new Error(`${path}: facet ${facet}=${value} has no bank.`);
  const layerAnchors=meta.layerAnchors??{};
  for(const [layer,level] of Object.entries(layerAnchors))if(!Number.isFinite(level)||level<0||level>9)throw new Error(`${path}: layerAnchors.${layer} must be a 0–9 volume.`);
  const dynamics=meta.dynamics??{};
  for(const [label,level] of Object.entries(dynamics))if(!Number.isFinite(level)||level<0||level>9)throw new Error(`${path}: dynamic ${label} must be a 0–9 volume.`);
  const relative=path.slice('library/'.length);
  const manifest='/library/'+relative;
  const outDir='public/library/'+relative.slice(0,relative.lastIndexOf('/'));
  await mkdir(outDir,{recursive:true});
  await writeIfChanged(`public${manifest}`,raw.endsWith('\n')?raw:raw+'\n');
  instrumentSpecs.push({
    id:name,
    name,
    aliases,
    catalogue:String(meta.catalogue??''),
    kind,
    manifest,
    defaultBank,
    defaultVolume,
    defaultFacets,
    facets,
    layerAnchors,
    dynamics,
    banks
  });
}
instrumentSpecs.sort((a,b)=>naturalCompare(a.catalogue,b.catalogue)||naturalCompare(a.name,b.name));
await writeIfChanged('src/core/library-instruments.generated.ts','// Generated from library/**/instrument.json by scripts/sync-library.mjs.\nexport const LIBRARY_INSTRUMENTS = '+JSON.stringify(instrumentSpecs,null,2)+' as const;\n');
console.log(`Instruments: ${instrumentSpecs.length} folder manifests synchronized.`);

// One editable .syn source supplies both the library file and the searchable help desk.
const helpPath='src/core/help-content.ts',helpSource=await readFile(helpPath,'utf8');
const start=helpSource.indexOf('export const helpSections: HelpSection[] = ')+'export const helpSections: HelpSection[] = '.length;
const end=helpSource.indexOf(';\n\nexport const helpChapters');
if(start>0&&end>start){
  const help=JSON.parse(helpSource.slice(start,end));
  const primer=await readFile('library/Feedback-primer.syn','utf8');
  const escape=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const section={chapter:7,chapterTitle:'Filters, Effects, Buses & Feedback Circuits',title:'Feedback desk · minimal comment/uncomment cases',html:'<h3>Feedback desk · start with one line</h3><p>One editable source file, 16 small cases. Copy it to the Editor; comment the active line and uncomment the case you want. The library opens this desk with Loop off.</p><p><a href="/library/Feedback-primer.syn" download="Feedback-primer.syn">Get the single .syn file</a></p><pre>'+escape(primer)+'</pre>'};
  for(const lesson of presets.filter(p=>p.group==='Signals & arithmetic'||p.category==='Signals & arithmetic')){
    const livingNote=lesson.file==='signals/12-Living-threshold.syn'?' Living <code>$name=[=…]</code> shares one instance across readers; recipes still fork state.':' Each trace has independent reader state; plot extrema preserve one-sample impulses.';
    const signalSection={chapter:11,chapterTitle:'Signals & arithmetic',title:'Signals '+lesson.name,html:'<h3>'+escape(lesson.name)+'</h3><p>Library → Timbre → Signals &amp; arithmetic. Play, inspect the plot, then change one value.'+livingNote+'</p><pre>'+escape(lesson.code)+'</pre>'};
    const previous=help.findIndex(s=>s.title===signalSection.title);if(previous<0)help.push(signalSection);else help[previous]=signalSection;
  }
  for(const lesson of presets.filter(p=>p.file?.startsWith('hybrid-systems/'))){
    const hybridNote=lesson.file?.includes('08-SubFilterSwitch')
      ?'Unitary syNo reading of Trombini\'s <code>subFilterSwitch</code> SynthDef (defaults amp.85 / fb.55 / delay.12 / FreeVerb room.85). SC freeze: <code>tools/hybrid-systems/verify-subfilter.mjs</code>. Not sample-identical — see the fidelity audit.'
      :lesson.file?.includes('07-Emergent')
      ?'Several delay/glitch organisms share one living climate and Pink+.3 White bed, then diverge (cleanclip, fold, feed-forward vs in-loop <code>d</code>, G/H growth, <code>x</code>). Diffuse routing on purpose — emergent, not an SC port.'
      :lesson.file?.includes('06-NRT')
      ?'Playable companion to the SC NRT freeze (parameter·regime·switched·sub·delay·wet). Offline stems: <code>tools/hybrid-systems/verify-subfilter.mjs</code> — not a sample-identical null test.'
      :lesson.file?.includes('05-Continuous')
        ?'Living signals, shared <code>bp</code> + <code>cleanclip</code> on unity carrier <code>s0</code>, feed-forward <code>d</code> before <code>g</code>, and FreeVerb — continuous process cut, not a SuperCollider port.'
        :'Y mixes authored regimes with inspectable defaults; Y&amp; admits growth inside the active regime.';
    const hybridSection={chapter:6,chapterTitle:'Stochastic Processes & Mutation',title:'Hybrid systems · '+lesson.name,html:'<h3>'+escape(lesson.name)+'</h3><p>Library → Hybrid systems. '+hybridNote+'</p><pre>'+escape(lesson.code)+'</pre>'};
    const previous=help.findIndex(s=>s.title===hybridSection.title);if(previous<0)help.push(hybridSection);else help[previous]=hybridSection;
  }
  const visualFunctions={chapter:12,chapterTitle:'Perception',domain:'Visual',title:'Visual functions · [=] · clocks and paths',html:'<h3>visual temporal functions</h3><p>Library → Dome → 10–15. Write <code>[=expression]</code> or <code>[name]</code> after a visual numeric control. Named functions must precede v[]. Numeric &gt; paths stay unchanged.</p><pre>breath=[=.5+.5*sin(tau*.1*$t)]\nv[R0&gt;360(S6(p.025x.3&gt;.7&gt;.3v[=2+5*breath]\'20))]</pre><p><code>$t</code> is written global score time; <code>$e</code> is elapsed owner time; <code>$u</code> spans 0–1 across the owner. Fields/marks use their event duration; geometry and composition use the complete body clock, including delayed children. Selected sections retain resolved curves. S order, onsets and durations stay numeric.</p><p>Functions apply to field frequency/phase/index/level, mark size/position, R/M angles, folding strength and K/D/O/W amounts. Reuse + - * / ^, sin, cos, abs, min, max, clip, named controls, numeric constants and GEN readers. Destination units and bounds remain unchanged; use clip to constrain a function. Live inputs, random draws, growth variables and stateful audio functions are outside this slice.</p><p>Curves reuse the bounded control evaluator: nominal 100 Hz, maximum 8193 points per curve and 262144 control points per compilation. Preview and export interpolate the same curves; this is not analytic shader evaluation. Unmarked edits stay visual when timing is unchanged; s! curves feed the actual field voice. A global function used by independent audio remains a musical control. These procedures do not measure thresholds or guarantee perceptual effects.</p>'};
  const functionsIndex=help.findIndex(s=>s.title===visualFunctions.title);if(functionsIndex<0)help.push(visualFunctions);else help[functionsIndex]=visualFunctions;
  for(const lesson of perceptionLessons){
    const preset=presets.find(p=>p.file===lesson.file);
    const perceptionSection={chapter:12,chapterTitle:'Perception',domain:'Visual',title:'Perception '+lesson.name,html:'<h3>'+escape(lesson.name)+'</h3><p>Library → Dome. '+escape(lesson.guide)+'</p><pre>'+escape(preset.code)+'</pre>'};
    const previous=help.findIndex(s=>s.title===perceptionSection.title);if(previous<0)help.push(perceptionSection);else help[previous]=perceptionSection;
  }
  for(const lesson of presets.filter(p=>/^modulation\/(?:08|09|10|11|12)-/.test(p.file))){
    const pwmSection={chapter:7,chapterTitle:'Timbre & effects',title:'PWM '+lesson.name,html:'<h3>'+escape(lesson.name)+'</h3><p>Library → Timbre → Modulation. On a plain q oscillator, <code>w</code> is pulse width 0–1, default 0.5. Numeric paths and colon sources use the existing grammar. On sampled/vocoded voices w remains blend 0–9. Explicit filter Q follows the cutoff comma: <code>f1000,10</code>, <code>fh1000,2</code>, <code>fb1000,4</code>. Omitted Q preserves previous sounds.</p><p><code>!sc</code> keeps eligible pitch sequences in one oscillator and gives modulation paths the complete phrase duration. Articulated sequences restart their voices and LFOs. Rest/articulation cells, samples, chord voicing and per-cell effects may require separate events; inspect the emitted events rather than assuming every sequence merges. PWM uses corrected pulse edges and removes duty-dependent DC. New sections and global loops still begin new voices. Pulse width inside cloud grains is not supported.</p><pre>'+escape(lesson.code)+'</pre>'};
    const previous=help.findIndex(s=>s.title===pwmSection.title);if(previous<0)help.push(pwmSection);else help[previous]=pwmSection;
  }
  for(const lesson of signalSourceLessons){
    const preset=presets.find(p=>p.file===lesson.file);
    const sourceSection={chapter:7,chapterTitle:'Timbre & effects',domain:'Audio',title:'Sources '+lesson.name,html:'<h3>'+escape(lesson.name)+'</h3><p>Library → Timbre → Modulation. '+escape(lesson.guide)+'</p><pre>'+escape(preset.code)+'</pre>'};
    const previous=help.findIndex(s=>s.title===sourceSection.title);if(previous<0)help.push(sourceSection);else help[previous]=sourceSection;
  }
  const index=help.findIndex(s=>s.title===section.title);if(index<0)help.push(section);else help[index]=section;
  const nativeSection={chapter:10,chapterTitle:'WORLD',title:'Native visual fields · v[] · spatial phase modulation',html:'<h3>Native visual fields · v[]</h3><p>Open Library → Dome. WORLD opens automatically. Dome shows a spectator preview; Master shows the exported equidistant fisheye. Drag the dome to look around; spectator seats never move audio. Play follows transport; D/M switches Dome and Master; 60/30 fps selects the preview rate. E opens the integrated export modal for MP4 with stereo audio, 5.1 WAV, PNG sequence, stereo WAV and .syn source. Choose a name and destination folder.</p><pre>v[s12:s3i0&gt;4v0&gt;7&gt;0\'10]</pre><p>s is a sine field; n is seeded spatial noise. Field p is phase position in radians: before : it belongs to the carrier, after : to the modulator. p0&gt;6.2831853072 is one full sine cycle over the event duration; multi-point &gt; paths and negative positions work. A leading p.02 remains a point atom; audio pan outside v[] stays unchanged. Library → Dome → Phase motion compares carrier, modulator and relative motion with independent audio cues at 0/4/8 seconds. Frequency is cycles across the left-to-right 180-degree angular coordinate. : is spatial phase modulation; i is depth in radians, and i0 restores the carrier. v is linear light 0–9; paths with &gt; span the event duration. Apostrophe gives seconds (default 10); an onset prefix offsets an event, and ; advances to the latest field end. Concurrent fields add and clip. Inside v[], s!12 sends the complete generator to audio at the written 12 Hz; s12 remains video only. The marker precedes the carrier frequency, analogous to the SCORE underscore. Shared onset, duration, index and v paths feed a sample-rate native field voice. Library → Dome → Coupled and independent pairs a marked event at zero with an unmarked video and independent sound at second 1. No extra pitch mapping or XY display mode is introduced. No automatic temporal flicker is added. Temporal [=expression] and [name] controls are available in Help → Perception → Visual functions. Colour, scene texture binding and authored 3D dome export remain future work. Audio volume controls keep their existing meaning outside v[]. Export uses the existing fulldome CLI with a fixed spk5.1 score.</p>'};
  const geometrySection={chapter:10,chapterTitle:'WORLD',title:'Native visual geometry · S M R · marks and flash-lag',html:'<h3>Native visual geometry · S M R</h3><p>Inside v[], S6(...) gives cyclic symmetry, M90(...) mirrors across the vertical master axis, and R0&gt;360(...) rotates counterclockwise around the zenith. Scopes nest and share a clock across delayed children. Optional i0&gt;1&gt;0 on S/M headers interpolates original and folded coordinates; field i remains phase depth. Geometry never multiplies s! audio sends.</p><pre>v[S6(R0&gt;120(p.025x.5v6\'12))]</pre><p>p.025 is a point radius; b.025,.12 is full bar width,height. x/y use the unit-radius master disc, y up and front at the lower rim. Marks accept numeric paths, v and onset/duration; they do not send audio. A fractional duration such as apostrophe 1/60 is seconds. WORLD offers transparent 60/30 fps, D/M and E controls; the main transport owns time.</p><p>Library → Dome → Flash-lag alignment is a silent, six-second study with a moving inner bar and objectively aligned one-frame outer flashes at 1, 3 and 5 seconds. Use E to export PNG at 60 fps and inspect adjacent frames around 1.000 s. Export starts with the selected fps; CLI renders need --fps 60. The study implements the stimulus and does not guarantee a perceptual effect.</p>'};
  const wiringSection={chapter:10,chapterTitle:'WORLD',title:'Native visual wiring · src(v) · Hydra feedback',html:'<h3>Native visual wiring · src(v)</h3><p>v[] is a generated source; src(v) inside h[] feeds it to Hydra. The processed circular master appears in WORLD Dome/Master and is exported. Existing FOLD Hydra also accepts src(v). Native audio sends remain independent.</p><pre>v[R-90&gt;630(p.025x.35v4\'8)]\nh[src(o0).scale(1.012).rotate(.018).color(.97,.97,.97,1).add(src(v),1).out(o0)]</pre><p>src(o0) is a previous-image return. Gain, scale and rotation apply at a fixed 60 Hz in WORLD/export, independently of output fps. Arbitrary-second video delay and native d/g syntax remain future work. WORLD reconstructs feedback from zero on seek, source/seed changes and cycle restarts; paused frames hold history. E exports the final master through the integrated modal.</p><p>WORLD/export replay accepts self-contained material and $t/$b/$c/$s/$e/$u. Record other live inputs first; the established !vh/FOLD live view retains its existing signals. Library → Hydra → Hydra wire, Hydra feedback orbit and feedback after the seed provide examples. Scalar h chopper support inside v[] is still pending and is separate from the h[] Hydra domain.</p>'};
  const directorSection={chapter:10,chapterTitle:'WORLD',title:'Hydra scenes · duration · $e $u · memory',html:"<h3>Hydra scene director</h3><p>Numeric Hydra arguments accept syNo paths: domeRings(24,0&gt;-48) or modulate(voronoi(3&gt;9&gt;3,.04,0),0&gt;.12&gt;0). Paths interpolate 2–16 values once across the current scene duration using $u, with clamped endpoints. Arrays with smooth/ease remain cyclic and tempo-based. Library → Hydra → Z-tunnel · six temporal studies compares both approaches over six eight-second sections. WORLD → Zenith view looks up; while stopped, the main section selector chooses the preview origin.</p><pre>h[osc(12,.1,0).rotate($u*3.14159).out()]'4m0\n; h[src(o0).scale(1.008).out()]'4m1\n; h[noise().out()]'4m0&gt;1'2</pre><p>A scene owns its quoted duration. $t is global score seconds; $e is elapsed scene seconds; $u is scene phase 0–1. Timed implicit Hydra time is local. m1 carries feedback, m0 resets it, and m0&gt;1 followed by a quoted duration fades two live states. Fade duration must fit the scene and cannot overlap another scene entry. A semicolon advances past all preceding material, including longer native or audio events.</p><p>WORLD, timed FOLD and export simulate at 60 Hz independently of output fps. Seek reconstructs history; selected sections preroll the full visual score. Pure timed Hydra works without sound. Library → Hydra → Hydra scene director adds independent audio at 0/4/8 seconds and a matching visual/sonic dissolve over 8–10. Scene clocks is silent. Audio outside v[] shares the score timeline without a generator audio send.</p>"};
  const directorIndex=help.findIndex(s=>s.title===directorSection.title);if(directorIndex<0)help.push(directorSection);else help[directorIndex]=directorSection;
  const wiringIndex=help.findIndex(s=>s.title===wiringSection.title);if(wiringIndex<0)help.push(wiringSection);else help[wiringIndex]=wiringSection;
  const geometryIndex=help.findIndex(s=>s.title===geometrySection.title);if(geometryIndex<0)help.push(geometrySection);else help[geometryIndex]=geometrySection;
  const compositionSection={chapter:10,chapterTitle:'WORLD',title:'Native visual composition · K D O · masks and layers',html:"<h3>Native masks and layers</h3><p>Prefer receiver notation: a parenthesized body followed directly by K, D or O. Operations associate left to right.</p><pre>v[(s12v6'8)K(R0&gt;180(b.35,1.8x.35v9'8))O0&gt;1&gt;0]</pre><p>K/D take an additional body, O only its amount; all default to 1. A branch may contain another chain: (A)K((B)D(C)). Whitespace starts an independent expression. Every suffix owns its accumulated result clock: (A)K(B)O0&gt;1 fades the complete mask, whereas (A)O0&gt;1K(B) keeps the opacity clock of A. Earlier processes are never stretched by later suffixes. Library → Dome → Receiver chains has independent audio at 0/4/8. Prefix forms below remain compatible.</p><pre>v[K(s12v6'8)(R0&gt;180(b.35,1.8x.35v9'8))]\nv[D(s18v7'8)(s18p0&gt;.6v7'8)]\nv[s8v6'8 O0&gt;1&gt;0(b.35,1.8v0'8)]</pre><p>K(material)(mask) uses mask image level as coverage; white passes and black reveals earlier layers. D(A)(B) is absolute difference; identical opaque bodies produce opaque black. O0&gt;1&gt;0(body) controls opacity independently of light level v. A black layer at O0 is transparent, at O1 opaque. Optional K/D amount paths blend from the unprocessed first body to the complete operation.</p><p>Both bodies start together. The process clock spans their latest end, including delayed children and local semicolons. All paths reuse &gt;; scopes nest with S/M/R to eight levels. Ordinary sibling fields add; K/D/O layers composite over earlier siblings in written order. Sixteen simultaneous leaves include mask fields. Native alpha survives src(v), and the final domemaster closes over black.</p><p>These are visual processes: explicit child ! audio sends retain their own synthesis and are not multiplied, masked or subtracted. Library → Dome → Masks and layers pairs moving apertures, small phase discrepancies and black-layer opacity with independent audio at 0/4/8 seconds.</p>"};
  const displacementSection={chapter:10,chapterTitle:'WORLD',title:'Native visual displacement · W · coordinate fields',html:"<h3>Native coordinate displacement</h3><pre>v[(s12v6'8)W0&gt;.15&gt;0(R90(s2p0&gt;6.2831853072v9'8))]</pre><p>(A)W.2(B): the complete receiver is resampled along the horizontal master axis. Strength is in disc radii, -1 to 1, default .1. All paths reuse &gt;. White pushes material right, black left, middle grey and transparent regions are neutral. The signed driver is 2*level-alpha using premultiplied image values. O attenuates the driver; v changes its level and centre.</p><p>W works on fields, marks, masks and complete difference/opacity compositions. R90((A)W.2(B)) rotates the displaced construction; (R90(A))W.2(B) displaces horizontally after rotation. The final master circle stays fixed; receiver samples outside its disc are transparent. W0 reuses the original image program. Both bodies still contribute to its clock, and subsequent suffixes use the accumulated duration.</p><p>W is visual. Explicit child ! audio retains its own field synthesis, without hidden resampling. Library → Dome → Coordinate displacement has three scenes with independent audio at 0/4/8 seconds. The prefix W.2(A)(B) is equivalent.</p>"};
  const displacementIndex=help.findIndex(s=>s.title===displacementSection.title);if(displacementIndex<0)help.push(displacementSection);else help[displacementIndex]=displacementSection;
  const compositionIndex=help.findIndex(s=>s.title===compositionSection.title);if(compositionIndex<0)help.push(compositionSection);else help[compositionIndex]=compositionSection;
  const quiltSection={chapter:10,chapterTitle:'WORLD',title:'Quilt shader · q[] · $ signals',html:'<h3>Quilt shader · q[]</h3><p>One expression at score level paints <code>texture[q]</code>. The brackets are data: numbers, <code>u</code> and <code>v</code>, arithmetic, and a small set of functions. The score does not accept raw WGSL.</p><pre>q[band(u-$t*.0625, .02+.06*$o)]</pre><p><code>u</code> and <code>v</code> are the surface coordinates, 0–1. <code>$t</code> is score seconds, <code>$b</code> the beat phase, <code>$c</code> time over the score duration, and <code>$u</code> that fraction clamped to 0–1. <code>$o</code> is the written attack: each note\'s level pulses and falls within a few hundredths of a second. <code>$g</code> is how much written note level is still inside its gate. The values come from the score, so scrubbing and export stay deterministic.</p><p><code>band(position, width)</code> draws a circular stripe. Also available: sin, cos, abs, min, max, fract, smoothstep, clip, or, and, diff, xor and blend. An untimed a&gt;b&gt;c path has 2–16 points and runs across the score on $u. a&lt;b&lt;c walks those points backward. One direction per path. ^ stays a power, so an exponential rate is a*(b/a)^$u. Parentheses hold a path inside a product. <code>texture[q]</code> with no <code>q[]</code> keeps the fixed stripe. <code>q110</code> remains the square oscillator. Library → Dome → 33 · Tunnel · quilt onset scrolls one turn across eight notes and widens the stripe on each attack.</p>'};
  const quiltIndex=help.findIndex(s=>s.title===quiltSection.title);if(quiltIndex<0)help.push(quiltSection);else help[quiltIndex]=quiltSection;
  const nativeIndex=help.findIndex(s=>s.title===nativeSection.title);if(nativeIndex<0)help.push(nativeSection);else help[nativeIndex]=nativeSection;
  const condSection={chapter:6,chapterTitle:'Stochastic Processes & Mutation',title:'Conditional randomness · ?[…] and ?N[…] (sometimes / sometimesBy)',html:'<h3>Conditional randomness · ?[…] and ?N[…]</h3><p><code>?[…]</code> applies a transformation block with 50% probability (<code>sometimes</code>); <code>?1[…]</code> … <code>?9[…]</code> apply 10% … 90% (<code>sometimesBy</code>), and <code>?0.25[…]</code> accepts exact probabilities 0–1. Chain multiple blocks freely (<code>?4[o-1]?2[d0.25p-0.8]</code>).</p><p>On sequences and sounds, each step or intact chord rolls independently; on parenthesized groups <code>(…)?4[…]</code>, buses <code>{…}?4[…]</code> and named calls, one shared roll governs the whole cycle/execution (<code>someCyclesBy</code>), including transposing <code>{…}g…</code> feedback waveguide delays.</p><p>Supported tokens inside <code>[…]</code>: <code>o-1</code> / <code>o+1</code> (octaves / sample speed), <code>o*0.5</code> / <code>o*1.5</code> (ratios), <code>o220</code> / <code>oC3</code> (target pitch), <code>~</code> (silence), <code>.</code> (staccato), <code>\'*0.5</code> / <code>\'0.15</code> (gate), <code>X</code> (accent), <code>v</code> / <code>v*1.5</code> / <code>v+2</code>, <code>s/t/a/q</code> (waveform swap), <code>:s110</code> + <code>i8</code> / <code>i+4</code> + <code>w8</code> (FM or sample vocoding), <code>p</code>, <code>f</code> / <code>fh</code> / <code>fb</code> / <code>f[a o u]</code>, <code>d</code>, <code>r</code>, <code>h</code>, <code>e</code>. Active conditional blocks glow in the editor on the exact steps where they fire. See category <b>Conditional randomness</b> in Library and <code>docs/conditional-randomness/</code>.</p><pre>s[(hh)8]\'n8?[o-1]?2[d0.15p-0.7]v1.8\ns[c/d fm7 bb7+ eb6]\'[x . X _]?4[o+1r6,9]?3[f[a o u]]v1.1\n({n1v0.03\'0.02e0}d0.013g0.95f6x0.4v1.1\'1.8)?[o+1]</pre>'};
  const condIdx=help.findIndex(s=>s.title===condSection.title);if(condIdx<0)help.push(condSection);else help[condIdx]=condSection;
  await writeIfChanged(helpPath,helpSource.slice(0,start)+JSON.stringify(help,null,2)+helpSource.slice(end));
}

// Parser facts complement documented examples in the automatic Help command index.
const languageFacts=languageCatalog(await readFile('src/core/parser.ts','utf8'),await readFile('src/packages/world/model.ts','utf8'));
await writeIfChanged('src/core/language-catalog.generated.ts','// Generated from the parser AST by scripts/sync-library.mjs.\nexport const LANGUAGE_CATALOG = '+JSON.stringify(languageFacts,null,2)+' as const;\n');
