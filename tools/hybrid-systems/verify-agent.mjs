// SPDX-License-Identifier: 0BSD
// Recorded append fixtures exercise the real agent pod, validator and scheduler.
// This script makes no inference requests and starts no alternate model service.
import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {withBrowser} from '../fulldome/browser.mjs';
await withBrowser(async({evaluate,errors})=>{
 const result=await evaluate(`(async()=>{
  const state=await import('/src/state.svelte.ts');
  const {session,engine,replaceSource,play,stop,beginHybridGrowth,hybridAdmission,commitMutation}=state;
  const {compile,eventData}=await import('/src/core/parser.ts'),{validateAccretion}=await import('/src/core/accretion.ts');
  const {orf}=await import('/src/integrations/orf.ts');
  const {mount,unmount,tick}=await import('/node_modules/.vite/deps/svelte.js');
  const OrfPod=(await import('/src/components/OrfPod.svelte')).default;
  const originalFetch=window.fetch.bind(window),originalStream=orf.chat.stream;
  const requests=[],inferenceRequests=[];
  window.fetch=async(input,init)=>{
   const url=typeof input==='string'?input:input.url;
   if(url.includes('/api/ai/')){
    if(url.endsWith('/v1/models/installed'))return new Response(JSON.stringify({installed:[{id:'ollama:hybrid-fixture',name:'Hybrid fixture',isCloud:false}]}),{status:200,headers:{'content-type':'application/json'}});
    inferenceRequests.push(url);throw Error('Unexpected inference request');
   }
   return originalFetch(input,init);
  };
  let delay=0;
  orf.chat.stream=async(request,onChunk)=>{
   requests.push({messages:request.messages,model:request.model});
   if(delay)await new Promise(r=>setTimeout(r,delay));
   if(request.signal?.aborted)throw Error('Fixture cancelled');
   onChunk({delta:JSON.stringify({append:"a330v0.5e0'0.3"})});
   return {promptTokens:10,completionTokens:10,totalTokens:20,promptTokenBasis:'provider',completionTokenBasis:'provider'};
  };
  const wait=async(predicate,label,limit=10000)=>{const start=performance.now();while(!predicate()){if(performance.now()-start>limit)throw Error('Timed out: '+label+' / '+session.mutationStatus);await new Promise(r=>setTimeout(r,10));}};
  const target=document.createElement('div');document.body.append(target);const component=mount(OrfPod,{target});await tick();
  await wait(()=>session.aiSelectedModel==='ollama:hybrid-fixture','fixture inventory');
  const source="Y550&(s110v1e0'0.5 | t220v1e0'0.5)";
  replaceSource(source,'Y& integration');session.loop=true;session.mutationPaused=false;session.mutationMode='directed';
  const before=compile(source);await play();
  await wait(()=>engine.time>=.23,'regime 1');
  const region=session.score.mutations.find(r=>r.hybrid.regime===1);
  window.dispatchEvent(new CustomEvent('syno:mutate-ai',{detail:region}));
  await wait(()=>session.agentResponses.length>=1&&!session.aiActivity.working,'first adoption');
  await wait(()=>engine.currentScore.canonical===session.score.canonical,'audible adopted window');
  const acceptedSource=session.source,after=compile(acceptedSource),old=eventData(before),music=eventData(after);
  const protectedEqual=before.events.every((e,i)=>JSON.stringify(old[i])===JSON.stringify(music[after.events.findIndex(n=>n.id===e.id)]));
  const accepted={changed:acceptedSource!==source,protectedEqual,records:session.hybridGrowth.records,graph:session.hybridGrowth.processes[0]?.graph,
    origin:engine.currentScore.hybrids[0].window.origin,requestContract:requests[0]?.messages[0]?.content.includes('HYBRID HOST CONTRACT'),raw:session.agentResponses.at(-1)?.raw};
  // A delayed response crosses at least one regime boundary before validation.
  delay=1800;
  await wait(()=>!session.aiActivity.working&&!engine.pendingUpdate,'idle boundary');
  const live=engine.currentScore,h=live.hybrids[0],absolute=engine.time;
  let q=h.window.start.q;for(const edge of h.window.transitions)if(edge.tick<=Math.floor(absolute/.01))q=edge.regime;
  const lateRegion=session.score.mutations.find(r=>r.hybrid.regime===q);
  window.dispatchEvent(new CustomEvent('syno:mutate-ai',{detail:lateRegion}));
  await wait(()=>session.agentResponses.length>=2&&!session.aiActivity.working,'late rejection');
  const delayed={unchanged:session.source===acceptedSource,records:session.hybridGrowth.records,reason:session.agentResponses.at(-1)?.reason};
  stop();
  // Stop while a valid proposal is queued: no text or graph may be published.
  replaceSource(source,'Y& cancel');await play();await wait(()=>engine.time>=.23,'cancel regime');
  const cancelRegion=session.score.mutations.find(r=>r.hybrid.regime===1),ticket=beginHybridGrowth(cancelRegion);
  const addition="q440v0.5e0'0.3",checked=validateAccretion(source,cancelRegion,addition,3181,12,hybridAdmission(ticket));
  if(!checked.ok)throw Error(checked.error);
  const pending=commitMutation(checked.source,'AI Y& fixture cancellation',{ticket,addition});
  const beforeStop={source:session.source,pending:engine.pendingUpdate};stop();
  const cancelled={result:await pending,sourceUnchanged:session.source===source,queuedBeforeStop:beforeStop.pending,graphRevision:session.hybridGrowth.processes[0]?.graph.revision};
  // A timely response can still become inadmissible at a later loop boundary.
  const longSource="Y550&(s110v1e0'2 | t220v1e0'2)";
  replaceSource(longSource,'Y& boundary rejection');session.mutationPaused=false;await play();await wait(()=>engine.time>=.23,'boundary regime');
  const boundaryRegion=session.score.mutations.find(r=>r.hybrid.regime===1),boundaryTicket=beginHybridGrowth(boundaryRegion);
  const boundaryChecked=validateAccretion(longSource,boundaryRegion,addition,3181,12,hybridAdmission(boundaryTicket));if(!boundaryChecked.ok)throw Error(boundaryChecked.error);
  const boundaryResult=await commitMutation(boundaryChecked.source,'AI Y& boundary fixture',{ticket:boundaryTicket,addition});
  const boundary={result:boundaryResult,unchanged:session.source===longSource,revision:session.hybridGrowth.processes[0]?.graph.revision,reason:session.hybridGrowth.records.at(-1)?.reason};stop();
  replaceSource(source,'Y& paused queue');session.mutationPaused=false;await play();await wait(()=>engine.time>=.23,'pause regime');
  const pauseRegion=session.score.mutations.find(r=>r.hybrid.regime===1),pauseTicket=beginHybridGrowth(pauseRegion);
  const pauseChecked=validateAccretion(source,pauseRegion,addition,3181,12,hybridAdmission(pauseTicket));if(!pauseChecked.ok)throw Error(pauseChecked.error);
  const pausePending=commitMutation(pauseChecked.source,'AI Y& pause fixture',{ticket:pauseTicket,addition});session.mutationPaused=true;
  const paused={result:await pausePending,unchanged:session.source===source,revision:session.hybridGrowth.processes[0]?.graph.revision,reason:session.hybridGrowth.records.at(-1)?.reason};stop();
  await unmount(component);target.remove();orf.chat.stream=originalStream;window.fetch=originalFetch;await engine.dispose();
  // CDP returnByValue does not enumerate Svelte proxy internals; JSON export does.
  return JSON.parse(JSON.stringify({source,seed:3181,fixture:'existing OrfPod + parseAddition + validateAccretion + commitMutation + AudioEngine; no inference',requests:requests.length,inferenceRequests,accepted,delayed,cancelled,boundary,paused,archive:session.hybridArchive}));
 })()`);
 console.log(JSON.stringify(result,null,2));
 assert.equal(result.inferenceRequests.length,0);assert.equal(result.requests,2);
 assert.ok(result.accepted.changed);assert.ok(result.accepted.protectedEqual);assert.ok(result.accepted.requestContract);
 assert.equal(result.accepted.graph.revision,1);assert.ok(result.accepted.origin>0);
 assert.ok(result.delayed.unchanged);assert.match(result.delayed.reason,/inactive-regime/);
 assert.equal(result.cancelled.result,false);assert.ok(result.cancelled.sourceUnchanged);assert.ok(result.cancelled.queuedBeforeStop);assert.equal(result.cancelled.graphRevision,0);
 assert.equal(result.boundary.result,false);assert.ok(result.boundary.unchanged);assert.equal(result.boundary.revision,0);assert.match(result.boundary.reason,/inactive-regime/);
 assert.equal(result.paused.result,false);assert.ok(result.paused.unchanged);assert.equal(result.paused.revision,0);assert.match(result.paused.reason,/cancelled/);
 assert.deepEqual(errors,[]);
 const sources=['src/core/hybrid-agent.ts','src/core/parser.ts','src/core/accretion.ts','src/components/OrfPod.svelte','src/state.svelte.ts','src/audio/engine.ts','tools/hybrid-systems/verify-agent.mjs'];
 const digests=Object.fromEntries(await Promise.all(sources.map(async p=>[p,createHash('sha256').update(await readFile(p)).digest('hex')])));
 const output=new URL('../../papers/hybrid-scores/results/',import.meta.url);await mkdir(output,{recursive:true});
 await writeFile(new URL('2026-12-16-agent.json',output),JSON.stringify({date:'2026-12-16',sourceSHA256:digests,...result},null,2)+'\n');
});
