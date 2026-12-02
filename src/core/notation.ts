/**
 * Staff-notation projection. Turns the compiled event stream (seconds, hertz)
 * into a small model that an engraver can draw: one staff per voice, notes on a
 * sixteenth grid, barlines, ties and section marks.
 *
 * Planning notes: docs/score-pod.md. This module is pure — the VexFlow pod and
 * any future LilyPond export read the same model.
 */
import type {CompiledScore, NoteEvent} from './types';

export const DEFAULT_BPM = 120;
export const BEATS_PER_BAR = 4;
export const BEATS_PER_SYSTEM = 16;
/** Sixteenth notes. Finer than this is quantised; Stocky remains the exact view. */
export const GRID = 0.25;

export interface Spelling {
  /** VexFlow key, e.g. c/4. */
  key: string;
  midi: number;
  /** Deviation from equal temperament, in cents (rounded). */
  cents: number;
  accidental?: '#' | 'b' | 'n';
}

export interface NotatedNote {
  /** Quantised start, in beats from the beginning of the score. */
  beat: number;
  /** Quantised duration, in beats. */
  beats: number;
  /** Simultaneous pitches: one chord. */
  spellings: Spelling[];
  eventIds: number[];
  events: NoteEvent[];
  /** Segment starts in the middle of a written note (barline split). */
  tieStart?: boolean;
  /** Segment continues past this bar (barline split). */
  tieEnd?: boolean;
}

export interface NotatedLane { notes: NotatedNote[] }

export interface NotatedStaff {
  key: string;
  label: string;
  lanes: NotatedLane[];
  minMidi: number;
  maxMidi: number;
}

export interface SectionMark { name: string; beat: number }

export interface NotationModel {
  staves: NotatedStaff[];
  sections: SectionMark[];
  /** Total length in beats (at least one bar). */
  beats: number;
  beatsPerBar: number;
  beatsPerSystem: number;
  /** Events that are not pitched notation (noise, input, samples, lyrics). */
  skipped: number;
  /** False when at least one note moved by more than a grid step. */
  exact: boolean;
}

const PITCH_NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];

/** Score-level !b messages all carry t = 0; keep the last declaration per time. */
function tempoMap(score: CompiledScore): { bpm: number; t: number }[] {
  const byTime = new Map<number, number>();
  for (const tempo of score.tempos ?? []) byTime.set(tempo.t, tempo.bpm);
  return [...byTime.entries()].map(([t, bpm]) => ({ bpm, t })).sort((a, b) => a.t - b.t);
}

export function spellHz(hz: number): Spelling {
  const midiFloat = 69 + 12 * Math.log2(Math.max(1, hz) / 440);
  const midi = Math.round(midiFloat);
  const cents = Math.round((midiFloat - midi) * 100);
  const pitchClass = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  const name = PITCH_NAMES[pitchClass];
  return { key: `${name}/${octave}`, midi, cents, ...(name.length > 1 ? { accidental: '#' as const } : {}) };
}

/** Beats elapsed at a given score time, honouring every !b tempo change. */
export function beatAt(score: CompiledScore, seconds: number): number {
  const tempos = tempoMap(score);
  if (!tempos.length) return (seconds * DEFAULT_BPM) / 60;
  let beat = 0;
  for (let index = 0; index < tempos.length; index++) {
    const start = tempos[index].t;
    const end = index + 1 < tempos.length ? tempos[index + 1].t : Infinity;
    if (seconds <= start) break;
    const span = Math.min(seconds, end) - start;
    beat += (span * tempos[index].bpm) / 60;
    if (seconds <= end) break;
  }
  return beat;
}

/** Score time of a beat position, the inverse of beatAt. */
export function secondsAtBeat(score: CompiledScore, beats: number): number {
  const tempos = tempoMap(score);
  if (!tempos.length) return (beats * 60) / DEFAULT_BPM;
  let remaining = beats;
  for (let index = 0; index < tempos.length; index++) {
    const start = tempos[index].t;
    const startBeat = beatAt(score, start);
    const nextBeat = index + 1 < tempos.length ? beatAt(score, tempos[index + 1].t) : Infinity;
    if (beats <= nextBeat) return start + ((beats - startBeat) * 60) / tempos[index].bpm;
    remaining = beats - nextBeat;
  }
  return ((beats - remaining) * 60) / tempos[tempos.length - 1].bpm;
}

const voiceFamily = (event: NoteEvent): string =>
  event.voiceName ?? ({ s: 'sine', t: 'triangle', a: 'saw', q: 'square', k: 'modal', n: 'noise', i: 'input' } as Record<string, string>)[event.wave] ?? event.wave;

