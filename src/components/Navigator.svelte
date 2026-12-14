<script lang="ts">
  import { session, engine, navigateSection } from '../state.svelte';
  import { buildNavigatorModel, commentNavigatorSections, navigatorCellAt, navigatorClock, navigatorPosition } from '../core/navigator';
  import { sectionAtTime } from '../core/sections';
  import { jumpEditorTo } from '../editor/controller';

  const score = $derived(session.score);
  const model = $derived(buildNavigatorModel(score));
  const duration = $derived(Math.max(.001, model.duration));
  const marks = $derived(model.sections.length ? model.sections : commentNavigatorSections(session.source));
  const compiledSections = $derived(model.sections.length > 0);
  let solo = $state<string>();

  let surface: HTMLDivElement | undefined = $state();
  let width = $state(0);
  let hover = $state<{ x: number; y: number; label: string }>();
  let hoverKey = $state('');

  // Compact geometry: no header, one 8 px row per voice, 16 px chip gutter.
  const axis = 9, laneHeight = 8, gap = 1, gutter = 16, rightPad = 3;
  const lanes = $derived(model.lanes);
  const height = $derived(Math.max(12, axis + lanes.length * (laneHeight + gap) + 2));
  const chartWidth = $derived(Math.max(1, width - gutter - rightPad));

  const position = $derived.by(() => {
    if (!session.playing) return 0;
    const queued = engine.queuedScore?.playbackRange;
    const range = engine.currentScore?.playbackRange;
    const origin = queued && queued.index >= 0 ? queued.from : range && range.index >= 0 ? range.from : (session.localPlayFrom || range?.from || 0);
    return navigatorPosition(origin + session.time, model.duration);
  });

  const ghost = $derived(session.formPlan);
  const ghostSections = $derived(ghost ? ghost.sections.map(section => ({
    ...section,
    from: section.from / Math.max(1e-6, ghost.duration) * duration,
    to: section.to / Math.max(1e-6, ghost.duration) * duration
  })) : []);

  const ticks = $derived.by(() => {
    const target = duration / Math.max(1, chartWidth / 58);
    const steps = [.05, .1, .2, .25, .5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600];
    const step = steps.find(value => value >= target) ?? 900;
    const out: number[] = [];
    for (let time = step; time < duration - 1e-9 && out.length < 64; time += step) out.push(+time.toFixed(6));
    return out;
  });

  const info = $derived.by(() => {
    const parts = [`${model.eventCount} cells`, `${model.voiceCount} voices`, navigatorClock(model.duration)];
    if (model.period) parts.push(`${session.loop ? 'loop' : 'period'} ${navigatorClock(model.period)}`);
    if (session.playing) parts.push(navigatorClock(position));
    return parts.join(' · ');
  });

  $effect(() => {
    const element = surface;
    if (!element) return;
    const measure = () => {
      const next = element.getBoundingClientRect().width;
      if (next > 0 && Math.abs(next - width) > .5) width = next;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    const frame = requestAnimationFrame(measure);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  });

  const xOf = (time: number) => gutter + chartWidth * Math.min(1, Math.max(0, time / duration));
  function laneY(index: number) { return axis + index * (laneHeight + gap); }
  function cellWidth(from: number, to: number) { return Math.max(2.2, xOf(to) - xOf(from) - .4); }
  function timeAt(clientX: number): number {
    const rect = surface?.getBoundingClientRect();
    if (!rect) return 0;
    const x = Math.max(0, Math.min(chartWidth, clientX - rect.left - gutter));
    return (x / chartWidth) * duration;
  }
  function laneAt(clientY: number): number {
    const rect = surface?.getBoundingClientRect();
    if (!rect) return -1;
    const index = Math.floor((clientY - rect.top - axis) / (laneHeight + gap));
    return index >= 0 && index < lanes.length ? index : -1;
  }
  function cellInLane(index: number, time: number) {
    const lane = lanes[index];
    if (!lane) return undefined;
    return lane.cells.find(cell => time >= cell.from && time < Math.max(cell.to, cell.from + 1e-6));
  }
  function toggleSolo(key: string) { solo = solo === key ? undefined : key; }

  function resolveCell(clientX: number, clientY: number) {
    const laneIndex = laneAt(clientY);
    const time = timeAt(clientX);
    let lane = laneIndex >= 0 ? lanes[laneIndex] : undefined;
    let cell = lane ? cellInLane(laneIndex, time) : undefined;
    if (!cell) {
      const found = navigatorCellAt({ ...model, lanes }, time);
      if (found) { lane = found.lane; cell = found.cell; }
    }
    return cell && lane ? { lane, cell } : undefined;
  }
  function inspect(event: PointerEvent) {
    const rect = surface?.getBoundingClientRect();
    if (!rect) return;
    const found = resolveCell(event.clientX, event.clientY);
    if (!found) { hover = undefined; hoverKey = ''; return; }
    hover = {
      x: event.clientX - rect.left,
      y: Math.max(10, event.clientY - rect.top),
      label: `${found.lane.label} · ${navigatorClock(found.cell.from)} → ${navigatorClock(found.cell.to)}`
    };
    hoverKey = `${found.lane.key}:${found.cell.eventId}:${found.cell.from}`;
  }
  function pointerMove(event: PointerEvent) { inspect(event); }
  function pointerLeave() { hover = undefined; hoverKey = ''; }

  function choose(event: MouseEvent) {
    const rect = surface?.getBoundingClientRect();
    if (!rect) return;
    const time = timeAt(event.clientX);
    const y = event.clientY - rect.top;
    if (y <= axis + 1) {
      let nearest = -1, distance = Infinity;
      const x = event.clientX - rect.left;
      marks.forEach((section, index) => { const delta = Math.abs(xOf(section.t) - x); if (delta < distance) { distance = delta; nearest = index; } });
      if (compiledSections) {
        const index = nearest >= 0 && distance <= 14 ? nearest : sectionAtTime(score, time);
        if (index >= 0) navigateSection(0, index);
      } else if (nearest >= 0 && distance <= 14) {
        const mark = marks[nearest];
        jumpEditorTo(mark.from);
        session.message = `NAVIGATOR · section ${mark.name} · ${navigatorClock(mark.t)}`;
      }
      return;
    }
    const found = resolveCell(event.clientX, event.clientY);
    if (!found) return;
    session.selectedSection = sectionAtTime(score, time);
    jumpEditorTo(found.cell.sourceFrom);
    session.message = `NAVIGATOR · ${found.lane.label} · ${navigatorClock(found.cell.from)} → ${navigatorClock(found.cell.to)}`;
  }

  function keyNav(event: KeyboardEvent) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      navigateSection(event.key === 'ArrowLeft' ? -1 : 1);
    }
  }
