import {HYDRA_FUNCTIONS} from './hydra-functions';
/**
 * h[...] — Hydra visual material written inside a syNo score.
 *
 * The text keeps Hydra's chain surface (osc(30 .1).kaleid(4).out()), but it is read as data:
 * identifiers come from Hydra's own function catalogue, values are numbers, arrays,
 * output references or $signals. Nothing is evaluated as JavaScript; the visual layer
 * rebuilds the chain by calling whitelisted synth methods (see visuals/hydra-layer.ts).
 */
export type HydraExpr =
  | {k:'num';v:number}
  | {k:'sig';name:string;from:number;to:number}
  | {k:'bin';op:'+'|'-'|'*'|'/';a:HydraExpr;b:HydraExpr}
  | {k:'neg';a:HydraExpr}
  | {k:'clamp';op:'min'|'max';args:HydraExpr[]}
  | {k:'path';points:HydraExpr[]};
export type HydraArg =
  | HydraExpr
  | {k:'arr';values:number[];methods:{name:string;args:(number|string)[]}[]}
  | {k:'chain';calls:HydraCall[]}
  | {k:'ref';name:string};
export interface HydraCall {name:string;args:HydraArg[];from:number;to:number}
export type HydraStatement =
  | {k:'chain';calls:HydraCall[];out:string;from:number;to:number}
  | {k:'source';id:string;method:'initCam'|'initScreen'|'initImage'|'initVideo';arg?:string}
  | {k:'render';out?:string}
  | {k:'speed';value:number};
export interface HydraProgram {statements:HydraStatement[];signals:string[];text:string}
export interface HydraCue {t:number;dur?:number;memory?:'carry'|'reset';transition?:number;program:HydraProgram;from:number;to:number}

/** One-character signals are primitives (P5); two or more letters name a score expression. */
export const HYDRA_SIGNALS:Record<string,string>={
  o:'onset pulse of every voice, decaying with its release',
  a:'anticipation: rises 0→1 during the 0.5 s before the next written onset',
  x:'sounding centre X (pan)',y:'sounding centre Y (pitch)',z:'sounding centre Z (intensity)',
  p:'pitch of the latest onset, 0 (20 Hz) … 1 (12 kHz)',
  w:'timbre of the latest onset: s 0 · t .25 · a .5 · q .75 · noise / input 1',
  g:'sounding density: gate × volume of all voices, 0–1',
  n:'sounding voices / 48',
  c:'cycle phase 0–1',b:'beat phase 0–1 from the written !b tempo',
  s:'current section index',t:'global score time in seconds',e:'elapsed scene seconds',u:'normalized scene phase 0–1',
  v:'measured output level (RMS)',
  f:'measured spectrum band $f0 (low) … $f7 (high)'
};
export const HYDRA_REFS=new Set(['o0','o1','o2','o3','fold','v']);
// External s0–s3 are camera/screen/image/video; fold and v are separate internal canvas sources.
export const HYDRA_SOURCES=new Set(['s0','s1','s2','s3']);
const SOURCE_INITS=new Set(['initCam','initScreen','initImage','initVideo']);
const ARRAY_METHODS=new Set(['fast','smooth','ease','offset','fit']);
export class HydraError extends Error{constructor(public from:number,public to:number,message:string){super(message);}}

export interface HydraRange {from:number;to:number;text:string;bodyFrom:number;agent?:boolean;directive?:string}

