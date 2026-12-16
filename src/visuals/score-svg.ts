/**
 * Draws a notation model with VexFlow into a host element (SVG backend).
 * One staff per lane: a voice with overlapping lines simply gets more staves,
 * which keeps formatting predictable. The pod owns scrolling and the playhead.
 */
import VexFlow, { Renderer, Stave, StaveConnector, StaveNote, Voice, Formatter, Accidental, Dot, StaveTie, Barline, Beam } from 'vexflow';
import { notationBeamGroups, splitBeats, type NotationModel, type NotatedNote, type NotatedStaff, type Spelling } from '../core/notation';

export interface DrawnNote { x: number; y: number; ys: number[]; beat: number; beats: number; eventIds: number[] }
export interface DrawnSystem { startBeat: number; y: number; height: number }
export interface ScoreLayout { width: number; height: number; notes: DrawnNote[]; systems: DrawnSystem[] }

// VexFlow 5 draws glyphs with a webfont loaded asynchronously; engraving before
// it is ready produces blank noteheads (only stems and staff lines appear).
let fontsPromise: Promise<void> | undefined;
function fontsReady(): Promise<void> {
  return (fontsPromise ??= VexFlow.loadFonts('Bravura').catch(() => undefined));
}

const STAFF_HEIGHT = 78;
const ROW_HEIGHT = 88;
const LANE_GAP = 10;
const SYSTEM_GAP = 30;
const LABEL_WIDTH = 76;
// Reserve enough room for eight eighth-note attacks, accidentals and bar furniture.
const BAR_WIDTH = 300;
const TOP = 26;
export const SCORE_METRICS = { STAFF_HEIGHT, ROW_HEIGHT, SYSTEM_GAP, LABEL_WIDTH, BAR_WIDTH, TOP };

const CLEF_RANGE: Record<'treble' | 'bass', [number, number]> = { treble: [64, 77], bass: [43, 57] };

interface ClefPlan { clef: 'treble' | 'bass'; shift: number; marking?: string }

/**
 * Choose the clef that needs the fewest ledger lines, and allow one octave of
 * 8va / 8vb when the register sits outside both staves. The written pitch is
 * transposed by 12·shift; the marking says how to read it back.
 */
function planClef(low: number, high: number): ClefPlan {
  const candidates: ClefPlan[] = [
    { clef: 'treble', shift: 0 }, { clef: 'bass', shift: 0 },
    { clef: 'treble', shift: -1, marking: '8va' }, { clef: 'treble', shift: 1, marking: '8vb' },
    { clef: 'bass', shift: -1, marking: '8va' }, { clef: 'bass', shift: 1, marking: '8vb' },
  ];
  const ledger = (plan: ClefPlan) => {
    const [bottom, top] = CLEF_RANGE[plan.clef];
    const lo = low + 12 * plan.shift, hi = high + 12 * plan.shift;
    return Math.ceil(Math.max(0, bottom - lo) / 2) + Math.ceil(Math.max(0, hi - top) / 2) + (plan.shift ? 2 : 0);
  };
  return candidates.reduce((best, plan) => (ledger(plan) < ledger(best) ? plan : best));
}

/** The written letter/octave after an octave shift; the accidental is unchanged. */
function displayPitch(midi: number, shift: number): string {
  const value = midi + 12 * shift;
  const names = ['c', 'd', 'e', 'f', 'g', 'a', 'b'];
  const natural = names[[0, 2, 4, 5, 7, 9, 11].indexOf(((value % 12) + 12) % 12)];
  return `${natural}/${Math.floor(value / 12) - 1}`;
}

