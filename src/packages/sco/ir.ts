/**
 * sco IR — the score as layers on a time axis. Every front end (the .sco text,
 * syNo's sco[ ] blocks, glip TAEs) compiles to this; every back end (SVG/PDF, LilyPond,
 * VexFlow) reads only this. Pure data: no DOM, no fonts, no I/O.
 * Contract and invariants: docs/IR.md.
 */
import type {Fingering} from './techniques';

export type Paper = 'A3' | 'A4' | 'tablet';
export type Orientation = 'landscape' | 'portrait';

export interface ScoreMeta {
  title?: string;
  composer?: string;
  year?: string;
  /** Instrumentation line, e.g. "4th slide amplified tuba". */
  for?: string;
  /** Dedication, e.g. "Jack Adler-McKean". */
  to?: string;
  paper: Paper;
  orientation: Orientation;
  /** Cover template id ('zz' = right-aligned caps, Incursion style) or 'none'. */
  cover: string;
  /** Staff height in mm (five lines). Omitted: the largest size that fits one system on the page. */
  staffsize?: number;
  /** Staff spaces between instruments; omitted: each instrument's own gap. */
  separation?: number;
  /** Staff spaces between systems on a page; omitted: 6. */
  systemGap?: number;
  /** Hairpin line weight 1–9 (!hairpin5); omitted: 4. */
  hairpin?: number;
}

/** What a lane draws as its ground (its staff), before any item. */
export type LaneKind = 'line' | 'band' | 'grand' | 'staff' | 'lane';

export interface Lane {
  id: string;
  kind: LaneKind;
  /** Boxed label at the system's left edge (valve numbers in Incursion). */
  label?: string;
  icon?: 'bell';
  /** Number of thin lines for kind 'band'. */
  lines?: number;
  /** Height in staff spaces; the renderer stacks lanes top to bottom. */
  height: number;
  /** Extra gap above, in staff spaces. */
  gap?: number;
  /** Colour of the lane's own items when an item gives none (e.g. electronics). */
  tint?: string;
  /** Clef of a 'staff' lane (default treble). A 'grand' lane is always treble + bass. */
  clef?: 'treble' | 'bass' | 'alto' | 'perc';
}

export interface InstrumentDef {
  /** Library id, e.g. 'tuba.slide4'. */
  lib: string;
  name: string;
  /** Short name printed left of the staff (Vn., Fl.); none for graphic instruments. */
  short?: string;
  /** Orchestral section (wind, brass, perc, keys, strings): barlines run continuously through a section. */
  section?: string;
  lanes: Lane[];
}

export interface Instrument extends InstrumentDef {
  /** Alias written in the source, e.g. 'tu'. */
  alias: string;
  /** Name printed left of the staff: @vn1 vn "Vn. I", else the library's short name. */
  label?: string;
}

export type Shape = 'bar' | 'dash' | 'curve' | 'wedge' | 'arrow' | 'dot' | 'ring' | 'note' | 'text' | 'haze' | 'multi';
/** A crescendo (<) or diminuendo (>) hairpin, ending at t1 (default: the item's end) on an optional dynamic. */
export interface Hairpin {dir: '<' | '>'; to?: string; t1?: number; /** dal / al niente: a circle at the narrow tip (o<mf, mf>o). */ niente?: boolean}

export type Head = 'black' | 'white' | 'half' | 'diamond' | 'diamondWhite';

/** A bar of a metric system: 3/8 is {num: 3, den: 8}. */
export interface Meter {num: number; den: number}

export interface Item {
  instrument: string;
  lane: string;
  shape: Shape;
  /** Seconds from the system start. */
  t0: number;
  t1?: number;
  /** curve: [t, v] points, v = 0 top … 1 bottom of the lane. */
  points?: [number, number][];
  color?: string;
  /** SMuFL dynamic name: ppp, pp, p, mp, mf, f, ff, fff. */
  dyn?: string;
  hairpin?: Hairpin;
  text?: string;
  /** Scientific pitch, e.g. 'Bb2', 'F#5'. */
  pitch?: string;
  /** multi: written pitches, low to high; a trailing + / - is an arrow (higher / lower). */
  pitches?: string[];
  /** multi: the fingering diagram drawn above the staff. */
  fingering?: Fingering;
  head?: Head;
  accent?: boolean;
  /** Octave sign over the note: 8 = 8va. */
  ottava?: number;
  /** Source line, 1-based, for diagnostics and editor links. */
  line: number;
}

export interface TextNote {
  t: number;
  text: string;
  line: number;
}

export interface System {
  /** Length of the system in seconds; x is proportional to time. */
  duration: number;
  /** Bars of a metric system (§ 4/4 3/8 =50); duration then follows from them and the tempo. */
  meters?: Meter[];
  tempo?: number;
  /** A later line of a § broken across systems: the meter of the bar before it (no header; its time signature shows only if it changes). */
  continued?: Meter;
  /** Big label at the top left (Incursion's "4"). */
  label?: string;
  /** Performance note on top. */
  note?: string;
  /** Rehearsal marks at these times; numbering continues across systems. */
  marks: number[];
  /** Dashed vertical synchronisation guides. */
  sync: number[];
  below: TextNote[];
  items: Item[];
  line: number;
}

export interface Diagnostic {
  line: number;
  message: string;
}

export interface Score {
  meta: ScoreMeta;
  instruments: Instrument[];
  systems: System[];
  diagnostics: Diagnostic[];
}
