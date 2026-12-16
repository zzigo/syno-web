<script lang="ts">
  import {duplicateProposalDescendant} from '../core/agent-proposal';
  import {compactAgentNumbers} from '../core/agent-numbers';
  import {chooseDefaultModel} from '../integrations/default-model';
  import {inferenceRetry} from '../integrations/agent-retry';
  import {tokenUsage} from '../integrations/model-activity';
  import { onMount } from 'svelte';
  import { orf, localModels, proposalRequest, extractScore, type InstalledModel } from '../integrations/orf';
  import { BYOA_MODELS, isByoaModel, loadByoaKey, saveByoaKey, resolveByoaKey, streamByoaChat, type ByoaChunk } from '../integrations/byoa';
  import AgentScore from './AgentScore.svelte';
  import {Copy,Check,Play,Square,OctagonX,Pause,Undo2,RefreshCw,Info,ChevronDown,ChevronUp,Send} from '@lucide/svelte';
  import { session, replaceSource, stop,commitMutation,undoMutation,chooseAgentModel,addEditorFile,setFormPlan,beginHybridGrowth,hybridAdmission,rejectHybridGrowth } from '../state.svelte';
  import {hybridBrief,type HybridTicket} from '../core/hybrid-agent';
  import {mutationRange} from '../editor/mutation-range';
  import { compile, sha256 } from '../core/parser';
  import {parseDaughter,daughterCode,apomicticMessages} from '../core/apomictic-agent';
  import {parseAddition,additionProtocolError,validateAccretion,accretionCapacity,accretionMessages,safeAccretion} from '../core/accretion';
  import {assembleDevelopmentMessages,parseDevelopmentProposal,developmentProtocolError,applyAndEvaluateDevelopment} from '../agents/composition/development-protocol';
  import {directedOptions,decisionIndex,weightBrief,mutateLocal,type MutationRegion} from '../core/mutation';
  import {temporalSection} from '../core/temporal-growth';
  import {conjectureForm,type FormPlan} from '../core/form-plan';
  import {formPlanMessages,parseFormPlan} from '../agents/composition/form-plan-protocol';
  import {directorMessages,parseProposal,directStep,readState,directorDenylist,initialState,promptLang,interlude,readAsides,readTakes,loadCast,saveCast,saveTake,loadTakes,freezeScore,type Proposal} from '../agents/director/director';
  import type { TelemetryMetrics } from '@orf/core';
  let choosing=$state(false);let models=$derived(session.aiModels),model=$derived(session.aiSelectedModel);let instruction=$state('Make the growth more sparse and the notes shorter.');
  let byoaKey=$state(loadByoaKey());
  const effectiveByoaKey=$derived(resolveByoaKey(session.score.agentConfig?.apiKey)||byoaKey);
  $effect(()=>{const cfg=session.score.agentConfig;if(cfg?.apiKey){byoaKey=cfg.apiKey;saveByoaKey(cfg.apiKey);}if(cfg?.model&&models.some(m=>m.id===cfg.model)&&model!==cfg.model)chooseAgentModel(cfg.model);if(cfg?.expressions!==undefined&&session.mutationLayerLimit!==cfg.expressions)session.mutationLayerLimit=cfg.expressions;if(cfg?.interval!==undefined&&session.mutationEvery!==cfg.interval)session.mutationEvery=cfg.interval;if(cfg?.prompt&&instruction!==cfg.prompt)instruction=cfg.prompt;});
  $effect(()=>{session.aiModelReady=!!model&&(!isByoaModel(model)||!!effectiveByoaKey);});
  let rawExpanded=$state(false);let responseIndex=$state(-1);
  let proposalEditor=$state<AgentScore>();let copied=$state(false),edited=$state<string|undefined>();
  let output=$state(''),reasoning=$state(''),status=$state('Loading VPS model inventory…'),busy=$state(false),runId=$state('');
  const displayedResponse=$derived(responseIndex>=0?session.agentResponses[responseIndex]?.raw??'':output||session.agentResponses.at(-1)?.raw||'');
  let telemetry=$state<TelemetryMetrics|undefined>();
  let elapsed=$state(0),receivedChunks=$state(0);let startedAt=0,activityTimer:ReturnType<typeof setInterval>|undefined;
  const tokenCount=$derived(telemetry?`${telemetry.promptTokenBasis==='provider'&&telemetry.completionTokenBasis==='provider'?'':'≈'}${telemetry.totalTokens} tok`:receivedChunks?`${receivedChunks} chunks`:'… tok');
  let activityKind='',activityPhase='idle',promptCharacters=0;
  function publishActivity(){session.aiActivity={working:busy,phase:activityPhase,algorithm:activityKind,elapsed,...tokenUsage(telemetry,promptCharacters,output.length+reasoning.length)};}
  function archiveResponse(){session.agentResponses=[...session.agentResponses,{model,kind:activityKind,raw:output,reason:status,seconds:(performance.now()-startedAt)/1000}];}
  function beginActivity(kind:string,messages:{content:string}[]){responseIndex=-1;activityKind=kind;activityPhase='waiting';promptCharacters=messages.reduce((sum,m)=>sum+m.content.length,0);publishActivity();}
  let controller:AbortController|undefined;
  function mutationPreview(edit:{before:string;after:string}){
    const diff=mutationRange(edit.before,edit.after),start=edit.before.lastIndexOf('\n',diff.from-1)+1;
    const beforeEnd=edit.before.indexOf('\n',diff.from+diff.removed.length),afterEnd=edit.after.indexOf('\n',diff.from+diff.inserted.length);
    return {removed:edit.before.slice(start,beforeEnd<0?edit.before.length:beforeEnd),inserted:edit.after.slice(start,afterEnd<0?edit.after.length:afterEnd)};
  }
  let before='';let history=$state<object[]>([]);
  const proposed=$derived(edited??(choosing?(session.mutationMode==='accumulate'?compactAgentNumbers(parseAddition(output)??''):''):compactAgentNumbers(extractScore(output))));
  const formGhost=$derived(session.formPlan);
  const formPoints=$derived(formGhost?formGhost.sections.map((section,index)=>`${(index/Math.max(1,formGhost.sections.length-1))*62},${12-section.tension*10}`).join(' '):'');
  const formComplexityPoints=$derived(formGhost?formGhost.sections.map((section,index)=>{
    const c=section.complexity? (section.complexity.spectral+section.complexity.rhythmic+section.complexity.organological+section.complexity.spatial)/4 : 0;
    return `${(index/Math.max(1,formGhost.sections.length-1))*62},${12-c*1.1}`;
  }).join(' '):'');
  const validation=$derived(compile(proposed,session.seed));
  async function refresh(){
    const abort=new AbortController();controller=abort;
    let local:InstalledModel[]=[];let localError='';
    try{local=await localModels(abort.signal);}catch(e){localError=e instanceof Error?e.message:String(e);}
    const merged=[...local,...BYOA_MODELS];
    session.aiModels=merged;
    const scoreModel=session.score.agentConfig?.model;
    const chosen=(scoreModel?merged.find(m=>m.id===scoreModel):undefined)??chooseDefaultModel(merged,session.defaultModel);
    session.aiSelectedModel=chosen?.id??'';
    session.aiModelReady=!!session.aiSelectedModel&&(!isByoaModel(session.aiSelectedModel)||!!effectiveByoaKey);
    if(isByoaModel(session.aiSelectedModel)){
      status=effectiveByoaKey?'DeepSeek BYOA ready.':'DeepSeek BYOA · enter API key or !api=sk-…';
    }else{
      status=local.length?'Connected to local model gateway':(localError?`${localError} · DeepSeek BYOA available`:'No local text model; DeepSeek BYOA available.');
    }
  }
  function runStream(request:Parameters<typeof orf.chat.stream>[0],onChunk:(chunk:ByoaChunk)=>void){
    if(isByoaModel(request.model))return streamByoaChat(request,effectiveByoaKey,onChunk);
    return orf.chat.stream(request,onChunk as Parameters<typeof orf.chat.stream>[1]);
  }
  onMount(()=>{void refresh();const mutate=(event:Event)=>{void evolveRegion((event as CustomEvent<MutationRegion>).detail);};const cancel=()=>{if(busy)controller?.abort();};window.addEventListener('syno:mutate-ai',mutate);window.addEventListener('syno:stop-agents',cancel);return()=>{window.removeEventListener('syno:mutate-ai',mutate);window.removeEventListener('syno:stop-agents',cancel);session.aiModelReady=false;controller?.abort();if(activityTimer)clearInterval(activityTimer);busy=false;activityPhase='closed';publishActivity();};});

  async function generate(){
    if(!model||busy)return;choosing=false;
    controller=new AbortController();
    startedAt=performance.now();elapsed=0;receivedChunks=0;activityTimer=setInterval(()=>{elapsed=(performance.now()-startedAt)/1000;publishActivity();},200);
    before=session.source;output='';edited=undefined;reasoning='';runId='';telemetry=undefined;busy=true;status='Waiting for the model…';
    const request={...proposalRequest(model,before,instruction,controller.signal),maxTokens:-1};beginActivity('proposal',request.messages);
    try{
      const metrics=await runStream(request,chunk=>{
        if(chunk.error)throw new Error(chunk.error);
        if(chunk.telemetry)telemetry=chunk.telemetry;
        if(chunk.delta||chunk.reasoningDelta)receivedChunks++;
        if(chunk.delta){output+=chunk.delta;status='Receiving score proposal';}
        if(chunk.reasoningDelta)reasoning+=chunk.reasoningDelta;
        if(chunk.runId)runId=chunk.runId;
        if(chunk.event)status=chunk.event.message;activityPhase='streaming';publishActivity();
      });
      telemetry=metrics;activityPhase='done';status=output?'Proposal received. Check it before applying.':'The model returned no score.';
    }catch(e){activityPhase=controller.signal.aborted?'stopped':'error';status=controller.signal.aborted?'Generation stopped. Partial text retained.':e instanceof Error?e.message:String(e);}
    finally{archiveResponse();if(activityTimer)clearInterval(activityTimer);elapsed=(performance.now()-startedAt)/1000;busy=false;publishActivity();}
  }
  let retryModel='',retryAt=0,retryFailures=0;
  function mutationFailure(error:unknown){
    const retry=inferenceRetry(error,retryFailures);
    if(retry.seconds){retryModel=model;retryFailures++;retryAt=performance.now()+retry.seconds*1000;}
    return retry.message+(retry.seconds?` · retry in ${retry.seconds}s · current music retained`:'');
  }
  function mutationSucceeded(){retryAt=0;retryFailures=0;}
  /** x&[prompt]: one scene per step; code validates the operations and writes the syNo.
      One scene stays buffered: no request while an adopted scene waits for the loop. A late,
      failed or rejected answer becomes a code-written interlude, so the fiction never stops. */
  let directedAt=0;
  async function directRegion(region:MutationRegion){
    // One scene ahead, never more: wait while an adopted scene is queued for the loop; once it plays,
    // ask for the next at once (a short guard only stops runaway interludes).
    if(session.pendingHotEdit||performance.now()-directedAt<Math.max(1500,session.score.duration*200))return;
    const prompt=region.directive??'',beforeSource=session.source,state=readState(beforeSource)??initialState(promptLang(prompt));
    const adopt=async(proposal:Proposal,label:string)=>{
      const result=await directStep(beforeSource,prompt,proposal,{denylist:directorDenylist(),library:loadCast()});
      if('error' in result)return result.error;
      const adopted=await commitMutation(result.source,`AI x& · scene ${result.state.scene} · ${label}${result.summary.slice(0,90)}`);
      if(adopted===false)return 'the written scene did not compile';
      directedAt=performance.now();saveCast(result.state.sheets);saveTake(prompt,result.state.scene,result.proposal);return undefined;
    };
    const fallback=async(reason:string)=>{
      session.mutationLastRejection=reason;const error=await adopt(interlude(state),'');
      session.mutationStatus=error?`x& stalled · ${reason} · ${error}`:`x& interlude · ${reason}`;
    };
    // A frozen performance replays its takes without a model.
    const takes=readTakes(beforeSource);
    if(takes.size){
      const take=takes.get(state.scene+1);
      if(!take){session.mutationStatus=`x& replay finished · ${takes.size} scenes`;return;}
      const error=await adopt(take,'replay · ');session.mutationStatus=error?`x& replay · scene ${state.scene+1} · ${error}`:`x& replay · scene ${state.scene+1}/${takes.size}`;return;
    }
    busy=true;choosing=true;output='';edited=undefined;reasoning='';telemetry=undefined;controller=new AbortController();startedAt=performance.now();elapsed=0;receivedChunks=0;
    activityTimer=setInterval(()=>{elapsed=(performance.now()-startedAt)/1000;publishActivity();},200);
    session.mutationStatus=`x& · directing scene ${state.scene+1}`;status=session.mutationStatus;
    const asides=readAsides(beforeSource).filter(a=>!(state.asides??[]).includes(a.hash)).map(a=>a.text);
    const messages=directorMessages(prompt,state,session.mutationLastRejection,loadCast(),asides);
    const request={...proposalRequest(model,'',`Direct scene`,controller.signal),messages,maxTokens:-1,format:'json' as const,temperature:.7,seed:session.seed+session.mutationGeneration+(growthAttempt++)*997};
    // The answer must arrive while the current scene still plays.
    const limit=Math.min(45,Math.max(12,session.score.duration*.8));let late=false;
    const timer=setTimeout(()=>{late=true;controller?.abort();},limit*1000);
    beginActivity('x&',request.messages);
    try{
      try{telemetry=await runStream(request,chunk=>{if(chunk.error)throw Error(chunk.error);if(chunk.telemetry)telemetry=chunk.telemetry;if(chunk.delta){output+=chunk.delta;receivedChunks++;}if(chunk.reasoningDelta)reasoning+=chunk.reasoningDelta;activityPhase='streaming';publishActivity();});}
      catch(error){if(!late)throw error;}
      clearTimeout(timer);
      if(session.source!==beforeSource){session.mutationStatus='x& discarded · source edited during generation';}
      else if(!session.playing||session.mutationPaused){session.mutationStatus='x& stopped · scene not applied';}
      else if(late){await fallback(`no answer within ${Math.round(limit)} s`);activityPhase='error';}
      else{
        const proposal=parseProposal(output);
        const error=typeof proposal==='string'?proposal:await adopt(proposal,'');
        if(error){await fallback(`rejected: ${error}`);activityPhase='error';}
        else{mutationSucceeded();session.mutationLastRejection='';activityPhase='writing';}
      }
      if(activityPhase!=='error')activityPhase='done';status=session.mutationStatus;
    }catch(error){
      clearTimeout(timer);activityPhase=controller?.signal.aborted&&!late?'stopped':'error';
      if(controller?.signal.aborted&&!late)session.mutationStatus='x& stopped';
      else{const reason=mutationFailure(error);if(session.playing&&session.source===beforeSource)await fallback(reason);else session.mutationStatus=reason;}
      status=session.mutationStatus;
    }
    finally{archiveResponse();if(activityTimer)clearInterval(activityTimer);elapsed=(performance.now()-startedAt)/1000;busy=false;publishActivity();}
  }
  /** Freeze the director's performance into a new score that replays without a model. */
  function freezeDirector(){
    const region=session.score.mutations?.find(m=>m.target==='world');if(!region?.directive){status='No x&[] director in this score.';return;}
    const takes=loadTakes(region.directive);if(!Object.keys(takes).length){status='No scenes to freeze yet.';return;}
    addEditorFile(freezeScore(session.source,region.directive,takes),'x& frozen performance','x-frozen.syn');
    status=`Frozen · ${Object.keys(takes).length} scenes in a new tab; it replays without a model.`;
  }
  async function evolveRegion(region:MutationRegion){
    // Hybrid scopes always use the existing append stream; destructive directed
    // edits/development and their fallback repairs cannot bypass hybrid rails.
    if(region.hybrid){if(busy||!model)return;if(model!==retryModel){retryFailures=0;retryAt=0;retryModel=model;}if(performance.now()<retryAt)return;await growRegion(region);return;}
    if(busy||!model)return;if(region.target==='world'){if(model!==retryModel){retryFailures=0;retryAt=0;retryModel=model;}if(performance.now()<retryAt)return;await directRegion(region);return;}if(model!==retryModel){retryFailures=0;retryAt=0;retryModel=model;}if(performance.now()<retryAt)return;const mode=region.mode??session.mutationMode;if(mode==='development'||(region.target&&region.target!=='free')){await developRegion(region);return;}if(mode==='accumulate'){await growRegion(region);return;}const beforeSource=session.source,body=beforeSource.slice(region.from,region.to);
    const options=directedOptions(beforeSource,region,session.seed,session.mutationGeneration,session.mutationHistory.flatMap(edit=>[edit.before,edit.after]));
    if(!options.length){session.mutationStatus='AI · no valid mutation options';return;}
    const describe=(after:string)=>{let from=0,end=0;while(beforeSource[from]===after[from]&&from<beforeSource.length&&from<after.length)from++;while(end<beforeSource.length-from&&end<after.length-from&&beforeSource[beforeSource.length-1-end]===after[after.length-1-end])end++;return JSON.stringify({remove:beforeSource.slice(from,beforeSource.length-end).slice(0,120),insert:after.slice(from,after.length-end).slice(0,120)});};
    busy=true;choosing=true;output='';edited=undefined;reasoning='';telemetry=undefined;controller=new AbortController();startedAt=performance.now();elapsed=0;receivedChunks=0;activityTimer=setInterval(()=>{elapsed=(performance.now()-startedAt)/1000;publishActivity();},200);session.mutationStatus=`AI ${region.algorithm} · choosing an edit`;status='Choosing a validated mutation';
    const request={...proposalRequest(model,body,'Choose a mutation',controller.signal),maxTokens:-1,format:'json',temperature:.2,seed:session.seed+session.mutationGeneration+(directedAttempt++)*997,messages:[{role:'system' as const,content:'You direct a live musical notation performance. Choose one of the numbered valid edits. Return ONLY JSON with one key edit whose value is the chosen integer index. No explanation. Example response: {"edit":0}'},{role:'user' as const,content:`Growth algorithm: ${region.algorithm}. ${region.algorithm==='L'?'Choose a structural grammar rewrite: branches, symbols or rule extensions.':'Evolve only the parenthesized musical material.'} Region:\n${body.slice(0,6000)}\nChoose one edit:\n${options.map((o,i)=>`${i}: ${o.description} ${describe(o.source)}`).join('\n')}`} ]};
    beginActivity(region.algorithm,request.messages);let selected:number|undefined;
    try{
      try{telemetry=await runStream(request,chunk=>{
        if(chunk.error)throw Error(chunk.error);if(chunk.telemetry)telemetry=chunk.telemetry;
        if(chunk.delta){output+=chunk.delta;receivedChunks++;selected=decisionIndex(output,options.length);}
        if(chunk.reasoningDelta)reasoning+=chunk.reasoningDelta;
        activityPhase='streaming';publishActivity();if(selected!==undefined)controller?.abort();
      });}catch(error){if(selected===undefined)throw error;}
      const index=selected??decisionIndex(output,options.length)??-1,candidate=options[index]?.source;
      if(session.source!==beforeSource)session.mutationStatus='AI discarded · source edited during generation';
      else if(!candidate)session.mutationStatus='AI rejected · response is not an available JSON edit index';
      else if(!session.mutationPaused&&session.playing){mutationSucceeded();activityPhase='writing';publishActivity();edited=candidate;await commitMutation(candidate,`AI ${region.algorithm} · ${options[index].description}`);if(session.source===candidate)session.mutationStatus=options[index].description;}
      activityPhase='done';status=session.mutationStatus;
    }catch(error){activityPhase=controller?.signal.aborted?'stopped':'error';session.mutationStatus=controller?.signal.aborted?'AI mutation stopped':mutationFailure(error);status=session.mutationStatus;}
    finally{archiveResponse();if(activityTimer)clearInterval(activityTimer);elapsed=(performance.now()-startedAt)/1000;busy=false;publishActivity();}
  }
  let growthAttempt=0;let directedAttempt=0;
  // The agent never stops the music because a proposal was invalid: it gets two
  // correction turns, then the host repairs the region itself (a slot default or a
  // validated local mutation). Only the performer pauses; growth limits do not.
  let failureKey='',failures=0;
  function noteRejection(key:string){if(key!==failureKey){failureKey=key;failures=0;}failures++;return failures;}
  function clearRejections(){failureKey='';failures=0;}
  const SLOT_DEFAULTS:Record<string,string>={time:'1',freq:'440',volume:'3',filter:'6',pan:'0',delay:'0.3',reverb:'3',index:'2',chop:'2',wet:'5'};
  function slotRepair(source:string,region:MutationRegion){
    if(!region.locus)return;
    const token=SLOT_DEFAULTS[region.target??'']??'1';
    const candidate=source.slice(0,region.locus.from)+token+source.slice(region.locus.to);
    if(compile(candidate,session.seed).diagnostics.length)return;
    return {source:candidate,description:`${region.target??'slot'} ${token}`};
  }
  function localFallback(source:string,region:MutationRegion){
    const recent=session.mutationHistory.flatMap(edit=>[edit.before,edit.after]);
    const options=directedOptions(source,region,session.seed,session.mutationGeneration,recent);
    if(options.length)return options[0];
    for(let i=1;i<=8;i++){const found=mutateLocal(source,region,session.seed,session.mutationGeneration+i);if(found)return found;}
    return undefined;
  }
  async function repairLocally(source:string,region:MutationRegion,reason:string,label:string){
    if(region.hybrid){session.mutationStatus=`Y& rejected · ${reason} · waiting for an admissible proposal`;activityPhase='error';return false;}
    // Law 2 before law 3: a delegated slot may change, but otherwise try a new
    // related layer first and mutate the human material only if nothing fits.
    const slot=region.locus&&region.target&&SLOT_DEFAULTS[region.target]?slotRepair(source,region):undefined;
    const repair=slot??safeAccretion(source,region,session.seed,session.mutationLayerLimit)??localFallback(source,region);
    if(!repair){session.mutationStatus=`Rejected (${label}) · ${reason} · retrying`;activityPhase='error';return false;}
    try{await commitMutation(repair.source,`Local repair · ${repair.description}`);clearRejections();session.mutationStatus=`Rejected (${label}) · ${reason} · repaired locally`;activityPhase='writing';return true;}
    catch{activityPhase='error';return false;}
  }
  /** Weighted &k on a short score grows a section, not another layer at t=0. */
  async function growTemporal(region:MutationRegion,beforeSource:string){
    if(!(region.algorithm==='&'&&region.weightLevel&&['free','section','form'].includes(region.target??'free')&&session.score.duration<6))return false;
    const seedSource=session.mutationHistory[0]?.before??beforeSource;
    const grown=temporalSection(beforeSource,seedSource,session.seed,region.weightLevel);
    if(!grown)return false;
    busy=true;
    try{await commitMutation(grown.source,`Temporal growth · +1 s · ${grown.duration.toFixed(1)} s total`);}
    catch(error){session.mutationStatus='Temporal growth · '+(error instanceof Error?error.message:String(error));}
    finally{busy=false;}
    return true;
  }
  async function growRegion(region:MutationRegion){
    const beforeSource=session.source,body=beforeSource.slice(region.from,region.to),capacity=accretionCapacity(beforeSource,region,session.seed,session.mutationLayerLimit);
    let ticket:HybridTicket|undefined;
    if(region.hybrid){try{ticket=beginHybridGrowth(region);}catch(error){session.mutationStatus=String(error);return;}}
    if(await growTemporal(region,beforeSource))return;
    // A sound-suffix region has no closing delimiter: its previous layers live after
    // the marker, in the same statement/section. Show them, or the model repeats them.
    const locusText=region.locus?beforeSource.slice(region.locus.from,region.locus.to):'';
    const soundSuffix=!!locusText&&locusText.startsWith('&')&&beforeSource.slice(region.to-locusText.length,region.to)===locusText;
    const contextEnd=soundSuffix?(beforeSource.indexOf(';',region.to)<0?beforeSource.length:beforeSource.indexOf(';',region.to)):region.to;
    const context=beforeSource.slice(region.from,contextEnd);
    if(capacity.full){busy=true;try{await repairLocally(beforeSource,region,'growth full','limit');}finally{busy=false;}return;}
    busy=true;choosing=true;output='';edited=undefined;reasoning='';telemetry=undefined;controller=new AbortController();startedAt=performance.now();elapsed=0;receivedChunks=0;
    activityTimer=setInterval(()=>{elapsed=(performance.now()-startedAt)/1000;publishActivity();},200);
    session.mutationStatus=`AI ${region.algorithm} · writing a new layer`;status=session.mutationStatus;
    let messages;try{const directive=region.directive??(region.weightLevel?weightBrief(region.weightLevel,'append'):undefined);messages=region.algorithm==='A'?apomicticMessages(beforeSource,region,session.seed,session.mutationLastRejection,session.mutationGeneration):accretionMessages(context,region.algorithm,session.score.duration,capacity.limit-capacity.expressions,session.mutationLastRejection,region.parameters,model,directive);}catch(error){session.mutationLastRejection=error instanceof Error?error.message:String(error);session.mutationStatus=session.mutationLastRejection+' · retrying';status=session.mutationStatus;if(activityTimer)clearInterval(activityTimer);busy=false;publishActivity();return;}
    if(ticket)messages=messages.map((m,i)=>i===0?{...m,content:hybridBrief(ticket!)+String.fromCharCode(10)+m.content}:m);
    const request={...proposalRequest(model,context,'Grow by adding a new layer',controller.signal),messages,maxTokens:-1,format:'json',temperature:.35,seed:session.seed+session.mutationGeneration+(growthAttempt++)*997};
    beginActivity(region.algorithm,request.messages);let receivedAddition:string|undefined,daughter:unknown,conversionError='',protocolError:string|undefined;
    try{
      try{telemetry=await runStream(request,chunk=>{if(chunk.error)throw Error(chunk.error);if(chunk.telemetry)telemetry=chunk.telemetry;if(chunk.delta){output+=chunk.delta;receivedChunks++;protocolError=additionProtocolError(output,region.algorithm==='A'?'daughter':'append');if(region.algorithm==='A'){daughter=parseDaughter(output);if(daughter!==undefined){try{receivedAddition=daughterCode(beforeSource,region,session.seed,daughter,session.mutationGeneration);}catch(error){conversionError=error instanceof Error?error.message:String(error);}}}else receivedAddition=parseAddition(output);}if(chunk.reasoningDelta)reasoning+=chunk.reasoningDelta;activityPhase='streaming';publishActivity();if(receivedAddition!==undefined||daughter!==undefined||protocolError)controller?.abort();});}catch(error){if(receivedAddition===undefined&&daughter===undefined&&!protocolError)throw error;}

      if(session.source!==beforeSource){if(ticket)rejectHybridGrowth(ticket,'stale-source',receivedAddition??'');session.mutationStatus='Growth discarded · source edited during generation';}
      else if(!session.mutationPaused&&session.playing){
        const addition=receivedAddition??(region.algorithm==='A'?undefined:parseAddition(output)),checked=addition?validateAccretion(beforeSource,region,addition,session.seed,session.mutationLayerLimit,ticket?hybridAdmission(ticket):undefined):undefined;
        if(!checked?.ok){
          const reason=protocolError??checked?.error??(conversionError||(region.algorithm==='A'?'Expected JSON with a daughter object; no syNo syntax should be generated.':'Incomplete or invalid append JSON; no complete quoted append string was received'));
          session.mutationLastRejection=reason;
          if(ticket)rejectHybridGrowth(ticket,reason,addition);
          const attempt=noteRejection(`${region.from}:${region.to}:${region.target??''}`);
          if(attempt>=3)await repairLocally(beforeSource,region,reason,'growth');
          else{session.mutationStatus=`Rejected (${region.algorithm}) · ${reason} · correcting ${attempt}/3`;activityPhase='error';}
        }
        else {mutationSucceeded();session.mutationLastRejection='';clearRejections();activityPhase='writing';publishActivity();edited=checked.source;const adopted=await commitMutation(checked.source,`AI ${ticket?'Y&':region.algorithm} · added ${checked.addedEvents} events · ${checked.expressions}/${capacity.limit} expressions`,ticket?{ticket,addition:addition!}:undefined);if(adopted)session.mutationStatus='New layer added · earlier music retained';}
      }else{if(ticket)rejectHybridGrowth(ticket,'paused-or-stopped',receivedAddition??'');session.mutationStatus='Growth stopped · proposal not applied';}
      if(activityPhase!=='error')activityPhase='done';status=session.mutationStatus;
    }catch(error){if(ticket)rejectHybridGrowth(ticket,controller?.signal.aborted?'generation-cancelled':String(error),receivedAddition??'');activityPhase=controller?.signal.aborted?'stopped':'error';session.mutationStatus=controller?.signal.aborted?'Growth generation stopped':mutationFailure(error);status=session.mutationStatus;}
    finally{archiveResponse();if(activityTimer)clearInterval(activityTimer);elapsed=(performance.now()-startedAt)/1000;busy=false;publishActivity();}
  }
  async function requestFormPlan():Promise<FormPlan|undefined>{
    if(!model)return undefined;
    const controller=new AbortController();
    const messages=formPlanMessages(session.source,session.seed,model);
    const request={...proposalRequest(model,session.source,'Conjecture the form',controller.signal),messages,maxTokens:-1,format:'json' as const,temperature:.4,seed:session.seed+session.mutationGeneration+7919};
    let text='';
    const started=performance.now();
    const archive=(reason:string)=>session.agentResponses=[...session.agentResponses,{model,kind:'form',raw:text,reason,seconds:(performance.now()-started)/1000}];
    try{await runStream(request,chunk=>{if(chunk.error)throw Error(chunk.error);if(chunk.delta)text+=chunk.delta;});}
    catch{archive('form request failed');return undefined;}
    const plan=parseFormPlan(text,session.score.duration);
    archive(plan?'form plan':'invalid form plan');
    return plan;
  }
  async function conjectureWithModel(){
    if(busy)return;
    busy=true;session.mutationStatus='AI · conjecturing the form';
    try{const plan=await requestFormPlan();setFormPlan(plan??conjectureForm(session.score.duration||8));}
    finally{busy=false;}
  }
  async function developRegion(rawRegion:MutationRegion){
    const fallbackPrompt=session.score.agentConfig?.prompt;
    const region:MutationRegion=!rawRegion.directive&&fallbackPrompt?{...rawRegion,directive:fallbackPrompt}:rawRegion;
    const beforeSource=session.source,body=beforeSource.slice(region.from,region.to);
    // First Development turn: the model conjectures the macroformal curve. If it
    // fails, the host fallback keeps the music going; the code request follows.
    if(!session.formPlan&&['free','section','form'].includes(region.target??'free')){
      busy=true;
      try{const plan=await requestFormPlan();setFormPlan(plan??conjectureForm(session.score.duration||8));}
      finally{busy=false;}
    }
    if(await growTemporal(region,beforeSource))return;
    if(['free','section'].includes(region.target??'free')&&accretionCapacity(beforeSource,region,session.seed,session.mutationLayerLimit).full){
      busy=true;try{await repairLocally(beforeSource,region,`section limit ${region.maxExpressions??session.mutationLayerLimit} reached`,'development');}finally{busy=false;}
      return;
    }
    busy=true;choosing=true;output='';edited=undefined;reasoning='';telemetry=undefined;controller=new AbortController();startedAt=performance.now();elapsed=0;receivedChunks=0;
    activityTimer=setInterval(()=>{elapsed=(performance.now()-startedAt)/1000;publishActivity();},200);
    // The first Development turn conjectures the macroformal ghost if there is
    // none: a memory of the plan, not a gate. A later &() may revise it.
    if(!session.formPlan)setFormPlan(conjectureForm(session.score.duration||8));
    const {messages,decision}=assembleDevelopmentMessages(beforeSource,region,session.seed,session.complexityProfile,session.genealogy,session.mutationLastRejection,model,session.mutationLayerLimit,session.formPlan);
    session.mutationStatus=`AI ${decision.stageName} (${decision.operation}) · composing`;status=session.mutationStatus;
    const request={...proposalRequest(model,body,`Develop stage ${decision.stageName}`,controller.signal),messages,maxTokens:-1,format:'json',temperature:.4,seed:session.seed+session.mutationGeneration+(growthAttempt++)*997};
    beginActivity(`${region.algorithm}·${decision.operation}`,request.messages);let parsed:ReturnType<typeof parseDevelopmentProposal>,protocolError:string|undefined;
    try{
      try{telemetry=await runStream(request,chunk=>{if(chunk.error)throw Error(chunk.error);if(chunk.telemetry)telemetry=chunk.telemetry;if(chunk.delta){output+=chunk.delta;receivedChunks++;protocolError=developmentProtocolError(output);parsed=parseDevelopmentProposal(output);}if(chunk.reasoningDelta)reasoning+=chunk.reasoningDelta;activityPhase='streaming';publishActivity();if(parsed!==undefined||protocolError)controller?.abort();});}catch(error){if(parsed===undefined&&!protocolError)throw error;}
      if(session.source!==beforeSource){session.mutationStatus='Development discarded · source edited during generation';}
      else if(!session.mutationPaused&&session.playing){
        const proposal=parsed??parseDevelopmentProposal(output);
        const evaluated=proposal?applyAndEvaluateDevelopment(beforeSource,region,proposal,session.seed,session.mutationLayerLimit,session.genealogy):undefined;
        if(!evaluated?.ok){
          const reason=protocolError??evaluated?.error??'Expected JSON {"operation":"...","intent":"...","code":"..."}';
          // The agent keeps the music going: the host feeds the reason back for one
          // correction turn, then repairs the region itself instead of pausing.
          session.mutationLastRejection=reason;
          session.genealogy=[...session.genealogy.slice(-24),{generation:session.mutationGeneration+1,stage:decision.stage,stageName:decision.stageName,operation:proposal?.operation??decision.operation,intent:proposal?.intent??decision.rationale,capabilities:decision.targetCapabilities,beforeVector:session.complexityProfile,afterVector:session.complexityProfile,accepted:false,reason}];
          const attempt=noteRejection(`${region.from}:${region.to}:${region.target??''}`);
          if(attempt>=2)await repairLocally(beforeSource,region,reason,decision.operation);
          else{session.mutationStatus=`Rejected (${decision.operation}) · ${reason} · correcting ${attempt}/2`;activityPhase='error';}
        }else{
          mutationSucceeded();session.mutationLastRejection='';clearRejections();activityPhase='writing';publishActivity();edited=evaluated.source;
          await commitMutation(evaluated.source,`AI ${evaluated.decision.stageName} · ${evaluated.summary}`);
          session.genealogy=[...session.genealogy.slice(-24),{generation:session.mutationGeneration,stage:evaluated.decision.stage,stageName:evaluated.decision.stageName,operation:evaluated.proposal.operation,intent:evaluated.proposal.intent,capabilities:evaluated.proposal.capabilities??evaluated.decision.targetCapabilities,beforeVector:evaluated.beforeVector,afterVector:evaluated.afterVector,accepted:true,reason:evaluated.summary}];
          session.mutationStatus=evaluated.summary;
        }
      }else session.mutationStatus='Development stopped · proposal not applied';
      if(activityPhase!=='error')activityPhase='done';status=session.mutationStatus;
    }catch(error){activityPhase=controller?.signal.aborted?'stopped':'error';session.mutationStatus=controller?.signal.aborted?'Development stopped':mutationFailure(error);status=session.mutationStatus;}
    finally{archiveResponse();if(activityTimer)clearInterval(activityTimer);elapsed=(performance.now()-startedAt)/1000;busy=false;publishActivity();}
  }
  async function copyProposal(){try{await navigator.clipboard.writeText(proposed);copied=true;setTimeout(()=>copied=false,1500);}catch{status='Select the score text and press Cmd/Ctrl+C to copy.';}}
  async function apply(){
    if(busy||validation.diagnostics.length)return;
    const currentSource=session.source;
    const duplicate=duplicateProposalDescendant(currentSource,proposed,session.seed);if(duplicate){status=duplicate;return;}
    history.push({model,runId,requestSource:before,rawResponse:output,sourceBefore:currentSource,sourceAfter:proposed,beforeHash:await sha256(compile(currentSource,session.seed).canonical),afterHash:await sha256(validation.canonical),seed:session.seed});
    replaceSource(proposed,'Agent proposal');status='Proposal applied to editor. Cmd+Enter to play.';
  }
