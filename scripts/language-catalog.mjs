// SPDX-License-Identifier: 0BSD
import ts from 'typescript';

/** Read grammar facts from the parser AST; never execute score text or maintain a second keyword list. */
export function languageCatalog(parserText,worldText){
 const messages=new Set(),score=new Set(),world=new Set();
 const identifier=node=>ts.isNonNullExpression(node)?identifier(node.expression):ts.isIdentifier(node)?node.text:undefined;
 const visitSource=(text,domain)=>{
  const file=ts.createSourceFile(domain+'.ts',text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
  const record=(name,value)=>{
   if(name==='command'&&domain==='score'&&/^[a-z]+$/.test(value))messages.add('!'+value);
   if(domain==='score'&&['ch','c','head','op','key','letter'].includes(name)&&/^[A-Za-z&?!~_=<>^:'/*,;()[\]{}|+-]$/.test(value))score.add(value);
   if(domain==='world'&&['kind','k','word','key','command','field','option'].includes(name)&&/^[a-z][A-Za-z_0-9]*$/.test(value))world.add(value);
   if(domain==='score'&&name==='rawProv'&&/^[a-z]+$/.test(value))messages.add('!&'+value);
  };
  const walk=node=>{
   if(ts.isBinaryExpression(node)&&[ts.SyntaxKind.EqualsEqualsEqualsToken,ts.SyntaxKind.EqualsEqualsToken].includes(node.operatorToken.kind)){
    if(ts.isStringLiteral(node.right))record(identifier(node.left),node.right.text);
    if(ts.isStringLiteral(node.left))record(identifier(node.right),node.left.text);
   }
   if(ts.isCallExpression(node)&&ts.isPropertyAccessExpression(node.expression)&&node.expression.name.text==='includes'&&ts.isArrayLiteralExpression(node.expression.expression)){
    const name=node.arguments[0]&&identifier(node.arguments[0]);for(const element of node.expression.expression.elements)if(ts.isStringLiteral(element))record(name,element.text);
   }
   if(ts.isCallExpression(node)&&ts.isPropertyAccessExpression(node.expression)&&ts.isStringLiteral(node.expression.expression)&&node.expression.name.text==='includes'&&node.arguments[0]){
    const name=identifier(node.arguments[0]),value=node.expression.expression.text;
    if(/^[A-Za-z&?!~_=<>^:'/*,;()[\]{}|+-]+$/.test(value))for(const char of value)record(name,char);
   }
   if(domain==='world'&&ts.isCallExpression(node)&&ts.isPropertyAccessExpression(node.expression)&&node.expression.name.text==='startsWith'&&node.arguments[0]&&ts.isStringLiteral(node.arguments[0])){
    const head=node.arguments[0].text.match(/^([a-z][A-Za-z_0-9]*)\[/)?.[1];if(head)world.add(head);
   }
   if(domain==='score'&&ts.isStringLiteral(node))for(const match of node.text.matchAll(/!&(?:exp|int|prompt)(?==)/g))messages.add(match[0]);
   ts.forEachChild(node,walk);
  };walk(file);
 };
 visitSource(parserText,'score');visitSource(worldText,'world');
 return {messages:[...messages].sort(),scoreSymbols:[...score].sort(),worldKeywords:[...world].sort()};
}
