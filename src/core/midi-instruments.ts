/** Extract `instA=sm1.nvm1.v`-style live MIDI instrument templates.
 *
 * Each field token is replaced by a same-length numeric sentinel valid in its
 * parameter context. The parser compiles the definition as an ordinary sound;
 * the engine later maps every sentinel to the value of that MIDI field at
 * note-on. Same-length replacement keeps source offsets stable. */
import type {MidiFieldBinding, MidiFieldName} from './midi-fields';
import {SAMPLE_INSTRUMENT_HEADS,instrumentHead,matchSampleSelector,sampleSelectorTokens} from './internal-samples';

export interface MidiInstrumentSource {
  name: string;
  channel: number;
  velocityFromKey: boolean;
  gateFromKey: boolean;
  fields: MidiFieldBinding[];
  /** Set when the generator is a folder-backed sample head. */
  sample?: {fixedLayer?: string; preferredBank?: string};
}

export interface ExtractedMidiSource {
  source: string;
  instruments: MidiInstrumentSource[];
}

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const GENERATORS = [...new Set([...SAMPLE_INSTRUMENT_HEADS, 's', 't', 'a', 'q'])]
  .sort((left, right) => right.length - left.length)
  .map(escapeRegExp)
  .join('|');
const DEFINITION = new RegExp(`^([ \\t]*)([A-Za-z_][A-Za-z0-9_]*)[ \\t]*=[ \\t]*(${GENERATORS})([^\\n]*)$`, 'gm');
const FIELD = /m(\d{1,2})(?:\.(cc\d{1,3}|n|N|v|V|g|c|b|B|a|A|p)|(n|v|g))(!)?/g;

type Context = 'freq'|'volume'|'gate'|'pan'|'filter'|'reverb'|'delay'|'index'|'chop'|'value';
const BASES: Record<Exclude<Context,'freq'>, number> = {volume:0,gate:1,pan:.2,filter:2,reverb:3,delay:4,index:5,chop:6,value:7};

function contextAt(line: string, index: number, headEnd?: number): Context {
  if (headEnd !== undefined && index >= headEnd && line.slice(headEnd, index).trim() === '') return 'freq';
  let at=index-1;
  while(at>=0&&/[ \t]/.test(line[at]))at--;
  const ch=line[at];
  if(ch==="'")return 'gate';
  if(ch==='v')return 'volume';
  if('staq'.includes(ch))return 'freq';
  if(ch==='p')return 'pan';
  if(ch==='f')return 'filter';
  if(ch==='r')return 'reverb';
  if(ch==='d')return 'delay';
  if(ch==='i')return 'index';
  if(ch==='h')return 'chop';
  return 'value';
}

function sentinel(context: Context, index: number, length: number): string {
  if(context==='freq'){
    if(length<=3)return String(300+index).slice(0,3);
    const decimals=length-3;
    return (30+index*10**(-decimals)).toFixed(decimals);
  }
  const decimals=Math.max(1,length-2);
  return (BASES[context]+index*10**(-decimals)).toFixed(decimals);
}

function insideBrackets(line: string, index: number): boolean {
  let depth=0;
  for(let at=0;at<index;at++){if(line[at]==='[')depth++;else if(line[at]===']')depth--;}
  return depth>0;
}

export function extractMidiInstrumentSources(source: string): ExtractedMidiSource {
  const instruments: MidiInstrumentSource[] = [];
  const next = source.replace(DEFINITION, (line, _indent, name, generator, rest) => {
    const fields: MidiFieldBinding[] = [];
    let channel: number | undefined;
    let velocityFromKey=false,gateFromKey=false;
    const headEnd=line.length-rest.length;
    const head=instrumentHead(generator);
    let materialStart=headEnd;
    if(head){
      const tokens=sampleSelectorTokens(head.instrument);
      let at=materialStart;
      for(;;){
        while(line[at]===' '||line[at]==='\t')at++;
        const selector=matchSampleSelector(line,at,tokens);
        if(!selector)break;
        at+=selector.length;
      }
      if(line[at]==='_')at++;
      materialStart=at;
    }
    const replaced=line.replace(FIELD,(token,channelText,dotted,compact,bang,offset)=>{
      if(insideBrackets(line,offset))return token;
      const ch=Number(channelText);
      if(ch<1||ch>16)return token;
      if(channel===undefined)channel=ch;
      if(channel!==ch)return token;
      const field=(dotted??compact) as MidiFieldName;
      const invert=bang==='!';
      if(field==='v'||field==='V')velocityFromKey=true;
      if(field==='g')gateFromKey=true;
      const context=contextAt(line,offset,materialStart);
      const value=sentinel(context,fields.length,token.length);
      fields.push({sentinel:Number(value),field,invert,param:context});
      return value.padEnd(token.length,'0').slice(0,token.length);
    });
    if(!fields.length||channel===undefined)return line;
    const sample=head?{
      ...(head.fixedLayer!==undefined?{fixedLayer:head.fixedLayer}:{}),
      ...(head.preferredBank!==undefined?{preferredBank:head.preferredBank}:{})
    }:undefined;
    instruments.push({name,channel,velocityFromKey,gateFromKey,fields,...(sample?{sample}:{})});
    // A live velocity field needs a default gate before 'arp; the written
    // duration is optional in the source, so add the default one here.
    const arpAt=rest.search(/'\s*arp/i);
    const explicitBeforeArp=arpAt>=0&&/'\s*[0-9]/.test(rest.slice(0,arpAt));
    return velocityFromKey&&!gateFromKey&&arpAt>=0&&!explicitBeforeArp?replaced.replace(/(\s*)'arp/i,"$1'1'arp"):replaced;
  });
  return {source:instruments.length?next:source,instruments};
}
