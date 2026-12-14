import {CONTROL_FUNCTION_NAMES} from './control-functions';
// SPDX-License-Identifier: 0BSD
import {VISUAL_COMMAND_INFO} from '../visuals/native-reference';
import type {HelpSection} from './help-content';
import {LANGUAGE_CATALOG} from './language-catalog.generated';
import {HYDRA_FUNCTIONS} from './hydra-functions';
import {HYDRA_SIGNALS} from './hydra';
import {compile} from './parser';
import {contextCommandAt} from './context-command';
import {syntaxSpans} from '../editor/syntax';
import {worldRanges} from '../packages/world/ranges';
import {visualRanges} from '../visuals/visual-ranges';
import {hydraRanges} from './hydra';
import {SIGNAL_FUNCTION_NAMES,SIGNAL_FUNCTION_ALIASES,SIGNAL_FUNCTION_INFO} from './signal-functions';

export interface CommandReference {section:string;topic:string;chapter:number;example:string;direct?:boolean}
export interface HelpCommand {id:string;command:string;domain:string;kind:string;aliasOf?:string;references:CommandReference[]}
export interface CommandGroup {label:string;entries:HelpCommand[]}
export type CommandOrder='asc'|'desc'|'topic';

/** Brief descriptions come from the language catalogue, cursor Help and existing references. */
export function commandSummary(entry:HelpCommand):string{
  const name=(entry.aliasOf??entry.command).replace(/\(\)$/,''),info=entry.domain==='Formula'||entry.domain==='Visual'&&CONTROL_FUNCTION_NAMES.includes(name)?SIGNAL_FUNCTION_INFO[name]:undefined;
  let summary=info?.summary??(entry.domain==='Visual'?VISUAL_COMMAND_INFO[entry.command]:undefined);
  if(!summary&&entry.domain==='Formula')summary=({'+':'Adds two values.','-':'Subtracts or negates values.','*':'Multiplies two values.','/':'Divides one value by another.','^':'Raises a value to a power.'} as Record<string,string>)[entry.command];
  if(!summary&&entry.domain==='Hydra'&&entry.command.endsWith('()')){
    const spec=HYDRA_FUNCTIONS[name];if(spec){const kind={src:'source',coord:'coordinate',color:'color',combine:'image combination',combineCoord:'coordinate modulation'}[spec[0]];summary=`Hydra ${kind} transform with ${spec[1]} numeric inputs.`;}
  }
  if(!summary&&entry.references.every(ref=>ref.direct===false))summary='Dedicated explanation pending; see the family reference.';
  if(!summary&&(entry.domain==='Audio'||entry.domain==='Messages')){
    summary=({'dc':'Undamped comb return: delay in seconds and signed T60, without a dry path.','o':'Sets frequency; o: adds audio-rate exponential pitch modulation in semitones.','w':'Pulse width on q; wet/dry blend on sampled or vocoded voices.','j':'Modal resonance; inside z, frequency jump per pulse.','y':'Vocal-tract synthesis; inside z, leaky phase memory.','x':'Saturation, or stereo cross-feedback inside feedback circuits.','M':'Creates a cloud of regularly or randomly timed grains.','W':'Cuts audio into wavesets and transforms their genome.'} as Record<string,string>)[entry.command];
    const command=contextCommandAt(entry.command,0);
    if(!summary&&command&&!['Message','Named expression','Sound'].includes(command.name))summary=command.name;
  }
  summary??=entry.references[0]?.section.replace(/^Signals \d+ · /,'').replace(/^[^·]+ · /,'')??entry.kind;
  const words=summary.trim().split(/\s+/);return words.length>15?words.slice(0,15).join(' ')+'…':summary;
}
const decode=(text:string)=>text.replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;|&#x27;/g,"'").replace(/&#124;/g,'|').replace(/&amp;/g,'&');
const functions=new Set(SIGNAL_FUNCTION_NAMES);
const operators=new Set(['>','<','^',':',"'",'=',',',';','~','?','_','&','*','+','-','/','|','[',']','(',')','{','}']);
const pair:Record<string,string>={'|':'|…|','[':'[]',']':'[]','(':'()',')':'()','{':'{}','}':'{}'};
const compare=(a:HelpCommand,b:HelpCommand)=>a.command.localeCompare(b.command,'en',{numeric:true,sensitivity:'variant'})||a.domain.localeCompare(b.domain,'en');

/** The index is derived from every trusted Help reference and example, using the editor's lexer.
 * New documented commands and chapter themes require no separate index entry. */
