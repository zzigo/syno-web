/** Discrete parts of a live MIDI message, usable in a template mapping. */
import type {NoteEvent} from './types';

export type MidiFieldName =
  | 'n' | 'N' | 'v' | 'V' | 'g' | 'c' | 'b' | 'B' | 'a' | 'A' | 'p'
  | 'cc' | `cc${number}`;

export interface MidiFieldBinding {
  /** The placeholder number written into the compiled template. */
  sentinel: number;
  field: MidiFieldName;
  invert: boolean;
  /** Parameter context; .n becomes Hz only in a frequency position. */
  param?: string;
}

export interface MidiState {
  cc: Map<number, number>;
  lastCC: number;
  bend: number;
  aftertouch: number;
  program: number;
}

export function emptyMidiState(): MidiState {
  return {cc:new Map(), lastCC:0, bend:0, aftertouch:0, program:0};
}

const NOTE = (note:number) => note;
const NORM_NOTE = (note:number) => note / 127 * 9;
const NORM_VELOCITY = (velocity:number) => velocity / 127 * 9;
const RAW_VELOCITY = (velocity:number) => velocity;

/** Value of one MIDI field at the moment a note-on arrives. */
export function midiFieldValue(field: MidiFieldName, note: number, velocity: number, channel: number, state: MidiState): number {
  if (field === 'n') return NOTE(note);
  if (field === 'N') return NORM_NOTE(note);
  if (field === 'v') return NORM_VELOCITY(velocity);
  if (field === 'V') return RAW_VELOCITY(velocity);
  if (field === 'g') return 60; // held gate: the voice sustains until note-off (at most a minute), then releases
  if (field === 'c') return channel;
  if (field === 'b') return state.bend / 8192;
  if (field === 'B') return state.bend;
  if (field === 'a') return state.aftertouch / 127 * 9;
  if (field === 'A') return state.aftertouch;
  if (field === 'p') return state.program;
  if (field === 'cc') return state.lastCC / 127 * 9;
  const specific = Number(field.slice(2));
  return (state.cc.get(specific) ?? 0) / 127 * 9;
}

/** Invert a field inside its own domain; `!` is the only math operator in v1. */
export function invertMidiField(field: MidiFieldName, value: number): number {
  if (field === 'n') return 127 - value;
  if (field === 'N' || field === 'v' || field === 'a' || field === 'cc' || field.startsWith('cc')) return 9 - value;
  if (field === 'V' || field === 'A' || field === 'p') return 127 - value;
  if (field === 'b' || field === 'B') return -value;
  if (field === 'c') return 17 - value;
  return value;
}


/** Apply every field binding to one compiled template event at note-on. */
export function mapMidiTemplate(template: NoteEvent, fields: MidiFieldBinding[], note: number, velocity: number, channel: number, state: MidiState): NoteEvent {
  const values = new Map<number, number>();
  for (const binding of fields) {
    let value = midiFieldValue(binding.field, note, velocity, channel, state);
    if (binding.invert) value = invertMidiField(binding.field, value);
    // A MIDI note is a pitch number; in a frequency position it must become Hz.
    if (binding.param === 'freq' && binding.field === 'n') value = 440 * 2 ** ((value - 69) / 12);
    values.set(binding.sentinel, value);
  }
  const mapValue = (value: number) => values.get(value) ?? value;
  const mapRamp = <T extends {start:number;end:number;points?:{value:number}[]}>(ramp:T):T => ({
    ...ramp,
    start: mapValue(ramp.start),
    end: mapValue(ramp.end),
    ...(ramp.points ? {points: ramp.points.map(point => ({...point, value: mapValue(point.value)}))} : {}),
  });
  const event: NoteEvent = {...template, freq: mapRamp(template.freq), volume: mapRamp(template.volume), pan: mapRamp(template.pan), dur: mapValue(template.dur)};
  if (template.filter) event.filter = mapRamp(template.filter);
  if (template.delay) event.delay = mapRamp(template.delay);
  if (template.modulation) event.modulation = mapRamp(template.modulation);
  if (template.index) event.index = mapRamp(template.index);
  if (template.skew) event.skew = mapRamp(template.skew);
  if (template.vocoderMix) event.vocoderMix = mapRamp(template.vocoderMix);
  if (template.chopRamp) event.chopRamp = mapRamp(template.chopRamp);
  if (template.chop !== undefined) event.chop = mapValue(template.chop);
  if (template.distort) event.distort = mapRamp(template.distort);
  event.reverb = mapValue(template.reverb);
  if (template.roomSize !== undefined) event.roomSize = mapValue(template.roomSize);
  return event;
}
