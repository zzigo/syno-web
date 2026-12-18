// The Library's domain map. Every .syn file in the registry is classified by
// classifyLibraryFile(); add new studies here (or extend a rule) instead of
// parking them in a generic bucket.
//
// Meta groups are the only separators the Library shows. Categories below are
// collapsible folders; `group` values are their subfolders.

export const LIBRARY_META_GROUPS = [
  {
    id: 'core',
    label: 'core',
    categories: ['Start here', 'Pieces', 'Scores', 'Pitch', 'Time', 'Synthesis', 'Timbre', 'Physical models', 'Instruments', 'Lyrics & voice'],
  },
  {
    id: 'systems',
    label: 'systems',
    // Hybrid systems is a peer (Y regimes + continuous process), not a
    // "Dynamics" shell: that name clashes with musical v/dynamics and only
    // wrapped one child.
    categories: ['Randomness', 'Hybrid systems', 'Growth', 'Autocode', 'Routing'],
  },
  {
    id: 'media',
    label: 'media',
    categories: ['Hydra', 'Dome', 'World', 'Simulation'],
  },
];

export const LIBRARY_CATEGORY_ORDER = LIBRARY_META_GROUPS.flatMap(group => group.categories);

export const LIBRARY_SUBGROUP_ORDER = {
  Pitch: ['Arpeggios', 'Chords', 'Vogler', 'Macroharmony', 'Pitch classes', 'Tunings'],
  Time: ['Rhythms', 'Pulse & meter', 'Talea', 'Tuplets', 'Euclid', 'Spatial', 'Sections'],
  Synthesis: ['FM', 'TABLE modulator', 'Voice modes'],
  Timbre: ['Effects', 'Convolution', 'Signals & arithmetic', 'Modulation', 'Pulse modulation', 'Resonators', 'Microsound', 'Wavesets', 'Advanced processing'],
  Randomness: ['Conditional randomness'],
  Growth: ['Operators', 'L systems', 'Advanced studies'],
  Autocode: ['The 3 and 8 laws'],
  Routing: ['Buses & chains', 'Feedback & buses', 'Control functions', 'Inputs', 'Spatial output'],
  Instruments: ['04 keyboard', '05 free reeds', '06 plunged', '10 vocal', '20 string'],
  Dome: ['Transitions'],
};

// Only multi-file collections get a Library subfolder; single-patch pieces stay direct.
const PIECE_LABELS = {
  '1953-1954-Karlheinz-Stockhausen-Elektronische-Studien': '1953-1954 Karlheinz Stockhausen Elektronische Studien',
  '1977-John-Chowning-Stria': '1977 John Chowning Stria',
  '1934-Anton-Webern-op-24': '1934 Anton Webern op. 24',
  '2002-Trevor-Wishart-Imago': '2002 Trevor Wishart Imago',
  '1969-Jean-Claude-Risset-Mutations': '1969 Jean-Claude Risset Mutations',
  '1985-Gyorgy-Ligeti-Desordre': '1985 Gyorgy Ligeti Desordre',
};

// The instrument library mirrors the composer's own source folders.
const ORCHESTRAL_LABELS = { '04-keyboard': '04 keyboard', '05-free-reeds': '05 free reeds', '06-plunged': '06 plunged', '10-vocal': '10 vocal', '20-string': '20 string' };

