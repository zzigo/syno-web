<script lang="ts">
  import { ChevronDown, ChevronUp } from '@lucide/svelte';
  import { session, engine, navigateSection } from '../state.svelte';
  import { buildNavigatorModel, commentNavigatorSections, navigatorCellAt, navigatorClock, navigatorPosition } from '../core/navigator';
  import { sectionAtTime } from '../core/sections';
  import { jumpEditorTo } from '../editor/controller';

  const score = $derived(session.score);
  const model = $derived(buildNavigatorModel(score));
  const duration = $derived(Math.max(.001, model.duration));
  let hidden = $state<Set<string>>(new Set());
  const lanes = $derived(model.lanes.filter(lane => !hidden.has(lane.key)));
  const marks = $derived(model.sections.length ? model.sections : commentNavigatorSections(session.source));
  const compiledSections = $derived(model.sections.length > 0);

  let host: HTMLDivElement | undefined = $state();
  let body: HTMLDivElement | undefined = $state();
  let width = $state(0);
  let collapsed = $state(typeof localStorage !== 'undefined' && localStorage.getItem('syno.navigator.collapsed') === '1');
  let hover = $state<{ x: number; y: number; label: string }>();
  let hoverKey = $state('');

  const laneHeight = 10, gap = 2, axis = 15;
  const height = $derived(axis + lanes.length * (laneHeight + gap) + 3);
  const area = $derived(Math.max(0, height - axis));

  const position = $derived.by(() => {
    if (!session.playing) return 0;
    const origin = engine.currentScore?.playbackRange?.from ?? 0;
    return navigatorPosition(origin + session.time, model.duration);
  });

  const ticks = $derived.by(() => {
    const target = duration / Math.max(1, width / 62);
    const steps = [.05, .1, .2, .25, .5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600];
    const step = steps.find(value => value >= target) ?? 900;
    const out: number[] = [];
    for (let time = 0; time <= duration + 1e-9 && out.length < 64; time += step) out.push(+time.toFixed(6));
    return out;
  });

  const xOf = (time: number) => width * Math.min(1, Math.max(0, time / duration));

  $effect(() => {
    const element = host;
    if (!element) return;
    const observer = new ResizeObserver(entries => {
      const next = entries[0]?.contentRect.width ?? element.clientWidth ?? 0;
      if (Math.abs(next - width) > 0.5) width = next;
    });
    observer.observe(element);
    width = element.clientWidth;
    return () => observer.disconnect();
  });

  function toggleLane(key: string) {
    const next = new Set(hidden);
    if (next.has(key)) next.delete(key); else next.add(key);
    hidden = next;
  }
  function clearHidden() { hidden = new Set(); }
  function toggleCollapsed() {
    collapsed = !collapsed;
    try { localStorage.setItem('syno.navigator.collapsed', collapsed ? '1' : '0'); } catch {}
  }

  function timeAt(clientX: number): number {
    const rect = body?.getBoundingClientRect();
    if (!rect || !width) return 0;
    const x = Math.max(0, Math.min(width, clientX - rect.left - 10));
    return (x / width) * duration;
  }

  function inspect(clientX: number, clientY: number) {
    const time = timeAt(clientX);
    const hit = navigatorCellAt({ ...model, lanes }, time);
    if (!hit) { hover = undefined; hoverKey = ''; return; }
    const rect = body?.getBoundingClientRect();
    hover = { x: clientX - (rect?.left ?? 0), y: clientY - (rect?.top ?? 0), label: `${hit.lane.label} · ${navigatorClock(hit.cell.from)} → ${navigatorClock(hit.cell.to)}` };
    hoverKey = `${hit.lane.key}:${hit.cell.eventId}:${hit.cell.from}`;
  }

  function pointerMove(event: PointerEvent) { inspect(event.clientX, event.clientY); }
  function pointerLeave() { hover = undefined; hoverKey = ''; }

  function choose(event: MouseEvent) {
    const rect = body?.getBoundingClientRect();
    const time = timeAt(event.clientX);
    const y = rect ? event.clientY - rect.top : height;
    const x = rect ? event.clientX - rect.left - 10 : 0;
    if (y <= axis + 2) {
      let nearest = -1, distance = Infinity;
      marks.forEach((section, index) => { const delta = Math.abs(xOf(section.t) - x); if (delta < distance) { distance = delta; nearest = index; } });
      if (compiledSections) {
        const index = nearest >= 0 && distance <= 12 ? nearest : sectionAtTime(score, time);
        if (index >= 0) navigateSection(0, index);
      } else if (nearest >= 0 && distance <= 12) {
        const mark = marks[nearest];
        jumpEditorTo(mark.from);
        session.message = `NAVIGATOR · section ${mark.name} · ${navigatorClock(mark.t)}`;
      }
      return;
    }
    const hit = navigatorCellAt({ ...model, lanes }, time);
    if (!hit) return;
    session.selectedSection = sectionAtTime(score, time);
    jumpEditorTo(hit.cell.sourceFrom);
    session.message = `NAVIGATOR · ${hit.lane.label} · ${navigatorClock(hit.cell.from)} → ${navigatorClock(hit.cell.to)}`;
  }

  function keyNav(event: KeyboardEvent) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      navigateSection(event.key === 'ArrowLeft' ? -1 : 1);
    }
  }

  function laneY(index: number) { return axis + index * (laneHeight + gap); }
  function cellWidth(from: number, to: number) { return Math.max(1.2, xOf(to) - xOf(from) - .4); }