</script>

<div class="navigator">
  <div class="navigator-body" bind:this={surface}>
    {#if model.eventCount}
      <button type="button" class="navigator-canvas" onpointermove={pointerMove} onpointerleave={pointerLeave} onclick={choose} onkeydown={keyNav} aria-label="Score navigator: click a cell to jump to its notation, click the top band to select a section, use left and right arrows to change section">
        <svg height={height} width={Math.max(1, width)} aria-hidden="true">
          {#if model.period && model.period > 0}
            {#each Array.from({ length: Math.min(256, Math.ceil(duration / model.period)) }, (_, index) => index) as cycle (cycle)}
              <rect x={xOf(cycle * model.period)} y={axis} width={Math.max(0, xOf(Math.min(duration, (cycle + 1) * model.period)) - xOf(cycle * model.period))} height={Math.max(0, height - axis)} fill={cycle % 2 ? '#b6f29a07' : 'transparent'} />
            {/each}
            <line x1={xOf(model.period)} y1={0} x2={xOf(model.period)} y2={height} stroke="#b6f29a33" stroke-width="1" stroke-dasharray="2 3" />
          {/if}

          {#each ticks as time, index (index)}
            <line x1={xOf(time)} y1={axis - 2} x2={xOf(time)} y2={height} stroke="#18241d" stroke-width="1" />
          {/each}

          {#each marks as section, index (section.name + section.t)}
            <line x1={xOf(section.t)} y1={0} x2={xOf(section.t)} y2={height} stroke="#344b38" stroke-width="1" stroke-dasharray="1 3" />
            <text x={xOf(section.t) + 3} y={7} class="navigator-section">{section.name.slice(0, 12)}</text>
            <rect x={xOf(section.t)} y={0} width={Math.max(8, xOf(marks[index + 1]?.t ?? duration) - xOf(section.t))} height={axis} fill="transparent">
              <title>{section.name} · click the top band to select this section</title>
            </rect>
          {/each}

          {#if ghost && ghostSections.length}
            <!-- The ghost is the current conjecture of the macroformal curve:
                 a memory of the plan, not a gate. A new &() or a new conjecture
                 replaces it; the real cells may diverge. -->
            {#each ghostSections as section, index (section.name + index)}
              <rect x={xOf(section.from)} y={axis} width={Math.max(0, xOf(section.to) - xOf(section.from))} height={Math.max(0, height - axis)} fill="#9ad7ff07">
                <title>Form ghost · {section.name} · {navigatorClock(section.from)} → {navigatorClock(section.to)} · tension {section.tension.toFixed(2)}{section.complexity ? ` · S${section.complexity.spectral}/R${section.complexity.rhythmic}/O${section.complexity.organological}/Sp${section.complexity.spatial}` : ''}</title>
              </rect>
              <line x1={xOf(section.from)} y1={0} x2={xOf(section.from)} y2={height} stroke="#9ad7ff44" stroke-width="1" stroke-dasharray="2 4" />
            {/each}
            <polyline points={ghostSections.map(section => `${xOf((section.from + section.to) / 2)},${2 + (1 - section.tension) * Math.max(2, axis - 4)}`).join(' ')} fill="none" stroke="#9ad7ff99" stroke-width="1" stroke-linejoin="round" />
            <text x={Math.max(1, xOf(ghostSections[0]?.from ?? 0) + 2)} y={axis - 1} class="navigator-ghost-label">ghost</text>
          {/if}

          {#each lanes as lane, laneIndex (lane.key)}
            {@const y = laneY(laneIndex)}
            {#each lane.cells as cell (cell.eventId + ':' + cell.from)}
              {@const key = `${lane.key}:${cell.eventId}:${cell.from}`}
              {@const active = hoverKey === key}
              {@const dimmed = solo !== undefined && solo !== lane.key}
              {#if cell.volume && (cell.volume.start !== cell.volume.end || cell.volume.points?.length)}
                {@const x0 = xOf(cell.from)}
                {@const x1 = xOf(cell.to)}
                {@const yStart = y + 1 + (1 - Math.max(0, Math.min(9, cell.volume.start)) / 9) * (laneHeight - 2)}
                {@const yEnd = y + 1 + (1 - Math.max(0, Math.min(9, cell.volume.end)) / 9) * (laneHeight - 2)}
                <!-- All border: the top edge itself is the volume slope. -->
                <path d={`M ${x0} ${y + laneHeight - 1} L ${x0} ${yStart} L ${x1} ${yEnd} L ${x1} ${y + laneHeight - 1} Z`} fill="none" stroke={lane.color} stroke-width={active ? 1.6 : 1} stroke-opacity={dimmed ? .18 : active ? 1 : .78} stroke-linejoin="round" />
              {:else}
                <rect x={xOf(cell.from)} y={y + .5} width={cellWidth(cell.from, cell.to)} height={laneHeight - 1} rx={1} fill="none" stroke={lane.color} stroke-width={active ? 1.6 : 1} stroke-opacity={dimmed ? .18 : active ? 1 : .78} />
              {/if}
              {#if cell.lyrics}
                <!-- Voice on this fragment: amber underline. Bright when the line carries l_ captions. -->
                <line x1={xOf(cell.from)} x2={xOf(cell.to)} y1={y + laneHeight} y2={y + laneHeight} stroke={cell.captions ? '#ffcf6a' : '#8f6f2e'} stroke-width={cell.captions ? 1.75 : 1.25} stroke-linecap="round" stroke-opacity={dimmed ? .2 : cell.captions ? .95 : .8} />
              {/if}
            {/each}
          {/each}

          {#if session.playing}
            {@const x = xOf(position)}
            <line x1={x} y1={0} x2={x} y2={height} stroke="#c2fbaa" stroke-width="1.25" />
            <path d={`M ${x - 3.5} 0 L ${x + 3.5} 0 L ${x} 4 Z`} fill="#c2fbaa" />
          {/if}
        </svg>
      </button>
      {#each lanes as lane, laneIndex (lane.key)}
        <button type="button" class="navigator-chip" class:solo={solo === lane.key} class:dim={solo !== undefined && solo !== lane.key} style:top={`${laneY(laneIndex) - 1}px`} title={`${lane.label} · ${lane.cells.length} cells · ${solo === lane.key ? 'click to show all voices' : 'click to isolate this voice'}`} aria-label={`${lane.label} · ${lane.cells.length} cells`} aria-pressed={solo === lane.key} onclick={(event) => { event.stopPropagation(); toggleSolo(lane.key); }}>
          <i style:border-color={lane.color}></i>
        </button>
      {/each}
      <button type="button" class="navigator-info" title={info} aria-label={`Navigator info · ${info}`}>i</button>
      {#if hover}
        <div class="navigator-tip" style:left={`${Math.min(Math.max(24, hover.x), Math.max(24, width - 168))}px`} style:top={`${hover.y}px`}>{hover.label}</div>
      {/if}
    {:else}
      <p class="navigator-empty">silent score · no cells</p>
    {/if}
  </div>
</div>
