/**
 * Draws a notation model with VexFlow into a host element (SVG backend).
 * One staff per lane: a voice with overlapping lines simply gets more staves,
 * which keeps formatting predictable. The pod owns scrolling and the playhead.
 */
import { Renderer, Stave, StaveNote, Voice, Formatter, Accidental, Dot, StaveTie, Barline } from 'vexflow';
import { splitBeats, type NotationModel, type NotatedNote, type NotatedStaff } from '../core/notation';

export interface DrawnNote { x: number; y: number; beat: number; eventIds: number[] }
export interface DrawnSystem { startBeat: number; y: number; height: number }
export interface ScoreLayout { width: number; height: number; notes: DrawnNote[]; systems: DrawnSystem[] }

const STAFF_HEIGHT = 78;
const ROW_HEIGHT = 88;
const SYSTEM_GAP = 30;
const LABEL_WIDTH = 76;
const TOP = 26;
export const SCORE_METRICS = { STAFF_HEIGHT, ROW_HEIGHT, SYSTEM_GAP, LABEL_WIDTH, TOP };

const SHARP = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];
function displayKey(midi: number, shift: number): string {
  const value = Math.max(0, Math.min(127, midi + 12 * shift));
  return `${SHARP[((value % 12) + 12) % 12][0]}/${Math.floor(value / 12) - 1}`;
}

/** Pick the clef that needs the fewest ledger lines for this range. */
function clefFor(staff: NotatedStaff): 'treble' | 'bass' {
  const outside = (low: number, high: number) => Math.max(0, low - staff.minMidi) + Math.max(0, staff.maxMidi - high);
  return outside(55, 81) <= outside(36, 60) ? 'treble' : 'bass';
}

