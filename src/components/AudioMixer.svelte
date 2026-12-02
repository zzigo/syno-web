<script lang="ts">
  import { onMount } from 'svelte';
  import { engine, session, toggleMixer } from '../state.svelte';
  import { applyMixerDocument, applyMixerSpan, jumpEditorTo } from '../editor/controller';
  import {
    formatMixerParam,
    hasMonitorInSource,
    mixerParamPosition,
    mixerParamValueAt,
    parseMixerChannels,
    toggleMixerMuteInSource,
    toggleMixerSoloInSource,
    toggleMonitorInSource,
    updateMixerGroupVolume,
    type MixerChannel,
    type MixerParam
  } from '../core/mixer';

  const channels = $derived(parseMixerChannels(session.source));
  const anySolo = $derived(channels.some(c => c.solo && !c.muted));
  const monOn = $derived(hasMonitorInSource(session.source));
  const hasAnyPan = $derived(channels.some(c => !!c.pan));
  const maxEffects = $derived(channels.reduce((m, c) => Math.max(m, c.effects.length), 0));
  const speakerCount = $derived(session.score.speakers?.length ?? 2);
  const masterMode = $derived<'ST' | 'SPAT'>(speakerCount > 2 || session.masterMeters.mode === 'SPAT' ? 'SPAT' : 'ST');
  const masterLevels = $derived.by(() => {
    const raw = session.masterMeters.levels;
    const count = masterMode === 'SPAT' ? Math.max(speakerCount, raw.length, 3) : 2;
    return Array.from({ length: count }, (_, i) => Math.max(0, Math.min(1, raw[i] ?? 0)));
  });
  const masterPeak = $derived(masterLevels.reduce((m, v) => Math.max(m, v), 0));

  let panelEl = $state<HTMLElement>();

  $effect(() => {
    if (!panelEl) return;
    const ro = new ResizeObserver(entries => {
      const h = entries[0]?.borderBoxSize?.[0]?.blockSize ?? panelEl?.offsetHeight ?? 0;
      if (h > 0 && Math.abs(session.mixerHeight - h) > 0.5) session.mixerHeight = h;
    });
    ro.observe(panelEl);
    session.mixerHeight = panelEl.offsetHeight || 164;
    return () => ro.disconnect();
  });

  type DragState =
    | {
        pointerId: number;
        kind: 'fader';
        channelIndex: number;
        rect: DOMRect;
      }
    | {
        pointerId: number;
        kind: 'master';
        rect: DOMRect;
      }
    | {
        pointerId: number;
        kind: 'knob';
        channelIndex: number;
        role: 'pan' | 'fx';
        fxIndex: number;
        startX: number;
        startY: number;
        startUnit: number;
      };

  let drag = $state<DragState>();
  let raf = 0;
  let queuedSpan: { channelIndex: number; role: 'volume' | 'pan' | 'fx'; fxIndex: number; unit: number } | undefined;

  function resolveParam(ch: MixerChannel | undefined, role: 'volume' | 'pan' | 'fx', fxIndex: number): MixerParam | undefined {
    if (!ch) return undefined;
    if (role === 'volume') return ch.volume;
    if (role === 'pan') return ch.pan;
    return ch.effects[fxIndex];
  }

  function flushSpan() {
    raf = 0;
    if (!queuedSpan) return;
    const { channelIndex, role, fxIndex, unit } = queuedSpan;
    queuedSpan = undefined;
    const channel = channels[channelIndex];
    const param = resolveParam(channel, role, fxIndex);
    if (!param) return;
    const val = mixerParamValueAt(param, unit);
    if (channel.group && role === 'volume') {
      // Instrument faders scale every call argument; the whole document is validated before commit.
      applyMixerDocument(updateMixerGroupVolume(session.source, channel, val).source, 'structural');
      return;
    }
    const text = formatMixerParam(param, val);
    applyMixerSpan(param.from, param.to, text);
  }

  function queueParamUnit(channelIndex: number, role: 'volume' | 'pan' | 'fx', fxIndex: number, unit: number) {
    queuedSpan = { channelIndex, role, fxIndex, unit: Math.max(0, Math.min(1, unit)) };
    if (!raf) raf = requestAnimationFrame(flushSpan);
  }

  function startFaderDrag(e: PointerEvent, channelIndex: number) {
    if (e.button !== 0) return;
    e.preventDefault();
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    const rect = el.getBoundingClientRect();
    drag = { pointerId: e.pointerId, kind: 'fader', channelIndex, rect };
    queueParamUnit(channelIndex, 'volume', -1, 1 - (e.clientY - rect.top) / Math.max(1, rect.height));
  }

  function moveFaderDrag(e: PointerEvent) {
    if (!drag || drag.pointerId !== e.pointerId || drag.kind !== 'fader') return;
    e.preventDefault();
    queueParamUnit(drag.channelIndex, 'volume', -1, 1 - (e.clientY - drag.rect.top) / Math.max(1, drag.rect.height));
  }

  function startMasterDrag(e: PointerEvent) {
    if (e.button !== 0) return;
    e.preventDefault();
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    const rect = el.getBoundingClientRect();
    drag = { pointerId: e.pointerId, kind: 'master', rect };
    setMasterFromY(e.clientY, rect);
  }

  function moveMasterDrag(e: PointerEvent) {
    if (!drag || drag.pointerId !== e.pointerId || drag.kind !== 'master') return;
    e.preventDefault();
    setMasterFromY(e.clientY, drag.rect);
  }

  function setMasterFromY(clientY: number, rect: DOMRect) {
    const u = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / Math.max(1, rect.height)));
    session.master = Number(u.toFixed(2));
    engine.setVolume(session.master);
  }

  function startKnobDrag(e: PointerEvent, channelIndex: number, role: 'pan' | 'fx', fxIndex = -1) {
    if (e.button !== 0) return;
    e.preventDefault();
    const param = resolveParam(channels[channelIndex], role, fxIndex);
    if (!param) return;
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    drag = {
      pointerId: e.pointerId,
      kind: 'knob',
      channelIndex,
      role,
      fxIndex,
      startX: e.clientX,
      startY: e.clientY,
      startUnit: mixerParamPosition(param)
    };
  }

  function moveKnobDrag(e: PointerEvent) {
    if (!drag || drag.pointerId !== e.pointerId || drag.kind !== 'knob') return;
    e.preventDefault();
    const scale = e.shiftKey ? 280 : 96;
    const delta = (drag.startY - e.clientY + (e.clientX - drag.startX) * 0.65) / scale;
    queueParamUnit(drag.channelIndex, drag.role, drag.fxIndex, drag.startUnit + delta);
  }

  function endDrag(e: PointerEvent) {
    if (!drag || drag.pointerId !== e.pointerId) return;
    cancelAnimationFrame(raf);
    flushSpan();
    drag = undefined;
  }

  function stepParam(channelIndex: number, role: 'volume' | 'pan' | 'fx', fxIndex: number, dir: number, fine = false) {
    const channel = channels[channelIndex];
    const param = resolveParam(channel, role, fxIndex);
    if (!param) return;
    const step = fine ? 0.01 : 0.05;
    const nextUnit = Math.max(0, Math.min(1, mixerParamPosition(param) + dir * step));
    const val = mixerParamValueAt(param, nextUnit);
    if (channel.group && role === 'volume') {
      applyMixerDocument(updateMixerGroupVolume(session.source, channel, val).source, 'structural');
      return;
    }
    applyMixerSpan(param.from, param.to, formatMixerParam(param, val));
  }

  function resetPan(channelIndex: number) {
    const pan = channels[channelIndex]?.pan;
    if (!pan) return;
    applyMixerSpan(pan.from, pan.to, '0');
  }

  function toggleMute(ch: MixerChannel) {
    applyMixerDocument(toggleMixerMuteInSource(session.source, ch), 'structural');
  }

  function toggleSolo(ch: MixerChannel) {
    applyMixerDocument(toggleMixerSoloInSource(session.source, ch), 'structural');
  }

  function toggleMon() {
    const nextOn = !monOn;
    applyMixerDocument(toggleMonitorInSource(session.source), 'monitor', nextOn);
  }

  function channelLevel(ch: MixerChannel): number {
    if (ch.muted || (anySolo && !ch.solo)) return 0;
    let max = 0;
    for (const k of ch.meterKeys) {
      const v = session.channelMeters[k] ?? 0;
      if (v > max) max = v;
    }
    return Math.max(0, Math.min(1, max));
  }

  function polar(cx: number, cy: number, r: number, deg: number) {
    const rad = (deg * Math.PI) / 180;
    return { x: cx + r * Math.sin(rad), y: cy - r * Math.cos(rad) };
  }

  function arcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
    if (Math.abs(endDeg - startDeg) < 0.5) return '';
    const from = Math.min(startDeg, endDeg);
    const to = Math.max(startDeg, endDeg);
    const p1 = polar(cx, cy, r, from);
    const p2 = polar(cx, cy, r, to);
    const large = to - from > 180 ? 1 : 0;
    return `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }

  const RING_BG = arcPath(12, 12, 8.5, -135, 135);

  onMount(() => () => cancelAnimationFrame(raf));
</script>

{#if session.mixerMode}
  <section
    bind:this={panelEl}
    class="audio-mixer-panel"
    aria-label="Direct audio mixer console"
  >
    <header class="mixer-head">
      <span class="mixer-title">MIXER <small>Ctrl M · v / p / fx / M / S / !mon</small></span>
      <span class="mixer-count">{channels.length} ch</span>
      <button type="button" class="mixer-close" onclick={toggleMixer} aria-label="Close audio mixer" title="Close audio mixer · Ctrl+M">×</button>
    </header>

    <div class="mixer-body">
      <div class="mixer-strips">
        {#if channels.length === 0}
          <p class="mixer-empty">Add explicit <code>v</code> to any generator (e.g. <code>s220v4</code>, <code>&#123;…&#125;v5</code>) to expose its mixer strip. A named instrument with <code>v*</code> (e.g. <code>inst=s*v*</code>) gets one INST fader for all its calls.</p>
        {/if}

        {#each channels as ch, idx (ch.id)}
          {@const volUnit = mixerParamPosition(ch.volume)}
          {@const vu = channelLevel(ch)}
          {@const silenced = ch.muted || (anySolo && !ch.solo)}
          <div class="mixer-strip" class:silenced>
            {#if maxEffects > 0}
              <div class="fx-stack" style:min-height={`${maxEffects * 28}px`}>
                {#each ch.effects as fx, fxIdx}
                  {@const fxUnit = mixerParamPosition(fx)}
                  {@const fxDeg = -135 + fxUnit * 270}
                  {@const tip = polar(12, 12, 8.2, fxDeg)}
                  <div
                    class="wire-knob fx-knob"
                    role="slider"
                    tabindex="0"
                    aria-label={`${ch.label} ${fx.tag}`}
                    aria-valuemin={fx.min}
                    aria-valuemax={fx.max}
                    aria-valuenow={fx.value}
                    title={`${fx.tag}${fx.text} · drag ↑↓ (Shift fine)`}
                    onpointerdown={e => startKnobDrag(e, idx, 'fx', fxIdx)}
                    onpointermove={moveKnobDrag}
                    onpointerup={endDrag}
                    onpointercancel={endDrag}
                    onlostpointercapture={endDrag}
                    onkeydown={e => {
                      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); stepParam(idx, 'fx', fxIdx, 1, e.shiftKey); }
                      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); stepParam(idx, 'fx', fxIdx, -1, e.shiftKey); }
                    }}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path class="knob-track" d={RING_BG} />
                      {#if fxUnit > 0.005}
                        <path class="knob-arc" d={arcPath(12, 12, 8.5, -135, fxDeg)} />
                      {/if}
                      <line class="knob-needle" x1="12" y1="12" x2={tip.x} y2={tip.y} />
                    </svg>
                    <span class="knob-tag">{fx.tag}<em>{fx.text}</em></span>
                  </div>
                {/each}
              </div>
            {/if}

            {#if hasAnyPan}
              <div class="pan-slot">
                {#if ch.pan}
                  {@const panUnit = mixerParamPosition(ch.pan)}
                  {@const panDeg = -135 + panUnit * 270}
                  {@const panTip = polar(12, 12, 8.2, panDeg)}
                  <div
                    class="wire-knob pan-knob"
                    role="slider"
                    tabindex="0"
                    aria-label={`${ch.label} pan`}
                    aria-valuemin={-1}
                    aria-valuemax={1}
                    aria-valuenow={ch.pan.value}
                    title={`p${ch.pan.text} · drag ↑↓ · double-click center`}
                    ondblclick={() => resetPan(idx)}
                    onpointerdown={e => startKnobDrag(e, idx, 'pan')}
                    onpointermove={moveKnobDrag}
                    onpointerup={endDrag}
                    onpointercancel={endDrag}
                    onlostpointercapture={endDrag}
                    onkeydown={e => {
                      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); stepParam(idx, 'pan', -1, 1, e.shiftKey); }
                      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); stepParam(idx, 'pan', -1, -1, e.shiftKey); }
                      else if (e.key === '0') { e.preventDefault(); resetPan(idx); }
                    }}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <line class="knob-zero" x1="12" y1="1.5" x2="12" y2="3.6" />
                      <path class="knob-track" d={RING_BG} />
                      {#if Math.abs(panDeg) > 1}
                        <path class="knob-arc" d={arcPath(12, 12, 8.5, 0, panDeg)} />
                      {/if}
                      <line class="knob-needle" x1="12" y1="12" x2={panTip.x} y2={panTip.y} />
                    </svg>
                    <span class="knob-tag">p<em>{ch.pan.text}</em></span>
                  </div>
                {/if}
              </div>
            {/if}

            <div
              class="fader-line"
              class:inst-fader={ch.group}
              role="slider"
              tabindex="0"
              aria-label={ch.group ? `${ch.label} instrument volume` : `${ch.label} volume`}
              aria-orientation="vertical"
              aria-valuemin={0}
              aria-valuemax={9}
              aria-valuenow={ch.volume.value}
              title={ch.group ? `v${ch.volume.text} · instrument fader · scales every call argument` : `v${ch.volume.text} · drag ↑↓`}
              onpointerdown={e => startFaderDrag(e, idx)}
              onpointermove={moveFaderDrag}
              onpointerup={endDrag}
              onpointercancel={endDrag}
              onlostpointercapture={endDrag}
              onkeydown={e => {
                if (e.key === 'ArrowUp') { e.preventDefault(); stepParam(idx, 'volume', -1, 1, e.shiftKey); }
                else if (e.key === 'ArrowDown') { e.preventDefault(); stepParam(idx, 'volume', -1, -1, e.shiftKey); }
              }}
            >
              <i class="axis-line" aria-hidden="true"></i>
              <i class="vu-inline" style:height={`${vu * 100}%`} aria-hidden="true"></i>
              {#if vu > 0.015}
                <u class="vu-tick" style:bottom={`${vu * 100}%`} aria-hidden="true"></u>
              {/if}
              <b class="wire-cap" style:bottom={`${volUnit * 100}%`} aria-hidden="true"></b>
            </div>

            <output class="strip-val">v{ch.volume.text}</output>

            <button
              type="button"
              class="strip-name"
              title={`${ch.label} · click to locate in score`}
              onclick={() => jumpEditorTo(ch.from)}
            >{ch.label}</button>

            {#if ch.group}
              <span
                class="inst-badge"
                title="instrument fader · scales every call argument (per-call mute/solo not available)"
              >INST</span>
            {:else}
              <div class="ms-row" role="group" aria-label={`${ch.label} mute and solo`}>
                <button
                  type="button"
                  class="ms-btn mute-btn"
                  class:lit={ch.muted}
                  aria-pressed={ch.muted}
                  title={ch.muted ? 'Unmute line (remove #)' : 'Mute line (# comment)'}
                  onclick={() => toggleMute(ch)}
                >M</button>
                <button
                  type="button"
                  class="ms-btn solo-btn"
                  class:lit={ch.solo}
                  aria-pressed={ch.solo}
                  title={ch.solo ? 'Clear § solo' : 'Solo generator (§)'}
                  onclick={() => toggleSolo(ch)}
                >S</button>
              </div>
            {/if}
          </div>
        {/each}
      </div>

      <aside class="master-strip" aria-label="Master output strip">
        <button
          type="button"
          class="mon-btn"
          class:lit={monOn}
          aria-pressed={monOn}
          title={monOn ? '!mon active in score · click to remove !mon' : '!mon off · click to enable !mon in score'}
          onclick={toggleMon}
        >!mon</button>

        <span class="master-mode" title={masterMode === 'SPAT' ? `${masterLevels.length}-channel spatial output meter` : 'Stereo L/R output meter'}>
          {masterMode}{#if masterMode === 'SPAT'}<small>{masterLevels.length}</small>{/if}
        </span>

        <div class="master-fader-zone">
          <div class="master-vu-bars" class:spat={masterMode === 'SPAT'} aria-hidden="true">
            {#each masterLevels as lvl}
              <span class="m-bar"><i style:height={`${lvl * 100}%`}></i></span>
            {/each}
          </div>

          <div
            class="fader-line master-line"
            role="slider"
            tabindex="0"
            aria-label="Master volume"
            aria-orientation="vertical"
            aria-valuemin={0}
            aria-valuemax={1}
            aria-valuenow={session.master}
            title={`Master ${Math.round(session.master * 100)}%`}
            onpointerdown={startMasterDrag}
            onpointermove={moveMasterDrag}
            onpointerup={endDrag}
            onpointercancel={endDrag}
            onlostpointercapture={endDrag}
            onkeydown={e => {
              if (e.key === 'ArrowUp') { e.preventDefault(); session.master = Math.min(1, Number((session.master + (e.shiftKey ? 0.01 : 0.05)).toFixed(2))); engine.setVolume(session.master); }
              else if (e.key === 'ArrowDown') { e.preventDefault(); session.master = Math.max(0, Number((session.master - (e.shiftKey ? 0.01 : 0.05)).toFixed(2))); engine.setVolume(session.master); }
            }}
          >
            <i class="axis-line" aria-hidden="true"></i>
            <i class="vu-inline" style:height={`${masterPeak * 100}%`} aria-hidden="true"></i>
            <b class="wire-cap" style:bottom={`${Math.max(0, Math.min(1, session.master)) * 100}%`} aria-hidden="true"></b>
          </div>
        </div>

        <output class="strip-val">{session.master.toFixed(2)}</output>
        <span class="master-foot">MST</span>
      </aside>
    </div>
  </section>
{/if}

<style>
  .audio-mixer-panel {
    position: fixed;
    z-index: 26;
    bottom: var(--footer-height, 30px);
    left: 56px;
    right: 10px;
    background: #080e0cf4;
    border: 1px solid #2b3e32;
    border-bottom: 0;
    font: 9px var(--mono);
    color: #9ab39a;
    backdrop-filter: blur(10px);
    user-select: none;
  }

  .mixer-head {
    display: flex;
    align-items: center;
    gap: 10px;
    height: 22px;
    padding: 0 8px;
    border-bottom: 1px solid #1d2b23;
    letter-spacing: 0.08em;
    color: #adc5aa;
  }

  .mixer-title small {
    font-size: 8px;
    letter-spacing: 0;
    color: #5d7464;
    margin-left: 4px;
  }

  .mixer-count {
    margin-left: auto;
    font-size: 8px;
    color: #5c7363;
  }

  .mixer-close {
    background: transparent;
    border: 0;
    color: #6d8574;
    font: 12px/1 var(--mono);
    padding: 2px 5px;
    cursor: pointer;
  }

  .mixer-close:hover {
    color: #cfe6c8;
  }

  .mixer-body {
    display: flex;
    align-items: stretch;
    min-width: 0;
  }

  .mixer-strips {
    flex: 1;
    min-width: 0;
    display: flex;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scrollbar-width: thin;
    touch-action: pan-x;
  }

  .mixer-empty {
    margin: 0;
    padding: 28px 14px;
    color: #667d6d;
    font-size: 9px;
  }

  .mixer-empty code {
    color: #a9c7a4;
  }

  .mixer-strip {
    flex: 0 0 52px;
    width: 52px;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 5px 2px 5px;
    border-right: 1px solid #1a2820;
    gap: 3px;
  }

  .mixer-strip.silenced .fx-stack,
  .mixer-strip.silenced .pan-slot,
  .mixer-strip.silenced .fader-line,
  .mixer-strip.silenced .strip-val {
    opacity: 0.36;
  }

  .fx-stack {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;
    gap: 2px;
    width: 100%;
    border-bottom: 1px dotted #1c2b22;
    padding-bottom: 3px;
  }

  .pan-slot {
    height: 30px;
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    border-bottom: 1px dotted #1c2b22;
    padding-bottom: 2px;
  }

  .wire-knob {
    display: flex;
    flex-direction: column;
    align-items: center;
    cursor: ns-resize;
    touch-action: none;
    outline: none;
  }

  .wire-knob:focus-visible svg {
    outline: 1px solid #8fb888;
  }

  .wire-knob svg {
    width: 20px;
    height: 20px;
    display: block;
    overflow: visible;
  }

  .knob-track {
    fill: none;
    stroke: #2c4034;
    stroke-width: 1;
    stroke-linecap: butt;
  }

  .knob-arc {
    fill: none;
    stroke: #a8cda0;
    stroke-width: 1.2;
    stroke-linecap: butt;
  }

  .knob-needle {
    stroke: #c6e6be;
    stroke-width: 1;
    stroke-linecap: butt;
  }

  .knob-zero {
    stroke: #476150;
    stroke-width: 1;
  }

  .knob-tag {
    font-size: 7px;
    line-height: 1;
    color: #6a8371;
    white-space: nowrap;
    max-width: 48px;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .knob-tag em {
    font-style: normal;
    color: #9db89a;
    margin-left: 1px;
  }

  /* Minimalist vertical fader + VU meter sharing the exact same center line */
  .fader-line {
    position: relative;
    width: 100%;
    height: 76px;
    margin: 3px 0 2px;
    cursor: ns-resize;
    touch-action: none;
    outline: none;
  }

  .fader-line:focus-visible {
    outline: 1px solid #6b8f67;
    outline-offset: -2px;
  }

  .axis-line {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 50%;
    width: 1px;
    transform: translateX(-0.5px);
    background: #2b3f32;
    pointer-events: none;
  }

  .vu-inline {
    position: absolute;
    bottom: 0;
    left: 50%;
    width: 2px;
    transform: translateX(-1px);
    background: #b6f29a;
    pointer-events: none;
  }

  .vu-tick {
    position: absolute;
    left: calc(50% - 4px);
    width: 8px;
    height: 1px;
    background: #dcffcb;
    pointer-events: none;
  }

  .wire-cap {
    position: absolute;
    left: calc(50% - 9px);
    width: 18px;
    height: 5px;
    transform: translateY(50%);
    background: #080e0c;
    border: 1px solid #a8caa0;
    box-sizing: border-box;
    pointer-events: none;
  }

  .fader-line:hover .wire-cap,
  .fader-line:focus-visible .wire-cap {
    border-color: #d8f8ca;
  }

  .strip-val {
    font-size: 8px;
    line-height: 1.1;
    color: #829c85;
    font-variant-numeric: tabular-nums;
  }

  .strip-name {
    width: 100%;
    padding: 1px 2px;
    border: 0;
    background: transparent;
    color: #6b8372;
    font: 7.5px var(--mono);
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    cursor: pointer;
  }

  .strip-name:hover {
    color: #c5e2be;
  }

  .ms-row {
    display: flex;
    gap: 3px;
    margin-top: 1px;
  }

  .ms-btn {
    width: 18px;
    height: 15px;
    padding: 0;
    background: transparent;
    border: 1px solid #223228;
    color: #465a4d;
    font: 8px/1 var(--mono);
    cursor: pointer;
  }

  .ms-btn:hover {
    border-color: #486352;
    color: #8ca593;
  }

  .mute-btn.lit {
    border-color: #cf8365;
    color: #f0a88c;
  }

  .solo-btn.lit {
    border-color: #e6be46;
    color: #ffd043;
  }

  .inst-badge {
    width: 100%;
    height: 15px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-top: 1px;
    box-sizing: border-box;
    border: 1px solid #2b4a56;
    color: #8fc4d6;
    font-size: 7px;
    letter-spacing: 0.08em;
    cursor: help;
  }

  .fader-line.inst-fader .wire-cap {
    border-color: #8fc4d6;
  }

  .fader-line.inst-fader:hover .wire-cap,
  .fader-line.inst-fader:focus-visible .wire-cap {
    border-color: #c8ecf7;
  }

  .master-strip {
    flex: 0 0 68px;
    width: 68px;
    border-left: 1px solid #2d4235;
    padding: 5px 5px 5px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    gap: 3px;
  }

  .mon-btn {
    width: 100%;
    height: 17px;
    padding: 0 3px;
    background: transparent;
    border: 1px solid #25362b;
    color: #4b6052;
    font: 8px/1 var(--mono);
    letter-spacing: 0.02em;
    cursor: pointer;
  }

  .mon-btn:hover {
    border-color: #4b6755;
    color: #90aa96;
  }

  .mon-btn.lit {
    border-color: #a9d695;
    color: #c7f7b2;
  }

  .master-mode {
    font-size: 7.5px;
    letter-spacing: 0.08em;
    color: #6d8674;
    margin-top: auto;
  }

  .master-mode small {
    font-size: 7px;
    color: #93b099;
    margin-left: 2px;
  }

  .master-fader-zone {
    display: flex;
    align-items: stretch;
    justify-content: center;
    gap: 5px;
    width: 100%;
    height: 76px;
    margin: 3px 0 2px;
  }

  .master-vu-bars {
    display: flex;
    align-items: stretch;
    gap: 2px;
    height: 100%;
  }

  .master-vu-bars.spat {
    gap: 1px;
  }

  .m-bar {
    position: relative;
    width: 2px;
    height: 100%;
    background: #1b2921;
  }

  .master-vu-bars.spat .m-bar {
    width: 1.5px;
  }

  .m-bar > i {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    background: #b6f29a;
  }

  .master-line {
    width: 24px;
    height: 100%;
    margin: 0;
  }

  .master-foot {
    height: 15px;
    display: inline-flex;
    align-items: center;
    font-size: 7.5px;
    letter-spacing: 0.1em;
    color: #607867;
  }

  @media (max-width: 700px) {
    .audio-mixer-panel {
      left: 0;
      right: 0;
      bottom: var(--footer-height, 35px);
      padding-bottom: env(safe-area-inset-bottom);
    }

    .mixer-title small {
      display: none;
    }

    .fader-line,
    .master-fader-zone {
      height: 92px;
    }
  }
</style>
