<script lang="ts">
 import {tick} from 'svelte';
 import {session} from '../state.svelte';
 import {searchHelp,helpSections,helpChapters,type HelpChapter} from '../core/help-content';
 let query=$state(''),focused=$state('');let root:HTMLDivElement;
 let openChapters=$state<Record<number,boolean>>({});

 // When session.helpFocus updates (e.g. cursor Help click or Ctrl+H), auto-expand its chapter and scroll to it
 $effect(()=>{
   const target=session.helpFocus;
   if(!target)return;
   query='';
   focused=target.section;
   const sec=helpSections.find(s=>s.title===target.section);
   if(sec) openChapters[sec.chapter]=true;
   let active=true;
   void tick().then(()=>{
     if(!active||!root)return;
     const section=[...root.querySelectorAll<HTMLElement>('[data-help-section]')].find(node=>node.dataset.helpSection===target.section);
     section?.focus({preventScroll:true});
     section?.scrollIntoView({block:'start',inline:'nearest'});
   });
   return()=>{active=false;};
 });

 const filteredSections=$derived(searchHelp(query));

 // Group search matches into chapters
 const displayedChapters=$derived.by(()=>{
   if(!query.trim()){
     return helpChapters.map(c=>({
       num:c.num,
       title:c.title,
       sections:c.sections
     }));
   }
   const matchedTitles=new Set(filteredSections.map(s=>s.title));
   return helpChapters.map(c=>({
     num:c.num,
     title:c.title,
     sections:c.sections.filter(s=>matchedTitles.has(s.title))
   })).filter(c=>c.sections.length>0);
 });
</script>
<div class="pod-body guide" bind:this={root}>
 <div class="help-search">
   <div class="help-search-row">
     <input type="search" aria-label="Search language and shortcuts" placeholder="Search commands, examples, shortcuts…" bind:value={query}/>
     {#if query}<button aria-label="Clear help search" onclick={()=>query=''}>×</button>{/if}
   </div>
   <span aria-live="polite">{query?`${filteredSections.length} / ${helpSections.length} sections in ${displayedChapters.length} chapters`: 'LANGUAGE / SHORTCUTS · 9 CHAPTERS'}</span>
 </div>

 {#each displayedChapters as chapter}
   <details class="help-chapter" open={!!query||openChapters[chapter.num]||undefined} ontoggle={(e)=>{if(!query)openChapters[chapter.num]=(e.currentTarget as HTMLDetailsElement).open;}}>
     <summary class="chapter-summary">
       <span class="chapter-badge">#{chapter.num}</span>
       <span class="chapter-title">{chapter.title}</span>
       <span class="chapter-count">{chapter.sections.length}</span>
     </summary>
     <div class="chapter-content">
       {#each chapter.sections as section}
         <section data-help-section={section.title} class:focused={focused===section.title} tabindex="-1" aria-label={section.title}>
           <h2 class="section-heading"><span class="heading-prefix">##</span> {section.title}</h2>
           {@html section.html}
         </section>
       {/each}
     </div>
   </details>
 {/each}

 {#if !filteredSections.length}
   <p class="muted">No matches. Try “pan”, “ADSR”, “Alt”, “tuning”, or “chords”.</p>
 {/if}
</div>

<style>
 .guide section.focused{border-left-color:#a5cf92;background:#99ca8d07}
 .guide :global(.scale-table-scroll){max-width:100%;overflow-x:auto;margin:12px 0}
 .guide :global(.scale-table-scroll table){width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:11px}
 .guide :global(.scale-table-scroll th),.guide :global(.scale-table-scroll td){text-align:left;padding:6px 8px;vertical-align:top;border-bottom:1px solid #ffffff10}
 .guide :global(.scale-table-scroll th){color:var(--text-muted,#91a39b);font-weight:400}

 .help-chapter{margin:0 0 10px;border:1px solid #23332b;border-radius:4px;background:#0d1613;overflow:hidden}
 .help-chapter[open]{border-color:#364e3f;background:#0e1815}
 .chapter-summary{display:flex;align-items:center;gap:10px;padding:9px 12px;cursor:pointer;list-style:none;font:12px var(--mono);color:#c1d5c2;user-select:none;transition:background .15s}
 .chapter-summary::-webkit-details-marker{display:none}
 .chapter-summary:hover{background:#15231c;color:#e7f5e5}
 .chapter-summary:before{content:'›';display:inline-block;width:12px;font-size:14px;color:#7e9882;transition:transform .15s}
 .help-chapter[open]>.chapter-summary:before{transform:rotate(90deg);color:var(--lime)}
 .chapter-badge{font-weight:600;color:var(--lime);background:#18281e;padding:2px 6px;border-radius:3px;font-size:10px;letter-spacing:.05em}
 .chapter-title{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:500}
 .chapter-count{font-size:10px;color:#6b8471;background:#131f18;padding:2px 6px;border-radius:10px}
 .chapter-content{padding:4px 12px 16px;border-top:1px solid #1c2b22}
 .chapter-content section{scroll-margin-top:90px;border-left:2px solid transparent;padding-left:10px;margin-top:16px;outline:none}
 .section-heading{display:flex;align-items:center;gap:6px;font:500 13px var(--mono);color:#d9ead7;margin:0 0 8px;padding-bottom:4px;border-bottom:1px solid #223528}
 .heading-prefix{color:var(--lime);font-weight:400;opacity:.8}
</style>
