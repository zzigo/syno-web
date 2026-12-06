/** Pure text helpers for writing the live MIDI input list into a patch. */
export interface MidiInputInfo {
  index: number;
  name: string;
}

const START = '# MIDI inputs · !mlist';
const END = '# /MIDI inputs';

function clean(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** The comment block appended below !mlist: one comment per input, or a reason. */
export function midiListCommentBlock(inputs: MidiInputInfo[], unavailable?: string): string {
  const lines = [START];
  if (unavailable) lines.push(`# unavailable: ${clean(unavailable)}`);
  else if (!inputs.length) lines.push('# none');
  else for (const input of inputs) lines.push(`# ${input.index} · ${clean(input.name) || 'input'}`);
  lines.push(END);
  return lines.join('\n');
}

/** Insert or replace the auto block after the active !mlist line. */
export function upsertMidiListComments(source: string, block: string): string {
  const without = source.replace(/# MIDI inputs · !mlist[\s\S]*?# \/MIDI inputs[^\n]*\n?/g, '');
  const lines = without.split('\n');
  const at = lines.findIndex(line => /^\s*!mlist\b/.test(line) && !/^\s*#/.test(line));
  if (at < 0) return source;
  return [...lines.slice(0, at + 1), ...block.split('\n'), ...lines.slice(at + 1)].join('\n');
}
