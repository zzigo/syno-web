<script lang="ts">
  import {createPopoutController} from '../workspace/popouts';
  import { onMount, mount, unmount } from 'svelte';
  import { createDockview, themeDark, positionToDirection, type DockviewApi } from 'dockview';
  import 'dockview/dist/styles/dockview.css';
  import Editor from './Editor.svelte';import Growth from './Growth.svelte';import Score from './Score.svelte';import Events from './Events.svelte';import OrfPod from './OrfPod.svelte';import Help from './Help.svelte';
  import WorldPod from './World.svelte';
  import type { PodId } from '../core/types';
  import { session,embedded,ensureEditorFile,activateEditorFile,addEditorFile,closeEditorFile,replaceSource } from '../state.svelte';
  import { nextUntitledEditorFile } from '../core/editor-files';
  import { focusEditor } from '../editor/controller';
  let {onchange=(_:string[])=>{}}:{onchange?:(ids:string[])=>void}=$props();
  let container:HTMLDivElement;let api:DockviewApi|undefined;
  let popouts:ReturnType<typeof createPopoutController>|undefined;
  export async function detach(){return popouts?.detach();}
  const titles:Record<PodId,string>={editor:'EDITOR',fold:'FOLD',score:'SCORE',events:'EVENTS',agents:'AGENTS',help:'LANGUAGE / SHORTCUTS',world:'WORLD'};
  export function openFile(source:string,title:string,name:string,key?:string,seed?:number,loop?:boolean,mode:'replace'|'tab'|'split'='replace'){
    if(session.zenPhase&&!zenBusy)zen(0);
    const reference=api?.getPanel(session.activeDocumentId)??api?.getPanel('editor');
    let id:string;
    if(mode==='replace'){
      ensureEditorFile();id=session.activeDocumentId;
      if(seed!==undefined)session.seed=seed;if(loop!==undefined)session.loop=loop;
      const file=session.editorFiles.find(f=>f.id===id);if(file)file.key=key;
      replaceSource(source,title,name);
    }else id=addEditorFile(source,title,name,key,seed,loop);
    if(!api)return id;
    let panel=api.getPanel(id);
    if(!panel)panel=api.addPanel({id,component:'editor',title:name,params:{documentId:id},position:{referencePanel:reference,direction:mode==='split'?'right':'within'}});
    else if(mode==='split'&&reference&&panel!==reference)panel.api.moveTo({group:reference.group,position:'right'});
    panel.api.setActive();requestAnimationFrame(()=>panel?.view.content.element.querySelector<HTMLElement>('.cm-content')?.focus());return id;
  }
  export function openEmptyEditor(mode:'tab'|'split'='tab'){
    ensureEditorFile();
    if(session.infoHidden)session.infoHidden=false;
    if(mode==='split'&&api&&session.focusMode){api.exitMaximizedGroup();session.focusMode=false;}
    const {title,name}=nextUntitledEditorFile(session.editorFiles);
    const activePanel=api?.activePanel;
    const editorRef=(activePanel&&session.editorFiles.some(f=>f.id===activePanel.id)?activePanel:undefined)??api?.getPanel(session.activeDocumentId)??api?.getPanel('editor');
    const ref=mode==='split'?(activePanel??editorRef):editorRef;
    const id=addEditorFile('',title,name,undefined,session.seed,session.loop);
    if(!api)return id;
    const panel=api.addPanel({id,component:'editor',title:name,params:{documentId:id},...(ref?{position:{referencePanel:ref,direction:mode==='split'?'right':'within'}}:{})});
    panel.api.setActive();
    session.message=mode==='split'?`New editor pod · ${name} (split right)`:`New editor tab · ${name}`;
    requestAnimationFrame(()=>panel.view.content.element.querySelector<HTMLElement>('.cm-content')?.focus());
    return id;
  }
  export function open(id:PodId){
    if(!api)return;if(session.zenPhase&&!zenBusy)zen(0);let panel=api.getPanel(id==='editor'&&api.getPanel('editor')?session.activeDocumentId:id);
    if(panel){panel.api.setActive();if(id==='editor'){activateEditorFile(panel.id);panel.view.content.element.querySelector<HTMLElement>('.cm-content')?.focus();}return;}
    const reference=api.getPanel('editor');
    panel=api.addPanel({id,component:id,title:id==='editor'?(session.editorFiles.find(f=>f.id==='editor')?.name??'score.syn'):titles[id],...(reference&&innerWidth>700?{position:{direction:'right' as const,referencePanel:reference}}:{})});
    if(id==='editor'){activateEditorFile(panel.id);panel.view.content.element.querySelector<HTMLElement>('.cm-content')?.focus();}
  }
  export function toggle(id:PodId){if(!api)return;if(id==='editor'){open(id);return;}const panel=api.getPanel(id);if(panel)api.removePanel(panel);else open(id);}
  export function focus(){if(!api)return;open('editor');const panel=api.getPanel(session.activeDocumentId)??api.getPanel('editor')!;if(session.focusMode){api.exitMaximizedGroup();session.focusMode=false;}else{api.maximizeGroup(panel);session.focusMode=true;}focusEditor();}
  export function reset(){if(!api)return;api.clear();session.focusMode=false;open('editor');}
  /** Zen phases: 0 normal · 1 fold no code · 2 fold + code · 3 world no code · 4 world + code. */
  let zenBusy=false;
  const zenHide=(element:HTMLElement,hidden:boolean)=>element.classList.toggle('zen-hide',hidden);
  export function zen(phase:number){
    if(!api)return;
    session.zenPhase=phase;
    if(phase===0){for(const panel of api.panels)zenHide(panel.group.element,false);api.exitMaximizedGroup();session.focusMode=false;session.infoHidden=false;return;}
    zenBusy=true;
    const ensure=(id:PodId)=>{let panel=api!.getPanel(id);if(!panel)open(id);return api!.getPanel(id);};
    const worldPhase=phase===3||phase===4, showCode=phase===2||phase===4;
    const target=worldPhase?ensure('world'):ensure('fold');
    if(!target){zenBusy=false;return;}
    for(const panel of api.panels)zenHide(panel.group.element,true);
    zenHide(target.group.element,false);
    if(showCode)for(const panel of api.panels)if(session.editorFiles.some(file=>file.id===panel.id)||panel.id==='editor')zenHide(panel.group.element,false);
    api.exitMaximizedGroup();session.focusMode=false;
    if(!showCode)api.maximizeGroup(target);
    session.infoHidden=!worldPhase&&!showCode;
    zenBusy=false;
  }
</script>
<div class="workspace" bind:this={container}></div>
<style>:global(.zen-hide){display:none !important}</style>