/** Finds h[...] or h&[...][...] at statement starts. Brackets balance; # and // comments inside the body are skipped. */
export function hydraRanges(source:string):HydraRange[]{
  const ranges:HydraRange[]=[];
  const scanBracket=(openAt:number)=>{
    let depth=0;
    for(let i=openAt;i<source.length;i++){
      const d=source[i];
      if(d==='#'||(d==='/'&&source[i+1]==='/')){const line=source.indexOf('\n',i);if(line<0)break;i=line;continue;}
      if(d==='[')depth++;else if(d===']'&&--depth===0)return i;
    }
    return -1;
  };
  for(let at=0;at<source.length;at++){
    const c=source[at];
    if(c==='#'){const end=source.indexOf('\n',at);if(end<0)break;at=end;continue;}
    if(c!=='h'||(at>0&&!/[\s\\]/.test(source[at-1])))continue;
    const isPlain=source[at+1]==='[';
    const isAgent=source[at+1]==='&'&&source[at+2]==='[';
    if(!isPlain&&!isAgent)continue;
    const firstOpen=isAgent?at+2:at+1;
    const firstEnd=scanBracket(firstOpen);
    if(isAgent&&firstEnd>=0&&source[firstEnd+1]==='['){
      const directive=source.slice(firstOpen+1,firstEnd).trim();
      const secondOpen=firstEnd+1;
      const secondEnd=scanBracket(secondOpen);
      ranges.push({
        from:at,
        to:secondEnd<0?source.length:secondEnd+1,
        text:source.slice(secondOpen+1,secondEnd<0?source.length:secondEnd),
        bodyFrom:secondOpen+1-at,
        agent:true,
        ...(directive?{directive}:{})
      });
      at=secondEnd<0?source.length:secondEnd;
    }else{
      ranges.push({
        from:at,
        to:firstEnd<0?source.length:firstEnd+1,
        text:source.slice(firstOpen+1,firstEnd<0?source.length:firstEnd),
        bodyFrom:firstOpen+1-at,
        ...(isAgent?{agent:true}:{})
      });
      at=firstEnd<0?source.length:firstEnd;
    }
  }
  return ranges;
}

type Token={t:'id'|'num'|'sig'|'op';v:string;from:number;to:number;space:boolean;separator:boolean};
function tokenize(text:string,offset:number):Token[]{
  const tokens:Token[]=[];let i=0,space=true,separator=false;
  while(i<text.length){
    const c=text[i];
    if(/\s/.test(c)){space=true;i++;continue;}
    if(c===','||c===';'){space=true;separator=true;i++;continue;}
    if(c==='#'||(c==='/'&&text[i+1]==='/')){while(i<text.length&&text[i]!=='\n')i++;space=true;continue;}
    const from=i;let m:RegExpMatchArray|null;
    if((m=text.slice(i).match(/^(?:\d+(?:\.\d*)?|\.\d+)/))){tokens.push({t:'num',v:m[0],from:offset+from,to:offset+from+m[0].length,space,separator});i+=m[0].length;}
    else if(c==='$'){m=text.slice(i+1).match(/^(?:f[0-7]|[a-z_][A-Za-z_]+(?:\.[oa])?|[a-z])/);if(!m)throw new HydraError(offset+i,offset+i+1,'A $ signal needs a name: $o, $x, $f3 or $bass.o.');tokens.push({t:'sig',v:m[0],from:offset+from,to:offset+from+1+m[0].length,space,separator});i+=1+m[0].length;}
    else if((m=text.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/))){tokens.push({t:'id',v:m[0],from:offset+from,to:offset+from+m[0].length,space,separator});i+=m[0].length;}
    else if('().[]+-*/=>'.includes(c)){tokens.push({t:'op',v:c,from:offset+from,to:offset+from+1,space,separator});i++;}
    else if(c==='"'||c==="'"){const end=text.indexOf(c,i+1);if(end<0)throw new HydraError(offset+i,offset+i+1,'Close the easing name quote.');tokens.push({t:'id',v:text.slice(i+1,end),from:offset+from,to:offset+end+1,space,separator});i=end+1;}
    else throw new HydraError(offset+i,offset+i+1,`Unexpected '${c}' in h[]. Hydra chains, numbers, [arrays] and $signals only.`);
    space=false;separator=false;
  }
  return tokens;
}

