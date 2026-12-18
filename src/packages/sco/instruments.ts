/**
 * Instrument library: each entry names the lanes (tracks) a player reads, top to
 * bottom. Grows one instrument at a time; see docs/INSTRUMENTS.md for the rules.
 */
import type {InstrumentDef, Lane} from './ir';

export const INSTRUMENTS: Record<string, InstrumentDef> = {
  // Incursion (2021–23): valve tablature 5 6 | 1 2 3, the 4th-slide band, the bell
  // line, a grand staff for sounding pitch, and an electronics lane.
  'tuba.slide4': {
    lib: 'tuba.slide4',
    name: '4th slide amplified tuba',
    lanes: [
      {id: 'v5', kind: 'line', label: '5', height: 1.2},
      {id: 'v6', kind: 'line', label: '6', height: 1.2},
      {id: 'v1', kind: 'line', label: '1', height: 1.2, gap: 0.6},
      {id: 'v2', kind: 'line', label: '2', height: 1.2},
      {id: 'v3', kind: 'line', label: '3', height: 1.2},
      {id: 'sl', kind: 'band', label: '4', lines: 6, height: 3.4, gap: 0.5},
      {id: 'bell', kind: 'line', icon: 'bell', height: 2, gap: 0.6},
      {id: 'st', kind: 'grand', height: 10, gap: 1.6},
      {id: 'el', kind: 'lane', height: 1.4, tint: '#d9c9f2'},
    ],
  },
  // Bass clarinet for Dendroreed: one staff plus electronics.
  'bcl': {
    lib: 'bcl',
    name: 'bass clarinet',
    lanes: [
      {id: 'st', kind: 'staff', height: 4},
      {id: 'el', kind: 'lane', height: 1.4, gap: 1, tint: '#d9c9f2'},
    ],
  },
  // Conventional instruments (string quartet and orchestra templates): one staff each,
  // lane 'st', so a source line may name the alias alone (vn1 0-10 note E5).
  ...staves({
    vn: ['violin', 'Vn.', 'treble'], va: ['viola', 'Va.', 'alto'], vc: ['cello', 'Vc.', 'bass'], cb: ['double bass', 'Cb.', 'bass'],
    fl: ['flute', 'Fl.', 'treble'], ob: ['oboe', 'Ob.', 'treble'], cl: ['clarinet', 'Cl.', 'treble'], bn: ['bassoon', 'Bn.', 'bass'],
    hn: ['horn', 'Hn.', 'treble'], tpt: ['trumpet', 'Tpt.', 'treble'], tbn: ['trombone', 'Tbn.', 'bass'], tba: ['tuba', 'Tba.', 'bass'],
    perc: ['percussion', 'Perc.', 'perc'],
  }),
  hp: {lib: 'hp', name: 'harp', short: 'Hp.', lanes: [{id: 'st', kind: 'grand', height: 10, gap: 3}]},
  pno: {lib: 'pno', name: 'piano', short: 'Pno.', lanes: [{id: 'st', kind: 'grand', height: 10, gap: 3}]},
};

function staves(list: Record<string, [string, string, Lane['clef']]>): Record<string, InstrumentDef> {
  return Object.fromEntries(Object.entries(list).map(([lib, [name, short, clef]]) =>
    [lib, {lib, name, short, lanes: [{id: 'st', kind: 'staff', clef, height: 4, gap: 3}]}]));
}
