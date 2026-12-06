<script lang="ts">
 import {tick,onDestroy} from 'svelte';
 import {session,play,stop} from '../state.svelte';
 import {compile} from '../core/parser';
 import {searchHelp,helpSections,helpChapters,type HelpChapter} from '../core/help-content';
 import {CREDITS_ENABLED} from '../core/build-flags';
 import {highlightScoreHtml} from '../editor/syntax';
 let query=$state(''),focused=$state('');let root:HTMLDivElement;
 let openChapters=$state<Record<number,boolean>>({1:true});
 let openSections=$state<Record<string,boolean>>({'syNo in one page':true});
 let playingExampleId=$state<string|null>(null);

 // Clean HTML entity escapes to restore raw score code
 function cleanCode(html:string):string{
   return html
     .replace(/&gt;/g,'>')
     .replace(/&lt;/g,'<')
     .replace(/&amp;/g,'&')
     .replace(/&#123;/g,'{')
     .replace(/&#125;/g,'}')
     .replace(/&quot;/g,'"');
 }

 async function togglePlayExample(id:string,rawCode:string){
   if(playingExampleId===id&&session.playing){
     stop();
     playingExampleId=null;
     return;
   }
   const code=cleanCode(rawCode).trim();
   const res=compile(code);
   if(!res.events.length||res.diagnostics.length){
     session.message=res.diagnostics[0]?.message||'No sounding events in example.';
     return;
   }
   const started=await play(code,0,'selection','help');
   if(started){
     playingExampleId=id;
     session.message='Playing example';
   }
 }

 // Keep playingExampleId synchronized with global playback state
 $effect(()=>{
   if(!session.playing){
     playingExampleId=null;
   }
 });

 let lastActivePre: HTMLElement | null = null;
 let lastActiveRaw = '';
 let lastActiveBtn: HTMLButtonElement | null = null;

 $effect(()=>{
   const isHelpPlaying = session.playing && playingExampleId && session.playbackOwner==='help';
   if(!isHelpPlaying || !root){
     if(lastActivePre && lastActiveRaw){
       lastActivePre.innerHTML = highlightScoreHtml(lastActiveRaw, []);
     }
     if(lastActiveBtn){
       lastActiveBtn.classList.remove('playing');
       lastActiveBtn.textContent = '▶';
       lastActiveBtn.title = 'Play example';
       lastActiveBtn.setAttribute('aria-label', 'Play example');
     }
     lastActivePre = null;
     lastActiveRaw = '';
     lastActiveBtn = null;
     return;
   }

   const block = root.querySelector<HTMLElement>(`[data-example-id="${playingExampleId}"]`);
   if(!block) return;
   const pre = block.querySelector<HTMLElement>('pre.syno-code-block');
   const btn = block.querySelector<HTMLButtonElement>('.syno-example-play');
   if(!pre) return;

   if(btn && !btn.classList.contains('playing')){
     btn.classList.add('playing');
     btn.textContent = '■';
     btn.title = 'Stop example';
     btn.setAttribute('aria-label', 'Stop example');
   }

   const encoded = block.dataset.exampleCode;
   if(!encoded) return;
   const raw = cleanCode(decodeURIComponent(encoded)).trim();
   lastActivePre = pre;
   lastActiveRaw = raw;
   lastActiveBtn = btn;

   const ids = session.activeIds;
   const applied = session.applied;
   const ranges = applied ? applied.events.filter(e=>ids.includes(e.id)).flatMap(e=>e.traces) : [];
   const unique = [...new Map(ranges.map(r=>[`${r.from}:${r.to}`,r])).values()];
   pre.innerHTML = highlightScoreHtml(raw, unique);
 });

 onDestroy(()=>{
   if(playingExampleId&&session.playing){
     stop();
   }
 });

 // Enhance raw HTML content with play buttons on <pre> blocks
 function enhanceHtml(html:string,sectionTitle:string):string{
   let blockIndex=0;
   return html.replace(/<pre>([\s\S]*?)<\/pre>/g,(_match,codeContent)=>{
     const id=`${sectionTitle}:${blockIndex++}`;
     const raw=cleanCode(codeContent).trim();
     const highlighted=highlightScoreHtml(raw);
     const test=compile(raw);
     const canPlay=test.events.length>0&&!test.diagnostics.length;
     if(!canPlay){
       return `<pre class="syno-code-block">${highlighted}</pre>`;
     }
     const isPlaying=session.playing&&playingExampleId===id;
     return `<div class="syno-example-block" data-example-id="${id}" data-example-code="${encodeURIComponent(codeContent)}"><button type="button" class="syno-example-play ${isPlaying?'playing':''}" data-play-example="${id}" title="${isPlaying?'Stop example':'Play example'}" aria-label="${isPlaying?'Stop example':'Play example'}">${isPlaying?'■':'▶'}</button><pre class="syno-code-block">${highlighted}</pre></div>`;
   });
 }

 function handleContainerClick(e:MouseEvent){
   const target=(e.target as HTMLElement)?.closest<HTMLButtonElement>('[data-play-example]');
   if(!target)return;
   e.preventDefault();
   e.stopPropagation();
   const block=target.closest<HTMLElement>('.syno-example-block');
   if(!block)return;
   const id=target.dataset.playExample;
   const encoded=block.dataset.exampleCode;
   if(id&&encoded){
     void togglePlayExample(id,decodeURIComponent(encoded));
   }
 }

 $effect(()=>{
   if(!root)return;
   root.addEventListener('click',handleContainerClick);
   return ()=>{root?.removeEventListener('click',handleContainerClick);};
 });

 // When session.helpFocus updates (e.g. cursor Help click or Ctrl+H), auto-expand its chapter and scroll to it
 $effect(()=>{
   const target=session.helpFocus;
   if(!target)return;
   query='';
   focused=target.section;
   const sec=helpSections.find(s=>s.title===target.section);
   if(sec){openChapters[sec.chapter]=true;openSections[target.section]=true;}
   let active=true;
   void tick().then(()=>{
     if(!active||!root)return;
     const section=[...root.querySelectorAll<HTMLElement>('[data-help-section]')].find(node=>node.dataset.helpSection===target.section);
     section?.focus({preventScroll:true});
     section?.scrollIntoView({block:'start',inline:'nearest'});
   });
   return()=>{active=false;};
 });

 // The anonymous review build never shows credits: drop the credits paragraph from the WORLD section.
 const publicHtml=(html:string)=>CREDITS_ENABLED?html:html.replace(/<h3>Credits · credits\[\]<\/h3>[\s\S]*?(?=<h3>|$)/,'').replace('Library → World 13–17 teach view[] and credits[] one step at a time.','Library → World 13–16 teach view[] one step at a time.');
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
 const sectionNumbers=new Map(helpChapters.flatMap(chapter=>chapter.sections.map((section,index)=>[section.title,`${chapter.num}.${index+1}`] as const)));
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
       <span class="chapter-badge">{chapter.num}</span>
       <span class="chapter-title">{chapter.title}</span>
       <span class="chapter-count">{chapter.sections.length}</span>
     </summary>
     <div class="chapter-content">
       {#each chapter.sections as section}
         <details class="help-section" data-help-section={section.title} class:focused={focused===section.title} tabindex="-1" aria-label={section.title} open={!!query || !!openSections[section.title]} ontoggle={(e)=>{if(!query)openSections[section.title]=(e.currentTarget as HTMLDetailsElement).open;}}>
           <summary class="section-summary">
             <span class="heading-prefix">{sectionNumbers.get(section.title) ?? '##'}</span>
             <span class="section-summary-title">{section.title}</span>
             <span class="section-fold">›</span>
           </summary>
           <div class="section-content">{@html enhanceHtml(publicHtml(section.html), section.title)}</div>
         </details>
       {/each}
     </div>
   </details>
 {/each}

 {#if !filteredSections.length}
   <p class="muted">No matches. Try “pan”, “ADSR”, “Alt”, “tuning”, or “chords”.</p>
 {/if}
</div>

<style>
 .guide .help-section.focused{border-left-color:#a5cf92;background:#99ca8d07}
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
 .help-section{margin:6px 0 0;border:1px solid #1b2a21;border-radius:3px;background:#0a1310;scroll-margin-top:90px;outline:none}
 .help-section[open]{border-color:#2a3f31;background:#0c1712}
 .section-summary{display:flex;align-items:center;gap:8px;padding:6px 9px;cursor:pointer;list-style:none;font:500 11px var(--mono);color:#b9cfba;user-select:none;transition:background .15s,color .15s}
 .section-summary::-webkit-details-marker{display:none}
 .section-summary:hover{background:#14221a;color:#e7f5e5}
 .section-summary-title{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 .section-fold{font-size:12px;color:#6b8471;transition:transform .15s}
 .help-section[open]>.section-summary .section-fold{transform:rotate(90deg);color:var(--lime)}
 .section-content{padding:2px 10px 10px;border-top:1px solid #1c2b22}
 .heading-prefix{color:var(--lime);font-weight:400;opacity:.8}

 /* Code blocks with historical syNo play button */
 :global(.syno-example-block){position:relative;margin:10px 0}
 :global(.syno-example-block pre.syno-code-block){margin:0;padding:14px 14px 14px 36px;background:#09100d;border:1px solid #25382c;border-radius:4px;overflow-x:auto}
 :global(button.syno-example-play){
   position:absolute;
   left:8px;
   top:16.5px;
   width:20px;
   height:20px;
   padding:0;
   margin:0;
   display:inline-flex;
   align-items:center;
   justify-content:center;
   background:transparent;
   border:0;
   color:#00ffff;
   font-size:11px;
   line-height:1;
   cursor:pointer;
   border-radius:3px;
   transition:color .15s, background .15s, transform .1s;
   z-index:2;
   user-select:none;
 }
 :global(button.syno-example-play:hover){
   background:#00ffff22;
   color:#7effff;
   transform:scale(1.1);
 }
 :global(button.syno-example-play.playing){
   color:var(--coral,#eeae96);
   background:transparent !important;
   box-shadow:none !important;
 }
 :global(button.syno-example-play.playing:hover){
   color:#ffc5b3;
   background:transparent !important;
   box-shadow:none !important;
   transform:scale(1.1);
 }
 :global(button.syno-example-play:focus-visible){
   outline:none;
   background:transparent !important;
 }
</style>
