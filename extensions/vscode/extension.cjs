// SPDX-License-Identifier: 0BSD
const vscode=require('vscode');
const {lex}=require('./dist/lexer.cjs');
const palette=require('./generated/palette.json');

function activate(context){
 const legend=new vscode.SemanticTokensLegend(Object.values(palette).map(style=>style.id),[]);
 const cache=new WeakMap();
 const read=document=>{
  const previous=cache.get(document);
  if(previous?.version===document.version)return previous.value;
  const value=lex(document.getText());cache.set(document,{version:document.version,value});return value;
 };
 context.subscriptions.push(vscode.languages.registerDocumentSemanticTokensProvider({language:'syno'},{
  provideDocumentSemanticTokens(document,cancellation){
   if(cancellation.isCancellationRequested)return null;
   const builder=new vscode.SemanticTokensBuilder(legend);
   for(const token of read(document).tokens){
    if(cancellation.isCancellationRequested)return null;
    builder.push(new vscode.Range(document.positionAt(token.from),document.positionAt(token.to)),token.type,[]);
   }
   return builder.build();
  }
 },legend));
 const visual=vscode.window.createTextEditorDecorationType({backgroundColor:new vscode.ThemeColor('syno.visualBackground')});
 const world=vscode.window.createTextEditorDecorationType({backgroundColor:new vscode.ThemeColor('syno.worldBackground')});
 context.subscriptions.push(visual,world);
 const update=editor=>{
  if(editor.document.languageId!=='syno'){editor.setDecorations(visual,[]);editor.setDecorations(world,[]);return;}
  const value=read(editor.document),enabled=vscode.workspace.getConfiguration('syno',editor.document.uri).get('domainBackgrounds',true);
  const ranges=items=>enabled?items.map(r=>new vscode.Range(editor.document.positionAt(r.from),editor.document.positionAt(r.to))):[];
  editor.setDecorations(visual,ranges(value.visual));editor.setDecorations(world,ranges(value.world));
 };
 let timer;
 const refresh=()=>{clearTimeout(timer);timer=setTimeout(()=>vscode.window.visibleTextEditors.forEach(update),100);};
 context.subscriptions.push(vscode.workspace.onDidChangeTextDocument(refresh),vscode.workspace.onDidOpenTextDocument(refresh),vscode.window.onDidChangeVisibleTextEditors(refresh),vscode.workspace.onDidChangeConfiguration(refresh),{dispose(){clearTimeout(timer);}});
 refresh();
}
module.exports={activate};