/** Pitched notation only; noise, input, samples and lyrics are counted, not drawn. */
export function notatable(event: NoteEvent): boolean {
  if (event.sample || event.lyrics) return false;
  if (event.wave === 'n' || event.wave === 'i' || event.inputChannel) return false;
  const hz = event.freq.start;
  return Number.isFinite(hz) && hz >= 16 && hz <= 20000;
}

const quantise = (value: number, grid: number): number => Math.round(value / grid) * grid;

/** Split a note at barlines and mark the ties. */
function splitAtBars(beat: number, beats: number, bar: number): { beat: number; beats: number; tieStart: boolean; tieEnd: boolean }[] {
  const parts: { beat: number; beats: number; tieStart: boolean; tieEnd: boolean }[] = [];
  let cursor = beat;
  let remaining = beats;
  let first = true;
  while (remaining > 1e-9) {
    const barEnd = (Math.floor(cursor / bar + 1e-9) + 1) * bar;
    const slice = Math.min(remaining, barEnd - cursor);
    const last = Math.abs(slice - remaining) < 1e-9;
    parts.push({ beat: cursor, beats: slice, tieStart: !first, tieEnd: !last });
    cursor += slice;
    remaining -= slice;
    first = false;
  }
  return parts;
}

export interface NotationOptions { grid?: number; beatsPerBar?: number; beatsPerSystem?: number; maxStaves?: number }

export function notationOf(score: CompiledScore, options: NotationOptions = {}): NotationModel {
  const grid = options.grid ?? GRID;
  const beatsPerBar = options.beatsPerBar ?? BEATS_PER_BAR;
  const beatsPerSystem = options.beatsPerSystem ?? BEATS_PER_SYSTEM;
  const maxStaves = options.maxStaves ?? 6;
  const staves = new Map<string, NotatedStaff>();
  let skipped = 0;
  let exact = true;

  // First collect events per staff, chaining near-simultaneous onsets into chords
  // (a strum spreads over tens of milliseconds and must read as one chord).
  const CHORD_GAP_SECONDS = 0.05;
  type Pending = { beat: number; beats: number; spellings: Spelling[]; events: NoteEvent[] };
  const pending = new Map<string, Pending[]>();
  const chain = new Map<string, { start: number; last: number; end: number; spellings: Spelling[]; events: NoteEvent[] }>();
  const flush = (key: string) => {
    const cluster = chain.get(key);
    if (!cluster) return;
    const rawBeat = beatAt(score, cluster.start);
    const beat = quantise(rawBeat, grid);
    const beats = Math.max(grid, quantise(Math.max(grid, beatAt(score, cluster.end) - rawBeat), grid));
    if (Math.abs(beat - rawBeat) > grid / 2 + 1e-6 || Math.abs(beats - (beatAt(score, cluster.end) - rawBeat)) > grid / 2 + 1e-6) exact = false;
    const list = pending.get(key) ?? [];
    list.push({ beat, beats, spellings: cluster.spellings, events: cluster.events });
    pending.set(key, list);
    chain.delete(key);
  };
  for (const event of score.events.slice().sort((a, b) => a.t - b.t)) {
    if (!notatable(event)) { skipped++; continue; }
    const spelling = spellHz(event.freq.start);
    const key = voiceFamily(event);
    if (!staves.has(key)) {
      if (staves.size >= maxStaves) { skipped++; continue; }
      staves.set(key, { key, label: key, lanes: [], minMidi: spelling.midi, maxMidi: spelling.midi });
    }
    const staff = staves.get(key)!;
    staff.minMidi = Math.min(staff.minMidi, spelling.midi);
    staff.maxMidi = Math.max(staff.maxMidi, spelling.midi);
    const open = chain.get(key);
    if (open && event.t - open.last <= CHORD_GAP_SECONDS) {
      open.spellings.push(spelling);
      open.events.push(event);
      open.last = event.t;
      open.end = Math.max(open.end, event.t + event.dur);
    } else {
      flush(key);
      chain.set(key, { start: event.t, last: event.t, end: event.t + event.dur, spellings: [spelling], events: [event] });
    }
  }
  for (const key of [...chain.keys()]) flush(key);

  for (const [key, list] of pending) {
    const staff = staves.get(key)!;
    for (const item of list.slice().sort((a, b) => a.beat - b.beat)) {
      for (const part of splitAtBars(item.beat, item.beats, beatsPerBar)) {
        // Greedy lane assignment: a lane only holds notes that do not overlap.
        let lane = staff.lanes.find(candidate => {
          const last = candidate.notes.at(-1);
          return !last || part.beat >= last.beat + last.beats - 1e-9;
        });
        if (!lane) { lane = { notes: [] }; staff.lanes.push(lane); }
        lane.notes.push({
          beat: part.beat, beats: part.beats,
          spellings: item.spellings, eventIds: item.events.map(event => event.id), events: item.events,
          ...(part.tieStart ? { tieStart: true } : {}), ...(part.tieEnd ? { tieEnd: true } : {}),
        });
      }
    }
  }

  const endBeat = Math.max(beatsPerBar, ...[...staves.values()].flatMap(staff => staff.lanes.flatMap(lane => lane.notes.map(note => note.beat + note.beats))), beatAt(score, score.duration));
  const bars = Math.ceil(endBeat / beatsPerBar - 1e-9);
  const sections: SectionMark[] = (score.sections ?? []).map(section => ({ name: section.name, beat: quantise(beatAt(score, section.t), grid) }));
  return {
    staves: [...staves.values()],
    sections,
    beats: bars * beatsPerBar,
    beatsPerBar,
    beatsPerSystem: beatsPerSystem - (beatsPerSystem % beatsPerBar),
    skipped,
    exact,
  };
}

