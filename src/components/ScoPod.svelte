<script lang="ts">
  // Local-only bridge to the sco package: loaded by Workspace in the dev server only.
  import { session } from '../state.svelte';
  import { parseSco, renderScore, scoreHTML } from '../packages/sco/index';
  const active=$derived(/^\s*!sco(?:\s|$)/.test(session.source));
  const score=$derived(active?parseSco(session.source):undefined);
  const pages=$derived(score?renderScore(score):[]);
  /** Print through a hidden frame: Chrome's dialog saves the PDF at the score's paper size. */
  function printPdf(){
    if(!score)return;
    const frame=document.createElement('iframe');frame.style.cssText='position:fixed;width:0;height:0;border:0';
    frame.onload=()=>{frame.contentWindow?.print();setTimeout(()=>frame.remove(),60000);};
    frame.srcdoc=scoreHTML(score);document.body.append(frame);
  }
</script>
<div class="sco-pod">
  {#if !score}
    <p class="sco-hint">Write <code>!sco</code> on the first line of the editor to write a score here.<br>Syntax: <code>src/packages/sco/docs/SYNTAX.md</code> · example: <code>library/scores/incursion-p1.sco</code></p>
  {:else}
    <div class="sco-bar"><span>{score.meta.title??'untitled'} · {score.meta.paper} {score.meta.orientation} · {pages.length} page{pages.length===1?'':'s'}</span><button onclick={printPdf}>PDF</button></div>
    {#each score.diagnostics as d}<div class="sco-diag">line {d.line} · {d.message}</div>{/each}
    {#each pages as page}<div class="sco-page">{@html page}</div>{/each}
  {/if}
</div>
<style>
  .sco-pod{height:100%;overflow:auto;padding:14px;background:#2a2f2e}
  .sco-hint{font:12px var(--mono);color:var(--dim);line-height:1.8}
  .sco-bar{display:flex;align-items:center;justify-content:space-between;font:11px var(--mono);color:#c8d2cd;margin-bottom:10px}
  .sco-bar button{padding:4px 12px}
  .sco-diag{font:11px var(--mono);color:var(--coral);margin-bottom:4px}
  .sco-page{margin-bottom:14px;box-shadow:0 2px 10px #0008}
  .sco-page :global(svg){display:block;width:100%;height:auto}
</style>
