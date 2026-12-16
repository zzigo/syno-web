<script lang="ts">
  // The editor as a terminal: one prompt, ↑/↓ history, sclang-style post lines. Commands run in editor/console.svelte.ts.
  import {tick} from 'svelte';
  import {isConsoleKey,completeConsole,formatValue} from '../core/console-commands';
  import {consoleState,runConsole,echo,currentControls} from '../editor/console.svelte';
  let {full=false,onleave,onfull}:{full?:boolean;onleave:()=>void;onfull:()=>void}=$props();
  let cursor=-1,draft='';
  let line=$state(''),caret=$state(0);
  const completion=$derived(completeConsole(line,caret,currentControls()));
  function accept(name:string){const c=completion;line=line.slice(0,c.from)+name+line.slice(c.from+c.word.length);caret=c.from+name.length;void tick().then(()=>{input?.focus();input?.setSelectionRange(caret,caret);});}
  let input:HTMLInputElement|undefined=$state(),log:HTMLDivElement|undefined=$state();
  export function focus(){input?.focus();}
  $effect(()=>{consoleState.revision;void tick().then(()=>log?.scrollTo(0,log.scrollHeight));});
  function keydown(event:KeyboardEvent){
    const history=consoleState.history;
    if(event.key==='Tab'){
      event.preventDefault();const c=completion;
      if(c.options.length===1)accept(c.options[0].name);else if(c.common.length>c.word.length)accept(c.common);
    }
    else if(event.key==='Enter'){event.preventDefault();const text=line;line='';cursor=-1;if(text.trim())runConsole(text);}
    else if(event.key==='ArrowUp'||event.key==='ArrowDown'){
      event.preventDefault();if(!history.length)return;
      if(cursor<0){draft=line;cursor=history.length;}
      cursor=Math.max(0,Math.min(history.length,cursor+(event.key==='ArrowUp'?-1:1)));
      line=cursor===history.length?draft:history[cursor];
      void tick().then(()=>input?.setSelectionRange(line.length,line.length));
    }else if(isConsoleKey(event,input!.selectionStart!==input!.selectionEnd)){
      // Terminal ^C: drop the typed line; on an empty line return to the score. ⌃⇧C toggles full height. Esc stays the global panic.
      event.preventDefault();if(event.shiftKey)onfull();else if(line){echo('> '+line+' ^C');line='';cursor=-1;}else onleave();
    }
    event.stopPropagation();
  }
</script>
<div class="syno-console" class:full role="region" aria-label="Console">
  <div class="console-log" bind:this={log} aria-live="polite">
    {#each consoleState.posts as p,i (i)}<div class="console-{p.kind}">{p.text}</div>{/each}
  </div>
  <label class="console-prompt"><span aria-hidden="true">&gt;</span>
    <input bind:this={input} bind:value={line} onkeydown={keydown} oninput={()=>caret=input?.selectionStart??line.length} onkeyup={()=>caret=input?.selectionStart??line.length} onclick={()=>caret=input?.selectionStart??line.length} spellcheck="false" autocomplete="off" aria-label="Console command" placeholder="switchRate.12 · name.12>1'n1 · a; b · ? · params · Tab" />
  </label>
  {#if completion.word&&completion.options.length&&!(completion.options.length===1&&completion.options[0].name===completion.word)}
  <div class="console-complete" role="listbox" aria-label="Completions">
    {#each completion.options.slice(0,12) as o (o.name)}<button type="button" role="option" aria-selected="false" onmousedown={(e)=>{e.preventDefault();accept(o.name);}}>{o.name}{#if o.value!==undefined}<span>{formatValue(o.value)}</span>{/if}</button>{/each}
    <i>Tab</i>
  </div>
  {/if}
</div>
