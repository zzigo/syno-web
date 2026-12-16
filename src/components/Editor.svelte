<script lang="ts">
  import {visualDrag} from '../visuals/interaction.svelte';
  import {camera} from '../camera.svelte';
  import {scoreCommentKeys,commentKeydown,scoreSoliKeys,soliKeydown} from '../editor/comments';
  import {performanceSlots,PLAY_KEYS} from '../core/performance';
  import { onMount, tick } from 'svelte';
  import { Compartment, EditorSelection, EditorState, StateEffect, StateField, type Range } from '@codemirror/state';
  import { EditorView, Decoration, ViewPlugin, keymap, lineNumbers, highlightActiveLine, drawSelection, type DecorationSet, WidgetType } from '@codemirror/view';
  import { history, defaultKeymap, historyKeymap, indentWithTab } from '@codemirror/commands';
  import { autocompletion, completionKeymap } from '@codemirror/autocomplete';
  import { setDiagnostics } from '@codemirror/lint';
  import { session,activateEditorFile, updateSource, play, stop,updateContext,requestEditorUpdate,togglePerformance,toggleLoop } from '../state.svelte';
  import {scoreColors as colors} from '../editor/syntax';
  import Navigator from './Navigator.svelte';
  import Console from './Console.svelte';
  import {isConsoleKey,scoreCommands} from '../core/console-commands';
  import {runConsole} from '../editor/console.svelte';
  import {hideComments} from '../editor/hide-comments';
  import { registerEditor, changeNumber } from '../editor/controller';
  import { activeRanges, type ActiveRange } from '../editor/active-ranges';
  let {documentId='editor'}:{documentId?:string}=$props();
  let replaceOpen=$state(false);
  const expertView=new Compartment();
  let consoleMode=$state<'off'|'dock'|'full'>('off'),consoleRef:Console|undefined=$state();
  /** SC-style evaluation of `#>` lines: Shift-Enter the line, ⌘↵ its block or the selection. False when there is none. */
  function evaluateScoreCommands(block:boolean){
    if(!view)return false;const {state}=view,r=state.selection.main,doc=state.doc;
    const from=doc.lineAt(r.from).number-1,to=doc.lineAt(r.empty?r.from:Math.max(r.from,r.to-1)).number-1;
    const commands=scoreCommands(doc.toString(),from,to,block||!r.empty);if(!commands.length)return false;
    if(consoleMode==='off')consoleMode='dock';
    runConsole(commands.join('; '),'score');return true;
  }
  // ⌃C from the score: open and focus the console, or close it; from the console it returns to the score.
  function toggleConsole(mode:'dock'|'full'){consoleMode=consoleMode===mode?(mode==='full'?'dock':'off'):mode;if(consoleMode==='off')view?.focus();else void tick().then(()=>consoleRef?.focus());}
  let findText=$state('');
  let replaceText=$state('');
  let findBox:HTMLInputElement|undefined=undefined;
  function openReplace(){
    if(!view)return;
    if(replaceOpen){replaceOpen=false;view.focus();return;} // ⌃⇧R toggles; Esc is the global panic and never reaches the bar
    const range=view.state.selection.main;
    const selected=view.state.sliceDoc(range.from,range.to);
    if(selected&&!selected.includes('\n'))findText=selected;
    replaceOpen=true;
    void tick().then(()=>findBox?.focus());
  }
  function findHits(doc:string){
    if(!findText)return [] as {from:number;to:number}[];
    const hits:{from:number;to:number}[]=[];
    let at=0;
    while(at<=doc.length){
      const next=doc.indexOf(findText,at);
      if(next<0)break;
      hits.push({from:next,to:next+findText.length});
      at=next+Math.max(1,findText.length);
    }
    return hits;
  }
  function selectMatch(direction:1|-1){
    if(!view||!findText)return;
    const hits=findHits(view.state.doc.toString());
    if(!hits.length)return;
    const range=view.state.selection.main;
    const hit=direction>0
      ?hits.find(item=>item.from>=range.to)??hits[0]
      :[...hits].reverse().find(item=>item.from<range.from)??hits[hits.length-1];
    view.dispatch({selection:{anchor:hit.from,head:hit.to},scrollIntoView:true});
  }
  function replaceOne(){
    if(!view||!findText)return;
    const range=view.state.selection.main;
    if(view.state.sliceDoc(range.from,range.to)!==findText){selectMatch(1);return;}
    const cursor=range.from+replaceText.length;
    view.dispatch({changes:{from:range.from,to:range.to,insert:replaceText},selection:{anchor:cursor}});
    selectMatch(1);
  }
  function replaceAll(){
    if(!view||!findText)return;
    const hits=findHits(view.state.doc.toString());
    if(!hits.length)return;
    view.dispatch({changes:hits.map(hit=>({from:hit.from,to:hit.to,insert:replaceText}))});
  }
  const active=$derived(session.activeDocumentId===documentId);
  const file=$derived(session.editorFiles.find(f=>f.id===documentId));
  const source=$derived(active?session.source:file?.source??'');
  let root:HTMLDivElement;let host: HTMLDivElement; let view: EditorView | undefined;
  const wrapping=new Compartment();const wrapMode=$derived(session.wrapMode);
  $effect(()=>{const mode=session.wrapMode;if(view){view.dispatch({effects:wrapping.reconfigure(mode?EditorView.lineWrapping:[])});view.requestMeasure();}});
  const activeEffect=StateEffect.define<ActiveRange[]>();
  const activeField=StateField.define<DecorationSet>({
    create:()=>Decoration.none,
    update(value,tr) {
      value=value.map(tr.changes);
      for(const effect of tr.effects) if(effect.is(activeEffect)) {
        const ranges=effect.value.filter(r=>r.to>r.from&&r.to<=tr.state.doc.length);
        value=Decoration.set(ranges.map(r=>Decoration.mark({class:r.kind==='call'?'syno-calling':'syno-sounding'}).range(r.from,r.to)),true);
      }
      return tr.docChanged?Decoration.none:value;
    },
    provide:field=>EditorView.decorations.from(field)
  });
  class RemovedMutation extends WidgetType {
    readonly text:string;constructor(text:string){super();this.text=text;}
    eq(other:RemovedMutation){return this.text===other.text;}
    toDOM(){const span=document.createElement('span');span.className='syno-mutation-removed';span.textContent=this.text;span.title='Removed fragment';span.setAttribute('aria-hidden','true');return span;}
  }
  const mutationEffect=StateEffect.define<typeof session.mutationVisual>();
  const mutationField=StateField.define<DecorationSet>({
    create:()=>Decoration.none,
    update(value,tr){
      value=value.map(tr.changes);
      for(const effect of tr.effects)if(effect.is(mutationEffect)){
        const edit=effect.value;if(!edit||edit.to>tr.state.doc.length){value=Decoration.none;continue;}
        const ranges:Range<Decoration>[]=[];
        if(edit.to>edit.from)ranges.push(Decoration.mark({class:`syno-mutating ${edit.agent?'agent':'local'} ${edit.settled?'settled':''}`}).range(edit.from,edit.to));
        if(edit.revealed<edit.to)ranges.push(Decoration.mark({class:'syno-mutation-unwritten'}).range(edit.revealed,edit.to));
        if(edit.removed&&!edit.settled)ranges.push(Decoration.widget({widget:new RemovedMutation(edit.removed),side:-1}).range(edit.from));
        value=Decoration.set(ranges,true);
      }
      return value;
    },provide:field=>EditorView.decorations.from(field)
  });
  $effect(()=>{const edit=session.mutationVisual;if(view&&active)view.dispatch({effects:mutationEffect.of(edit?{...edit}:undefined)});});
  const performanceLock=new Compartment();
  const performanceEffect=StateEffect.define<{from:number;to:number;key:string}[]>();
  // Typing ( [ { with a selection WRAPS the selection instead of replacing it;
  // the wrapped text stays selected so further pairs can be nested.
  const WRAP_PAIRS:Record<string,string>={'(':')','[':']','{':'}'};
  const wrapSelection=EditorView.inputHandler.of((view,from,to,text)=>{
    const close=WRAP_PAIRS[text];
    if(!close||from===to)return false;
    const ranges=view.state.selection.ranges.filter(range=>!range.empty);
    if(!ranges.length)return false;
    const changes=ranges.flatMap(range=>[{from:range.from,insert:text},{from:range.to,insert:close}]);
    const selection=EditorSelection.create(ranges.map(range=>EditorSelection.range(range.from+1,range.to+1)),view.state.selection.mainIndex);
    view.dispatch({changes,selection,userEvent:'input.type',scrollIntoView:true});
    return true;
  });
  const performanceMarks=StateField.define<DecorationSet>({create:()=>Decoration.none,update(value,tr){value=value.map(tr.changes);for(const effect of tr.effects)if(effect.is(performanceEffect))value=Decoration.set(effect.value.filter(slot=>slot.from>=0&&slot.to>slot.from&&slot.to<=tr.state.doc.length).map(slot=>Decoration.mark({class:'syno-performance-value',attributes:{title:slot.key}}).range(slot.from,slot.to)),true);return value;},provide:field=>EditorView.decorations.from(field)});
  $effect(()=>{const enabled=session.performanceMode&&active,anchor=session.performanceAnchor,source=session.source,mixerOpen=session.mixerMode;if(view)view.dispatch({effects:[performanceLock.reconfigure(EditorState.readOnly.of(enabled)),performanceEffect.of(enabled?performanceSlots(source,anchor,PLAY_KEYS.length,mixerOpen).map((slot,i)=>({...slot,key:PLAY_KEYS[i].join(' / ')})):[])]});});
  function selection(){if(!view)return;const range=view.state.selection.main;const line=view.state.doc.lineAt(range.head);void play(range.empty?line.text:view.state.sliceDoc(range.from,range.to),range.empty?line.from:range.from,range.empty?'line':'selection');}
  /** Alt-Shift-Up copies the current line above it; Alt-Shift-Down below it. */
  function copyLine(direction:-1|1){
    if(!view)return;
    const range=view.state.selection.main,line=view.state.doc.lineAt(range.head),text=line.text;
    const at=direction<0?line.from:line.to;
    const insert=direction<0?text+'\n':'\n'+text;
    const anchor=direction<0?line.from:line.to+1;
    view.dispatch({changes:{from:at,to:at,insert},selection:{anchor:anchor+text.length},scrollIntoView:true,userEvent:'input.copyLine'});
    view.focus();
  }
  onMount(()=>{
    view=new EditorView({parent:host,state:EditorState.create({doc:source,extensions:[
      lineNumbers(),history(),performanceLock.of(EditorState.readOnly.of(session.performanceMode)),performanceMarks,drawSelection(),highlightActiveLine(),activeField,mutationField,colors,wrapping.of(session.wrapMode?EditorView.lineWrapping:[]),
      EditorView.contentAttributes.of({'aria-label':'syNo score editor','spellcheck':'false','autocapitalize':'off','autocorrect':'off'}),
      autocompletion({override:[context=>{const word=context.matchBefore(/!?[A-Za-z]*/);if(!word||(!context.explicit&&word.from===word.to))return null;return {from:word.from,options:[
        {label:'!sc',type:'keyword',detail:'continuous sequence · one living voice'},{label:'!sa',type:'keyword',detail:'articulate each step'},{label:'!sx',type:'keyword',detail:'spatial gaps are silent steps'},{label:'!b120',type:'keyword',detail:'tempo in BPM'},{label:'!f6:48 reichp 1',type:'keyword',detail:'future · rotate target every 6 s'},{label:'F reichp 0>12\'600',type:'keyword',detail:'gradual phase · cells over seconds'},{label:'uJMA',type:'keyword',detail:'just major tuning'},{label:'@pov/dfs',type:'keyword',detail:'XYZ pan/frequency/volume · depth-first'},
        {label:'!xcanvasmode',type:'keyword',detail:'WORLD · original Canvas wireframe'},{label:'!xthreemode',type:'keyword',detail:'WORLD · Three.js (default)'},{label:'x[sims[room0[1.5,1.5,1.5],1,seed[42],evolve[4,8]]]',type:'function',detail:'seeded articulated genetic creature'},{label:'!vl',type:'keyword',detail:'L-system branches visual'},{label:'!vp',type:'keyword',detail:'parameter cube · @XYZ'},{label:'!vf',type:'keyword',detail:'phyllotaxis visual'},{label:'!vs',type:'keyword',detail:'room, speakers and trajectories'},{label:'!vt',type:'keyword',detail:'temporal score · Stocky'},{label:'!stocky',type:'keyword',detail:'temporal score alias'},{label:'!room[20 10 30]',type:'keyword',detail:'width / height / depth in metres'},{label:'spk8',type:'keyword',detail:'octophonic full-range ring'},{label:'spk7.1.4',type:'keyword',detail:'12 role-labelled output channels / overhead layout'},{label:'spkOCT',type:'keyword',detail:'octophonic preset alias'},{label:'!vc',type:'keyword',detail:'cube visual'},{label:'!vh',type:'keyword',detail:'Hydra view · needs h[] material'},{label:'h[osc(30 .1 $o).kaleid($x*4+3).out()]',type:'function',detail:'Hydra material · $ signals from the audio clock'},{label:'h[voronoi(8 $a*2).diff(src(fold)).out()]',type:'function',detail:'Hydra over the FOLD growth · anticipation'},{label:'!mon',type:'keyword',detail:'monitor colour: shelves, drive, +3 dB (default neutral)'},
        {label:"s?[110:880]v2e0254'?",type:'function',detail:'independent random pitch and duration'},{label:'?[s a]165',type:'function',detail:'seeded timbre choice per node'},
        {label:"l_[the trees are singing]:s[n 1 3 5 8]:n4r3",type:'function',detail:'local Kokoro voice / melodic vocoder'},
        {label:'s220',type:'function',detail:'sine · Hz'},{label:'t220',type:'function',detail:'triangle · Hz'},{label:'a220',type:'function',detail:'sawtooth · Hz'},
        {label:'L4 A>AB B>A @A=aa @B=bb',type:'keyword',detail:'L-system · define aa and bb first'},
        {label:"G234 (s220v1'0.2)",type:'keyword',detail:'scoped growth · compact N/U/D'},{label:"A& (s220v1'0.2)",type:'keyword',detail:'agentic rewrite of the parenthesized material'},{label:'L& (',type:'keyword',detail:'agentic L grammar scope'},
        {label:'G',type:'keyword',detail:'phyllotaxis'},{label:'A',type:'keyword',detail:'apomixis'},{label:'S',type:'keyword',detail:'stolon'},
        {label:'H',type:'keyword',detail:'apical dominance'},{label:'R',type:'keyword',detail:'tropism'},{label:'K',type:'keyword',detail:'colonisation'},
        {label:'N32',type:'variable',detail:'32 generations'},{label:'U0.08',type:'variable',detail:'mutation rate'},{label:'D1',type:'variable',detail:'growth spread'}]};}]}),
      wrapSelection,
      expertView.of(session.expertMode?hideComments:[]),
      EditorView.domEventHandlers({keydown:(event,view)=>{if(isConsoleKey(event,!view.state.selection.main.empty)){event.preventDefault();toggleConsole(event.shiftKey?'full':'dock');return true;}return commentKeydown(event,view)||soliKeydown(event,view);}}),
      keymap.of([...scoreCommentKeys,...scoreSoliKeys,
        {key:'Mod-l',run:()=>{toggleLoop();return true;}},
        {key:'Mod-e',run:()=>{togglePerformance();return true;}},
        {key:'Mod-Enter',run:()=>{if(!evaluateScoreCommands(true))void play();return true;}},
        {key:'Shift-Enter',run:()=>evaluateScoreCommands(false)},
        
        {key:'Alt-Enter',run:()=>{selection();return true;}},
        {key:'Mod-p',run:()=>{window.dispatchEvent(new Event('syno:commands'));return true;}},
        
        {key:'Mod-Alt-Enter',run:()=>{selection();return true;}},
        {key:'Mod-.',run:()=>{stop();return true;}},
        {key:'Ctrl-Shift-r',run:()=>{openReplace();return true;}},
        {key:'Escape',run:()=>{stop();return true;}},
        {key:'Alt-ArrowUp',run:()=>changeNumber(1)},{key:'Alt-ArrowDown',run:()=>changeNumber(-1)},
        {key:'Alt-Shift-ArrowUp',run:()=>{copyLine(-1);return true;}},{key:'Alt-Shift-ArrowDown',run:()=>{copyLine(1);return true;}},
        indentWithTab,...completionKeymap,...defaultKeymap,...historyKeymap]),
      EditorView.updateListener.of(update=>{if(update.focusChanged&&update.view.hasFocus){activateEditorFile(documentId);registerEditor(update.view);}if(update.docChanged&&active&&session.performanceMode)session.performanceAnchor=update.changes.mapPos(session.performanceAnchor,-1);if(update.docChanged&&active&&update.state.doc.toString()!==session.source){session.mutationVisual=undefined;updateSource(update.state.doc.toString());requestEditorUpdate();}if(update.view.hasFocus&&(update.selectionSet||update.docChanged||update.focusChanged)){updateContext(update.state.doc.toString(),update.state.selection.main.head);}})
    ]})});
    if(active){registerEditor(view);view.focus();session.envelopeOwner='editor';session.envelopeCursor=view.state.selection.main.head;updateContext(source,view.state.selection.main.head);}
    let disposed=false;
    const importAsset=async(file:File)=>{
      const target=view;if(!target)return;
      try{
        window.dispatchEvent(new CustomEvent('syno:world-asset-error',{detail:undefined}));
        session.message='Importing GLB…';
        const {importLocalAsset}=await import('../packages/world/asset-store');
        const asset=await importLocalAsset(file);
        if(disposed||view!==target)return;
        if(session.performanceMode)throw Error('Asset stored locally. Leave performance mode to insert it.');
        activateEditorFile(documentId);registerEditor(target);target.focus();
        const {applyAssetInsertion}=await import('../editor/world-assets');
        if(disposed||view!==target)return;
        const name=applyAssetInsertion(target,asset,documentId);
        session.message='GLB stored locally · '+name+' added to WORLD';
        window.dispatchEvent(new Event('syno:open-world'));
      }catch(error){session.message=error instanceof Error?error.message:String(error);window.dispatchEvent(new CustomEvent('syno:world-asset-error',{detail:session.message}));}
    };
    const drag=(event:DragEvent)=>{if([...event.dataTransfer?.items??[]].some(item=>item.kind==='file'))event.preventDefault();};
    const drop=(event:DragEvent)=>{
      const files=[...event.dataTransfer?.files??[]].filter(file=>/\.glb$/i.test(file.name));if(!files.length)return;
      event.preventDefault();event.stopImmediatePropagation();
      void (async()=>{for(const file of files){if(disposed)break;await importAsset(file);}})();
    };
    const pick=(event:Event)=>{if(active)void importAsset((event as CustomEvent<File>).detail);};
    root.addEventListener('dragover',drag,true);root.addEventListener('drop',drop,true);window.addEventListener('syno:import-world-asset',pick);
    const moved=()=>{if(view)view.setRoot(view.dom.ownerDocument);};window.addEventListener('syno:document-moved',moved);
    const sectionCursor=(event:Event)=>{if(!active||!view)return;const from=(event as CustomEvent<{from:number}>).detail.from;view.dispatch({selection:{anchor:Math.min(from,view.state.doc.length)},effects:EditorView.scrollIntoView(from,{y:'center'})});view.focus();};window.addEventListener('syno:section-cursor',sectionCursor);
    return()=>{disposed=true;root.removeEventListener('dragover',drag,true);root.removeEventListener('drop',drop,true);window.removeEventListener('syno:import-world-asset',pick);window.removeEventListener('syno:document-moved',moved);window.removeEventListener('syno:section-cursor',sectionCursor);if(active)registerEditor();view?.destroy();view=undefined;};
  });
  $effect(()=>{
    session.codeRevision;
    if(view&&view.state.doc.toString()!==source){const old=view.state.doc.toString(),next=source;let from=0,tail=0;while(from<old.length&&from<next.length&&old[from]===next[from])from++;while(tail<old.length-from&&tail<next.length-from&&old[old.length-1-tail]===next[next.length-1-tail])tail++;view.dispatch({changes:{from,to:old.length-tail,insert:next.slice(from,next.length-tail)}});}
  });
  $effect(()=>{
    const diagnostics=active?session.score.diagnostics:[];
    if(view)view.dispatch(setDiagnostics(view.state,diagnostics.map(d=>({...d,from:Math.min(d.from,view!.state.doc.length),to:Math.min(d.to,view!.state.doc.length),severity:'error' as const}))));
  });
  $effect(()=>{
    const ids=session.activeIds;const score=session.localPlayScore??session.applied;const dirty=session.dirty;const running=session.playing&&session.playbackOwner==='editor'&&session.playbackDocumentId===documentId;
    if(view){const ranges=running&&!(active&&dirty)&&score?activeRanges(score,ids):[];
      view.dispatch({effects:activeEffect.of(ranges)});}
  });
  let followed=-1;
  $effect(()=>{const enabled=session.followTime,running=session.playing,ids=session.activeIds,score=session.applied;if(!enabled||!running){followed=-1;return;}if(!view||session.playbackDocumentId!==documentId||!score||active&&session.dirty)return;const event=score.events.find(e=>ids.includes(e.id));if(!event)return;const from=Math.min(event.from,view.state.doc.length),line=view.state.doc.lineAt(from).number;if(line!==followed){followed=line;view.dispatch({effects:EditorView.scrollIntoView(from,{y:'center',yMargin:50})});}});
  $effect(()=>{const on=session.expertMode;view?.dispatch({effects:expertView.reconfigure(on?hideComments:[])});});