/** One event, for the pod's static mode. */
export function notationOfEvent(score: CompiledScore, event: NoteEvent): { note: NotatedNote; staff: NotatedStaff } | undefined {
  if (!notatable(event)) return undefined;
  const beat = quantise(beatAt(score, event.t), GRID);
  const beats = Math.max(GRID, quantise(beatAt(score, event.t + event.dur) - beatAt(score, event.t), GRID));
  const spelling = spellHz(event.freq.start);
  const staff: NotatedStaff = { key: voiceFamily(event), label: voiceFamily(event), lanes: [], minMidi: spelling.midi, maxMidi: spelling.midi };
  return { note: { beat, beats, spellings: [spelling], eventIds: [event.id], events: [event] }, staff };
}

const BEAT_VALUES: [number, string, number][] = [
  [4, 'w', 0], [3, 'h', 1], [2, 'h', 0], [1.5, 'q', 1], [1, 'q', 0],
  [0.75, '8', 1], [0.5, '8', 0], [0.375, '16', 1], [0.25, '16', 0], [0.125, '32', 0],
];

/** Split any length into standard note values (3.25 → dotted half + sixteenth). */
export function splitBeats(beats: number): { name: string; dots: number }[] {
  const parts: { name: string; dots: number }[] = [];
  let remaining = beats + 1e-9;
  for (const [length, name, dots] of BEAT_VALUES) {
    while (remaining >= length - 1e-9) {
      parts.push({ name, dots });
      remaining -= length;
    }
  }
  if (!parts.length) parts.push({ name: '16', dots: 0 });
  return parts;
}

/** One event as a single-bar model, for the pod's static mode. */
export function staticNotation(score: CompiledScore, event: NoteEvent, options: { beatsPerBar?: number } = {}): NotationModel | undefined {
  const beatsPerBar = options.beatsPerBar ?? BEATS_PER_BAR;
  const single = notationOfEvent(score, event);
  if (!single) return undefined;
  const barStart = Math.floor((single.note.beat + 1e-9) / beatsPerBar) * beatsPerBar;
  const note: NotatedNote = { ...single.note, beat: single.note.beat - barStart, beats: Math.min(beatsPerBar, single.note.beats) };
  return {
    staves: [{ ...single.staff, lanes: [{ notes: [note] }] }],
    sections: [], beats: beatsPerBar, beatsPerBar, beatsPerSystem: beatsPerBar, skipped: 0, exact: true,
  };
}

/** VexFlow duration name and dots for a length in beats. */
export function durationName(beats: number): { name: string; dots: number; ticks: number } {
  const table: [number, string][] = [
    [4, 'w'], [3, 'h'], [2, 'h'], [1.5, 'q'], [1, 'q'], [0.75, '8'], [0.5, '8'], [0.375, '16'], [0.25, '16'], [0.125, '32'],
  ];
  for (const [length, name] of table) {
    if (Math.abs(beats - length) < 1e-9) {
      const base = { w: 4, h: 2, q: 1, '8': 0.5, '16': 0.25, '32': 0.125 }[name] ?? 1;
      return { name, dots: Math.abs(beats - base) < 1e-9 ? 0 : 1, ticks: beats };
    }
  }
  // Anything off the table is rounded to the nearest sixteenth already; keep it.
  return { name: '16', dots: 0, ticks: 0.25 };
}
