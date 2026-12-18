<script lang="ts">
  import {hybridRegionActive} from './core/hybrid-agent';
  import {needsWorldPod} from './core/world-pod';
  import {isConsoleKey} from './core/console-commands';
  import Console from './components/Console.svelte';
  import {UPDATE_INFO,UPDATE_MODES} from './core/update-mode';
  import { onMount } from 'svelte';
  import { Play, Square, Repeat2, Code2, Sprout, ListTree, Music, Bot, CircleHelp, Command, Focus, Download, Upload, Library, Maximize2, X, RotateCcw, Pin, PinOff, Share2, Save, Scan, Pencil, Trash2, Box, Captions, CaptionsOff, FileMusic } from '@lucide/svelte';
  import FooterMore from './components/FooterMore.svelte';
  import SharePatch from './components/SharePatch.svelte';
  import {patchSnapshot,patchFromHash,embedOptions,type PatchSnapshot} from './core/shared-patch';
  import {readLocalPatches,updateLocalPatch,deleteLocalPatch,type LocalPatch,LOCAL_PATCHES_KEY} from './core/local-patches';
  import CaptureControls from './components/CaptureControls.svelte';
  import PerformanceControls from './components/PerformanceControls.svelte';
  import AudioMixer from './components/AudioMixer.svelte';
  import EnvelopeMini from './components/EnvelopeMini.svelte';
  import AudioRender from './components/AudioRender.svelte';
  import Systems from './components/Systems.svelte';