function classify(file) {
  // Pitch: melody, harmony and tuning are one domain; the old Rows/Chords
  // categories are its subfolders.
  // These two studies remain in library/chords/ because they use chord notation,
  // but the Library map follows what they teach.
  if (file === 'chords/10-Biomorphic-growth.syn') return ['Growth', 'Operators'];
  if (file === 'chords/11-Arpeggio.syn') return ['Pitch', 'Arpeggios'];
  if (file.startsWith('chords/vogler/')) return ['Pitch', 'Vogler'];
  if (file.startsWith('chords/macroharmony/')) return ['Pitch', 'Macroharmony'];
  if (file.startsWith('chords/') || file.startsWith('Chords-')) return ['Pitch', 'Chords'];
  if (file.startsWith('rows/')) return ['Pitch', 'Pitch classes'];
  if (file === 'Pitch-positions.syn' || file.startsWith('tuning/') || file.startsWith('tunings/') || file === 'effects/02-Tuning-root-pitches.syn') return ['Pitch', 'Tunings'];
  if (file === 'sequences/Articulated.syn') return ['Pitch', 'Arpeggios'];

  // Time: rhythm, sequence, form and their tuplets/talea/euclid/sections.
  if (file.startsWith('rhythms/')) return ['Time', 'Rhythms'];
  if (file.startsWith('rhythm/talea/')) return ['Time', 'Talea'];
  if (file === 'sequences/Tuplets.syn' || file === 'rhythm/03-Nested.syn') return ['Time', 'Tuplets'];
  if (file === 'Rhythm-euclid-masks.syn' || file === 'rhythm/13-Euclidean-breaks.syn') return ['Time', 'Euclid'];
  if (file === 'sequences/Spatial.syn' || file === 'rhythm/05-Spatial-cells.syn') return ['Time', 'Spatial'];
  if (file === 'Sections.syn' || file === 'Named-sections.syn') return ['Time', 'Sections'];
  if (file.startsWith('rhythm/')) return ['Time', 'Pulse & meter'];

  // Synthesis: how a source is made, not how it is processed.
  if (file.startsWith('table/')) return ['Synthesis', 'TABLE modulator'];
  if (file === 'sequences/Continuous.syn') return ['Synthesis', 'Voice modes'];
  if (file === 'Shepard-continuous.syn') return ['Synthesis', undefined];

  // Timbre: ordered processing, modulation and spectral-matter studies.
  if (file === 'sequences/Per-cell-effects.syn') return ['Timbre', 'Effects'];
  if (file.startsWith('effects/convolution/')) return ['Timbre', 'Convolution'];
  if (file.startsWith('effects/') || file === 'Variables-pan.syn' || file === 'Common-delay.syn' || file.startsWith('Effects-')) return ['Timbre', 'Effects'];
  if (file.startsWith('signals/')) return ['Timbre', 'Signals & arithmetic'];
  if (file.startsWith('modulation/')) return ['Timbre', 'Modulation'];
  if (file.startsWith('pulse-modulation/')) return ['Timbre', 'Pulse modulation'];
  if (file.startsWith('resonators/')) return ['Timbre', 'Resonators'];
  if (file.startsWith('microsound/')) return ['Timbre', 'Microsound'];
  if (file.startsWith('wavesets/')) return ['Timbre', 'Wavesets'];
  if (file.startsWith('advanced/')) return ['Timbre', 'Advanced processing'];

  if (file.startsWith('physics/')) return ['Physical models', undefined];
  if (file.startsWith('orchestral/')) return ['Instruments', ORCHESTRAL_LABELS[file.split('/')[1]] ?? file.split('/')[1]];
  if (file.startsWith('lyrics/')) return ['Lyrics & voice', undefined];

  // Systems: chance, hybrid continuous/discrete process, growth, agency, routing.
  if (file.startsWith('hybrid-systems/')) return ['Hybrid systems', undefined];
  if (file.startsWith('conditional-randomness/')) return ['Randomness', 'Conditional randomness'];
  if (file.startsWith('random/') || file === 'Questions-in-cells.syn' || /^(?:Mutable|Random)-/.test(file)) return ['Randomness', undefined];
  if (file.startsWith('growth/')) return ['Growth', 'Advanced studies'];
  if (/^L-/.test(file)) return ['Growth', 'L systems'];
  if (/^[GASHRKB]-|^Forest|^Growth-|^Compact-|^A234/.test(file)) return ['Growth', 'Operators'];
  if (/^Sound-solids|^Stocky-/.test(file)) return ['Growth', undefined];
  if (file.startsWith('autocode/agentic-laws/')) return ['Autocode', 'The 3 and 8 laws'];
  if (file.startsWith('autocode/') || file.startsWith('Mutation-')) return ['Autocode', undefined];
  if (file.startsWith('buses/')) return ['Routing', 'Buses & chains'];
  if (file.startsWith('Feedback')) return ['Routing', 'Feedback & buses'];
  if (file.startsWith('control-functions/')) return ['Routing', 'Control functions'];
  if (file.startsWith('inputs/') || file.startsWith('Input-') || file === 'PLAY-values.syn') return ['Routing', 'Inputs'];
  if (file.startsWith('spatial/')) return ['Routing', 'Spatial output'];

  // Media / hypermedia.
  if (file.startsWith('visuals/')) {
    const name = file.slice('visuals/'.length);
    if (/^(?:0[1-7]-|25-Hydra-|1[6-9]-Native-Hydra-|20-Native-Hydra-)/.test(name)) return ['Hydra', undefined];
    return ['Dome', undefined];
  }
  if (file.startsWith('images/')) return ['Dome', file.includes('/dome/transitions/') ? 'Transitions' : undefined];
  if (file.startsWith('perception/')) return ['Dome', undefined];
  if (file.startsWith('world/')) return /^world\/(?:29|30|31|32|33)-/.test(file) ? ['Dome', undefined] : ['World', undefined];
  if (file.startsWith('simulation/')) return ['Simulation', undefined];

  // Belts, pieces and the remaining legacy root studies.
  if (file.startsWith('00-start/')) return ['Start here', undefined];
  if (file.startsWith('pieces/')) return ['Pieces', PIECE_LABELS[file.split('/')[1]]];
  throw new Error(`Unclassified Library file "${file}". Add it to src/core/library-taxonomy.mjs (meta group, category, subgroup) before registering it.`);
}

/** Returns the canonical category and optional subgroup for one registry file. */
export function classifyLibraryFile(file) {
  const [category, group] = classify(file);
  return { category, ...(group ? { group } : {}) };
}
