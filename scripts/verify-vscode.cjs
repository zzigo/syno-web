// SPDX-License-Identifier: 0BSD
// Run with VS Code's bundled Node runtime to test its actual TextMate/Oniguruma engines.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..'),extension=path.join(root,'extensions/vscode');
const {lex}=require(path.join(extension,'dist/lexer.cjs'));
const palette=require(path.join(extension,'generated/palette.json'));

async function main(){
 const app=process.env.VSCODE_APP_ROOT??'/Applications/Visual Studio Code.app/Contents/Resources/app';
 const textmate=require(path.join(app,'node_modules.asar/vscode-textmate'));
 const onig=require(path.join(app,'node_modules.asar/vscode-oniguruma'));
 const wasm=fs.readFileSync(path.join(app,'node_modules.asar/vscode-oniguruma/release/onig.wasm'));
 await onig.loadWASM(wasm.buffer.slice(wasm.byteOffset,wasm.byteOffset+wasm.byteLength));
 const raw=JSON.parse(fs.readFileSync(path.join(extension,'syntaxes/syno.tmLanguage.json'),'utf8'));
 const registry=new textmate.Registry({onigLib:Promise.resolve({createOnigScanner:p=>new onig.OnigScanner(p),createOnigString:s=>new onig.OnigString(s)}),loadGrammar:async scope=>scope==='source.syno'?raw:null});
 const grammar=await registry.loadGrammar('source.syno');
 const formula='shape=[=20sin($t)+decay(edge($roll,.5,0),.03)+f(|$roll|,300)+fh($roll,300)+e(1,.03)]';
 const formulaTokens=grammar.tokenizeLine(formula).tokens;
 for(const word of ['sin','decay','edge','f','fh','e']){const at=formula.indexOf(word+'(');assert.ok(formulaTokens.some(t=>t.startIndex<=at&&t.endIndex>=at+word.length&&t.scopes.includes('support.function.builtin.syno')),word);}
 assert.notEqual(palette['audio:builtin'].foreground,palette['audio:name'].foreground);
 assert.ok(lex(formula).tokens.some(t=>t.type===palette['audio:builtin'].id));
 const sample=[
  '# 🎼 UTF-16 and CRLF',
  '!t[Sharp # stays literal]',
  'melody=(s_[n4 c# d f a]\'[X . x _]\'5)',
  "v[S6((s!12:s3i0>4v0>7>0'10)W.1(s5'10))]",
  'x[room0[3,4,5] sphere[room0[1,2,3],.5]]',
  'h[domeRings([16,24].smooth(1),-$e*4).out()]\'10m0',
  "s440v3'2 # Back to audio",
  's[github:sample/repo glass:0[0~p1.5:1>2 ?[.1:.9]]]'
 ].join('\r\n');
 let stack=textmate.INITIAL;const lines=[];
 for(const line of sample.split('\r\n')){const result=grammar.tokenizeLine(line,stack);stack=result.ruleStack;lines.push(result.tokens.map(t=>({text:line.slice(t.startIndex,t.endIndex),scopes:t.scopes})));}
 assert.ok(lines[1].every(t=>!t.scopes.some(s=>s.startsWith('comment'))));
 assert.ok(lines[2].some(t=>t.text==='c#'&&!t.scopes.some(s=>s.startsWith('comment'))));
 assert.ok(lines[3].some(t=>t.text.includes('12')&&t.scopes.includes('meta.visual.syno')));
 assert.ok(lines[4].some(t=>t.text==='sphere'&&t.scopes.includes('meta.world.syno')));
 assert.ok(lines[5].some(t=>t.text==='$e'&&t.scopes.includes('meta.hydra.syno')));
 assert.ok(lines[6].every(t=>!t.scopes.some(s=>/^meta\.(visual|world|hydra)/.test(s))));
 assert.ok(lines[6].some(t=>t.text.includes('Back to audio')&&t.scopes.some(s=>s.startsWith('comment'))));
 const result=lex(sample),ids=new Set(Object.values(palette).map(s=>s.id));
 let end=0;
 for(const token of result.tokens){assert.ok(token.from>=end);assert.ok(token.to>token.from);assert.ok(!/[\r\n]/.test(sample.slice(token.from,token.to)));assert.ok(ids.has(token.type));end=token.to;}
 const visual=result.tokens.filter(t=>t.from>=result.visual[0].from&&t.to<=result.visual[0].to);
 assert.ok(visual.every(t=>t.type.startsWith('synoVisual')));assert.ok(visual.some(t=>t.type==='synoVisualPhaseModulation'));assert.ok(visual.some(t=>t.type==='synoVisualAudioSend'));
 const world=result.tokens.filter(t=>t.from>=result.world[0].from&&t.to<=result.world[0].to);assert.ok(world.every(t=>t.type.startsWith('synoWorld')));
 assert.notEqual(palette['visual:number'].foreground,palette['world:number'].foreground);
 assert.ok(result.tokens.some(t=>sample.slice(t.from,t.to)==='$e'&&t.type==='synoAudioHydraSignal'));
 // Incomplete blocks must stay tokenizable while writing.
 for(const text of ['v[S6(s12:s3i','x[room0[3,4','h[osc([1,2].smooth(1)','s[n4 c#','s[glass:0[0~p'])assert.doesNotThrow(()=>lex(text));

 let provider,registeredLegend;const decorations=[];const subscriptions=[];
 class Range{constructor(start,end){this.start=start;this.end=end;}}
 class Legend{constructor(types){this.tokenTypes=types;}}
 class Builder{constructor(legend){this.legend=legend;this.data=[];}push(range,type){assert.ok(this.legend.tokenTypes.includes(type));assert.equal(range.start.line,range.end.line);assert.ok(range.end.character>range.start.character);this.data.push({range,type});}build(){return this.data;}}
 const document={languageId:'syno',version:1,uri:{scheme:'untitled'},getText:()=>sample,positionAt(offset){const before=sample.slice(0,offset).split('\n');return {line:before.length-1,character:before.at(-1).length};}};
 const editor={document,setDecorations(type,ranges){decorations.push(ranges.length);}};
 const disposable=()=>({dispose(){}});
 const vscode={SemanticTokensLegend:Legend,SemanticTokensBuilder:Builder,Range,ThemeColor:class{constructor(id){this.id=id;}},languages:{registerDocumentSemanticTokensProvider(selector,value,legend){assert.equal(selector.language,'syno');provider=value;registeredLegend=legend;return disposable();}},window:{visibleTextEditors:[editor],createTextEditorDecorationType:disposable,onDidChangeVisibleTextEditors:disposable},workspace:{getConfiguration:()=>({get:()=>true}),onDidChangeTextDocument:disposable,onDidOpenTextDocument:disposable,onDidChangeConfiguration:disposable}};
 const exported={exports:{}};
 vm.runInNewContext(fs.readFileSync(path.join(extension,'extension.cjs'),'utf8'),{require:name=>name==='vscode'?vscode:require(path.join(extension,name)),module:exported,setTimeout,clearTimeout});
 exported.exports.activate({subscriptions});
 assert.equal(registeredLegend.tokenTypes.length,ids.size);
 assert.equal(provider.provideDocumentSemanticTokens(document,{isCancellationRequested:false}).length,result.tokens.length);
 assert.equal(provider.provideDocumentSemanticTokens(document,{isCancellationRequested:true}),null);
 await new Promise(resolve=>setTimeout(resolve,150));assert.deepEqual(decorations,[1,1]);subscriptions.forEach(s=>s.dispose());
 const report={pass:true,textMateLines:lines.length,semanticTokens:result.tokens.length,tokenStyles:ids.size,domains:{visual:result.visual.length,world:result.world.length},utf16:true,crlf:true,incompleteBlocks:true,provider:true};
 fs.writeFileSync(path.join(root,'output/vscode/verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}
main().catch(error=>{console.error(error);process.exitCode=1;});