export function buildCommandIndex(sections:readonly HelpSection[]):HelpCommand[]{
  const entries=new Map<string,HelpCommand>(),messages=new Map<string,boolean>();
  const add=(command:string,domain:string,kind:string,section:HelpSection,example:string)=>{
    if(!command)return;
    if(domain==='Messages'){if(!messages.has(command))messages.set(command,!compile(command+'\ns220').diagnostics.some(d=>/^Unknown message/.test(d.message)));if(!messages.get(command))return;}
    const id=domain+':'+command;
    let entry=entries.get(id);
    if(!entry){
      const name=command.replace(/\(\)$/,''),alias=SIGNAL_FUNCTION_ALIASES[name as keyof typeof SIGNAL_FUNCTION_ALIASES];
      entry={id,command,domain,kind,...(domain==='Formula'&&alias?{aliasOf:alias+'()'}:domain==='Formula'&&command==='|…|'?{aliasOf:'abs()'}:{}),references:[]};entries.set(id,entry);
    }
    if(!entry.references.some(r=>r.section===section.title))entry.references.push({section:section.title,topic:section.chapterTitle,chapter:section.chapter,example:example.trim().replace(/\s+/g,' ').slice(0,180)});
  };
  for(const section of sections){
    for(const fragment of section.html.matchAll(/<(code|pre)\b[^>]*>([\s\S]*?)<\/\1>/g)){
      const source=decode(fragment[2]);if(!source.trim())continue;
      if(/^(?:npm |node |python|git |curl |ffmpeg |https?:\/\/)/.test(source.trim()))continue;
      const definitions=new Set([...source.matchAll(/(?:^|[\s;])([a-z_][A-Za-z_0-9]*)\s*=/g)].map(m=>m[1]));
      const world=worldRanges(source),visual=visualRanges(source),hydra=hydraRanges(source);
      const formulas:{from:number;to:number}[]=[];
      for(const start of source.matchAll(/\[=/g)){let end=start.index!+2,depth=1;for(;end<source.length&&depth;end++){if(source[end]==='[')depth++;if(source[end]===']')depth--;}formulas.push({from:start.index!,to:end});}
      const inside=(at:number,ranges:{from:number;to:number}[])=>ranges.some(r=>at>=r.from&&at<r.to);
      const topicDomain=section.domain??(/Native|native|domemaster|Dome/.test(section.title)?'Visual':/Hydra/.test(section.title)?'Hydra':decode(section.html).includes('x[')?'WORLD':'Audio');
      const domainAt=(at:number)=>inside(at,visual)?'Visual':inside(at,formulas)?'Formula':inside(at,world)?'WORLD':inside(at,hydra)?'Hydra':fragment[1]==='code'?topicDomain:'Audio';
      for(const span of syntaxSpans(source)){
        const token=source.slice(span.from,span.to),role=span.cls.replace('syno-',''),domain=domainAt(span.from);
        if(['comment','number','frequency','intensity','pitch','note','midi','repo','directive'].includes(role)&&!(role==='intensity'&&token==='v'))continue;
        if(role==='builtin'){add(token+'()',domain==='Visual'?'Visual':'Formula','Function',section,source);continue;}
        if(role==='math-operator'){add(token==='|'?'|…|':token,domain==='Visual'?'Visual':'Formula','Operator',section,source);continue;}
        if(role==='message'){const message=token.match(/^![a-z]+/i)?.[0];if(message)add(message,'Messages','Message',section,source);continue;}
        if(['atom','modifier','process','intensity','timeshift','arp','clef','agent','audio-send','phase-modulation'].includes(role)&&token.length<=12){
          const key=role==='timeshift'?token.replace(/[\d.]+.*$/,''):token;
          if(!/^[-.\d]/.test(key))add(key,role==='clef'||role==='arp'?'Sequence':domain,role==='process'?'Process':'Operator',section,source);
        }
        if(role==='punctuation'&&operators.has(token))add(pair[token]??(token==='|'?'|…|':token),domain,'Syntax',section,source);
      }
      // Standalone references and bracket/function heads include keywords in typed sublanguages.
      for(const match of source.matchAll(/!&?[a-z]+|\b([a-z_][A-Za-z_0-9]*)\s*(?=[[(])/g)){
        const word=match[1]??match[0],at=match.index!,domain=domainAt(at);
        if(source.slice(source.lastIndexOf('\n',at)+1,at).trimStart().startsWith('#'))continue;
        if(word.startsWith('!')){add(word,'Messages','Message',section,source);continue;}
        if(definitions.has(word))continue;
        if(functions.has(word)&&(domain==='Formula'||section.chapterTitle==='Signals & arithmetic'))add(word+'()','Formula','Function',section,source);
        else if(['WORLD','Hydra','Visual'].includes(domain))add(word+(source[at+word.length]==='('?'()':'[]'),domain,'Command',section,source);
      }
      if(fragment[1]==='code'){
        const text=source.trim();
        if(topicDomain==='Visual'&&/^\[=/.test(text))add('[=…]','Visual','Control',section,source);
        else if(topicDomain==='Visual'&&/^\[[a-z_][A-Za-z_0-9]*\]$/.test(text))add('[name]','Visual','Control',section,source);
        else if(functions.has(text)&&section.chapterTitle==='Signals & arithmetic')add(text+'()','Formula','Function',section,source);
        else if(/^(?:f[hb]|jc|n[123]|[staq]_?|[GASHRKLMWNUD]|'[nbo]|'arp|'bass|[<>^:;~?&_=])$/.test(text))add(text,topicDomain,'Operator',section,source);
        else if(['WORLD','Hydra','Visual'].includes(topicDomain)&&/^[a-z][A-Za-z_0-9]{1,24}$/.test(text)&&!definitions.has(text))add(text,topicDomain,'Keyword',section,source);
      }
    }
  }
  // Runtime/parser catalogues include valid aliases and functions absent from examples.
  const facts=(command:string,domain:string,kind:string,family:(s:HelpSection)=>boolean)=>{
    if(entries.has(domain+':'+command))return;
    const needle=command.replace(/[()[\]]/g,'');
    const escaped=needle.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    const pattern=new RegExp('(?<![A-Za-z_0-9])'+escaped+'(?![A-Za-z_0-9])');
    const references=sections.filter(section=>family(section)&&pattern.test(decode(section.html)));
    if(references.length){for(const section of references)add(command,domain,kind,section,command);return;}
    const section=sections.find(family)??sections[0];if(!section)return;
    add(command,domain,kind,section,command);
    const entry=entries.get(domain+':'+command);if(entry)entry.references.forEach(ref=>ref.direct=false);
  };
  for(const command of LANGUAGE_CATALOG.messages)facts(command,'Messages','Message',()=>true);
  for(const symbol of LANGUAGE_CATALOG.scoreSymbols)facts(pair[symbol]??symbol,'Audio','Operator',section=>section.chapter<10);
  for(const keyword of LANGUAGE_CATALOG.worldKeywords){if(!entries.has('WORLD:'+keyword+'[]')&&!entries.has('WORLD:'+keyword+'()'))facts(keyword,'WORLD','Keyword',section=>decode(section.html).includes('x[')&&!/Native|native/.test(section.title));}
  for(const name of ['$x','$y','$z','$gen','$born','$energy','$kin'])facts(name,'Visual','Source',section=>section.title==='Growth visuals · shared node excitations');
  for(const name of CONTROL_FUNCTION_NAMES)facts(name+'()','Visual','Function',section=>section.title==='Visual functions · [=] · clocks and paths');
  for(const name of SIGNAL_FUNCTION_NAMES)facts(name+'()','Formula','Function',section=>section.chapterTitle==='Signals & arithmetic');
  for(const name of Object.keys(HYDRA_FUNCTIONS))facts(name+'()','Hydra','Function',section=>/Hydra/.test(section.title));
  for(const name of Object.keys(HYDRA_SIGNALS))facts('$'+name,'Hydra','Source',section=>/Hydra/.test(section.title));
  return [...entries.values()].sort(compare);
}

export function commandGroups(index:readonly HelpCommand[],query='',order:CommandOrder='asc',topic='',domain=''):CommandGroup[]{
  const words=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const selected=index.filter(entry=>(!domain||entry.domain===domain)&&(!topic||entry.references.some(r=>r.topic===topic))&&words.every(word=>[entry.command,entry.domain,entry.aliasOf??'',...entry.references.flatMap(r=>[r.section,r.topic])].join(' ').toLowerCase().includes(word)));
  const sorted=(entries:HelpCommand[])=>entries.sort(compare);
  if(order==='topic')return [...new Set(selected.flatMap(e=>e.references.map(r=>r.topic)))].sort((a,b)=>a.localeCompare(b)).map(label=>({label,entries:sorted(selected.filter(e=>e.references.some(r=>r.topic===label)))}));
  const entries=sorted([...selected]);if(order==='desc')entries.reverse();return [{label:order==='desc'?'Z → A':'A → Z',entries}];
}