import SignalPlot from './components/SignalPlot.svelte';
  import Workspace from './components/Workspace.svelte';import Growth from './components/Growth.svelte';import WorldStage from './components/World.svelte';
  import Score from './components/Score.svelte';
  import { session, engine, play, stop, updateSource, replaceSource,commitMutation,chooseAgentModel,cycleUpdateMode,setUpdateMode,togglePerformance,toggleMixer,toggleLoop,navigateSection,toggleFollowTime,toggleExpert,toggleNavigator,chooseVisualization } from './state.svelte';
  import { emptyEditorShortcut } from './core/editor-files';
  import { mixerShortcut } from './core/mixer';
  import { presets,type StudyPreset } from './core/presets';import { sha256 } from './core/parser';import { download } from './core/export';
  import {LIBRARY_META_GROUPS, LIBRARY_SUBGROUP_ORDER} from './core/library-taxonomy.mjs';
  import {scoreSections,sectionAtTime,sectionAtCursor,tempoAt} from './core/sections';
  import { focusEditor } from './editor/controller';
  import {agentIndicator} from './integrations/model-activity';
  import {isByoaModel,resolveByoaKey,saveByoaKey} from './integrations/byoa';
  import {mutateLocal} from './core/mutation';
  import {accretionCapacity} from './core/accretion';
  import {setSequenceMessage} from './core/sequences';
  import {midiListCommentBlock,upsertMidiListComments} from './core/midi-comments';
  import {midiMessageInfo,type MidiMessageInfo} from './core/midi-messages';
  import type { PodId } from './core/types';
  import {camera,toggleAutoOrbit} from './camera.svelte';
  import {visualDrag as orbitDrag,stockyCamera} from './visuals/interaction.svelte';
  import {resetStocky,stockyZoomAt} from './visuals/stocky-input';
  let shareDialog=$state<{patch:PatchSnapshot;incoming:boolean}>();
  let consoleLog=$state<{text:string}[]>([]);
  let consoleSeen='';
  const statusText=$derived(session.score.diagnostics.map(d=>d.message).join('\n')||session.message);
  $effect(()=>{const text=statusText;if(!text||text===consoleSeen)return;consoleSeen=text;consoleLog=[...consoleLog,{text}].slice(-40);});
  $effect(()=>{const cfg=session.score.agentConfig;if(cfg?.apiKey)saveByoaKey(cfg.apiKey);if(cfg?.model&&session.aiModels.some(m=>m.id===cfg.model)&&session.aiSelectedModel!==cfg.model)chooseAgentModel(cfg.model);if(cfg?.expressions!==undefined&&session.mutationLayerLimit!==cfg.expressions)session.mutationLayerLimit=cfg.expressions;if(cfg?.interval!==undefined&&session.mutationEvery!==cfg.interval)session.mutationEvery=cfg.interval;if(isByoaModel(session.aiSelectedModel))session.aiModelReady=!!resolveByoaKey(cfg?.apiKey);});
  // The patch may declare its agent behavior. Apply it once per score revision, so
  // the performer can still override the select until the score changes again.
  let agentModeScore='';
  $effect(()=>{const canonical=session.score.canonical;if(canonical===agentModeScore)return;agentModeScore=canonical;const mode=session.score.agentConfig?.mode;if(mode&&session.mutationMode!==mode)session.mutationMode=mode;});
  let patchEditDialog=$state<{id:string;title:string;seed:number;loop:boolean}>();
  function localLibrary(){try{return readLocalPatches(localStorage);}catch{return [];}}
  let localPatches=$state<LocalPatch[]>(localLibrary());
  let currentPatchId=$state<string>();
  $effect(()=>{const file=session.editorFiles.find(f=>f.id===session.activeDocumentId);const key=file?.key??'';currentPatchId=key.startsWith('saved:')?key.slice(6):undefined;});
  function refreshLocalLibrary(){localPatches=localLibrary();}
  function removeLocalPatch(id:string,event?:MouseEvent){
    event?.stopPropagation();
    try{
      if(deleteLocalPatch(localStorage,id)){
        refreshLocalLibrary();
        session.message='Patch deleted from My patches';
      }
    }catch(error){
      session.message=error instanceof Error?error.message:String(error);
    }
  }
  function startEditPatch(patch:LocalPatch,event?:MouseEvent){
    event?.stopPropagation();
    patchEditDialog={id:patch.id,title:patch.title,seed:patch.seed,loop:patch.loop};
  }
  function saveEditedPatch(){
    if(!patchEditDialog)return;
    try{
      updateLocalPatch(localStorage,patchEditDialog.id,{
        title:patchEditDialog.title.trim()||'Untitled patch',
        seed:patchEditDialog.seed,
        loop:patchEditDialog.loop
      });
      refreshLocalLibrary();
      session.message='Patch updated in My patches';
      patchEditDialog=undefined;
    }catch(error){
      session.message=error instanceof Error?error.message:String(error);
    }
  }
  function openSaveAs(){try{shareDialog={patch:patchSnapshot({version:1,grammar:2,title:session.title,source:session.source,seed:session.seed,loop:session.loop}),incoming:false};}catch(error){session.message=error instanceof Error?error.message:String(error);}}
  function saveCurrentPatch(){
    if(currentPatchId){
      try{
        updateLocalPatch(localStorage,currentPatchId,{source:session.source,seed:session.seed,loop:session.loop});
        refreshLocalLibrary();session.message='Patch overwritten in My patches';
        return;
      }catch(error){session.message=error instanceof Error?error.message:String(error);}
    }
    openSaveAs();
  }
  function openPatch(patch:PatchSnapshot&{id?:string},event?:MouseEvent){stop();session.seed=patch.seed;session.loop=patch.loop;engine.loop=patch.loop;session.mutationPaused=false;session.mutationHistory=[];const key=patch.id?'saved:'+patch.id:'local:'+patch.title+':'+patch.source;workspace?.openFile(patch.source,patch.title,patch.title.endsWith('.syn')?patch.title:patch.title+'.syn',key,patch.seed,patch.loop,event?.metaKey||event?.ctrlKey?'split':event?.shiftKey?'tab':'replace');if(patch.id)currentPatchId=patch.id;session.message='Patch opened · press Play when ready';}
  const embed=embedOptions(location.href);
  let midiSignature='';
  let midiLed=$state<{active:boolean;text:string}>({active:false,text:'MIDI input · waiting for notes'});
  let midiLedTimer:ReturnType<typeof setTimeout>|undefined;
  let midiAttached:{input:{onmidimessage?:((event:{data:Uint8Array})=>void)|null};handler:(event:{data:Uint8Array})=>void}|undefined;
  function detachMidiInput(){if(midiAttached){midiAttached.input.onmidimessage=null;midiAttached=undefined;}}
  function midiActivity(info:MidiMessageInfo){
    midiLed={active:true,text:info.text};
    if(midiLedTimer)clearTimeout(midiLedTimer);
    midiLedTimer=setTimeout(()=>{midiLed={...midiLed,active:false};},220);
  }
  function attachMidiInput(input:{name?:string|null;onmidimessage?:((event:{data:Uint8Array})=>void)|null},channels:Set<number>){
    detachMidiInput();
    const handler=(event:{data:Uint8Array})=>{
      const info=midiMessageInfo(event.data);
      midiActivity(info);
      engine.updateMidi(info);
      const playable=info.channel!==undefined&&channels.has(info.channel);
      if(playable&&info.kind==='noteon'&&info.data1!==undefined&&info.data2!==undefined)engine.triggerMidi(info.data1,info.data2,info.channel);
      else if(playable&&info.kind==='noteoff'&&info.data1!==undefined)engine.releaseMidi(info.data1,info.channel);
    };
    input.onmidimessage=handler;
    midiAttached={input,handler};
  }
  $effect(()=>{
    const score=session.score;
    if(!score)return;
    const signature=`${!!score.midiList}|${score.midiDevice??''}|${(score.midiChannels??[]).join(',')}|${(score.midiControls??[]).join(',')}`;
    if(signature===midiSignature)return;
    midiSignature=signature;
    if(!score.midiList&&score.midiDevice===undefined&&!(score.midiChannels?.length)&&!(score.midiControls?.length)){detachMidiInput();return;}
    detachMidiInput();
    const writeMidiComments=(block:string)=>{
      const next=upsertMidiListComments(session.source,block);
      if(next!==session.source)replaceSource(next,session.title,session.fileName);
    };
    void ((async()=>{
      try{
        const access=await (navigator as unknown as {requestMIDIAccess?:()=>Promise<{inputs:Map<string,{name?:string|null}>}>}).requestMIDIAccess?.();
        if(!access){
          if(score.midiList){writeMidiComments(midiListCommentBlock([],'Web MIDI is not available in this browser.'));session.message='MIDI inputs unavailable · written as comments';}
          return;
        }
        const inputs=[...access.inputs.values()];
        if(score.midiList){
          writeMidiComments(midiListCommentBlock(inputs.map((input,index)=>({index:index+1,name:input.name??'input'}))));
          session.message=inputs.length?`MIDI inputs written as comments (${inputs.length})`:'No MIDI input devices · written as a comment';
        }
        const wanted=score.midiDevice;
        const picked=wanted===0?undefined:wanted===undefined?inputs[0]:typeof wanted==='number'?inputs[wanted-1]:inputs.find(input=>input.name===wanted)??inputs.find(input=>input.name?.toLowerCase().includes(String(wanted).toLowerCase()));
        const channels=new Set(score.midiChannels??[]);
        if(picked&&(channels.size||wanted!==undefined||score.midiControls?.length)){
          attachMidiInput(picked,channels);
          session.message=channels.size?`MIDI input: ${picked.name??'input'} · channels ${[...channels].join(', ')}`:`MIDI input: ${picked.name??'input'}`;
        }else if(wanted!==undefined&&wanted!==0){
          session.message='MIDI device not found (use !mlist).';
        }
      }catch(error){
        if(score.midiList){writeMidiComments(midiListCommentBlock([],error instanceof Error?error.message:'permission denied'));session.message='MIDI inputs unavailable · written as comments';}
        else session.message=`MIDI unavailable · ${error instanceof Error?error.message:'permission denied'}`;
      }
    })());
  });

  let embedReady=$state(false);
  let shareRead=0;
  async function readSharedLink(){const generation=++shareRead;try{const patch=await patchFromHash(location.hash);if(patch&&generation===shareRead){if(embed.enabled){openPatch(patch);session.infoHidden=true;embedReady=true;if(embed.view==='systems')chooseVisualization('systems');else if(embed.view!=='fold')setTimeout(()=>setZen(embed.view==='world'?3:6));}else shareDialog={patch,incoming:true};}}catch(error){session.message=error instanceof Error?error.message:String(error);}}
  let dragEndedAt=-Infinity;
  function startPodDrag(event:DragEvent,id:PodId){if(!event.dataTransfer)return;event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('application/x-syno-pod',id);session.draggingPod=id;}
  function startFileDrag(event:DragEvent,data:{source:string;title:string;name:string;key?:string;seed?:number;loop?:boolean}){if(event.dataTransfer){event.dataTransfer.effectAllowed='copyMove';event.dataTransfer.setData('application/x-syno-file',JSON.stringify(data));}}
  function endPodDrag(){session.draggingPod=undefined;dragEndedAt=performance.now();}
  function togglePod(id:PodId){if(performance.now()-dragEndedAt>250)workspace?.toggle(id);}
  function savedLibraryPin(){try{return localStorage.getItem('syno.lab.libraryPinned')==='true';}catch{return false;}}
  let libraryPinned=$state(savedLibraryPin());
  function toggleLibrary(){library=!library;palette=false;}
  function toggleLibraryPin(){libraryPinned=!libraryPinned;library=true;try{localStorage.setItem('syno.lab.libraryPinned',String(libraryPinned));}catch{}}
  let workspace:Workspace;let pods=$state<string[]>(['editor']),palette=$state(false),query=$state(''),library=$state(savedLibraryPin()),librarySearch=$state('');
  let assetError=$state<string|undefined>();let fileInput:HTMLInputElement;let commandInput=$state<HTMLInputElement>();
  const aiIndicator=$derived(agentIndicator(session.aiActivity,session.score.mutations?.find(r=>r.agent)?.algorithm,{paused:session.mutationPaused,playing:session.playing,ready:session.aiModelReady}));
  const naturalCompare=(a:string,b:string)=>a.localeCompare(b,undefined,{numeric:true,sensitivity:'base'});
  // Dome is a learning order, simple field first. Name sort would split it by alphabet.
  const DOME_ORDER=[
    'visuals/08-Native-carrier.syn','visuals/09-Native-phase.syn','visuals/10-Native-audiovisual.syn','visuals/11-Native-audio-send.syn',
    'visuals/12-Native-symmetry.syn','visuals/13-Native-mirror.syn','visuals/14-Native-rotation.syn','visuals/15-Native-flash-lag.syn',
    'perception/01-One-orbit.syn','perception/02-Differential-ensemble.syn','perception/03-Rate-laws.syn','perception/04-Break-and-return.syn',
    'perception/05-Stationary-adaptation.syn','perception/06-Motion-adaptation.syn','perception/07-Identical-targets.syn','perception/08-Visibility-sweep.syn',
    'perception/09-Shared-clock.syn','perception/10-Breathing-symmetry.syn','perception/11-Phase-functions.syn','perception/12-Global-local-clocks.syn',
    'perception/13-Contrast-function.syn','perception/14-Shared-function.syn','perception/15-Marked-phase-function.syn','perception/16-Growth-excitations.syn',
    'visuals/21-Native-phase-motion.syn','visuals/22-Native-masks-layers.syn','visuals/23-Native-receiver-chains.syn','visuals/24-Native-displacement.syn',
    'world/29-Tunnel-native-texture.syn','world/30-Tunnel-Hydra-reflections.syn','world/31-Helix-Hydra-texture.syn','world/32-Tunnel-quilt.syn','world/33-Tunnel-quilt-onset.syn',
    'images/dome/particles/01-Grid-size.syn','images/dome/particles/02-L-bursts.syn','images/dome/particles/03-Dots-to-lines.syn','images/dome/particles/04-Tunnel-z.syn','images/dome/particles/05-Geometry-particles-lines.syn',
    'visuals/26-Dome-song-form.syn'
  ];
  const domeRank=(file?:string)=>{const at=DOME_ORDER.indexOf(file??'');return at<0?DOME_ORDER.length:at;};
  const hydraRank=(file='')=>{const n=file.match(/(\d+)/);return n?Number(n[1]):999;};
  const libraryMeta=LIBRARY_META_GROUPS as {id:string;label:string;categories:string[]}[];
  const subgroupOrder=LIBRARY_SUBGROUP_ORDER as Record<string,string[]|undefined>;
  const categorySort:Record<string,(a:StudyPreset,b:StudyPreset)=>number>={
    Dome:(a,b)=>domeRank(a.file)-domeRank(b.file)||naturalCompare(a.name,b.name),
    Hydra:(a,b)=>hydraRank(a.file??'')-hydraRank(b.file??'')||naturalCompare(a.name,b.name),
  };
  const sortStudies=(category:string,a:StudyPreset,b:StudyPreset)=>(categorySort[category]??((x:StudyPreset,y:StudyPreset)=>naturalCompare(x.name,y.name)||naturalCompare(x.file??'',y.file??'')))(a,b);
  interface StudyGroupItem {
    name: string;
    meta: string;
    metaLabel: string;
    studies: StudyPreset[];
    subgroups?: { name: string; studies: StudyPreset[]; folders?: { name: string; studies: StudyPreset[] }[] }[];
  }
  const rawStudyGroups: StudyGroupItem[] = (() => {
    const groups: StudyGroupItem[] = [];
    for (const meta of libraryMeta) {
      for (const name of meta.categories) {
        const studies = presets.filter(p => (p.category ?? '') === name);
        if (!studies.length) continue;
        const grouped = new Map<string, StudyPreset[]>();
        for (const study of studies) {
          if (!study.group) continue;
          const list = grouped.get(study.group) ?? [];
          list.push(study);
          grouped.set(study.group, list);
        }
        const order = subgroupOrder[name];
        const rank = (label: string) => {
          if (!order) return 0;
          const at = order.indexOf(label);
          return at < 0 ? order.length : at;
        };
        const subgroups = [...grouped.entries()]
          .sort((a, b) => order ? rank(a[0]) - rank(b[0]) || naturalCompare(a[0], b[0]) : naturalCompare(a[0], b[0]))
          .map(([label, list]) => ({ name: label, studies: list.slice().sort((a,b)=>sortStudies(name,a,b)) }));
        const direct = studies.filter(p => !p.group).slice().sort((a,b)=>sortStudies(name,a,b));
        groups.push({ name, meta: meta.id, metaLabel: meta.label, studies: direct, ...(subgroups.length ? { subgroups } : {}) });
      }
    }
    return groups;
  })();

  function matchesQuery(text?:string){if(!librarySearch.trim())return true;const q=librarySearch.trim().toLowerCase();return text?.toLowerCase().includes(q)??false;}
  const filteredLocalPatches=$derived(localPatches.filter(p=>matchesQuery(p.title)||matchesQuery(p.source)));
  const filteredStudyGroups=$derived(rawStudyGroups.map(g=>{
    const matchingStudies = g.studies.filter(p=>matchesQuery(p.name)||matchesQuery(p.detail)||matchesQuery(p.file)||matchesQuery(p.code));
    const shown = (p: StudyPreset) => matchesQuery(p.name)||matchesQuery(p.detail)||matchesQuery(p.file)||matchesQuery(p.code);
    const matchingSubgroups = g.subgroups?.map(sub => ({
      name: sub.name,
      studies: sub.studies.filter(shown),
      folders: (sub.folders ?? []).map(folder => ({ name: folder.name, studies: folder.studies.filter(shown) })).filter(folder => folder.studies.length > 0 || matchesQuery(folder.name))
    })).filter(sub => sub.studies.length > 0 || sub.folders.length > 0 || matchesQuery(sub.name));
    return {
      name: g.name,
      meta: g.meta,
      metaLabel: g.metaLabel,
      studies: matchingStudies,
      subgroups: matchingSubgroups
    };
  }).filter(g=>g.studies.length>0||g.subgroups?.length||matchesQuery(g.name)));
  const folderCount = (folders?: { studies: StudyPreset[] }[]) => folders?.reduce((n, folder) => n + folder.studies.length, 0) ?? 0;
  const totalFilteredStudies=$derived(filteredLocalPatches.length+filteredStudyGroups.reduce((acc,g)=>acc+g.studies.length+(g.subgroups?.reduce((subAcc, s) => subAcc + s.studies.length + folderCount(s.folders), 0) ?? 0),0));
  const podActions=[{id:'editor' as PodId,label:'Editor',key:'1',icon:Code2},{id:'fold' as PodId,label:'FOLD growth',key:'2',icon:Sprout},{id:'score' as PodId,label:'Score notation',key:'3',icon:Music},{id:'events' as PodId,label:'Event stream',key:'4',icon:ListTree},{id:'agents' as PodId,label:'Agents',key:'5',icon:Bot},{id:'world' as PodId,label:'WORLD spatial',key:'6',icon:Box},...(import.meta.env.DEV?[{id:'sco' as PodId,label:'SCO score writing (local)',key:'7',icon:FileMusic}]:[])];
  const commands=$derived([
    ...(['sc','sa','sx'] as const).map((mode,index)=>({name:`Sequence behavior: ${['continuous','articulated','spatial'][index]}`,key:'',run:()=>{replaceSource(setSequenceMessage(session.source,mode),session.title);focusEditor();}})),
    {name:'Play / apply score',key:'⌘ ↵',run:()=>void play()},
    {name:'Stop all audio',key:'⌘ .',run:stop},
    {name:'Previous section',key:'⌘ [',run:()=>navigateSection(-1)},
    {name:'Next section',key:'⌘ ]',run:()=>navigateSection(1)},
    {name:'Toggle follow current time',key:'Alt F',run:toggleFollowTime},
    {name:'Toggle NAVIGATOR overview',key:'Ctrl+Shift+N',run:toggleNavigator},
    {name:'Toggle EXPERT mode (hide help and comments)',key:'Ctrl+Shift+X',run:toggleExpert},
    ...podActions.map(p=>({name:`Open ${p.label}`,key:`⌥ ${p.key}`,run:()=>workspace?.open(p.id)})),
    {name:'New empty editor tab',key:'Ctrl N',run:()=>workspace?.openEmptyEditor('tab')},
    {name:'New empty editor pod · split right',key:'Ctrl ⇧ N',run:()=>workspace?.openEmptyEditor('split')},
    {name:'Stocky · zoom horizontal in',key:'+',run:()=>stockyZoomAt(stockyCamera,2)},
    {name:'Stocky · zoom horizontal out',key:'−',run:()=>stockyZoomAt(stockyCamera,.5)},
    {name:'Stocky · fit whole score 1:1',key:'0',run:()=>resetStocky(stockyCamera)},
    {name:'Detach active pod into a window',key:'',run:()=>void workspace?.detach()},
    {name:'Toggle automatic scene orbit',key:'',run:()=>toggleAutoOrbit()},
    {name:'Reset scene pan / zoom',key:'',run:()=>{camera.panX=0;camera.panY=0;camera.zoom=1;}},
    {name:'Toggle keyboard PLAY / EDIT mode',key:'⌘ E',run:togglePerformance},
    {name:'Visual: systems · regimes and genealogy',key:'!vsystems',run:()=>chooseVisualization('systems')},
    {name:'Visual: signal plot · formulas and waveforms',key:'!vplot',run:()=>chooseVisualization('plot')},
    {name:'Toggle audio mixer console',key:'Ctrl M',run:toggleMixer},
    {name:'Cycle update mode · manual / next loop / on writing',key:'Ctrl U',run:cycleUpdateMode},
    ...UPDATE_MODES.map(mode=>({name:`Update mode: ${UPDATE_INFO[mode].title}`,key:'',run:()=>setUpdateMode(mode)})),
    {name:'Cycle word wrap · 100 / 70 / 30%',key:'Ctrl ⇧ W',run:()=>session.wrapMode=(session.wrapMode+1)%3},
    {name:'Cycle zen states 1–7 · normal / fold / fold+code / world / world+code / master / master+score',key:'Ctrl ⇧ Z',run:toggleInfo},
    ...['normal editor','FOLD full screen','FOLD + code','WORLD full screen','WORLD + code','WORLD MASTER','WORLD MASTER + SCORE'].map((name,i)=>({name:`View ${i+1} · ${name}`,key:`Ctrl ${i+1}`,run:()=>setZen(i)})),
    {name:'Toggle fullscreen',key:'Ctrl F',run:()=>void toggleFullscreen()},
    {name:'Focus editor',key:'⌘ ⇧ F',run:()=>workspace?.focus()},
    {name:'Help for command under cursor',key:'Ctrl H',run:openContextHelp},
    {name:'Toggle Library',key:'⌘ \\',run:toggleLibrary},
    {name:'Toggle Help',key:'⌘ ⇧ \\',run:()=>togglePod('help')},
    {name:'Command shortcuts',key:'',run:()=>{workspace?.open('help');session.helpFocus={section:'Command shortcuts',request:(session.helpFocus?.request??0)+1};}},
    {name:'Reset panel layout',key:'',run:()=>workspace?.reset()},
    {name:'Toggle Loop',key:'⌘ L',run:toggleLoop},
    {name:'Record / stop video + audio',key:'Alt V',run:()=>window.dispatchEvent(new Event('syno:record'))},
    {name:'Render audio · stereo / spatial',key:'Alt R',run:()=>window.dispatchEvent(new Event('syno:audio-render'))},
    ...(['cube','parameters','spatial','phyllotaxis','lsystem','stocky'] as const).map((mode,index)=>({name:`Visual: ${['FOLD / room','parameter cube · @XYZ','room + growth + trajectories','phyllotaxis','L-system branches','Stocky temporal score'][index]}`,key:['!vc','!vp','!vs','!vf','!vl','!vt'][index],run:()=>chooseVisualization(mode)})),
    {name:'Speakers · spatial view',key:'!vs',run:()=>chooseVisualization('spatial')},
    {name:'Speakers · overlay on FOLD',key:'',run:()=>session.spatialOverlay=!session.spatialOverlay},
    {name:'Capture formats / settings',key:'Alt Shift V',run:()=>window.dispatchEvent(new Event('syno:capture-settings'))},
    {name:'Save scene PNG',key:'Alt P',run:()=>window.dispatchEvent(new Event('syno:capture-image'))},
    {name:'Clear cached voices (l[] phrases)',key:'',run:()=>void import('./audio/lyric-cache').then(async m=>{const before=await m.voiceCacheStats();await m.clearVoices();session.message=`Voice cache cleared · ${before.phrases} phrases · ${(before.bytes/1048576).toFixed(1)} MB`;})},
    {name:'Toggle command subtitles',key:'Alt C',run:()=>window.dispatchEvent(new Event('syno:captions'))},
    {name:'Toggle capture frame',key:'Alt G',run:()=>window.dispatchEvent(new Event('syno:guide'))},
    {name:'Share patch link',key:'',run:openSaveAs},
    {name:'Save patch to My patches',key:'',run:saveCurrentPatch},
    ...localPatches.map(p=>({name:`Open My patch: ${p.title}`,key:'',run:()=>openPatch(p)})),
    {name:'Save score to file',key:'⌘ S',run:save},
    ...presets.map(p=>({name:`Load study: ${p.name}`,key:'',run:()=>{loadStudy(p);}}))
  ].filter(c=>c.name.toLowerCase().includes(query.toLowerCase())));
  let worldPatchKey='';
  // A valid patch that declares x[] (or nests v[]/timed h[]) opens the WORLD pod.
  // The key covers the editor tab and the loaded patch, so replacing a patch in
  // the same tab opens it too; plain edits never steal the panel back.
  $effect(()=>{
    const score=session.score;
    // Embeds and zen draw WORLD in their own stage; opening the pod would drop zen.
    if(score.diagnostics.length||embed.enabled||session.zenPhase)return;
    const key=session.activeDocumentId+'|'+session.fileName+'|'+session.title;
    if(!needsWorldPod(score)){worldPatchKey='';return;}
    if(worldPatchKey===key)return;
    worldPatchKey=key;workspace?.open('world');
  });
  function loadStudy(p:StudyPreset,event?:MouseEvent){workspace?.openFile(p.code,p.name,p.file?.split('/').at(-1)??p.name+'.syn','library:'+p.file,p.seed,p.loop,event?.metaKey||event?.ctrlKey?'split':event?.shiftKey?'tab':'replace');}
  function openContextHelp(){const command=session.contextCommand;if(!command){workspace?.open('help');return;}session.helpFocus={section:command.section,request:(session.helpFocus?.request??0)+1};workspace?.open('help');}
  function setZen(phase:number){session.zenPhase=phase;workspace?.zen(phase);palette=false;if(!libraryPinned)library=false;if(phase===0||phase===2||phase===4)requestAnimationFrame(focusEditor);else if(phase===6)requestAnimationFrame(()=>document.querySelector<HTMLElement>('.zen-score .score-scroll')?.focus());else if(phase>=3)requestAnimationFrame(()=>document.querySelector<HTMLElement>('.zen-world canvas:not([hidden]):not(.hide)')?.focus());else requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>('.scene-orbit-zone')?.focus());}
  function toggleInfo(){setZen(((session.zenPhase??0)+1)%7);}
  async function toggleFullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{session.message='Fullscreen is unavailable in this browser window.';}}
  function save(){download(session.fileName,session.source,'text/plain');session.message='Score downloaded';}
  function togglePalette(){palette=!palette;query='';if(!libraryPinned)library=false;}
  function execute(run:()=>void){palette=false;run();}
  let floatingConsole=$state(false),floatingRef=$state<{focus:()=>void}>();
  function keydown(e:KeyboardEvent){
    if(e.defaultPrevented)return;
    if(isConsoleKey(e,!!getSelection()?.toString())){e.preventDefault();floatingConsole=!floatingConsole;if(floatingConsole)requestAnimationFrame(()=>floatingRef?.focus());return;}
    const mod=e.metaKey||e.ctrlKey;
    if(e.key==='Escape'){shareDialog=undefined;session.captureModal=false;palette=false;if(!libraryPinned)library=false;return;}
    if(mod&&['p','k'].includes(e.key.toLowerCase())){e.preventDefault();togglePalette();}
    else if(mod&&e.key==='.'){e.preventDefault();stop();}
    else if(mod&&e.key==='Enter'&&!e.altKey){e.preventDefault();void play();}
    // Ctrl+1…7 select view states; pods open with Alt+1…6 (Cmd+1…6 where the browser lets it).
    else if((e.metaKey&&!e.ctrlKey||e.altKey&&!e.ctrlKey&&!e.metaKey)&&!e.shiftKey&&/^Digit[1-7]$/.test(e.code)&&podActions[Number(e.code.slice(5))-1]){e.preventDefault();workspace?.open(podActions[Number(e.code.slice(5))-1].id);}
    else if(mod&&e.shiftKey&&e.key.toLowerCase()==='f'){e.preventDefault();workspace?.focus();}
    else if(mod&&e.key.toLowerCase()==='s'){e.preventDefault();if(e.shiftKey)openSaveAs();else saveCurrentPatch();}
    else if(mod&&!e.altKey&&!e.shiftKey&&(e.code==='KeyL'||e.key.toLowerCase()==='l')){e.preventDefault();toggleLoop();}
  }
  const loopEnabled=$derived.by(()=>{const configured=session.loop;return session.playing?engine.loop:configured;});
  const headerScore=$derived(session.playing?(session.playbackScore??session.applied??session.score):session.score);
  const sections=$derived(scoreSections(headerScore));
  // Bottom audio meter: events per second and a saturation colour. The event
  // count is the score's own onsets in the last second; the colour also watches
  // scheduler lateness, dropped voices, limiter reduction and peak.
  const audioRate=$derived.by(()=>{
    if(!session.playing)return 0;
    const score=headerScore,span=score.duration||1,t=session.loop?((session.totalTime%span)+span)%span:session.totalTime;
    return score.events.filter(event=>event.t<=t&&event.t>t-1).length;
  });
  const audioLoad=$derived.by(()=>{
    const health=session.audioHealth;
    if(health.invalid||health.error||health.dropped||health.reduction>8||health.peak>.92||health.voices>48||audioRate>60)return 'hot';
    if(health.late||health.reduction>3||health.peak>.75||health.voices>24||audioRate>30)return 'warn';
    return 'ok';
  });
  // A directed WORLD changes score every scene: the clock shows the whole performance, not the loop.
  const directing=$derived(!!session.score.mutations?.some(m=>m.target==='world')),shownTime=$derived(directing?session.totalTime:session.time);
  const sectionIndex=$derived(session.playing?sectionAtTime(headerScore,session.time+(session.localPlayFrom||session.applied?.playbackRange?.from||0)):sectionAtCursor(headerScore,session.envelopeCursor));
  const sectionName=$derived(sections[sectionIndex]?.name);
  const headerTempo=$derived(tempoAt(headerScore,session.playing?session.time+(session.localPlayFrom||session.applied?.playbackRange?.from||0):session.envelopeCursor,!session.playing)??headerScore.tempos?.[0]?.bpm);
  let hashGeneration=0;
  $effect(()=>{const canonical=session.score.canonical;const current=++hashGeneration;void sha256(canonical).then(hash=>{if(current===hashGeneration)session.hash=hash;});});
  $effect(()=>{if(palette&&commandInput)commandInput.focus();});
  onMount(()=>{
    const worldAssetError=(event:Event)=>{assetError=(event as CustomEvent<string|undefined>).detail;};window.addEventListener('syno:world-asset-error',worldAssetError);
    const openWorld=()=>workspace?.open('world');window.addEventListener('syno:open-world',openWorld);
    void readSharedLink();window.addEventListener('hashchange',readSharedLink);const storageChanged=(event:StorageEvent)=>{if(event.key===LOCAL_PATCHES_KEY)refreshLocalLibrary();};window.addEventListener('storage',storageChanged);
    // Panic runs before focused editors, modals or dock panels consume keyboard events.
    const panic=(e:KeyboardEvent)=>{
      if(e.metaKey&&!e.ctrlKey&&!e.altKey&&(e.code==='Backslash'||e.key==='\\')){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat){if(e.shiftKey)togglePod('help');else toggleLibrary();}return;}
      if(e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&(e.code==='KeyU'||e.key.toLowerCase()==='u')){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)cycleUpdateMode();return;}
      if(e.ctrlKey&&!e.metaKey&&!e.altKey&&e.shiftKey&&(e.code==='KeyW'||e.key.toLowerCase()==='w')){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)session.wrapMode=(session.wrapMode+1)%3;return;}
      if(e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&(e.code==='KeyW'||e.key.toLowerCase()==='w')){
        e.preventDefault();e.stopImmediatePropagation();
        if(!e.repeat)workspace?.closeCurrentTab();
        return;
      }
      if((e.metaKey||e.ctrlKey)&&!e.altKey&&!e.shiftKey&&['BracketLeft','BracketRight'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();navigateSection(e.code==='BracketRight'?1:-1);return;}
      if(e.altKey&&!e.metaKey&&!e.ctrlKey&&e.code==='KeyF'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)toggleFollowTime();return;}
      if(e.ctrlKey&&!e.metaKey&&!e.altKey&&e.shiftKey&&e.key.toLowerCase()==='n'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)toggleNavigator();return;}
      if(e.ctrlKey&&!e.metaKey&&!e.altKey&&e.shiftKey&&(e.code==='KeyX'||e.key.toLowerCase()==='x')){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)toggleExpert();return;}
      if(e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='h'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)openContextHelp();return;}
      const emptyMode=emptyEditorShortcut(e);
      if(emptyMode){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat){palette=false;workspace?.openEmptyEditor(emptyMode);}return;}
      // Ctrl+1…7 (also with Shift): normal, FOLD, FOLD+code, WORLD, WORLD+code, MASTER, MASTER+SCORE.
      if(e.ctrlKey&&!e.metaKey&&!e.altKey&&/^Digit[1-7]$/.test(e.code)){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)setZen(Number(e.code.slice(5))-1);return;}
      if((e.metaKey||e.ctrlKey)&&!e.altKey&&e.shiftKey&&(e.code==='KeyZ'||e.key.toLowerCase()==='z')){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat){palette=false;toggleInfo();}return;}
      const mixAction=mixerShortcut(e);
      if(mixAction){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat){palette=false;if(mixAction==='mixer')toggleMixer();else toggleInfo();}return;}
      if((e.metaKey||e.ctrlKey)&&!e.altKey&&!e.shiftKey&&(e.code==='KeyL'||e.key.toLowerCase()==='l')){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)toggleLoop();return;}
      if((e.metaKey||e.ctrlKey)&&!e.altKey&&(e.code==='KeyE'||e.key.toLowerCase()==='e')){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat){palette=false;togglePerformance();}return;}
      if(e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='z'){e.preventDefault();e.stopImmediatePropagation();session.wrapMode=(session.wrapMode+1)%3;return;}
      if(e.altKey&&!e.ctrlKey&&!e.metaKey&&['KeyR','KeyV','KeyP','KeyC','KeyG'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();const name=e.code==='KeyR'?'syno:audio-render':e.code==='KeyV'?(e.shiftKey?'syno:capture-settings':'syno:record'):e.code==='KeyP'?'syno:capture-image':e.code==='KeyC'?'syno:captions':'syno:guide';window.dispatchEvent(new Event(name));}
      else if(e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='f'){e.preventDefault();e.stopImmediatePropagation();void toggleFullscreen();}
      else if(((e.metaKey||e.ctrlKey)&&(e.code==='Period'||e.key==='.'))||e.key==='Escape'){
        e.preventDefault();e.stopImmediatePropagation();stop();
        if(e.key==='Escape'){for(const menu of document.querySelectorAll<HTMLElement>('.cycle-options'))menu.hidePopover?.();if(session.zenPhase)setZen(0);shareDialog=undefined;session.captureModal=false;palette=false;if(!libraryPinned)library=false;}
      }else if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='p'){e.preventDefault();e.stopImmediatePropagation();togglePalette();}
    };
    window.addEventListener('keydown',panic,{capture:true});
    window.addEventListener('syno:commands',togglePalette);
    let frame=0,previousIds='',editRevision=engine.editRevision,mutationAt=0;let mutating=false;

    function tick(){
      frame=requestAnimationFrame(tick);session.playing=engine.running;
      if(editRevision!==engine.editRevision){editRevision=engine.editRevision;session.applied=engine.currentScore;session.pendingHotEdit=engine.pendingUpdate;session.pendingSection=undefined;if(engine.currentScore?.canonical===session.score.canonical)session.playbackScore=session.score;session.dirty=!!session.score.diagnostics.length||engine.currentScore?.canonical!==session.score.canonical;session.message=engine.lastEditMode==='write'?'Live structure updated · phrase renewed':'Update applied at loop boundary';}
      if(engine.failure){session.message=engine.failure;engine.failure='';}
      if(engine.running&&engine.currentScore?.randomTimeSource&&!session.dirty)session.applied=engine.currentScore;
      if(!engine.running)mutationAt=0;
      const allRegions=(session.score.mutations??[]).filter(r=>hybridRegionActive(engine.currentScore??session.score,r,engine.cycleTime));
      const timeMatched=allRegions.find(r=>r.sectionTime&&engine.cycleTime>=r.sectionTime[0]&&engine.cycleTime<r.sectionTime[1]);
      const nextStepInterval=Math.max(0.5,(timeMatched??allRegions[session.mutationGeneration%Math.max(1,allRegions.length)])?.interval??session.mutationEvery);
      if(engine.running&&session.playbackDocumentId===session.activeDocumentId&&!session.mutationPaused&&!mutating&&allRegions.length&&engine.time>=mutationAt+nextStepInterval){
        mutationAt=engine.time;
        const eligible=allRegions.filter(r=>!r.agent||!['free','section'].includes(r.target??'free')||!accretionCapacity(session.source,r,session.seed,session.mutationLayerLimit).full);
        if(!eligible.length){
          const full=allRegions.find(r=>!r.hybrid&&r.agent)??allRegions.find(r=>!r.hybrid);
          const result=full?mutateLocal(session.source,full,session.seed,session.mutationGeneration):undefined;
          if(result&&!mutating){mutating=true;void commitMutation(result.source,`Local · ${result.description}`).finally(()=>mutating=false);}
        }
        else{
          const inSection=eligible.find(r=>r.sectionTime&&engine.cycleTime>=r.sectionTime[0]&&engine.cycleTime<r.sectionTime[1]);
          const region=inSection??eligible[session.mutationGeneration%eligible.length];
          if(region&&!session.score.diagnostics.length){
            if(region.agent)window.dispatchEvent(new CustomEvent('syno:mutate-ai',{detail:region}));
            else{const result=mutateLocal(session.source,region,session.seed,session.mutationGeneration);if(result){mutating=true;void commitMutation(result.source,result.description).finally(()=>mutating=false);}}
          }
        }
      }
      session.audioHealth=engine.health;session.time=engine.cycleTime;session.totalTime=engine.time;session.level=engine.level;
      if(session.mixerMode){
        const mm=engine.masterMeters,prevM=session.masterMeters.levels;
        session.masterMeters={mode:mm.mode,levels:mm.levels.map((v,i)=>Math.max(v,(prevM[i]??0)*0.82))};
        const live=engine.channelLevels(),nextCh:Record<string,number>={};
        for(const [k,v] of Object.entries(session.channelMeters)){const d=v*0.82;if(d>0.004)nextCh[k]=d;}
        for(const [k,v] of live)nextCh[k]=Math.max(v,nextCh[k]??0);
        session.channelMeters=nextCh;
      }
      session.visualEvents=engine.running?engine.visualEvents:[];
      const ids=engine.running?engine.activeSourceIds:[];
      const signature=ids.join(',');if(signature!==previousIds){previousIds=signature;session.activeIds=ids;}
    }
    tick();return()=>{shareRead++;window.removeEventListener('syno:world-asset-error',worldAssetError);window.removeEventListener('syno:open-world',openWorld);window.removeEventListener('hashchange',readSharedLink);window.removeEventListener('storage',storageChanged);window.removeEventListener('keydown',panic,{capture:true});window.removeEventListener('syno:commands',togglePalette);cancelAnimationFrame(frame);void engine.dispose();};
  });
  async function importFile(e:Event){const input=e.target as HTMLInputElement;const file=input.files?.[0];if(file){if(/\.glb$/i.test(file.name)){window.dispatchEvent(new CustomEvent('syno:import-world-asset',{detail:file}));}else if(file.size>64000){session.message='Score exceeds 64,000 characters.';}else workspace?.openFile(await file.text(),file.name,file.name);}input.value='';}
  function seedChange(){session.seed=Math.max(0,Math.min(4294967295,Math.round(session.seed||0)));updateSource(session.source);}
  $effect(()=>{document.documentElement.toggleAttribute('data-expert',session.expertMode);});
