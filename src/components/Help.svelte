<script lang="ts">
 import CycleMenu from './CycleMenu.svelte';
 import {helpLabel,helpHeadingHtml} from '../core/help-labels';
 import {tick,onDestroy} from 'svelte';
 import {session,play,stop} from '../state.svelte';
 import {compile} from '../core/parser';
 import {SIGNAL_FUNCTION_ALIASES} from '../core/signal-functions';
 import {buildCommandIndex,commandGroups,commandSummary,type HelpCommand,type CommandOrder} from '../core/help-index';
 import {searchHelp,helpSections,helpChapters,type HelpChapter} from '../core/help-content';
 import {CREDITS_ENABLED} from '../core/build-flags';
 import {highlightScoreHtml} from '../editor/syntax';
 let helpMode=$state<'guide'|'index'|'shortcuts'>('guide'),order=$state<CommandOrder>('asc'),indexTopic=$state(''),indexDomain=$state('');
 let cachedIndex:HelpCommand[]|undefined;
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
   return helpHeadingHtml(html).replace(/<pre>([\s\S]*?)<\/pre>/g,(_match,codeContent)=>{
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
   query='';helpMode=target.section==='Command shortcuts'?'shortcuts':'guide';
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
 const shortcutSection=helpSections.find(section=>section.title==='Command shortcuts')!;
 const shortcutRows=shortcutSection.html.match(/<dt>[\s\S]*?<\/dd>/g)??[];
 const matchedShortcuts=$derived(shortcutRows.filter(row=>row.replace(/<[^>]*>/g,' ').toLowerCase().includes(query.trim().toLowerCase())));
 const filteredSections=$derived(searchHelp(query));
 const indexEntries=$derived.by(()=>{if(helpMode!=='index')return [];return cachedIndex??=(buildCommandIndex(helpSections.map(section=>({...section,html:publicHtml(section.html)}))));});
 const indexTopics=$derived([...new Set(indexEntries.flatMap(entry=>entry.references.map(ref=>ref.topic)))].sort());
 const indexDomains=$derived([...new Set(indexEntries.map(entry=>entry.domain))].sort());
 const indexedGroups=$derived(commandGroups(indexEntries,query,order,indexTopic,indexDomain));
 const indexedCount=$derived(new Set(indexedGroups.flatMap(group=>group.entries.map(entry=>entry.id))).size);
 function openCommandReference(section:string){session.helpFocus={section,request:(session.helpFocus?.request??0)+1};}


 // Group search matches into chapters
 const displayedChapters=$derived.by(()=>{
   if(!query.trim()){
     return helpChapters.map(c=>({
       num:c.num,
       title:c.title,
       sections:c.sections.filter(section=>section.title!=='Command shortcuts')
     }));
   }
   const matchedTitles=new Set(filteredSections.map(s=>s.title));
   return helpChapters.map(c=>({
     num:c.num,
     title:c.title,
     sections:c.sections.filter(s=>s.title!=='Command shortcuts'&&matchedTitles.has(s.title))
   })).filter(c=>c.sections.length>0);
 });
 const sectionNumbers=new Map(helpChapters.flatMap(chapter=>chapter.sections.map((section,index)=>[section.title,`${chapter.num}.${index+1}`] as const)));
</script>
<div class="pod-body guide" class:index-mode={helpMode==='index'} bind:this={root}>
 <nav class="help-mode" aria-label="Help view">
  <button class:active={helpMode==='guide'} aria-pressed={helpMode==='guide'} onclick={()=>{helpMode='guide';query='';}}>guide</button>
  <button class:active={helpMode==='index'} aria-pressed={helpMode==='index'} onclick={()=>{helpMode='index';query='';}}>commands</button>
  <button class:active={helpMode==='shortcuts'} aria-pressed={helpMode==='shortcuts'} onclick={()=>{helpMode='shortcuts';query='';}}>shortcuts</button>
 </nav>
 <div class="help-search">
   <div class="help-search-row">
     <input type="search" aria-label="Search language and shortcuts" placeholder="Search commands, examples, shortcuts…" bind:value={query}/>
     {#if query}<button aria-label="Clear help search" onclick={()=>query=''}>×</button>{/if}
   </div>

 </div>

 {#if helpMode==='shortcuts'}
  <section data-help-section="Command shortcuts" tabindex="-1" aria-label="Command shortcuts">
   <h3>Command shortcuts</h3>
   <dl>{@html matchedShortcuts.join('')}</dl>
   {#if !matchedShortcuts.length}<p class="muted">No matching shortcuts.</p>{/if}
   <p class="muted">Use Ctrl instead of ⌘ on Windows/Linux for shared editor commands. Explicit Ctrl shortcuts use Control on macOS too.</p>
  </section>
 {:else if helpMode==='index'}
  <section class="command-index" aria-label="Command index">
   <div class="index-controls">
    <CycleMenu label="Command index order" value={order} options={[{value:'asc',label:'up',short:'↑'},{value:'desc',label:'down',short:'↓'},{value:'topic',label:'topics'}]} onchange={value=>order=value as CommandOrder}/>
    <CycleMenu label="Command index topic" value={indexTopic} options={[{value:'',label:'all topics',short:'topics'},...indexTopics.map(topic=>({value:topic,label:helpLabel(topic)}))]} onchange={value=>indexTopic=value}/>
    <CycleMenu label="Command index context" value={indexDomain} options={[{value:'',label:'all contexts',short:'context'},...indexDomains.map(domain=>({value:domain,label:helpLabel(domain)}))]} onchange={value=>indexDomain=value}/>
   </div>
   <div class="command-columns" aria-hidden="true"><span>command</span><span>explanation</span><span>type</span><span>where</span></div>
   <div class="command-list">
   {#each indexedGroups as group}
    {#if order==='topic'}<h3 class="index-topic-heading">{helpLabel(group.label)}</h3>{/if}
    {#each group.entries as entry (group.label+entry.id)}
     <details class="command-entry" data-command={entry.command} data-command-domain={entry.domain}>
      <summary><code title={entry.command}>{entry.command}</code><span class="command-description" title={commandSummary(entry)}>{commandSummary(entry)}</span><span class="command-type">{entry.aliasOf?'alias':helpLabel(entry.kind)}</span><span class="command-domain">{helpLabel(entry.domain)}</span></summary>
      <div class="command-definition">{commandSummary(entry)}{#if entry.aliasOf}<span>alias of <code>{entry.aliasOf}</code></span>{/if}</div>
      <ul>{#each entry.references as ref}<li><button onclick={()=>openCommandReference(ref.section)}>{helpLabel(ref.section)}{ref.direct===false?' · family reference':''}</button><span>{helpLabel(ref.topic)}</span></li>{/each}</ul>
     </details>
    {/each}
   {/each}
   {#if !indexedCount}<p class="muted">No matching commands. Clear a filter or try another spelling.</p>{/if}
   </div>
   <footer class="index-count" aria-live="polite">{indexedCount} / {indexEntries.length}</footer>
  </section>
 {:else}
 {#each displayedChapters as chapter}
   <details class="help-chapter" open={!!query||openChapters[chapter.num]||undefined} ontoggle={(e)=>{if(!query)openChapters[chapter.num]=(e.currentTarget as HTMLDetailsElement).open;}}>
     <summary class="chapter-summary">
       <span class="chapter-badge">{chapter.num}</span>
       <span class="chapter-title">{helpLabel(chapter.title)}</span>
       <span class="chapter-count">{chapter.sections.length}</span>
     </summary>
     <div class="chapter-content">
       {#if chapter.title==='Signals & arithmetic'}
        <div class="alias-legend" aria-label="Formula aliases"><p>Short and long spellings are interchangeable inside formulas:</p>
         {#each Object.entries(SIGNAL_FUNCTION_ALIASES) as [short,long]}<code>{short}(…) = {long}(…)</code>{/each}
         <code>|x| = abs(x)</code><p>Score filters, envelopes and alternatives retain their existing syntax. Lessons 04, 06 and 08 plot both spellings.</p>
        </div>
       {/if}
       {#each chapter.sections as section}
         <details class="help-section" data-help-section={section.title} class:focused={focused===section.title} tabindex="-1" aria-label={section.title} open={!!query || !!openSections[section.title]} ontoggle={(e)=>{if(!query)openSections[section.title]=(e.currentTarget as HTMLDetailsElement).open;}}>
           <summary class="section-summary">
             <span class="heading-prefix">{sectionNumbers.get(section.title) ?? '##'}</span>
             <span class="section-summary-title">{helpLabel(section.title)}</span>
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
 {/if}
</div>

<style>
 .alias-legend{margin:8px 12px 14px;color:#8fa99b;font:11px var(--mono);line-height:1.7}.alias-legend code{display:inline-block;color:#8ee4df;margin:0 14px 4px 0}.alias-legend p{margin:5px 0}
 .help-mode{display:flex;gap:14px;flex:none;margin:0 0 6px}.help-mode button{font:11px var(--mono);line-height:18px;background:transparent;border:0;border-radius:0;padding:0;color:#8fa99b}.help-mode button.active{color:#b6f29a}.help-mode button:hover{background:transparent}
 .guide.index-mode{display:flex;flex-direction:column;overflow:hidden}.index-mode .help-search{flex:none;padding:0;margin:0 0 5px;gap:0}.index-mode .help-search-row input{background:transparent;border:0;border-radius:0;padding:0;font:11px var(--mono);line-height:20px;height:22px}
 .command-index{display:flex;flex-direction:column;flex:1;min-height:0;overflow:hidden}.index-controls{display:flex;align-items:center;gap:14px;flex-wrap:wrap;flex:none;margin:0 0 4px;min-height:18px}.command-list{flex:1;min-height:0;overflow:auto}.index-count{flex:none;text-align:right;margin:3px 0 0;font:9px var(--mono);line-height:12px;color:#708b7c}.index-topic-heading{font:11px var(--mono);line-height:18px;color:#b6f29a;margin:0}
 .command-columns{flex:none;color:#708b7c;font:9px/16px var(--mono)}.command-definition{font:10px/15px var(--mono);color:#a8bbae;padding:0 0 0 6px}.command-definition>span{display:block;color:#708b7c}.command-definition code{display:inline;font-size:10px}
 .command-entry{border:0;margin:0;padding:0}.command-entry summary,.command-columns{display:grid;grid-template-columns:minmax(60px,.85fr) minmax(0,1.8fr) 45px 45px;gap:6px;padding:0;margin:0;min-height:0;line-height:16px;list-style:none;align-items:baseline}.command-entry summary{cursor:pointer}.command-entry summary::-webkit-details-marker{display:none}.command-entry code{display:block;min-width:0;color:#8ee4df;font:11px/16px var(--mono);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.command-entry[open] code{white-space:normal;overflow-wrap:anywhere}.command-domain,.command-type{color:#8fa99b;font:9px/16px var(--mono)}.command-description{color:#a8bbae;font:10px/16px var(--mono);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.command-entry ul{list-style:none;margin:0;padding:0 0 0 6px}.command-entry li{display:flex;flex-direction:column;gap:0;padding:0;margin:0}.command-entry li button{text-align:left;color:#bad1c5;border:0;background:transparent;padding:0;font:10px/16px var(--mono)}.command-entry li span{font:9px/13px var(--mono);color:#708b7c}


 .guide .help-section.focused{background:transparent}.guide .help-section.focused>.section-summary{color:#d7f2b4;text-shadow:0 0 8px #b6f29a55}
 .guide :global(.scale-table-scroll){max-width:100%;overflow-x:auto;margin:12px 0}
 .guide :global(.scale-table-scroll table){width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:11px}
 .guide :global(.scale-table-scroll th),.guide :global(.scale-table-scroll td){text-align:left;padding:6px 8px;vertical-align:top;border-bottom:1px solid #ffffff10}
 .guide :global(.scale-table-scroll th){color:var(--text-muted,#91a39b);font-weight:400}

 .help-chapter,.help-chapter[open]{margin:0;border:0;border-radius:0;background:transparent;overflow:visible}
 .chapter-summary{display:flex;align-items:center;gap:6px;padding:2px 0;cursor:pointer;list-style:none;font:12px/18px var(--mono);color:#c1d5c2;user-select:none;transition:color .15s,text-shadow .15s}
 .chapter-summary::-webkit-details-marker{display:none}.chapter-summary:hover{background:transparent;color:#e7f5e5;text-shadow:0 0 8px #b6f29a33}
 .chapter-summary:before{content:'›';display:inline-block;width:8px;font-size:13px;color:#7e9882;transition:transform .15s}.help-chapter[open]>.chapter-summary:before{transform:rotate(90deg);color:var(--lime)}
 .chapter-badge{font-weight:400;color:var(--lime);background:transparent;padding:0;font-size:10px;letter-spacing:.03em;text-shadow:0 0 7px #b6f29a44}
 .chapter-title{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:400}.chapter-count{font:9px var(--mono);color:#6b8471;background:transparent;padding:0}
 .chapter-content{padding:0 0 4px 12px;border:0}.help-section,.help-section[open]{margin:0;border:0;border-radius:0;background:transparent;scroll-margin-top:48px;outline:none}
 .section-summary{display:flex;align-items:center;gap:6px;padding:1px 0;cursor:pointer;list-style:none;font:400 11px/18px var(--mono);color:#b9cfba;user-select:none;transition:color .15s,text-shadow .15s}.section-summary::-webkit-details-marker{display:none}.section-summary:hover{background:transparent;color:#e7f5e5;text-shadow:0 0 7px #b6f29a33}
 .section-summary-title{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.section-fold{font-size:11px;color:#6b8471;transition:transform .15s}.help-section[open]>.section-summary .section-fold{transform:rotate(90deg);color:var(--lime)}
 .section-content{padding:1px 0 6px 20px;border:0}.heading-prefix{color:var(--lime);font-weight:400;opacity:.8;text-shadow:0 0 6px #b6f29a33}
 .guide .help-search{padding:0;margin:0 0 6px}.guide .help-search-row input{background:transparent;border:0;border-radius:0;padding:0;font:11px var(--mono);height:22px}
 .section-content :global(h2),.section-content :global(h3),.section-content :global(h4){margin:8px 0 5px}.section-content :global(p){margin:5px 0}

 /* Code blocks with historical syNo play button */
 :global(.syno-example-block){position:relative;margin:6px 0}
 :global(.syno-example-block pre.syno-code-block){margin:0;padding:7px 0 7px 28px;background:transparent;border:0;border-radius:0;overflow-x:auto}
 :global(button.syno-example-play){
   position:absolute;
   left:0;
   top:9.5px;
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