</script>
<div class="pod-body agent-pod">
  <header class="agents-header">
    <span class="eyebrow">AGENTS</span>
    <span class="agent-activity" class:working={busy} aria-label="Model activity" title="Input + output tokens; ≈ is an estimate. No syNo output token cap; finishes on a complete response, model EOS or Stop."><i aria-hidden="true"></i><span>{elapsed.toFixed(1)}s</span><span>{tokenCount}</span></span>
    <button class="icon-button" onclick={()=>{session.mutationPaused=!session.mutationPaused;if(session.mutationPaused){session.mutationVisual=undefined;controller?.abort();}}} aria-label={session.mutationPaused?'Resume mutation':'Pause mutation'} title={session.mutationPaused?'Resume mutation':'Pause mutation'}>{#if session.mutationPaused}<Play size={14}/>{:else}<Pause size={14}/>{/if}</button>
    <button class="icon-button" onclick={undoMutation} disabled={!session.mutationHistory.length} aria-label="Undo mutation" title="Undo latest mutation and pause"><Undo2 size={14}/></button>
    <button class="icon-button" onclick={()=>controller?.abort()} disabled={!busy} aria-label="Stop generation" title="Stop generation; keep all received text"><OctagonX size={14}/></button>
    {#if session.score.mutations?.some(m=>m.target==='world')}<button class="icon-button freeze" onclick={freezeDirector} aria-label="Freeze x& performance" title="Freeze the x& performance into a new score that replays without a model">❄</button>{/if}
    <button class="icon-button info-help" aria-label="About agent growth" title="& starts agents on Play. Earlier music stays in Accumulate. Closing this pod only hides it. Generated scores are compiled before adoption; Stop cancels audio and generation."><Info size={12}/></button>
  </header>
  <section class="agent-settings" aria-label="Agent parameters">
    <div class="setting"><label>Model · default<select aria-label="Installed model" title="This selection is saved as the syNo default model" value={model} onchange={(event)=>chooseAgentModel(event.currentTarget.value)} disabled={busy}>{#each models as m}<option value={m.id}>{m.name}</option>{/each}</select></label><button class="icon-button" onclick={()=>void refresh()} disabled={busy} aria-label="Refresh model inventory" title="Refresh installed models"><RefreshCw size={13}/></button></div>
    <div class="setting"><label>Behavior<select aria-label="Agent mutation behavior" bind:value={session.mutationMode} disabled={busy}><option value="directed">Directed edits</option><option value="accumulate">Accumulate</option><option value="development">Development (stages)</option></select></label><button class="icon-button info-help" aria-label="About mutation behavior" title="Directed chooses varied validated edits. Accumulate writes audible new layers while retaining earlier events. Development uses ontogenetic stages (Germination to Macroformation) with typed operations, compiled score analysis and a musical critic."><Info size={12}/></button></div>
    <div class="setting form-ghost-setting">
      <button class="icon-button form-button" onclick={()=>void conjectureWithModel()} title="Conjecture the form with the model (host fallback): the macro sections and tension curve the agent is thinking with. It is a memory, not a gate; a new &() can revise it." aria-label="Conjecture a form ghost">FORM</button>
      {#if formGhost}
        <button class="form-spark" onclick={()=>setFormPlan(undefined)} title={`Form ghost · tension (cyan) / mean complexity S/R/O/Sp (violet) · ${formGhost.sections.map(section=>section.name).join(' · ')} · click to clear`} aria-label="Clear form ghost">
          <svg width="62" height="14" viewBox="0 0 62 14" aria-hidden="true"><polyline points={formPoints} fill="none" stroke="#9ad7ff" stroke-width="1" stroke-linejoin="round"/><polyline points={formComplexityPoints} fill="none" stroke="#c9a7ff" stroke-width="0.8" stroke-opacity=".8" stroke-linejoin="round"/></svg>
        </button>
      {/if}
    </div>
    {#if session.mutationMode==='development'}
      <details class="setting instruction-field"><summary class="muted">Complexity profile · S{session.complexityProfile.spectral} R{session.complexityProfile.rhythmic} O{session.complexityProfile.organological} Sp{session.complexityProfile.spatial} F{session.complexityProfile.formal} AV{session.complexityProfile.audiovisual}</summary>
        <div class="agent-settings">
          <label>Spectral ({session.complexityProfile.spectral})<input type="range" min="0" max="10" step="1" bind:value={session.complexityProfile.spectral}/></label>
          <label>Rhythmic ({session.complexityProfile.rhythmic})<input type="range" min="0" max="10" step="1" bind:value={session.complexityProfile.rhythmic}/></label>
          <label>Organology ({session.complexityProfile.organological})<input type="range" min="0" max="10" step="1" bind:value={session.complexityProfile.organological}/></label>
          <label>Spatial ({session.complexityProfile.spatial})<input type="range" min="0" max="10" step="1" bind:value={session.complexityProfile.spatial}/></label>
          <label>Formal ({session.complexityProfile.formal})<input type="range" min="0" max="10" step="1" bind:value={session.complexityProfile.formal}/></label>
          <label>Audiovisual ({session.complexityProfile.audiovisual})<input type="range" min="0" max="10" step="1" bind:value={session.complexityProfile.audiovisual}/></label>
        </div>
        {#if session.genealogy.length}<p class="fine-print">Latest: {session.genealogy.at(-1)?.stageName} · {session.genealogy.at(-1)?.operation} · {session.genealogy.at(-1)?.reason}</p>{/if}
      </details>
    {/if}
    <div class="setting instruction-field"><label>BYOA · DeepSeek API key <span class="muted">(!&amp;dpsk · !api=…)</span><input aria-label="DeepSeek API key" type="password" autocomplete="off" spellcheck="false" value={byoaKey} oninput={(e)=>{byoaKey=e.currentTarget.value;saveByoaKey(byoaKey);}} placeholder="sk-… (saved locally or via !api=sk-…)" disabled={busy}/></label></div>
    <label>Interval · s<input aria-label="Mutation interval seconds" type="number" min="1" max="60" bind:value={session.mutationEvery}/></label>
    <label>Expressions<input aria-label="Growth expression limit" type="number" min="2" max="24" step="1" bind:value={session.mutationLayerLimit} onchange={()=>session.mutationLayerLimit=Math.max(2,Math.min(24,Math.round(session.mutationLayerLimit||12)))}/></label>
    <div class="setting instruction-field"><label>Instruction<textarea aria-label="Agent instruction" bind:value={instruction} rows="2" placeholder="Manual proposal instruction…"></textarea></label><button class="icon-button" onclick={()=>void generate()} disabled={busy||!model||!instruction.trim()} aria-label="Request proposal" title="Request a complete score proposal manually"><Send size={14}/></button></div>
  </section>
  <p class="status-note" aria-live="polite">{status}</p>
  <section class="recent-mutations" aria-label="Recent mutations">
    <div class="section-caption"><span>RECENT MUTATIONS · {session.mutationHistory.length}</span><button class="icon-button info-help" aria-label="About mutation history" title="Open any entry to inspect changed lines and its complete historical patch. Inspection does not change playback."><Info size={12}/></button></div>
    {#each session.mutationHistory.slice().reverse() as edit}
      {@const diff=mutationPreview(edit)}
      <details class="mutation-entry"><summary>{edit.description}</summary><div class="mutation-diff">
      {#if diff.removed}<div class="eyebrow">BEFORE · changed lines</div><pre class="mutation-removed">{diff.removed}</pre>{/if}
      {#if diff.inserted}<div class="eyebrow">AFTER · changed lines</div><pre class="mutation-added">{diff.inserted}</pre>{/if}
      <details><summary>Complete patch after this mutation</summary><pre>{edit.after}</pre></details></div></details>
    {/each}
    {#if !session.mutationHistory.length}<span class="muted">No adopted mutations yet.</span>{/if}
  </section>
  <section class="proposal-pane" aria-label="Proposed score">
    <div class="proposal-tools"><span>PROPOSED SCORE</span><div>
      <button class="icon-button" onclick={()=>void copyProposal()} disabled={!proposed} title="Copy score, including partial output" aria-label="Copy proposed score">{#if copied}<Check size={14}/>{:else}<Copy size={14}/>{/if}</button>
      <button class="icon-button" onclick={()=>{if(session.playing&&session.playbackOwner==='agent')stop();else proposalEditor?.playAll();}} disabled={!proposed||!!validation.diagnostics.length} title="Play proposal · Alt+Enter plays selection or line" aria-label="Play proposed score"><Play size={14}/></button>
      <button class="icon-button" onclick={stop} title="Stop all audio (Cmd+.)" aria-label="Stop all proposal audio"><Square size={12}/></button>
      <button class="icon-button" disabled={busy||!proposed||!!validation.diagnostics.length||(choosing&&!edited)} onclick={()=>void apply()} title="Replace editor with this complete proposal" aria-label="Apply proposal to editor"><Check size={14}/></button>
    </div></div>
    {#if proposed}<AgentScore bind:this={proposalEditor} source={proposed} streaming={busy||(choosing&&!edited)} onedit={(code)=>edited=code}/>{:else}<p class="proposal-placeholder">{busy?'Receiving response…':'No proposed score yet.'}</p>{/if}
  </section>
  {#if reasoning}<details><summary>Model reasoning</summary><pre>{reasoning}</pre></details>{/if}
  <section class="raw-pane" aria-label="Raw responses">
    <div class="section-caption"><span>RAW RESPONSE</span>
      <select aria-label="Response attempt" value={responseIndex} onchange={(event)=>responseIndex=Number(event.currentTarget.value)}><option value={-1}>Current / latest</option>{#each session.agentResponses as response,index}<option value={index}>#{index+1} · {response.reason}</option>{/each}</select>
      <button class="icon-button" onclick={()=>rawExpanded=!rawExpanded} aria-label={rawExpanded?'Show four response lines':'Show ten response lines'} title="Expand 4 → 10 lines, then scroll">{#if rawExpanded}<ChevronUp size={13}/>{:else}<ChevronDown size={13}/>{/if}</button>
    </div>
    {#if responseIndex>=0}<p class="response-reason">{session.agentResponses[responseIndex]?.reason}</p>{/if}
    <textarea class="raw-response" aria-label="Raw response text" readonly rows={rawExpanded?10:4} value={displayedResponse} placeholder="Received text and rejected attempts remain available here."></textarea>
  </section>
</div>


<style>
 .agents-header{display:flex;align-items:center;gap:5px;flex-wrap:wrap;position:sticky;top:0;background:#0d1612;z-index:2;padding:7px 0}
 .agents-header .agent-activity{margin:0 auto 0 0;font-size:10px;gap:6px}
 .agents-header .icon-button,.agent-settings .icon-button{width:27px;height:27px;border-radius:2px;flex-shrink:0}
 .info-help{opacity:.48}.info-help:hover{opacity:1}
 .form-ghost-setting{display:flex;align-items:center;gap:4px}
 .form-button{font:8px var(--mono);letter-spacing:.08em;color:#9ad7ff;border-color:#9ad7ff44;width:auto!important;padding:0 6px}
 .form-spark{display:flex;align-items:center;background:transparent;border:0;padding:0 2px;cursor:pointer;opacity:.85}
 .form-spark:hover{opacity:1}
 .agent-pod{container-type:inline-size;padding:12px}
 .agent-settings{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 10px;align-items:end}
 .setting{display:flex;align-items:end;gap:3px;min-width:0}.setting label{flex:1}
 .instruction-field{grid-column:1 / -1}
 .proposal-placeholder{font-size:11px;color:var(--dim);margin:6px 0;padding:8px 0}
 @container(max-width:260px){.agent-settings{grid-template-columns:minmax(0,1fr)}}
 .agent-settings label{margin:0;font-size:9px;min-width:0;gap:4px}.agent-settings select,.agent-settings input,.agent-settings textarea{width:100%;min-width:0;font-size:11px;padding:6px 7px;line-height:1.4}.agent-pod .agent-settings input[type=number]{max-width:none;width:100%;padding:6px 7px}
 .section-caption{display:flex;align-items:center;gap:7px;font-size:10px;letter-spacing:.09em;margin:10px 0 6px}
 .section-caption select{font-size:10px;min-width:0;flex:1}.recent-mutations{font-size:11px}
 .mutation-entry{margin:4px 0}.mutation-entry summary{cursor:pointer;padding:5px 0}
 .raw-response{box-sizing:border-box;width:100%;font:11px/1.5 monospace;min-height:6em;max-height:15em;resize:vertical;overflow:auto;white-space:pre-wrap}
 .response-reason{font-size:10px;overflow-wrap:anywhere}.mutation-diff pre{white-space:pre-wrap;overflow-wrap:anywhere;user-select:text;font-size:11px}
</style>