export function drawNotation(host: HTMLDivElement, model: NotationModel, options: { width: number; beatsPerSystem?: number }): ScoreLayout {
  host.innerHTML = '';
  const width = Math.max(320, Math.floor(options.width));
  const systemBeats = Math.max(model.beatsPerBar, Math.min(64, options.beatsPerSystem ?? model.beatsPerSystem));
  const systemsCount = Math.max(1, Math.ceil((model.beats - 1e-9) / systemBeats));
  // One staff per voice; overlapping lanes become separate voices on it.
  const rows = model.staves.map(staff => ({ staff }));
  const rowsCount = Math.max(1, rows.length);
  const height = TOP + systemsCount * (rowsCount * ROW_HEIGHT + SYSTEM_GAP);
  const renderer = new Renderer(host, Renderer.Backends.SVG);
  renderer.resize(width, height);
  const ctx = renderer.getContext();
  const measuresPerSystem = Math.max(1, Math.round(systemBeats / model.beatsPerBar));
  const measureWidth = (width - LABEL_WIDTH - 10) / measuresPerSystem;
  const drawnNotes: DrawnNote[] = [];
  const systems: DrawnSystem[] = [];

  for (let system = 0; system < systemsCount; system++) {
    const startBeat = system * systemBeats;
    const systemY = TOP + system * (rowsCount * ROW_HEIGHT + SYSTEM_GAP);
    systems.push({ startBeat, y: systemY, height: rowsCount * ROW_HEIGHT });
    ctx.setFont('Helvetica', 9, 400).setFillStyle('#8fa79a');
    rows.forEach((row, index) => ctx.fillText(row.staff.label.slice(0, 13), 4, systemY + index * ROW_HEIGHT + 52));
    for (const section of model.sections) {
      if (section.beat < startBeat || section.beat >= startBeat + systemBeats) continue;
      const x = LABEL_WIDTH + ((section.beat - startBeat) / systemBeats) * (width - LABEL_WIDTH - 10);
      ctx.setFont('Helvetica', 9, 600).setFillStyle('#c9b483').fillText(section.name.slice(0, 14), x + 3, systemY - 5);
    }
    for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
      const { staff } = rows[rowIndex];
      const clef = clefFor(staff);
      const shift = 0;
      const staffY = systemY + rowIndex * ROW_HEIGHT;
      for (let measure = 0; measure < measuresPerSystem; measure++) {
        const barStart = startBeat + measure * model.beatsPerBar;
        if (barStart >= model.beats - 1e-9) break;
        const barEnd = Math.min(model.beats, barStart + model.beatsPerBar);
        const x = LABEL_WIDTH + measure * measureWidth;
        const stave = new Stave(x, staffY, measureWidth);
        if (measure === 0) { stave.addClef(clef, 'default', shift ? '8vb' : undefined); if (system === 0) stave.addTimeSignature(`${model.beatsPerBar}/4`); }
        else stave.setBegBarType(Barline.type.NONE);
        if (measure === measuresPerSystem - 1) stave.setEndBarType(Barline.type.SINGLE);
        stave.setContext(ctx).draw();
        const voices: Voice[] = [];
        const owners = new Map<StaveNote, NotatedNote>();
        const ties: [StaveNote, StaveNote][] = [];
        for (const lane of staff.lanes) {
          const inBar = lane.notes.filter(item => item.beat >= barStart - 1e-9 && item.beat < barEnd - 1e-9);
          if (!inBar.length) continue;
          const notes: StaveNote[] = [];
          const rest = (beats: number) => {
            if (beats <= 1e-9) return;
            for (const part of splitBeats(beats)) {
              const note = new StaveNote({ keys: [clef === 'bass' ? 'd/3' : 'b/4'], duration: `${part.name}r`, dots: part.dots, clef });
              if (part.dots) Dot.buildAndAttach([note], { all: true });
              notes.push(note);
            }
          };
          let cursor = barStart;
          for (const item of inBar) {
            if (item.beat > cursor + 1e-9) rest(item.beat - cursor);
            const made: StaveNote[] = [];
            for (const part of splitBeats(item.beats)) {
              const staveNote = new StaveNote({ keys: item.spellings.map(spelling => displayKey(spelling.midi, shift)), duration: part.name, dots: part.dots, clef });
              if (part.dots) Dot.buildAndAttach([staveNote], { all: true });
              if (made.length) ties.push([made[made.length - 1], staveNote]);
              made.push(staveNote);
              owners.set(staveNote, item);
              notes.push(staveNote);
            }
            cursor = Math.max(cursor, item.beat + item.beats);
          }
          rest(barEnd - cursor);
          if (notes.length) voices.push(new Voice({ numBeats: model.beatsPerBar, beatValue: 4 }).addTickables(notes));
        }
        if (!voices.length) continue;
        Accidental.applyAccidentals(voices, 'C');
        new Formatter().joinVoices(voices).formatToStave(voices, stave);
        voices.forEach(voice => voice.draw(ctx, stave));
        for (const [first, second] of ties) new StaveTie({ firstNote: first, lastNote: second }).setContext(ctx).draw();
        for (const note of owners.keys()) {
          const owner = owners.get(note)!;
          drawnNotes.push({ x: note.getAbsoluteX(), y: staffY + ROW_HEIGHT * 0.5, beat: barStart + owner.beat, eventIds: owner.eventIds });
        }
      }
    }
  }
  return { width, height, notes: drawnNotes, systems };
}

/** Where the playhead sits for a given beat, or undefined outside the drawn score. */
export function playheadGeometry(model: NotationModel, layout: ScoreLayout, beat: number): { x: number; y: number; height: number } | undefined {
  const systemBeats = Math.max(model.beatsPerBar, model.beatsPerSystem);
  const system = layout.systems.find(entry => beat >= entry.startBeat && beat < entry.startBeat + systemBeats) ?? layout.systems.at(-1);
  if (!system) return undefined;
  const fraction = Math.min(1, Math.max(0, (beat - system.startBeat) / systemBeats));
  return { x: LABEL_WIDTH + fraction * (layout.width - LABEL_WIDTH - 10), y: system.y - 10, height: system.height + 20 };
}