export async function drawNotation(host: HTMLDivElement, model: NotationModel, options: { width: number; beatsPerSystem?: number }): Promise<ScoreLayout> {
  await fontsReady();
  host.innerHTML = '';
  const width = Math.max(320, Math.floor(options.width));
  const systemBeats = Math.max(model.beatsPerBar, Math.min(64, options.beatsPerSystem ?? model.beatsPerSystem));
  const systemsCount = Math.max(1, Math.ceil((model.beats - 1e-9) / systemBeats));
  // One staff per voice; overlapping lanes become separate voices on it. Each
  // row grows with its ledger lines so low notes are not cut off.
  const measuresTotal = Math.max(1, Math.ceil((model.beats - 1e-9) / model.beatsPerBar));
  const midiOf = (note: { spellings: { midi: number; alter: string }[] }) => note.spellings.map(spelling => spelling.midi + (spelling.alter === '#' || spelling.alter === '+' || spelling.alter === '++' ? 1 : 0));
  // The clef is chosen per bar: a low passage switches to bass at the bar where
  // the third ledger line would start, instead of dragging the whole staff down.
  const rows = model.staves.map(staff => {
    const allNotes = staff.lanes.flatMap(lane => lane.notes);
    const measureNotes = (index: number) => allNotes.filter(note => Math.floor(note.beat / model.beatsPerBar + 1e-9) === index);
    const plans: ClefPlan[] = [];
    let last: ClefPlan = { clef: 'treble', shift: 0 };
    for (let index = 0; index < measuresTotal; index++) {
      const midis = measureNotes(index).flatMap(midiOf);
      if (midis.length) last = planClef(Math.min(...midis), Math.max(...midis));
      plans.push(last);
    }
    let padAbove = 0, padBelow = 0;
    for (let index = 0; index < measuresTotal; index++) {
      const midis = measureNotes(index).flatMap(midiOf);
      if (!midis.length) continue;
      const plan = plans[index];
      const [bottomLine, topLine] = CLEF_RANGE[plan.clef];
      const low = Math.min(...midis) + 12 * plan.shift, high = Math.max(...midis) + 12 * plan.shift;
      padAbove = Math.max(padAbove, Math.ceil(Math.max(0, high - topLine) / 2) * 10 - 10);
      padBelow = Math.max(padBelow, Math.ceil(Math.max(0, bottomLine - low) / 2) * 10 - 10);
    }
    return { staff, plans, padAbove, padBelow, height: 10 + padAbove + 40 + padBelow + 16 };
  });
  const rowsCount = Math.max(1, rows.length);
  const systemHeight = rows.reduce((total, row) => total + row.height, 0) + (rows.length - 1) * LANE_GAP;
  const height = TOP + systemsCount * (systemHeight + SYSTEM_GAP);
  const renderer = new Renderer(host, Renderer.Backends.SVG);
  renderer.resize(width, height);
  const ctx = renderer.getContext();
  const measuresPerSystem = Math.max(1, Math.round(systemBeats / model.beatsPerBar));
  const measureWidth = (width - LABEL_WIDTH - 10) / measuresPerSystem;
  const drawnNotes: DrawnNote[] = [];
  const systems: DrawnSystem[] = [];

  for (let system = 0; system < systemsCount; system++) {
    const startBeat = system * systemBeats;
    const systemY = TOP + system * (systemHeight + SYSTEM_GAP);
    systems.push({ startBeat, y: systemY, height: systemHeight });
    ctx.setFont('Helvetica', 9, 400).setFillStyle('#8fa79a');
    let labelY = systemY;
    rows.forEach(row => { ctx.fillText(row.staff.label.slice(0, 13), 4, labelY + row.padAbove + 10 + 20); labelY += row.height + LANE_GAP; });
    for (const section of model.sections) {
      if (section.beat < startBeat || section.beat >= startBeat + systemBeats) continue;
      const x = LABEL_WIDTH + ((section.beat - startBeat) / systemBeats) * (width - LABEL_WIDTH - 10);
      ctx.setFont('Helvetica', 9, 600).setFillStyle('#c9b483').fillText(section.name.slice(0, 14), x + 3, systemY - 5);
    }
    let rowTop = systemY;
    const systemStaves: Stave[][] = [];
    for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
      const row = rows[rowIndex];
      const { staff } = row;
      const staffY = rowTop + row.padAbove + 10;
      let previousPlan: ClefPlan | undefined;
      for (let measure = 0; measure < measuresPerSystem; measure++) {
        const barStart = startBeat + measure * model.beatsPerBar;
        if (barStart >= model.beats - 1e-9) break;
        const barEnd = Math.min(model.beats, barStart + model.beatsPerBar);
        const x = LABEL_WIDTH + measure * measureWidth;
        const absolute = Math.floor(barStart / model.beatsPerBar + 1e-9);
        const plan = row.plans[Math.min(row.plans.length - 1, absolute)];
        const clef = plan.clef;
        const shift = plan.shift;
        const stave = new Stave(x, staffY, measureWidth);
        (systemStaves[measure] ??= []).push(stave);
        const clefChanged = !previousPlan || previousPlan.clef !== plan.clef || previousPlan.marking !== plan.marking;
        if (measure === 0 || clefChanged) {
          stave.addClef(clef, 'default', plan.marking);
          if (system === 0 && measure === 0) stave.addTimeSignature(`${model.beatsPerBar}/4`);
        }
        else stave.setBegBarType(Barline.type.NONE);
        previousPlan = plan;
        if (measure === measuresPerSystem - 1) stave.setEndBarType(Barline.type.SINGLE);
        stave.setContext(ctx).draw();
        const voices: Voice[] = [];
        const beams: Beam[] = [];
        const owners = new Map<StaveNote, NotatedNote>();
        const ties: [StaveNote, StaveNote][] = [];
        for (const lane of staff.lanes) {
          const inBar = lane.notes.filter(item => item.beat >= barStart - 1e-9 && item.beat < barEnd - 1e-9);
          if (!inBar.length) continue;
          const notes: StaveNote[] = [];
          const engravings = new Map<NotatedNote,StaveNote[]>();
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
              const staveNote = new StaveNote({ keys: item.spellings.map(spelling => displayPitch(spelling.midi, shift)), duration: part.name, dots: part.dots, clef });
              item.spellings.forEach((spelling, index) => { if (spelling.alter !== 'none') staveNote.addModifier(new Accidental(spelling.alter), index); });
              if (part.dots) Dot.buildAndAttach([staveNote], { all: true });
              if (made.length) ties.push([made[made.length - 1], staveNote]);
              made.push(staveNote);
              owners.set(staveNote, item);
              notes.push(staveNote);
            }
            engravings.set(item,made);
            cursor = Math.max(cursor, item.beat + item.beats);
          }
          for(const group of notationBeamGroups(inBar,model.beatsPerBar)){
            const members=group.flatMap(item=>engravings.get(item)??[]);
            if(members.length>1)beams.push(new Beam(members,true));
          }
          rest(barEnd - cursor);
          if (notes.length) voices.push(new Voice({ numBeats: model.beatsPerBar, beatValue: 4 }).addTickables(notes));
        }
        if (!voices.length) continue;
        new Formatter({softmaxFactor:2}).joinVoices(voices).formatToStave(voices, stave);
        voices.forEach(voice => voice.draw(ctx, stave));
        beams.forEach(beam=>beam.setContext(ctx).draw());
        for (const [first, second] of ties) new StaveTie({ firstNote: first, lastNote: second }).setContext(ctx).draw();
        for (const note of owners.keys()) {
          const owner = owners.get(note)!;
          const noteYs = (note as unknown as { getYs?: () => number[] }).getYs?.() ?? [staffY + 20];
          drawnNotes.push({ x: note.getAbsoluteX(), y: noteYs[0], ys: noteYs, beat: owner.beat, beats: owner.beats, eventIds: owner.eventIds });
        }
      }
      rowTop += row.height + LANE_GAP;
    }
    // Shared barlines identify the simultaneous staves as one musical system.
    ctx.openGroup('system-connectors');
    for (let measure = 0; measure < systemStaves.length; measure++) {
      const staves = systemStaves[measure];
      if (staves.length < 2) continue;
      if (measure === 0) new StaveConnector(staves[0], staves.at(-1)!).setType('singleLeft').setContext(ctx).draw();
      new StaveConnector(staves[0], staves.at(-1)!).setType('singleRight').setContext(ctx).draw();
    }
    ctx.closeGroup();
  }
  // VexFlow draws stems, clefs and staff lines in its own black; the pod is dark,
  // so repaint every glyph with the paper colour (noteheads already inherit it).
  const paint = '#e3d9c0';
  for (const element of host.querySelectorAll<SVGElement>('svg text')) {
    element.style.fill = paint;
    element.style.stroke = 'none';
  }
  for (const element of host.querySelectorAll<SVGElement>('svg path, svg rect, svg line, svg polygon')) {
    element.style.fill = paint;
    element.style.stroke = paint;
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

/** One chord, no rests: the pod's static mode shows pitch information only. */
export async function drawSingleChord(host: HTMLDivElement, spellings: Spelling[], options: { width: number }): Promise<{ height: number; notes: { x: number; y: number }[] }> {
  await fontsReady();
  host.innerHTML = '';
  const width = Math.max(240, Math.floor(options.width));
  const renderer = new Renderer(host, Renderer.Backends.SVG);
  renderer.resize(width, 128);
  const ctx = renderer.getContext();
  const low = Math.min(...spellings.map(spelling => spelling.midi));
  const high = Math.max(...spellings.map(spelling => spelling.midi));
  const clef: 'treble' | 'bass' = (low + high) / 2 >= 48 ? 'treble' : 'bass';
  const staveWidth = Math.min(width - 24, 300);
  const stave = new Stave(16, 26, staveWidth);
  stave.addClef(clef);
  stave.setContext(ctx).draw();
  const note = new StaveNote({ keys: spellings.map(spelling => `${spelling.letter}/${spelling.octave}`), duration: 'q', clef });
  spellings.forEach((spelling, index) => { if (spelling.alter !== 'none') note.addModifier(new Accidental(spelling.alter), index); });
  Formatter.FormatAndDraw(ctx, stave, [note]);
  const paint = '#e3d9c0';
  for (const element of host.querySelectorAll<SVGElement>('svg text')) { element.style.fill = paint; element.style.stroke = 'none'; }
  for (const element of host.querySelectorAll<SVGElement>('svg path, svg rect, svg line, svg polygon')) { element.style.fill = paint; element.style.stroke = paint; }
  const ys = (note as unknown as { getYs?: () => number[] }).getYs?.() ?? [90];
  return { height: 128, notes: ys.map(y => ({ x: note.getAbsoluteX(), y })) };
}