</script>
<svelte:window onkeydown={keydown}/>
<div class="app-shell" class:embed-mode={embed.enabled} class:visuals-only={session.infoHidden} data-zen={session.zenPhase||undefined}>
  {#if session.zenPhase===2||session.zenPhase===4}<button type="button" class="zen-update" class:pending={session.pendingHotEdit} onclick={cycleUpdateMode} aria-label={`Update mode: ${session.updateMode}`} title={`${UPDATE_INFO[session.updateMode].title} · Ctrl+U`}>U{UPDATE_INFO[session.updateMode].mark.toLowerCase()}</button>{/if}
  {#if session.zenPhase}<button type="button" class="zen-exit" onclick={()=>setZen(0)} style="position:fixed;right:10px;top:10px;z-index:50;background:#0d1613;color:#9edbd8;border:1px solid #2d3e33;border-radius:3px;padding:4px 8px;font:10px var(--mono);cursor:pointer" title="Leave zen">ZEN {session.zenPhase+1}/7 · Esc</button>{/if}
  <header class="masthead">
    <div class="brand" title="synthetic Notation"><span class="brand-mark">sy<span>N</span>o</span></div>
    <EnvelopeMini/>
    <div class="piece-context">
      {#if session.playing}<span class="piece-title" title={headerScore.title??session.playbackFileName}>{headerScore.title??session.playbackFileName}</span>{/if}
      {#if sectionName||session.pendingSection}<div class="section-nav"><select aria-label="Current section" title={loopEnabled?'Sections · Cmd/Ctrl+[ previous · Cmd/Ctrl+] next · running changes enter at the next loop':'Sections · Cmd/Ctrl+[ previous · Cmd/Ctrl+] next · Loop off: queued for next Play'} value={session.pendingSection?session.selectedSection:sectionIndex} onchange={event=>navigateSection(0,Number(event.currentTarget.value))}><option value={-1}>whole piece</option>{#each sections as section,index}<option value={index}>{section.name}</option>{/each}</select>{#if session.pendingSection}<span class="section-queued" title="Queued for the next loop">↗</span>{/if}</div>{/if}
    </div>
    <div class="transport">
      {#if headerScore.midiChannels?.length || midiLed.active}<span class="midi-led-slot" role="status" aria-label={midiLed.text} title={midiLed.text}><span class="midi-led" class:active={midiLed.active} aria-hidden="true"></span></span>{/if}
      <button class:running={session.playing} class="play-button" onclick={()=>{if(session.playing)stop();else void play();}} title="Play / apply: Cmd/Ctrl+Enter · Stop: Cmd/Ctrl+." aria-label={session.playing?'Stop playback':'Play score'}>{#if session.playing}<Square size={14} fill="currentColor"/>{:else}<Play size={15} fill="currentColor"/>{/if}{#if session.busy>0}<span class="busy-wheel" role="status" aria-label={`Preparing · ${session.message}`} title={session.message}></span>{/if}</button>
      <button class="icon-button" class:enabled={loopEnabled} aria-pressed={loopEnabled} onclick={toggleLoop} title="Loop score (Cmd+L)" aria-label="Loop score"><Repeat2 size={17}/></button>
      <span class="timecode" title={directing?'x& performance time (each scene is one loop)':undefined}>{Math.floor(shownTime/60).toString().padStart(2,'0')}:{(shownTime%60).toFixed(1).padStart(4,'0')}</span>
      {#if headerTempo!==undefined}<span class="tempo-readout" title="Written tempo · !b" aria-label="Tempo">{headerTempo}<small>BPM</small></span>{/if}
      <div class="meter" title="Measured local audio level"><i style:width={`${session.level*100}%`}></i></div>
      <input class="master-volume" aria-label="Master volume" title="Master volume" type="range" min="0" max="1" step="0.01" bind:value={session.master} oninput={()=>engine.setVolume(session.master)}/>
      <button class="icon-button fullscreen" onclick={()=>void toggleFullscreen()} title="Fullscreen (Ctrl+F)" aria-label="Fullscreen"><Maximize2 size={16}/></button>
    </div>
  </header>
  <main class="studio" class:library-docked={library&&libraryPinned}>
    <nav class="ribbon" aria-label="Workspace pods">
      <div class="ribbon-top">{#each podActions as pod}<button class:active={pods.includes(pod.id)} class="ribbon-button pod-drag-source" draggable="true" ondragstart={event=>startPodDrag(event,pod.id)} ondragend={endPodDrag} onclick={()=>togglePod(pod.id)} title={`${pod.label} · drag to dock (Alt+${pod.key})`} aria-label={pod.label} aria-pressed={pods.includes(pod.id)}><pod.icon size={19}/><span>{pod.key}</span></button>{/each}
        <div class="ribbon-divider"></div>
        <button class="ribbon-button" class:active={library} onclick={toggleLibrary} title="Library · Cmd+Backslash" aria-label="Studies"><Library size={19}/></button>
        <button class="ribbon-button" onclick={()=>fileInput.click()} title="Import score or GLB" aria-label="Import score or GLB"><Upload size={18}/></button>
        <button class="ribbon-button" onclick={save} title="Download score" aria-label="Download score"><Download size={18}/></button>
        <button class="ribbon-button" onclick={openSaveAs} title="Share patch link / save local copy" aria-label="Share patch"><Share2 size={18}/></button>
      </div>
      <div class="ribbon-bottom"><button class="ribbon-button" onclick={()=>workspace?.focus()} title="Focus editor (Cmd+Shift+F)" aria-label="Focus editor"><Focus size={19}/></button><button class="ribbon-button" onclick={togglePalette} title="Commands (Cmd+P)" aria-label="Commands"><Command size={18}/></button><button class="ribbon-button pod-drag-source" draggable="true" ondragstart={event=>startPodDrag(event,'help')} ondragend={endPodDrag} onclick={()=>togglePod('help')} title="Help · Cmd+Shift+Backslash · drag to dock" aria-label="Language and shortcuts"><CircleHelp size={19}/></button></div>
    </nav>
    <section class="stage" aria-label="Live coding workspace">{#if session.zenPhase!==6||session.score.viewMessages.length}<Growth background={true}/>{/if}{#if session.zenPhase>=3&&needsWorldPod(session.score)}<div class="zen-world"><WorldStage visualMode={session.zenPhase>=5?'flat':'dome'} presentation={session.zenPhase>=5}/></div>{/if}<Workspace bind:this={workspace} onchange={(ids)=>pods=ids}/>
      {#if session.zenPhase===6}<div class="zen-score" aria-label="Score over WORLD master"><Score overlay/></div>{/if}
      {#if session.infoHidden&&session.visualization!=='plot'&&session.visualization!=='systems'}<button type="button" class="scene-orbit-zone interactive" use:orbitDrag tabindex="0" aria-label="Orbit the biological growth view" title="Drag to orbit · pinch to zoom · Shift+drag to pan"></button>{/if}
      {#if floatingConsole}<div class="floating-console"><Console bind:this={floatingRef} onleave={()=>floatingConsole=false} onfull={()=>{}}/></div>{/if}
      {#if embed.enabled&&embedReady}
        {#if embed.code}<pre class="embed-code" aria-label="Embedded score code">{session.source}</pre>{/if}
        <div class="embed-transport"><button class="icon-button" aria-label={session.playing?'Stop embedded score':'Play embedded score'} title={session.playing?'Stop':'Play'} onclick={()=>session.playing?stop():void play()}>{#if session.playing}<Square size={18}/>{:else}<Play size={18}/>{/if}</button><span role="status">{session.playing?'PLAYING':session.message==='Patch opened · press Play when ready'?'syNo · click to play':session.message}</span></div>
      {/if}
      <CaptureControls/>
      <div class="scene-caption" aria-hidden="true"><span>FOLD / {session.visualization==='systems'?'SYSTEMS · REGIMES & GENEALOGY':session.visualization==='plot'?'SIGNAL PLOT · ROWS':session.visualization==='parameters'?'PARAMETERS · @XYZ':session.visualization==='spatial'?'SPEAKERS · '+(session.score.speakers?.length??0)+' OUTPUTS':session.visualization==='stocky'?'STOCKY · SCORE':session.visualization==='phyllotaxis'?'PHYLLOTAXIS · POINTS':(session.score.generator||'SOUND').toUpperCase()}</span><span>{session.score.events.length} events · seed {session.seed}</span></div>
    </section>
    {#if library}<aside class="library-flyout" class:pinned={libraryPinned}><div class="flyout-title"><span>LIBRARY</span><div class="library-title-actions"><button class="icon-button" onclick={(event)=>event.shiftKey?openSaveAs():saveCurrentPatch()} aria-label="Save patch to My patches" title="Save current patch · Shift-click Save as"><Save size={15}/></button><button class="icon-button" class:enabled={libraryPinned} aria-pressed={libraryPinned} onclick={toggleLibraryPin} aria-label={libraryPinned?'Unpin library':'Pin library'} title={libraryPinned?'Unpin library':'Pin library · keep open while browsing'}>{#if libraryPinned}<PinOff size={15}/>{:else}<Pin size={15}/>{/if}</button><button class="icon-button" onclick={()=>library=false} aria-label="Close studies"><X size={16}/></button></div></div>
      <div class="library-search-box"><input type="search" aria-label="Search library studies and patches" placeholder={`Search ${presets.length}+ studies…`} bind:value={librarySearch}/>{#if librarySearch}<button class="clear-library-search" aria-label="Clear library search" onclick={()=>librarySearch=''}>×</button>{/if}</div>
      <details class="study-folder" open={!!librarySearch||undefined}><summary>My patches · {filteredLocalPatches.length}{#if librarySearch&&filteredLocalPatches.length!==localPatches.length} / {localPatches.length}{/if}</summary>{#each filteredLocalPatches as patch}<div class="patch-row"><button class="study" draggable="true" ondragstart={event=>startFileDrag(event,{source:patch.source,title:patch.title,name:patch.title+'.syn',key:'saved:'+patch.id,seed:patch.seed,loop:patch.loop})} title={`Saved ${patch.savedAt} · seed ${patch.seed} · Loop ${patch.loop?'on':'off'}`} onclick={event=>{openPatch(patch,event);if(!libraryPinned)library=false;}}>{patch.title}</button><div class="patch-actions"><button class="patch-action-btn" onclick={(e)=>startEditPatch(patch,e)} title="Edit patch details" aria-label={`Edit ${patch.title}`}><Pencil size={12}/></button><button class="patch-action-btn delete" onclick={(e)=>removeLocalPatch(patch.id,e)} title="Delete patch" aria-label={`Delete ${patch.title}`}><Trash2 size={12}/></button></div></div>{/each}{#if !filteredLocalPatches.length}<p class="local-library-empty">{librarySearch?'No matching patches.':'Save a patch here from the Share button.'}</p>{/if}</details>
      {#each filteredStudyGroups as group, index}
        {#if index === 0 || group.meta !== filteredStudyGroups[index - 1].meta}<div class="library-meta" aria-hidden="true">{group.metaLabel}</div>{/if}
        <details class="study-folder" open={!!librarySearch||undefined}>
          <summary>{group.name} · {group.studies.length + (group.subgroups?.reduce((acc, s) => acc + s.studies.length + folderCount(s.folders), 0) ?? 0)}</summary>
          {#each group.studies as preset}
            <button class="study" draggable="true" ondragstart={event=>startFileDrag(event,{source:preset.code,title:preset.name,name:preset.file?.split('/').at(-1)??preset.name+'.syn',key:'library:'+preset.file,seed:preset.seed,loop:preset.loop})} title={preset.detail+' · click: replace · Shift: tab · Cmd/Ctrl: split · drag to dock'} onclick={event=>{loadStudy(preset,event);if(!libraryPinned)library=false;}}>{preset.name}</button>
          {/each}
          {#if group.subgroups}
            {#each group.subgroups as sub}
              <details class="study-folder study-subfolder" open={!!librarySearch||undefined} style="margin-left: 8px;">
                <summary>{sub.name} · {sub.studies.length + folderCount(sub.folders)}</summary>
                {#each sub.studies as preset}
                  <button class="study" draggable="true" ondragstart={event=>startFileDrag(event,{source:preset.code,title:preset.name,name:preset.file?.split('/').at(-1)??preset.name+'.syn',key:'library:'+preset.file,seed:preset.seed,loop:preset.loop})} title={preset.detail+' · click: replace · Shift: tab · Cmd/Ctrl: split · drag to dock'} onclick={event=>{loadStudy(preset,event);if(!libraryPinned)library=false;}}>{preset.name}</button>
                {/each}
                {#each sub.folders as folder}
                  <details class="study-folder study-subfolder" open={!!librarySearch||undefined} style="margin-left: 8px;">
                    <summary>{folder.name} · {folder.studies.length}</summary>
                    {#each folder.studies as preset}
                      <button class="study" draggable="true" ondragstart={event=>startFileDrag(event,{source:preset.code,title:preset.name,name:preset.file?.split('/').at(-1)??preset.name+'.syn',key:'library:'+preset.file,seed:preset.seed,loop:preset.loop})} title={preset.detail+' · click: replace · Shift: tab · Cmd/Ctrl: split · drag to dock'} onclick={event=>{loadStudy(preset,event);if(!libraryPinned)library=false;}}>{preset.name}</button>
                    {/each}
                  </details>
                {/each}
              </details>
            {/each}
          {/if}
        </details>
      {/each}
      {#if librarySearch&&totalFilteredStudies===0}<p class="local-library-empty" style="margin-top:12px">No studies or patches match “{librarySearch}”.</p>{/if}
    </aside>{/if}
  </main>
  {#if session.consoleOpen}<aside class="bottom-console" aria-label="Message console"><header><span>console</span><button type="button" onclick={()=>{consoleLog=[];consoleSeen='';}}>clear</button><button type="button" onclick={()=>session.consoleOpen=false}>close</button></header><pre>{consoleLog.map(line=>line.text).join('\n\n')||statusText}</pre></aside>{/if}
  <footer class="statusbar">
<button class="context-command" class:available={!!session.contextCommand} disabled={!session.contextCommand} aria-label="Command under cursor · open Help" title={session.contextCommand?`${session.contextCommand.name} · ${session.contextCommand.token} · click / Ctrl+H to open Help`:"Move the cursor over a syNo command · Ctrl+H opens Help"} onclick={openContextHelp}><span>{session.contextCommand?.name??'syNo language'}</span></button>
<div class="footer-group edit-group" role="group" aria-label="Editor and performance"><span class="footer-subgroup view-group" role="group" aria-label="View toggles"><span class="subgroup-label" aria-hidden="true">view</span><button class="follow-time" class:enabled={session.followTime} aria-pressed={session.followTime} aria-label="Follow current time" title={`Follow current time: ${session.followTime?'on':'off'} · editor + Stocky · Alt F`} onclick={toggleFollowTime}>F</button><button class="navigator-status" class:enabled={session.navigatorOpen} aria-pressed={session.navigatorOpen} aria-label="Whole-piece navigator" title={`NAVIGATOR ${session.navigatorOpen?'on':'off'} · whole-piece overview above the code · Ctrl+Shift+N`} onclick={toggleNavigator}>N</button><button class="wrap-status" class:enabled={session.wrapMode!==0} aria-label="Cycle word wrap" title={`Word wrap ${[100,70,30][session.wrapMode]}%${session.wrapMode===0?' · free / off':''} · Ctrl+Shift+W · cycle 70 → 30 → normal`} onclick={()=>session.wrapMode=(session.wrapMode+1)%3}>W{#if session.wrapMode}<small>{[100,70,30][session.wrapMode]}</small>{/if}</button><button class="expert-status" class:enabled={session.expertMode} aria-pressed={session.expertMode} aria-label="Expert mode: hide help and comments" title={`EXPERT ${session.expertMode?'on':'off'} · hide help text and score comments · Ctrl+Shift+X`} onclick={toggleExpert}>{#if session.expertMode}<CaptionsOff size={14}/>{:else}<Captions size={14}/>{/if}</button></span><span class="footer-subgroup mode-group" role="group" aria-label="Editing modes"><span class="subgroup-label" aria-hidden="true">mode</span><button class="performance-status" class:enabled={session.performanceMode} aria-label="Keyboard PLAY mode" aria-pressed={session.performanceMode} title="Keyboard PLAY / EDIT · Cmd/Ctrl+E · Q/A … [/' change values from the cursor" onclick={togglePerformance}>E<small>{session.performanceMode?'PLAY':''}</small></button><button class="mixer-status" class:enabled={session.mixerMode} aria-label="Audio mixer console" aria-pressed={session.mixerMode} title="Direct audio mixer console · Ctrl+M · v / p / fx / M / S / !mon" onclick={toggleMixer}>M<small>{session.mixerMode?'MIX':''}</small></button><button class="update-status" class:enabled={session.updateMode!=='manual'} class:pending={session.pendingHotEdit} onclick={cycleUpdateMode} aria-label={`Update mode: ${session.updateMode}`} title={`${UPDATE_INFO[session.updateMode].title} · Ctrl+U · click to cycle manual → next loop → on writing. Alt-arrows follows this mode; Cmd/Ctrl+Enter always applies immediately.`}>U<small>{UPDATE_INFO[session.updateMode].mark}</small></button></span><label class="hot-glide" title="Parameter smoothing in seconds · U selects manual / next loop / on-writing updates">glide <input aria-label="Hot edit glide seconds" type="number" min="0" max="10" step="0.1" bind:value={session.hotEditSeconds} onchange={()=>{session.hotEditSeconds=Math.max(0,Math.min(10,Number(session.hotEditSeconds)||0));try{localStorage.setItem('syno.lab.hotEditSeconds',String(session.hotEditSeconds));}catch{}}}/>s</label></div>
<div class="footer-group space-group" role="group" aria-label="Space and view"><button class="view-status" class:enabled={camera.autoRotate} aria-pressed={camera.autoRotate} aria-label="Automatic scene rotation" title="AUTO · autopan / automatic Y orbit · camera only" onclick={()=>toggleAutoOrbit()}>AUTO</button>{#if session.visualization==='stocky'}<button class="view-status" aria-label="Reset Stocky horizontal zoom" title="Stocky horizontal zoom · pinch / + − · click or 0 = fit 1:1" onclick={()=>resetStocky(stockyCamera)}>{stockyCamera.zoom===1?'1:1':stockyCamera.zoom.toFixed(1)+'×'}</button>{:else}<button class="view-status" aria-label="Toggle cube projection" title={`Projection: ${camera.projection} · click to toggle`} onclick={()=>camera.projection=camera.projection==='isometric'?'perspective':'isometric'}>{camera.projection==='isometric'?'ISO':'PER'}</button>{/if}<button class="view-status" class:enabled={camera.panMode} aria-label="Toggle scene pan" aria-pressed={camera.panMode} title="PAN · drag to move scene · Shift+drag / Shift+two-finger scroll · double-click resets position" onclick={()=>camera.panMode=!camera.panMode} ondblclick={()=>{camera.panX=0;camera.panY=0;}}>PAN</button><button class:enabled={session.spatialOverlay} aria-pressed={session.spatialOverlay} aria-label="Speaker overlay" title="Speakers · overlay on FOLD · independent of parameter XYZ" onclick={()=>session.spatialOverlay=!session.spatialOverlay}>SP</button></div>
<div class="footer-group output-group" role="group" aria-label="Audio render and video"><button class="audio-render-status" aria-label="Render audio" title="R · Alt R · render audio · stereo / spatial · WAV / OGG / MP3" onclick={()=>window.dispatchEvent(new Event('syno:audio-render'))}>R</button><div class="video-well" role="group" aria-label="Video and image capture"><button class="video-main" class:live={session.recording} aria-label={session.recording?'Stop video recording':'Record video and audio'} title="V · video + audio · Alt V / Shift-click for composition formats" onclick={e=>window.dispatchEvent(new Event(e.shiftKey?'syno:capture-settings':'syno:record'))}>V</button><div class="video-subs"><button aria-label="Video composition settings" title="Video formats · Alt Shift V" onclick={()=>window.dispatchEvent(new Event('syno:capture-settings'))}>⋯</button><button class:enabled={session.subtitles} aria-pressed={session.subtitles} aria-label="Command subtitles" title="Command subtitles · Alt C" onclick={()=>session.subtitles=!session.subtitles}>CC</button><button aria-label="Save scene image" title="Save PNG · Alt P" onclick={()=>window.dispatchEvent(new Event('syno:capture-image'))}>PNG</button><button class:enabled={session.captureGuide} aria-pressed={session.captureGuide} aria-label="Capture frame" title="Composition frame · Alt G" onclick={()=>session.captureGuide=!session.captureGuide}><Scan size={11}/></button></div></div></div>
<div class="agent-status-group"><span class="agent-model-select" title={`Agent model · ${session.aiSelectedModel.replace(/^ollama:/,'')||'loading inventory'} · selection saves the syNo default`}><select aria-label="Agent model" value={session.aiSelectedModel} disabled={session.aiActivity.working||!session.aiModels.length} onchange={(event)=>chooseAgentModel(event.currentTarget.value)}>{#if !session.aiModels.length}<option value="">model…</option>{/if}{#each session.aiModels as m}<option value={m.id}>{m.name}</option>{/each}</select><span aria-hidden="true">⌄</span></span>{#if aiIndicator}<button class="ai-status" class:working={aiIndicator.working} aria-label="AI token activity" title={`${aiIndicator.title} · ${session.mutationStatus}`} onclick={()=>workspace?.open('agents')}><i aria-hidden="true"></i>{aiIndicator.label}</button>{/if}</div>
<div class="footer-group monitor-group" role="group" aria-label="Audio monitor">{#if session.visualization==='systems'}<Systems score={session.playing?(engine.currentScore??session.score):session.score}/>{/if}{#if session.visualization==='plot'}<SignalPlot/>{/if}<button class="audio-health" class:warn={audioLoad==='warn'} class:hot={audioLoad==='hot'} aria-label={`Audio health monitor · ${audioRate} events per second · load ${audioLoad}`} title={`Audio ${session.audioHealth.state} · ${session.audioHealth.voices} voices · ${audioRate} events/s · load ${audioLoad} · ${session.audioHealth.reverbs} shared reverbs · ${session.audioHealth.late} late · ${session.audioHealth.dropped} dropped · ${session.audioHealth.invalid} invalid · peak ${session.audioHealth.peak.toFixed(3)} · limiter ${session.audioHealth.reduction.toFixed(1)} dB`} onclick={()=>workspace?.open('events')}><span>{session.audioHealth.invalid||session.audioHealth.error?'AUDIO !':`AUDIO ${session.audioHealth.voices}v`}</span><i class="event-meter" style={`--load:${Math.min(1,audioRate/60)}`} aria-hidden="true"></i></button><span class="status-indicator" class:invalid={session.score.diagnostics.length>0} class:live={session.playing}></span><button type="button" class="status-message" class:invalid={session.score.diagnostics.length>0} role="status" title={statusText} aria-expanded={session.consoleOpen} aria-label="Score message · click to open the console" onclick={()=>session.consoleOpen=!session.consoleOpen}>{statusText}</button></div>
<FooterMore onseed={seedChange} onreset={()=>workspace?.reset()} onaudio={()=>workspace?.open('events')}/></footer>
</div>
<input type="file" accept=".glb,.syn,.syno,.txt,text/plain" bind:this={fileInput} onchange={(e)=>void importFile(e)} hidden/>
{#if palette}<div class="palette-backdrop" role="presentation" onclick={(e)=>{if(e.target===e.currentTarget)palette=false;}}><dialog open class="command-palette" aria-modal="true" aria-label="Command palette"><div class="command-search"><Command size={18}/><input bind:this={commandInput} aria-label="Search commands" bind:value={query} placeholder="What would you like to do?" onkeydown={(e)=>{if(e.key==='Enter'&&commands[0]){e.preventDefault();execute(commands[0].run);}}}/><button class="icon-button" onclick={()=>palette=false} aria-label="Close commands"><X size={16}/></button></div><div class="command-results">{#each commands as command}<button onclick={()=>execute(command.run)}><span>{command.name}</span><kbd>{command.key}</kbd></button>{/each}{#if !commands.length}<p>No matching commands.</p>{/if}</div></dialog></div>{/if}

<PerformanceControls/><AudioMixer/><AudioRender/>
{#if shareDialog}{#key shareDialog.patch}<SharePatch patch={shareDialog.patch} incoming={shareDialog.incoming} onclose={()=>shareDialog=undefined} onopen={openPatch} onsaved={(id)=>{refreshLocalLibrary();if(id){currentPatchId=id;const file=session.editorFiles.find(f=>f.id===session.activeDocumentId);if(file)file.key='saved:'+id;}session.message='Saved in My patches';}}/>{/key}{/if}
{#if patchEditDialog}
  <div class="palette-backdrop" role="presentation" onclick={(e)=>{if(e.target===e.currentTarget)patchEditDialog=undefined;}}>
    <dialog open class="patch-edit-dialog" aria-modal="true" aria-label="Edit saved patch">
      <header>
        <h2>Edit patch in My patches</h2>
        <button class="icon-button" onclick={()=>patchEditDialog=undefined} aria-label="Close edit dialog"><X size={16}/></button>
      </header>
      <label>
        Title
        <input aria-label="Patch title" maxlength="200" bind:value={patchEditDialog.title} onkeydown={(e)=>{if(e.key==='Enter')saveEditedPatch();}}/>
      </label>
      <label>
        Seed
        <input aria-label="Patch seed" type="number" bind:value={patchEditDialog.seed} min="0" step="1"/>
      </label>
      <label style="display:flex;align-items:center;gap:8px;margin-top:10px;cursor:pointer">
        <input type="checkbox" bind:checked={patchEditDialog.loop} style="width:auto;margin:0"/>
        Loop enabled
      </label>
      <div class="patch-edit-actions">
        <button class="text-button" onclick={()=>patchEditDialog=undefined}>Cancel</button>
        <button class="primary" onclick={saveEditedPatch}>Save changes</button>
      </div>
    </dialog>
  </div>
{/if}
{#if assetError}<div class="asset-error" role="alert"><span>{assetError}</span><button onclick={()=>assetError=undefined} aria-label="Dismiss asset error">×</button></div>{/if}
<style>
 .asset-error{position:fixed;z-index:100;left:50%;top:48px;transform:translateX(-50%);width:min(420px,calc(100vw - 24px));display:flex;align-items:center;gap:12px;padding:12px;background:#16201b;border:1px solid var(--line);color:var(--coral);font:12px var(--mono)}.asset-error span{flex:1}.asset-error button{border:0;background:none;padding:4px;color:inherit}
  .local-library-empty{font-size:10px;line-height:1.5;color:var(--dim);padding:0 12px 8px}
  .library-search-box{position:relative;display:flex;align-items:center;margin:4px 0 6px;padding:0 2px}
  .library-meta{display:flex;align-items:center;gap:6px;margin:0;padding:4px 6px 1px;color:#8fa398;font:italic 8px/1.2 var(--mono);letter-spacing:.12em;opacity:.5;user-select:none}
  .library-meta:before,.library-meta:after{content:'';flex:1;height:1px;background:currentColor;opacity:.35}
  .library-search-box input{width:100%;min-width:0;background:#0d1613;color:#d5e7d3;border:1px solid #2d3e33;border-radius:3px;padding:6px 24px 6px 8px;font:11px var(--mono)}
  .library-search-box input:focus{border-color:var(--lime);outline:none}
  .clear-library-search{position:absolute;right:6px;top:50%;transform:translateY(-50%);background:none;border:0;color:#7e9388;padding:2px 6px;font-size:14px;line-height:1;cursor:pointer}
  .clear-library-search:hover{color:#d5e7d3}
</style>
