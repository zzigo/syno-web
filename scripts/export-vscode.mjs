// SPDX-License-Identifier: 0BSD
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';

const root=new URL('../',import.meta.url),extension=new URL('extensions/vscode/',root),output=new URL('output/vscode/',root);
const json=async(path,value)=>writeFile(new URL(path,extension),JSON.stringify(value,null,2)+'\n');
for(const dir of ['generated/','syntaxes/','themes/','dist/'])await mkdir(new URL(dir,extension),{recursive:true});
await mkdir(output,{recursive:true});
const css=(await readFile(new URL('src/style.css',root),'utf8')).replace(/\/\*[\s\S]*?\*\//g,'');
const variables=Object.fromEntries([...css.matchAll(/(--[\w-]+)\s*:\s*(#[a-fA-F0-9]{3,8})/g)].map(m=>[m[1],m[2]]));
const rules=[];
for(const match of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)){
 const color=match[2].match(/(?:^|;)\s*color\s*:\s*(#[\da-fA-F]{3,8}|var\(--[\w-]+\))/)?.[1];
 if(!color)continue;
 for(const selector of match[1].split(',')){
  const normalized=selector.trim().replace(/\s+/g,'');
  if(!/^(?:\.syno-[\w-]+)+$/.test(normalized))continue;
  const classes=[...normalized.matchAll(/\.syno-([\w-]+)/g)].map(m=>m[1]);
  const foreground=color.startsWith('var(')?variables[color.slice(4,-1)]:color;
  if(foreground)rules.push({classes,foreground,bold:/font-weight\s*:\s*(?:[6-9]00|bold)/.test(match[2]),italic:/font-style\s*:\s*italic/.test(match[2])});
 }
}
const roles=[...new Set(rules.flatMap(r=>r.classes))].filter(r=>!['world','visual','world-region','visual-region','sounding'].includes(r)).sort();
const camel=text=>text.replace(/(^|[-:])([a-z])/g,(_,separator,letter)=>letter.toUpperCase());
const bases={comment:'comment.line.number-sign',atom:'support.function',process:'keyword.control',modifier:'storage.modifier',number:'constant.numeric',frequency:'constant.numeric.frequency',intensity:'constant.numeric.intensity',timeshift:'constant.numeric.time',name:'entity.name.function',pitch:'constant.other.pitch',note:'constant.other.note',midi:'constant.numeric.midi',message:'keyword.other.directive',punctuation:'punctuation.separator',variable:'variable.other',hydra:'support.function.hydra','hydra-signal':'variable.other.signal',directive:'string.unquoted.directive',agent:'keyword.control.agent',clef:'storage.type.clef',repo:'string.other.link'};
bases.builtin='support.function.builtin';bases['math-operator']='keyword.operator.arithmetic';
const scope=(domain,role)=>`${bases[role]??'support.other.'+role}.syno${domain==='audio'?'':'.'+domain}`;
function opaque(hex,background){
 if(hex.length!==9)return hex;
 const alpha=parseInt(hex.slice(7),16)/255;
 return '#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*alpha+parseInt(background.slice(i,i+2),16)*(1-alpha)).toString(16).padStart(2,'0')).join('');
}
const palette={};
for(const domain of ['audio','visual','world'])for(const role of roles){
 const classes=new Set([role,...(domain==='audio'?[]:[domain])]);let winner;
 for(const rule of rules)if(rule.classes.every(c=>classes.has(c))&&(!winner||rule.classes.length>=winner.classes.length))winner=rule;
 if(!winner)continue;
 palette[`${domain}:${role}`]={id:'syno'+camel(`${domain}:${role}`),scope:scope(domain,role),foreground:opaque(winner.foreground,domain==='visual'?'#241322':domain==='world'?'#081627':'#0d1414'),bold:winner.bold,italic:winner.italic};
}
await json('generated/palette.json',palette);
const match=(name,regex)=>({name,match:regex});
const include=name=>({include:'#'+name});
const number=String.raw`[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?`;
const comment=match(scope('audio','comment'),String.raw`(?<![a-gA-G])#.*$`);
const punctuation=match(scope('audio','punctuation'),String.raw`[><^:*/,=+!?~|&_-]`);
const literal=(begin,name)=>({begin,end:String.raw`\]`,name,patterns:[{begin:String.raw`\[`,end:String.raw`\]`,patterns:[include('literal-brackets')]}]});
const grammar={name:'syNo',scopeName:'source.syno',fileTypes:['syn'],patterns:[include('root')],repository:{
 root:{patterns:[comment,include('literals'),include('visual'),include('world'),include('hydra'),include('talea'),include('formula'),include('sequence'),
  match('entity.name.section.syno',String.raw`;\s*<[^>\r\n]*>`),
  match(scope('audio','timeshift'),String.raw`;(?:[nb]?\d+(?:\.\d*)?)?`),
  match(scope('audio','message'),String.raw`![A-Za-z]+`),
  {match:String.raw`(?<![A-Za-z_])([staqnikjz])(_?)(?=[\d?.\[&*+\-])`,captures:{1:{name:scope('audio','atom')},2:{name:scope('audio','modifier')}}},
  match(scope('audio','process'),String.raw`[A-Z]`),
  match(scope('audio','modifier'),String.raw`(?:fh|fb|[vpfdrheiwjo])(?=[\d?.\[&*+\-])`),
  match(scope('audio','timeshift'),String.raw`'(?:[nbo])?`),
  match(scope('audio','hydra-signal'),String.raw`\$[A-Za-z_][\w.]*`),
  match(scope('audio','number'),number),
  match(scope('audio','name'),String.raw`[a-z_][A-Za-z_0-9]*`),punctuation,
  {begin:'\\(',end:'\\)',patterns:[include('root')]},{begin:'\\{',end:'\\}',patterns:[include('root')]}
 ]},
 literals:{patterns:[literal(String.raw`(?:l_?|!t(?:itle)?)\[`,'string.unquoted.syno'),literal(String.raw`&(?:\d+)?\[`,'string.unquoted.directive.syno'),{begin:'"',end:'"',name:'string.quoted.double.syno'}]},
 'literal-brackets':{begin:'\\[',end:'\\]',patterns:[include('literal-brackets')]},
 visual:{begin:String.raw`(?<![A-Za-z_])v\[`,beginCaptures:{0:{name:scope('visual','message')}},end:'\\]',name:'meta.visual.syno',patterns:[include('visual-formula'),include('visual-reference'),include('visual-values'),{begin:'\\[',end:'\\]',patterns:[include('visual-values'),include('visual-brackets')]}]},
 'visual-formula':{begin:String.raw`\[=`,end:String.raw`\]`,patterns:[include('visual-formula-body')]},
 'visual-reference':{begin:String.raw`\[(?=[a-z_])`,end:String.raw`\]`,patterns:[match(scope('visual','name'),String.raw`[a-z_][A-Za-z_0-9]*`)]},
 'visual-formula-body':{patterns:[match(scope('visual','hydra-signal'),String.raw`\$[a-z][A-Za-z_0-9]*`),match(scope('visual','number'),number),match(scope('visual','builtin'),String.raw`(?<![A-Za-z_])(?:sin|cos|abs|min|max|clip)(?=\s*\()`),match(scope('visual','number'),String.raw`\b(?:pi|tau)\b`),match(scope('visual','name'),String.raw`[a-z_][A-Za-z_0-9]*`),match(scope('visual','math-operator'),String.raw`[+*/^|\-]`),match(scope('visual','punctuation'),String.raw`[^\s\[\]]`)]},
 'visual-brackets':{begin:'\\[',end:'\\]',patterns:[include('visual-values'),include('visual-brackets')]},
 'visual-values':{patterns:[match(scope('visual','comment'),'#.*$'),match(scope('visual','hydra-signal'),String.raw`\$[A-Za-z_][\w.]*`),match(scope('visual','process'),'[A-Z]'),match(scope('visual','atom'),'[snpb]'),match(scope('visual','phase-modulation'),':'),match(scope('visual','audio-send'),'!'),match(scope('visual','timeshift'),"'"),match(scope('visual','number'),number),match(scope('visual','modifier'),'[a-z]'),match(scope('visual','punctuation'),String.raw`[^\s\[\]]`)]},
 world:{begin:String.raw`(?<![A-Za-z_])x\[`,beginCaptures:{0:{name:scope('world','message')}},end:'\\]',name:'meta.world.syno',patterns:[include('world-values'),include('world-brackets')]},
 'world-brackets':{begin:'\\[',end:'\\]',patterns:[include('world-values'),include('world-brackets')]},
 'world-values':{patterns:[match(scope('world','comment'),'#.*$'),match(scope('world','name'),'[A-Za-z_][A-Za-z_0-9]*'),match(scope('world','size'),number),match(scope('world','punctuation'),String.raw`[^\s\[\]]`)]},
 hydra:{begin:String.raw`(?<![A-Za-z_])h\[`,beginCaptures:{0:{name:scope('audio','message')}},end:'\\]',name:'meta.hydra.syno',patterns:[include('hydra-values'),include('hydra-brackets')]},
 'hydra-brackets':{begin:'\\[',end:'\\]',patterns:[include('hydra-values'),include('hydra-brackets')]},
 'hydra-values':{patterns:[match(scope('audio','comment'),String.raw`(?:#|//).*$`),{begin:'["\x27]',end:'["\x27]',name:'string.quoted.syno'},match(scope('audio','hydra-signal'),String.raw`\$[A-Za-z_][\w.]*`),match(scope('audio','number'),number),match(scope('audio','hydra'),'[A-Za-z_][A-Za-z_0-9]*'),match(scope('audio','punctuation'),String.raw`[^\s\[\]]`)]},
 talea:{begin:String.raw`'\[`,end:'\\]',name:'meta.talea.syno',patterns:[comment,match(scope('audio','intensity'),'X'),match(scope('audio','atom'),'x'),match(scope('audio','timeshift'),'[._~]'),match(scope('audio','number'),number),include('talea-brackets'),punctuation]},
 'talea-brackets':{begin:'\\[',end:'\\]',patterns:[include('talea-brackets'),match(scope('audio','atom'),'[xX]'),match(scope('audio','timeshift'),'[._~]'),match(scope('audio','number'),number)]},
 formula:{begin:String.raw`\[=`,end:String.raw`\]`,name:'meta.formula.syno',patterns:[include('formula-body')]},
 'formula-body':{patterns:[{begin:String.raw`\[`,end:String.raw`\]`,patterns:[include('formula-body')]},match(scope('audio','hydra-signal'),String.raw`\$[a-z][A-Za-z_0-9]*`),match(scope('audio','number'),number),match(scope('audio','builtin'),String.raw`(?<![A-Za-z_])(?:sin|cos|abs|min|max|clip|lag|lp|hp|follow|edge|decay|hold|since|interval|fh|f|e)(?=\s*\()`),match(scope('audio','number'),String.raw`\b(?:pi|tau)\b`),match(scope('audio','name'),String.raw`[a-z_][A-Za-z_0-9]*`),match(scope('audio','math-operator'),String.raw`[+*/^|\-]`),punctuation]},
 sequence:{begin:'\\[',end:'\\]',name:'meta.sequence.syno',patterns:[comment,include('formula'),include('sequence'),{begin:'"',end:'"',name:'string.quoted.double.syno'},match(scope('audio','clef'),String.raw`\b[nmc](?=[\s\d])`),match(scope('audio','note'),String.raw`\b[a-gA-G][#b]?-?\d*`),match(scope('audio','number'),number),match(scope('audio','atom'),'[A-Za-z_][A-Za-z_0-9]*'),punctuation]}
}};
await json('syntaxes/syno.tmLanguage.json',grammar);
const styles=Object.values(palette);
await json('themes/syno-dark-color-theme.json',{
 name:'syNo Dark',type:'dark',semanticHighlighting:true,
 colors:{'editor.background':'#0d1414','editor.foreground':'#c8d2cd','editorLineNumber.foreground':'#4f6659','editorCursor.foreground':'#b6f29a','editor.selectionBackground':'#324638','sideBar.background':'#0b1011','activityBar.background':'#0b1011','statusBar.background':'#132019'},
 tokenColors:[...styles.map(s=>({scope:s.scope,settings:{foreground:s.foreground,fontStyle:[s.bold?'bold':'',s.italic?'italic':''].filter(Boolean).join(' ')}})),{scope:'entity.name.section.syno',settings:{foreground:'#c9b483'}}],
 semanticTokenColors:Object.fromEntries(styles.map(s=>[s.id,{foreground:s.foreground,bold:s.bold,italic:s.italic}]))
});
const manifest={name:'syno-syntax',displayName:'syNo Syntax',description:'syNo score highlighting, with native visual, WORLD and Hydra domains.',version:'0.1.0',publisher:'syno',license:'0BSD',engines:{vscode:'^1.85.0'},categories:['Programming Languages','Themes'],main:'./extension.cjs',activationEvents:['onLanguage:syno'],capabilities:{untrustedWorkspaces:{supported:true},virtualWorkspaces:true},contributes:{
 languages:[{id:'syno',aliases:['syNo','syno'],extensions:['.syn'],configuration:'./language-configuration.json'}],
 grammars:[{language:'syno',scopeName:'source.syno',path:'./syntaxes/syno.tmLanguage.json'}],
 themes:[{label:'syNo Dark',uiTheme:'vs-dark',path:'./themes/syno-dark-color-theme.json'}],
 semanticTokenTypes:styles.map(s=>({id:s.id,description:`syNo ${s.id.slice(4)} token`})),
 semanticTokenScopes:[{language:'syno',scopes:Object.fromEntries(styles.map(s=>[s.id,[s.scope]]))}],
 configurationDefaults:{'[syno]':{'editor.semanticHighlighting.enabled':true}},
 configuration:{title:'syNo',properties:{'syno.domainBackgrounds':{type:'boolean',default:true,description:'Tint native v[] and WORLD x[] domains.'}}},
 colors:[{id:'syno.visualBackground',description:'Native v[] domain background.',defaults:{dark:'#241322',light:'#f5eaf3',highContrast:null,highContrastLight:null}},{id:'syno.worldBackground',description:'WORLD x[] domain background.',defaults:{dark:'#081627',light:'#eaf0fa',highContrast:null,highContrastLight:null}}]
}};
await json('package.json',manifest);
await copyFile(new URL('LICENSE',root),new URL('LICENSE',extension));
await copyFile(new URL('THIRD_PARTY_NOTICES.md',root),new URL('THIRD_PARTY_NOTICES.md',extension));
const bundle=await build({entryPoints:[fileURLToPath(new URL('src/lexer.ts',extension))],outfile:fileURLToPath(new URL('dist/lexer.cjs',extension)),bundle:true,platform:'node',format:'cjs',target:'node18',minify:true,legalComments:'external',metafile:true,define:{'import.meta.url':'"file:///syno-syntax/lexer.cjs"'}});
const dependencies=new Set(Object.values(bundle.metafile.outputs).flatMap(output=>Object.entries(output.inputs).filter(([,input])=>input.bytesInOutput>0).map(([path])=>path.match(/node_modules\/((?:@[^/]+\/)?[^/]+)/)?.[1]).filter(Boolean)));
await mkdir(new URL('licenses/',extension),{recursive:true});
for(const dependency of dependencies){
 let copied=false;
 for(const name of ['LICENSE','LICENSE.txt','LICENSE.md','license','license.txt']){
  try{await copyFile(new URL(`node_modules/${dependency}/${name}`,root),new URL(`licenses/${dependency.replace(/[@/]/g,'-')}.txt`,extension));copied=true;break;}catch(error){if(error.code!=='ENOENT')throw error;}
 }
 if(!copied)throw Error(`Missing bundled dependency license: ${dependency}`);
}
console.log(`Generated ${styles.length} contextual token styles and the shared lexer.`);
if(!process.argv.includes('--no-vsix')){
 const destination=fileURLToPath(new URL(`syno-syntax-${manifest.version}.vsix`,output));
 execFileSync('npm',['exec','--yes','--package=@vscode/vsce@4.1.1','--','vsce','package','--no-dependencies','--allow-missing-repository','--out',destination],{cwd:fileURLToPath(extension),stdio:'inherit'});
 console.log(destination);
}
