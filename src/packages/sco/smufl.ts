/**
 * SMuFL codepoints used by the SVG back end (font: Bravura, SIL OFL).
 * Verified against VexFlow 5's glyph table. Add a glyph here, never inline.
 */
export const GLYPH = {
  brace: '\uE000',
  bracketTop: '\uE003',
  bracketBottom: '\uE004',
  gClef: '\uE050',
  fClef: '\uE062',
  cClef: '\uE05C',
  unpitchedPercussionClef1: '\uE069',
  noteheadBlack: '\uE0A4',
  noteheadWhole: '\uE0A2',
  noteheadHalf: '\uE0A3',
  flag8thUp: '\uE240',
  flag16thUp: '\uE242',
  flag32ndUp: '\uE244',
  augmentationDot: '\uE1E7',
  restWhole: '\uE4E3',
  restHalf: '\uE4E4',
  restQuarter: '\uE4E5',
  rest8th: '\uE4E6',
  rest16th: '\uE4E7',
  rest32nd: '\uE4E8',
  noteheadDiamondBlack: '\uE0DB',
  noteheadDiamondWhite: '\uE0DD',
  accidentalFlat: '\uE260',
  accidentalNatural: '\uE261',
  accidentalSharp: '\uE262',
  articulationMarcatoAbove: '\uE4AC',
  metNoteQuarterUp: '\uE1D5',
  ottavaAlta: '\uE511',
  systemDivider: '\uE007',
} as const;

const DYNAMIC: Record<string, string> = {
  p: '\uE520', m: '\uE521', f: '\uE522',
  pppp: '\uE529', ppp: '\uE52A', pp: '\uE52B', mp: '\uE52C', mf: '\uE52D', ff: '\uE52F', fff: '\uE530', ffff: '\uE531',
};

/** Glyph string for a dynamic word; unknown words fall back to letter glyphs. */
export function dynamicGlyph(word: string): string {
  return DYNAMIC[word] ?? [...word].map(c => DYNAMIC[c] ?? '').join('');
}

export const DYNAMICS = /^(pppp|ppp|pp|p|mp|mf|f|ff|fff|ffff)$/;
