/** Extract `instA=sm1nvm1v`-style live MIDI instrument definitions.
 *
 * The parser already understands ordinary sounds. We replace the three live
 * fields with same-length placeholders (m1n → 440, m1v → 5, m1g → 1), compile
 * the definition as an ordinary named sound, then lift the events of its calls
 * into a live template. When a velocity field has no following gate, the
 * replacement also supplies the default `'1` duration that `'arp` needs. */
export interface MidiInstrumentSource {
  name: string;
  channel: number;
  velocityFromKey: boolean;
  gateFromKey: boolean;
}

export interface ExtractedMidiSource {
  source: string;
  instruments: MidiInstrumentSource[];
}

const DEFINITION = /^([ \t]*)([A-Za-z_][A-Za-z0-9_]*)[ \t]*=[ \t]*([staq])[ \t]*m(\d{1,2})n((?:[ \t]*v[ \t]*m\4v)?)((?:[ \t]*'[ \t]*m\4g)?)(.*)$/gm;

function numeric(replacement: string, length: number): string {
  return replacement.padStart(Math.max(0, length), '0');
}

export function extractMidiInstrumentSources(source: string): ExtractedMidiSource {
  const instruments: MidiInstrumentSource[] = [];
  const next = source.replace(DEFINITION, (line, _indent, name, _wave, channelText, velocityPart, gatePart, rest) => {
    const channel = Number(channelText);
    if (channel < 1 || channel > 16) return line;
    const velocityFromKey = /m\d{1,2}v/.test(velocityPart);
    const gateFromKey = /m\d{1,2}g/.test(gatePart);
    const needsDuration = velocityFromKey && !gateFromKey && (rest.trim() === '' || /^\s*'arp/i.test(rest));
    const fields = new RegExp(`m${channel}n|m${channel}v|m${channel}g`, 'g');
    const replaced = line.replace(fields, (token) => {
      if (token.endsWith('n')) return numeric('440', token.length);
      if (token.endsWith('g')) return numeric('1.0', token.length);
      return numeric(needsDuration ? "5'1" : '5.0', token.length);
    });
    instruments.push({ name, channel, velocityFromKey, gateFromKey });
    return replaced;
  });
  return { source: instruments.length ? next : source, instruments };
}