export function parseHydra(text:string,offset=0):HydraProgram{
  const tokens=tokenize(text,offset),signals=new Set<string>();let p=0;
  const peek=(k=0)=>tokens[p+k],end=()=>({from:offset+text.length,to:offset+text.length+1});
  const fail=(token:Token|undefined,message:string):never=>{const at=token??end();throw new HydraError(at.from,at.to,message);};
  const expect=(v:string)=>{const token=tokens[p];if(token?.t!=='op'||token.v!==v)fail(token,`Expected '${v}' in h[].`);p++;return token!;};
  const isOp=(v:string,token=tokens[p])=>token?.t==='op'&&token.v===v;
  const fold=(e:HydraExpr):HydraExpr=>{if(e.k==='neg'&&e.a.k==='num')return {k:'num',v:-e.a.v};if(e.k==='bin'&&e.a.k==='num'&&e.b.k==='num'){const a=e.a.v,b=e.b.v;return {k:'num',v:e.op==='+'?a+b:e.op==='-'?a-b:e.op==='*'?a*b:b===0?0:a/b};}return e;};
  // A space before a sign that touches its digit starts a new argument: osc(30 -0.1) has two arguments.
  const binary=(ops:string)=>{const token=tokens[p];if(token?.t!=='op'||token.separator||!ops.includes(token.v))return undefined;const next=tokens[p+1];if(token.space&&next&&!next.space&&token.v==='-')return undefined;return token.v as '+'|'-'|'*'|'/';};
  function primary():HydraExpr{
    const token=tokens[p];
    if(!token)fail(token,'Expected a value in h[].');
    if(token!.t==='num'){p++;return {k:'num',v:Number(token!.v)};}
    if(token!.t==='sig'){p++;const name=token!.v;if(name.length===1&&!HYDRA_SIGNALS[name]||name==='f')fail(token,`Unknown signal $${name}. Use ${Object.keys(HYDRA_SIGNALS).map(s=>s==='f'?'$f0…$f7':'$'+s).join(' ')} or $name for a score expression.`);signals.add(name);return {k:'sig',name,from:token!.from,to:token!.to};}
    if(isOp('(')){p++;const e=expr();expect(')');return e;}
    if(isOp('-')){p++;return fold({k:'neg',a:primary()});}
    if(token.t==='id'&&(token.v==='min'||token.v==='max')&&isOp('(',tokens[p+1])){
      const op=token.v as 'min'|'max';p++;expect('(');const args:HydraExpr[]=[];
      while(tokens[p]&&!isOp(')')){args.push(expr());if(args.length>8)fail(tokens[p],'min and max take at most 8 values.');}
      if(args.length<2)fail(token,'min and max need at least two values.');expect(')');
      if(args.every(a=>a.k==='num')){const values=args.map(a=>a.k==='num'?a.v:0);return {k:'num',v:op==='min'?Math.min(...values):Math.max(...values)};}
      return {k:'clamp',op,args};
    }
    return fail(token,`Expected a number or $signal, found '${token!.v}'.`);
  }
  function term():HydraExpr{let a=primary();for(let op=binary('*/');op;op=binary('*/')){p++;a=fold({k:'bin',op,a,b:primary()});}return a;}
  function sum():HydraExpr{let a=term();for(let op=binary('+-');op;op=binary('+-')){p++;a=fold({k:'bin',op,a,b:term()});}return a;}
  function expr():HydraExpr{
    const first=sum();if(!isOp('>')||tokens[p].separator)return first;const points=[first];
    while(isOp('>')&&!tokens[p].separator){p++;if(tokens[p]?.separator)fail(tokens[p],'Write a path value after > before separating arguments.');points.push(sum());if(points.length>16)fail(tokens[p-1],'Hydra paths accept at most 16 values.');}
    if(points.some(e=>e.k==='num'&&!Number.isFinite(e.v)))fail(tokens[p-1],'Hydra path values must be finite.');
    signals.add('u');return {k:'path',points};
  }
  function array():HydraArg{
    expect('[');const values:number[]=[];
    while(tokens[p]&&!isOp(']')){const e=expr();if(e.k!=='num')fail(tokens[p-1],'Hydra arrays hold numbers; place $signals outside the array.');values.push((e as {v:number}).v);if(values.length>64)fail(tokens[p],'At most 64 array values.');}
    expect(']');if(!values.length)fail(tokens[p-1],'An array needs at least one value.');
    const methods:{name:string;args:(number|string)[]}[]=[];
    while(isOp('.')&&tokens[p+1]?.t==='id'&&ARRAY_METHODS.has(tokens[p+1].v)){p++;const name=tokens[p++].v;expect('(');const args:(number|string)[]=[];while(tokens[p]&&!isOp(')')){if(tokens[p].t==='id'&&name==='ease'){args.push(tokens[p++].v);continue;}const e=expr();if(e.k!=='num')fail(tokens[p-1],'Array methods take numbers.');args.push((e as {v:number}).v);}expect(')');methods.push({name,args});}
    return {k:'arr',values,methods};
  }
  function argument():HydraArg{
    const token=tokens[p];
    if(isOp('['))return array();
    if(token?.t==='id'&&(token.v==='min'||token.v==='max'))return expr();
    if(token?.t==='id'&&(HYDRA_REFS.has(token.v)||HYDRA_SOURCES.has(token.v))){p++;return {k:'ref',name:token.v};}
    if(token?.t==='id'&&/^[os]\d+$/.test(token.v))fail(token,`Unknown buffer ${token.v}. Outputs are o0–o3, external sources s0–s3, internal sources are fold (FOLD) and v (native visual master).`);
    if(token?.t==='id'){return {k:'chain',calls:chain()};}
    return expr();
  }
  function call(kind:'head'|'link'):HydraCall{
    const token=tokens[p];if(token?.t!=='id')fail(token,kind==='head'?'Start a chain with a Hydra source: osc, noise, voronoi, shape, gradient, solid, src or prev.':'Expected a Hydra transform after the dot.');
    const name=token!.v,entry=HYDRA_FUNCTIONS[name];p++;
    if(kind==='head'&&entry?.[0]!=='src')fail(token,`'${name}' is not a Hydra source. Start with osc, noise, voronoi, shape, gradient, solid, src or prev.`);
    if(kind==='link'&&name!=='out'&&(!entry||entry[0]==='src'))fail(token,`'${name}' is not a Hydra transform.`);
    const args:HydraArg[]=[];
    if(isOp('(')){p++;while(tokens[p]&&!isOp(')'))args.push(argument());expect(')');}
    else if(name!=='prev')fail(tokens[p],`Hydra calls need parentheses: ${name}().`);
    const result={name,args,from:token!.from,to:tokens[p-1].to};
    if(name==='out'){if(args.length>1||args[0]&&args[0].k!=='ref'||args[0]?.k==='ref'&&!/^o[0-3]$/.test(args[0].name))fail(token,'out() takes one output: o0, o1, o2 or o3.');return result;}
    if(name==='src'){if(args.length!==1||args[0].k!=='ref'&&args[0].k!=='chain')fail(token,'src() takes o0–o3, an external source s0–s3, fold (FOLD), or v (the native visual master).');return result;}
    const [kindName,floats]=entry!,texture=kindName==='combine'||kindName==='combineCoord';
    if(texture&&(!args[0]||args[0].k!=='chain'&&args[0].k!=='ref'))fail(token,`${name}() first takes a texture: a chain, o0–o3 or src(fold).`);
    args.slice(texture?1:0).forEach(arg=>{if(arg.k==='chain'||arg.k==='ref')fail(token,`${name}() takes a texture only as its first argument.`);});
    if(args.length>floats+(texture?1:0))fail(token,`${name}() takes at most ${floats+(texture?1:0)} argument${floats+(texture?1:0)===1?'':'s'}.`);
    return result;
  }
  function chain():HydraCall[]{const calls=[call('head')];while(isOp('.')){p++;calls.push(call('link'));if(calls.length>48)fail(tokens[p],'A Hydra chain holds at most 48 calls.');}return calls;}
  const statements:HydraStatement[]=[];
  while(p<tokens.length){
    const token=tokens[p];
    if(token.t==='id'&&token.v==='render'){p++;expect('(');let out:string|undefined;if(tokens[p]?.t==='id'){const ref=tokens[p++];if(!/^o[0-3]$/.test(ref.v))fail(ref,'render() shows o0–o3, or all four without an argument.');out=ref.v;}expect(')');statements.push({k:'render',...(out?{out}:{})});continue;}
    if(token.t==='id'&&(token.v==='speed'||token.v==='bpm')&&isOp('=',tokens[p+1])){if(token.v==='bpm')fail(token,'Hydra follows the written syNo tempo !b; bpm= is not used.');p+=2;const e=expr();if(e.k!=='num'||e.v<0||e.v>16)fail(tokens[p-1],'speed= takes a number from 0 to 16.');statements.push({k:'speed',value:(e as {v:number}).v});continue;}
    if(token.t==='id'&&HYDRA_SOURCES.has(token.v)&&isOp('.',tokens[p+1])){
      const id=token.v;p+=2;const m=tokens[p];
      if(m?.t!=='id'||!SOURCE_INITS.has(m.v))fail(m,`An external source takes .initCam(), .initScreen(), .initImage("url") or .initVideo("url"), not '${m?.v??''}'.`);
      const method=m.v as 'initCam'|'initScreen'|'initImage'|'initVideo';p++;expect('(');
      let arg:string|undefined;
      if(method==='initImage'||method==='initVideo'){const a=tokens[p];if(a?.t!=='id'||!/^https?:\/\//.test(a.v))fail(a,`${method} needs a URL in quotes, e.g. ${method}("https://host/file").`);arg=a.v;p++;}
      else if(tokens[p]&&!isOp(')')){const a=tokens[p];if(a?.t!=='num')fail(a,`${method}() takes no argument${method==='initCam'?' or a camera index':''}.`);arg=a.v;p++;}
      expect(')');statements.push({k:'source',id,method,...(arg!==undefined?{arg}:{})});continue;
    }
    const from=token.from,calls=chain(),last=calls.at(-1)!;
    let out='o0';if(last.name==='out'){calls.pop();const ref=last.args[0];if(ref?.k==='ref')out=ref.name;}
    if(!calls.length)fail(token,'out() needs a chain before it.');
    statements.push({k:'chain',calls,out,from,to:tokens[p-1].to});
    if(statements.length>16)fail(token,'At most 16 Hydra statements per h[].');
  }
  if(!statements.some(s=>s.k==='chain'))fail(tokens[0],'h[] needs at least one Hydra chain, e.g. h[osc(30 .1 1).out()].');
  return {statements,signals:[...signals],text};
}

/** Evaluate data-only expressions; signal values and the path clock come from the caller. */
export function evaluateHydraExpr(e:HydraExpr,read:(name:string)=>number):number{
  switch(e.k){case 'path':{const phase=Math.max(0,Math.min(1,read('u')))*(e.points.length-1),index=Math.min(e.points.length-2,Math.floor(phase)),a=evaluateHydraExpr(e.points[index],read),b=evaluateHydraExpr(e.points[index+1],read);return a+(b-a)*(phase-index);}case 'num':return e.v;case 'sig':return read(e.name);case 'neg':return -evaluateHydraExpr(e.a,read);
    case 'clamp':{const values=e.args.map(a=>evaluateHydraExpr(a,read));return e.op==='min'?Math.min(...values):Math.max(...values);}
    default:{const a=evaluateHydraExpr(e.a,read),b=evaluateHydraExpr(e.b,read);return e.op==='+'?a+b:e.op==='-'?a-b:e.op==='*'?a*b:b===0?0:a/b;}}
}
export function activeHydraCue(cues:HydraCue[]|undefined,time:number){if(!cues?.length)return undefined;let active=cues[0];for(const cue of cues)if(cue.t<=time+1e-9)active=cue;return active;}

/** Traverse parsed texture inputs, never source strings or arbitrary JavaScript. */
export function hydraReads(program:HydraProgram,source:string):boolean {
 const argument=(arg:HydraArg):boolean=>arg.k==='ref'?arg.name===source:arg.k==='chain'?arg.calls.some(call=>call.args.some(argument)):false;
 return program.statements.some(statement=>statement.k==='chain'&&statement.calls.some(call=>call.args.some(argument)));
}
