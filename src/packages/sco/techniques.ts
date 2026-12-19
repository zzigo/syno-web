/**
 * Extended techniques per instrument library. First family: multiphonics, each a written
 * chord plus the fingering that produces it (Boehm system, written pitch). Pitches take
 * Rehfeldt's + / - for "higher / lower than written", drawn as Smith's arrows.
 */

/** A fingering as LilyPond's woodwind-diagram has it: holes (cc), left- and right-hand keys. */
export interface Fingering {
  /** Closed holes '1'…'6', 'T' thumb, 'R' register key; '2h' half-covered. */
  holes: string[];
  /** Left-hand keys (LilyPond names: a gis ees cis f e) or a source's key numbers. */
  lh: string[];
  /** Right-hand keys (e f fis gis, one…four) or a source's key numbers. */
  rh: string[];
}

export interface Multiphonic {
  id: string;
  /** Written pitches, low to high, e.g. 'E4+'. */
  pitches: string[];
  fingering: Fingering;
  source: string;
}

/** 'T R 2 3 4 5 6 | gis | e f' → closed holes | left-hand keys | right-hand keys. */
export function parseFingering(text: string): Fingering | string {
  const [cc = '', lh = '', rh = ''] = text.split('|').map(part => part.trim().split(/\s+/).filter(Boolean));
  const bad = (cc as string[]).find(h => !/^([1-6]h?|T|R)$/.test(h));
  if (bad) return `"${bad}" is not a hole: use 1…6 (2h half-covered), T thumb, R register.`;
  return {holes: cc as string[], lh: lh as string[], rh: rh as string[]};
}

const fing = (text: string) => parseFingering(text) as Fingering;

export const MULTIPHONICS: Record<string, Multiphonic[]> = {
  bcl: [
    {id: 'M1', pitches: ['E4+', 'B4+', 'G#5', 'C6+', 'E6'], fingering: fing('T R 2 3 4 5 6 | | e f'), source: 'Heather collection, multiphonic 1 (LilyPond study)'},
    {id: 'M2', pitches: ['G4+', 'B4'], fingering: fing('T R 2 3 4 5 6 | gis | e'), source: 'Heather collection, multiphonic 4 (LilyPond study)'},
    {id: 'M3', pitches: ['A3', 'C4', 'F#4', 'C5'], fingering: fing('T 1 2 3'), source: 'Bok & Wendel 1989, no. 19 (pitches read from the scan: check)'},
  ],
};

/** Pitch spelling for comparison: capital letter, accidental, octave, arrow. */
export const normPitch = (p: string) => p.charAt(0).toUpperCase() + p.slice(1);

/** By catalog id (M2), or by two or more of its written pitches (a dyad describing it). */
export function findMultiphonic(lib: string | undefined, key: string | string[]): Multiphonic | undefined {
  const list = MULTIPHONICS[lib ?? ''] ?? [];
  if (typeof key === 'string') return list.find(m => m.id === key);
  const want = key.map(normPitch);
  return list.find(m => want.length >= 2 && want.every(p => m.pitches.includes(p)));
}
