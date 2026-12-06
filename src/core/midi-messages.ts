/** Readable one-line descriptions of incoming Web MIDI messages for the LED. */
export type MidiMessageKind = 'noteon' | 'noteoff' | 'cc' | 'pitchbend' | 'program' | 'aftertouch' | 'sysex' | 'clock' | 'transport' | 'other';

export interface MidiMessageInfo {
  kind: MidiMessageKind;
  channel?: number;
  data1?: number;
  data2?: number;
  text: string;
}

const NOTE_NAMES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];

export function midiNoteName(note: number): string {
  const value = Math.max(0, Math.min(127, Math.round(note)));
  return `${NOTE_NAMES[value % 12]}${Math.floor(value / 12) - 1}`;
}

/** Parse a MIDI message into a compact LED tooltip and the data the app needs. */
export function midiMessageInfo(data: ArrayLike<number>): MidiMessageInfo {
  const status = data[0] ?? 0;
  if (status >= 0xf0) {
    if (status === 0xf0) return { kind: 'sysex', text: `sysex · ${Math.max(0, data.length - 1)} bytes` };
    if (status === 0xf8) return { kind: 'clock', text: 'MIDI clock' };
    if (status === 0xfa) return { kind: 'transport', text: 'MIDI start' };
    if (status === 0xfb) return { kind: 'transport', text: 'MIDI continue' };
    if (status === 0xfc) return { kind: 'transport', text: 'MIDI stop' };
    if (status === 0xfe) return { kind: 'other', text: 'MIDI active sensing' };
    if (status === 0xff) return { kind: 'other', text: 'MIDI reset' };
    return { kind: 'other', text: `MIDI system 0x${status.toString(16)}` };
  }
  const type = status & 0xf0;
  const channel = (status & 0x0f) + 1;
  const data1 = data[1] ?? 0;
  const data2 = data[2] ?? 0;
  if (type === 0x90) {
    if (data2 === 0) return { kind: 'noteoff', channel, data1, data2, text: `note off ${midiNoteName(data1)} · ch ${channel}` };
    return { kind: 'noteon', channel, data1, data2, text: `note ${midiNoteName(data1)} · vel ${data2} · ch ${channel}` };
  }
  if (type === 0x80) return { kind: 'noteoff', channel, data1, data2, text: `note off ${midiNoteName(data1)} · ch ${channel}` };
  if (type === 0xb0) return { kind: 'cc', channel, data1, data2, text: `CC ${data1} = ${data2} · ch ${channel}` };
  if (type === 0xe0) {
    const bend = ((data2 << 7) | data1) - 8192;
    return { kind: 'pitchbend', channel, data1, data2, text: `pitch bend ${bend >= 0 ? '+' : ''}${bend} · ch ${channel}` };
  }
  if (type === 0xc0) return { kind: 'program', channel, data1, text: `program ${data1} · ch ${channel}` };
  if (type === 0xa0) return { kind: 'aftertouch', channel, data1, data2, text: `aftertouch ${midiNoteName(data1)} ${data2} · ch ${channel}` };
  if (type === 0xd0) return { kind: 'aftertouch', channel, data1, text: `channel pressure ${data1} · ch ${channel}` };
  return { kind: 'other', channel, data1, data2, text: `MIDI 0x${status.toString(16)} · ch ${channel}` };
}
