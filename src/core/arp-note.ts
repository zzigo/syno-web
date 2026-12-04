// SPDX-License-Identifier: 0BSD
/**
 * `'arp` applied to a note (or a sequence cell): interval echoes, not chord
 * tones. Grammar:
 *
 *   'arp [interval | [intervals…]] [l] [ ' unit ] [ ) count ]
 *
 * - interval: signed semitones, 12-TET, default 0 (a TAP): step k at k*interval.
 * - a bracketed list writes the transpositions explicitly: 0 7 14 7 0.
 * - l loops the list up and back (the chord arp's l).
 * - unit: /N (parent gate / N), n4/n8/b1 (a figure), or seconds.
 * - count: 1–64, default 3.
 * The chord arp keeps chord-tone indices; this module only covers notes.
 */
export interface ArpNoteSpec {
  intervals: number[];
  loop: boolean;
  unit: {kind:'fraction';n:number}|{kind:'figure';figure:'n'|'b';value:number}|{kind:'seconds';value:number};
  count: number;
}
export const ARP_NOTE_MAX_COUNT = 64;
const clampInt = (value: number, low: number, high: number) => Math.max(low, Math.min(high, Math.round(value)));

/** Parse an `arp…` body (the text after the leading apostrophe). Throws a precise error. */
export function parseArpNote(text: string, at = 0): { spec: ArpNoteSpec; end: number } {
  if (!text.startsWith('arp', at)) throw new Error("An arpeggio operator starts with 'arp.");
  let i = at + 3;
  const digits = () => { let out = ''; while (i < text.length && text[i] >= '0' && text[i] <= '9') out += text[i++]; return out; };
  let list: number[] | undefined;
  let interval = 0;
  let loop = false;
  if (text[i] === 'l') { loop = true; i++; }
  if (text[i] === '[') {
    i++;
    list = [];
    while (i < text.length && text[i] !== ']') {
      if (/[\s,]/.test(text[i])) { i++; continue; }
      const negative = text[i] === '-';
      if (negative) i++;
      const number = digits();
      if (!number) throw new Error("An arpeggio list takes semitone integers, e.g. 'arp[0 7 14 7 0].");
      const value = Number(number);
      if (value > 36) throw new Error('Arpeggio intervals are -36…36 semitones.');
      list.push(negative ? -value : value);
      if (list.length > 64) throw new Error('An arpeggio list holds at most 64 intervals.');
    }
    if (text[i] !== ']') throw new Error("Close the arpeggio list with ].");
    i++;
    if (!list.length) throw new Error('An arpeggio list needs at least one interval.');
  } else {
    const negative = text[i] === '-';
    if (negative) i++;
    const number = digits();
    if (number) {
      const value = Number(number);
      if (value > 36) throw new Error('Arpeggio intervals are -36…36 semitones.');
      interval = negative ? -value : value;
    } else if (negative) throw new Error("An arpeggio interval is a signed integer, e.g. 'arp7 or 'arp-12.");
  }
  if (text[i] === 'l') { loop = true; i++; }
  let unit: ArpNoteSpec['unit'] = {kind:'fraction', n:2};
  if (text[i] === "'") {
    i++;
    if (text[i] === '/') {
      i++;
      const value = digits();
      if (!value) throw new Error("Use 'arp7'/2 for a fraction of the parent gate.");
      const n = Number(value);
      if (!(n >= 1 && n <= 16)) throw new Error('An arpeggio fraction is /1…/16.');
      unit = {kind:'fraction', n};
    } else if (text[i] === 'n' || text[i] === 'b') {
      const figure = text[i] as 'n' | 'b';
      i++;
      const value = digits();
      if (!value) throw new Error("Use 'arp7'n8 for a written figure.");
      unit = {kind:'figure', figure, value: Number(value)};
    } else {
      let literal = '';
      while (i < text.length && /[0-9.]/.test(text[i])) literal += text[i++];
      if (!literal || !Number.isFinite(Number(literal)) || Number(literal) <= 0) throw new Error("An arpeggio unit is /N, a figure or seconds, e.g. 'arp7'0.25.");
      unit = {kind:'seconds', value: Number(literal)};
    }
  }
  let count = 3;
  if (text[i] === ')') {
    i++;
    const value = digits();
    if (!value) throw new Error('Use )N for the arpeggio count, e.g. )3.');
    count = clampInt(Number(value), 1, ARP_NOTE_MAX_COUNT);
  }
  const intervals = list ?? Array.from({length: count}, (_, k) => k * interval);
  return {spec: {intervals, loop, unit, count}, end: i};
}

/** The transpositions one note plays: count steps, or the written list (looped up and back). */
export function arpNoteOffsets(spec: ArpNoteSpec): number[] {
  const steps = spec.intervals.slice(0, ARP_NOTE_MAX_COUNT);
  if (!spec.loop) return steps;
  return [...steps, ...steps.slice(1, -1).reverse()];
}

/** Seconds per step: fraction of the parent gate, a figure at the tempo, or literal seconds. */
export function arpNoteUnitSeconds(spec: ArpNoteSpec, parentGate: number, bpm = 60): number {
  const {unit} = spec;
  if (unit.kind === 'fraction') return parentGate / unit.n;
  if (unit.kind === 'seconds') return unit.value;
  return unit.figure === 'n' ? (4 / unit.value) * (60 / bpm) : unit.value * (60 / bpm);
}