</script>
<div class="editor-pod" class:console-full={consoleMode==='full'} bind:this={root}>
  {#if session.navigatorOpen}<Navigator />{/if}
  {#if replaceOpen}
  <div class="editor-replace" onkeydown={(event)=>{if(event.ctrlKey&&event.shiftKey&&!event.metaKey&&(event.code==='KeyR'||event.key.toLowerCase()==='r')){event.preventDefault();openReplace();}else if(event.key==='Escape'){event.preventDefault();replaceOpen=false;view?.focus();}else if(event.key==='Enter'){event.preventDefault();event.shiftKey?selectMatch(-1):selectMatch(1);}}}>
    <input bind:this={findBox} bind:value={findText} placeholder="Find" aria-label="Find" spellcheck="false" />
    <input bind:value={replaceText} placeholder="Replace" aria-label="Replace" spellcheck="false" />
    <button type="button" onclick={()=>selectMatch(-1)} aria-label="Previous">↑</button>
    <button type="button" onclick={()=>selectMatch(1)} aria-label="Next">↓</button>
    <button type="button" onclick={replaceOne}>Replace</button>
    <button type="button" onclick={replaceAll}>All</button>
  </div>
  {/if}
  <div class="editor-body">
    <div class="editor-host" data-wrap={wrapMode} style:--score-width={wrapMode===1?'70vw':'30vw'} bind:this={host}></div>
    <button type="button" class="editor-orbit-zone" class:panning={camera.panMode} style:pointer-events={session.draggingPod?'none':undefined} style:width={wrapMode===1?'30%':wrapMode===2?'70%':'43%'} use:visualDrag aria-label="Orbit the embedded FOLD view" title="Drag to rotate · pinch to zoom · Shift+drag / Shift+scroll to pan"></button>
  </div>
  {#if consoleMode!=='off'}<Console bind:this={consoleRef} full={consoleMode==='full'} onleave={()=>view?.focus()} onfull={()=>toggleConsole('full')} />{/if}
  <div class="editor-foot"><span>⌘ ↵ play / apply</span><span>⌥ ↵ line / selection</span><span>⌘ . stop</span><span>⌥ ↑ ↓ change value</span><span>⌃ ⇧ R replace</span><span>⌃ C console</span></div>
</div>