</script>

<div class="navigator" class:collapsed>
  <div class="navigator-head">
    <strong>NAVIGATOR</strong>
    <span class="navigator-meta">
      {model.eventCount} cells · {model.voiceCount} voices · {navigatorClock(model.duration)}
      {#if model.period}· {session.loop ? 'loop' : 'period'} {navigatorClock(model.period)}{/if}
      {#if session.playing}· {navigatorClock(position)}{/if}
    </span>
    <div class="navigator-legend">
      {#each model.lanes as lane (lane.key)}
        <button type="button" class="navigator-chip" class:off={hidden.has(lane.key)} onclick={() => toggleLane(lane.key)} title={`${hidden.has(lane.key) ? 'Show' : 'Hide'} ${lane.label} · ${lane.cells.length} cells`}>
          <i style:background={lane.color}></i>{lane.label}
        </button>
      {/each}
      {#if hidden.size}<button type="button" class="navigator-chip show-all" onclick={clearHidden}>show all</button>{/if}
    </div>
    <button type="button" class="navigator-collapse" onclick={toggleCollapsed} title={collapsed ? 'Open navigator' : 'Collapse navigator'} aria-label={collapsed ? 'Open navigator' : 'Collapse navigator'}>
      {#if collapsed}<ChevronDown size={12} aria-hidden="true" />{:else}<ChevronUp size={12} aria-hidden="true" />{/if}
    </button>
  </div>
  {#if !collapsed}
    <div class="navigator-body" bind:this={body}>
      {#if model.eventCount && width > 0}
        <button type="button" class="navigator-canvas" onpointermove={pointerMove} onpointerleave={pointerLeave} onclick={choose} onkeydown={keyNav} aria-label="Score navigator: click a cell to jump to its notation, click the top band to select a section, use left and right arrows to change section">
        <svg height={height} width={width} aria-hidden="true">
          {#if model.period && model.period > 0}
            {#each Array.from({ length: Math.min(256, Math.ceil(duration / model.period)) }, (_, index) => index) as cycle (cycle)}
              <rect x={xOf(cycle * model.period)} y={axis} width={Math.max(0, xOf(Math.min(duration, (cycle + 1) * model.period)) - xOf(cycle * model.period))} height={Math.max(0, height - axis)} fill={cycle % 2 ? '#b6f29a08' : 'transparent'} />
            {/each}
            <line x1={xOf(model.period)} y1={0} x2={xOf(model.period)} y2={height} stroke="#b6f29a44" stroke-width="1" stroke-dasharray="2 3" />
          {/if}

          {#each ticks as time, index (index)}
            <line x1={xOf(time)} y1={axis - 4} x2={xOf(time)} y2={height} stroke="#1d2a23" stroke-width="1" />
            <text x={xOf(time) + 3} y={axis - 6} class="navigator-tick">{navigatorClock(time)}</text>
          {/each}

          {#each marks as section, index (section.name + section.t)}
            <line x1={xOf(section.t)} y1={0} x2={xOf(section.t)} y2={height} stroke="#344b38" stroke-width="1" stroke-dasharray="1 3" />
            <text x={xOf(section.t) + 3} y={9} class="navigator-section">{section.name.slice(0, 18)}</text>
            <rect x={xOf(section.t)} y={0} width={Math.max(8, xOf(marks[index + 1]?.t ?? duration) - xOf(section.t))} height={axis} fill="transparent">
              <title>{section.name} · click the top band to select this section</title>
            </rect>
          {/each}

          {#each lanes as lane, laneIndex (lane.key)}
            {@const y = laneY(laneIndex)}
            <rect x={0} y={y} width={width} height={laneHeight} fill="#ffffff05" />
            {#each lane.cells as cell (cell.eventId + ':' + cell.from)}
              <rect x={xOf(cell.from)} y={y} width={cellWidth(cell.from, cell.to)} height={laneHeight} rx={1.5} fill={lane.color} fill-opacity={hoverKey === `${lane.key}:${cell.eventId}:${cell.from}` ? 1 : .72} />
            {/each}
          {/each}

          {#if session.playing}
            {@const x = xOf(position)}
            <line x1={x} y1={0} x2={x} y2={height} stroke="#c2fbaa" stroke-width="1.25" />
            <path d={`M ${x - 3.5} 0 L ${x + 3.5} 0 L ${x} 5 Z`} fill="#c2fbaa" />
          {/if}
        </svg>
        </button>
        {#if hover}
          <div class="navigator-tip" style:left={`${Math.min(Math.max(8, hover.x), Math.max(8, width - 160))}px`} style:top={`${Math.max(0, hover.y - 8)}px`}>{hover.label}</div>
        {/if}
      {:else}
        <p class="navigator-empty">No sounding cells in this score.</p>
      {/if}
    </div>
  {/if}
</div>
