<script lang="ts">
 import {systemsView} from '../visuals/systems-view.svelte';
 import type {CompiledScore} from '../core/types';
 let {score}: {score:CompiledScore}=$props();
 const allPods=[['circuit','◎','Regime circuit'],['signals','∿','Context and memory'],['time','↦','Transition trace'],['lineage','⋔','Agent genealogy']] as const;
 const pods=$derived(allPods.filter(([key])=>score.hybrids?.length||key==='circuit'||key==='signals'));
</script>
<span class="systems-controls" role="group" aria-label="Systems visual subpanels">
 <span>{score.hybrids?.length?'Y':'ƒ'}</span><select aria-label="Hybrid process" bind:value={systemsView.process}>{#if !score.hybrids?.length}<option value={0}>Σ</option>{/if}{#each score.hybrids??[] as p}<option value={p.id}>{p.id+1}{p.agent?'&':''}</option>{/each}</select>
 {#each pods as [key,glyph,label]}<button class:enabled={systemsView[key]} aria-pressed={systemsView[key]} aria-label={label} title={label} onclick={()=>{if(!systemsView[key]||pods.filter(([k])=>systemsView[k]).length>1)systemsView[key]=!systemsView[key];}}>{glyph}</button>{/each}
</span>
<style>
 .systems-controls{display:inline-flex;align-items:center;gap:9px;color:#8fa99b;font:10px ui-monospace,monospace;white-space:nowrap;pointer-events:auto}select,button{font:inherit;color:inherit;background:transparent;border:0;padding:4px;cursor:pointer}button{font-size:15px;opacity:.4}button.enabled{opacity:1;color:#b5d6a7}option{background:#101b17}
</style>
