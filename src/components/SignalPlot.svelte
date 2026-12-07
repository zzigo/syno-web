<script lang="ts">
  import {signalPlotView} from '../visuals/signal-plot-view.svelte';
</script>
<span class="plot-controls" role="group" aria-label="Signal plot controls">
  <span>PLOT</span>
  <select aria-label="Signal plot time span" bind:value={signalPlotView.seconds}>
    {#each [0.02,0.1,0.5,1,2,4,8] as value}<option {value}>{value<1?value*1000+' ms':value+' s'}</option>{/each}
  </select>
  <button class:enabled={signalPlotView.freeze} aria-pressed={signalPlotView.freeze} aria-label="Freeze signal plot" title="Freeze drawing; audio keeps running" onclick={()=>signalPlotView.freeze=!signalPlotView.freeze}>F</button>
</span>
<style>
  .plot-controls{display:inline-flex;align-items:center;gap:7px;color:#8fa99b;font:10px ui-monospace,monospace;white-space:nowrap}
  select,button{font:inherit;color:inherit;background:transparent;border:0;padding:3px;cursor:pointer}option{background:#101b17}.enabled{color:#96e1c6}
</style>
