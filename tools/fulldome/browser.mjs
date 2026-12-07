// SPDX-License-Identifier: 0BSD
// Local Chrome DevTools transport; no browser-automation dependency is installed.
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';
export async function withBrowser(run,{watch=false}={}){
 const root=fileURLToPath(new URL('../../',import.meta.url));
 // A render must retain its loaded modules while builds or other sessions edit files.
 const server=await createServer({root,server:{host:'127.0.0.1',port:0,strictPort:false,watch:watch?{}:null,hmr:watch},logLevel:'error'});
 const profile=await mkdtemp(join(tmpdir(),'syno-dome-'));let child,ws;
 try{
  await server.listen();const address=server.httpServer.address();const url=`http://127.0.0.1:${address.port}/fulldome.html`;
  const chrome=process.env.SYNO_CHROME??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  child=spawn(chrome,['--headless=new','--no-first-run','--no-default-browser-check','--remote-debugging-port=0',`--user-data-dir=${profile}`,'--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding','--enable-unsafe-swiftshader','about:blank'],{stdio:['ignore','ignore','pipe']});
  const debug=await new Promise((resolve,reject)=>{let log='';const timer=setTimeout(()=>reject(Error('Chrome did not start within 30 seconds. Set SYNO_CHROME to its executable.')),30000);child.once('error',error=>{clearTimeout(timer);reject(error);});child.once('exit',code=>{clearTimeout(timer);reject(Error(`Chrome exited (${code}): ${log.slice(-1500)}`));});child.stderr.on('data',data=>{log+=data;const match=log.match(/DevTools listening on (ws:\/\/[^\s]+)/);if(match){clearTimeout(timer);resolve(match[1]);}});});
  const origin=new URL(debug).origin.replace('ws:','http:');
  const target=await (await fetch(`${origin}/json/new?${encodeURIComponent("about:blank")}`,{method:'PUT'})).json();
  ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true});});
  let id=0;const pending=new Map(),errors=[];
  ws.addEventListener('message',({data})=>{const reply=JSON.parse(data);if(reply.id){const job=pending.get(reply.id);if(job){clearTimeout(job.timer);pending.delete(reply.id);reply.error?job.reject(Error(JSON.stringify(reply.error))):job.resolve(reply.result);}}else if(reply.method==='Runtime.exceptionThrown')errors.push(reply.params.exceptionDetails.text+': '+(reply.params.exceptionDetails.exception?.description??''));});
  ws.addEventListener('close',(event)=>{for(const job of pending.values()){clearTimeout(job.timer);job.reject(Error(`Chrome disconnected (${event.code}: ${event.reason}).`));}pending.clear();});
  const send=(method,params={})=>new Promise((resolve,reject)=>{const key=++id;const timer=setTimeout(()=>{pending.delete(key);reject(Error(`${method} timed out`));},300000);pending.set(key,{resolve,reject,timer});ws.send(JSON.stringify({id:key,method,params}));});
  await send('Runtime.enable');
  await send('Page.enable');
  const loaded=new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Dome page navigation timed out.')),30000);const listener=({data})=>{if(JSON.parse(data).method==='Page.loadEventFired'){clearTimeout(timer);ws.removeEventListener('message',listener);resolve();}};ws.addEventListener('message',listener);});
  await send('Page.navigate',{url});await loaded;
  const evaluate=async(expression)=>{const result=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description??result.exceptionDetails.text);return result.result.value;};
  await evaluate(`new Promise((resolve,reject)=>{const start=performance.now();const check=()=>{if(window.synoDome)resolve(true);else if(performance.now()-start>30000)reject(Error('Dome page failed to load'));else setTimeout(check,50);};check();})`);
  // Transfer large PNG/WAV results in bounded chunks; never send one enormous CDP message.
  const bytes=async(expression)=>{
   const length=await evaluate(`(async()=>{window.__domeTransfer=await (${expression});return window.__domeTransfer.length;})()`),chunks=[];
   for(let at=0;at<length;at+=1048576)chunks.push(Buffer.from(await evaluate(`window.__domeTransfer.slice(${at},${at+1048576})`),'base64'));
   await evaluate('window.__domeTransfer=null');return Buffer.concat(chunks);
  };
  const audioBytes=index=>bytes(`synoDome.audioFile(${index})`),frameBytes=index=>bytes(`synoDome.frame(${index})`);
  return await run({evaluate,send,audioBytes,frameBytes,errors,url});
 }finally{
  ws?.close();if(child&&child.exitCode===null){const stopped=new Promise(resolve=>child.once('exit',resolve));child.kill('SIGTERM');await Promise.race([stopped,new Promise(resolve=>setTimeout(resolve,3000))]);if(child.exitCode===null)child.kill('SIGKILL');}
  await server.close();await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});
 }
}
