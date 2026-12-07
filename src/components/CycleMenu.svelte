<script lang="ts">
  import {onDestroy} from 'svelte';
  interface Option {value:string;label:string;short?:string}
  let {value,options,label,onchange}:{value:string;options:Option[];label:string;onchange:(value:string)=>void}=$props();
  let trigger=$state<HTMLButtonElement>(),menu=$state<HTMLDivElement>(),open=$state(false);
  let timer:ReturnType<typeof setTimeout>|undefined,held=false,origin:[number,number]=[0,0];
  const selected=$derived(options.find(option=>option.value===value)??options[0]);
  let outsideDocument:Document|undefined;
  const outside=(event:PointerEvent)=>{if(open&&!event.composedPath().includes(menu!)&&!event.composedPath().includes(trigger!))close();};
  const cancel=()=>{clearTimeout(timer);timer=undefined;};
  function close(){menu?.hidePopover();open=false;}
  async function show(){
    if(!menu||!trigger)return;
    if(outsideDocument!==menu.ownerDocument){outsideDocument?.removeEventListener('pointerdown',outside,true);outsideDocument=menu.ownerDocument;outsideDocument.addEventListener('pointerdown',outside,true);}
    const rect=trigger.getBoundingClientRect(),view=trigger.ownerDocument.defaultView??window;
    const width=Math.min(300,view.innerWidth-16);
    menu.style.width=width+'px';menu.style.maxHeight=Math.max(100,Math.min(320,view.innerHeight-24))+'px';
    menu.style.left=Math.max(8,Math.min(rect.left,view.innerWidth-width-8))+'px';
    menu.style.top=Math.max(8,Math.min(rect.bottom+3,view.innerHeight-Math.min(320,options.length*22+8)-8))+'px';
    for(const other of menu.ownerDocument.querySelectorAll<HTMLElement>('.cycle-options:popover-open'))if(other!==menu)other.hidePopover();
    menu.showPopover();open=true;
    menu.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus();
  }
  function down(event:PointerEvent){
    if(event.button!==0)return;cancel();held=false;origin=[event.clientX,event.clientY];
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    timer=setTimeout(()=>{held=true;void show();},450);
  }
  function move(event:PointerEvent){if(Math.hypot(event.clientX-origin[0],event.clientY-origin[1])>8){cancel();held=true;}}
  function click(event:MouseEvent){
    cancel();if(held&&event.detail!==0){held=false;return;}
    close();const index=options.findIndex(option=>option.value===value),step=event.shiftKey?-1:1;
    if(options.length)onchange(options[(index+step+options.length)%options.length].value);
  }
  function choose(option:Option){onchange(option.value);close();trigger?.focus();}
  function key(event:KeyboardEvent){
    if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();cancel();void show();}
    else if(event.key==='Escape')close();
  }
  function menuKey(event:KeyboardEvent){
    const buttons=[...menu!.querySelectorAll<HTMLButtonElement>('button')],index=buttons.indexOf(menu!.ownerDocument.activeElement as HTMLButtonElement);
    if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
      event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:(index+(event.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length;buttons[next]?.focus();
    }else if(event.key==='Escape'){event.preventDefault();close();trigger?.focus();}
  }
  onDestroy(()=>{cancel();outsideDocument?.removeEventListener('pointerdown',outside,true);});
</script>
<span class="cycle-menu">
  <button class="cycle-value" bind:this={trigger} aria-label={label} aria-haspopup="menu" aria-expanded={open}
    title={`${label}: ${selected?.label??''} · click to cycle · hold for menu`}
    onpointerdown={down} onpointermove={move} onpointerup={cancel} onpointercancel={()=>{cancel();held=true;}}
    onclick={click} onkeydown={key} oncontextmenu={event=>{event.preventDefault();cancel();held=true;void show();}}>{selected?.short??selected?.label??''}</button>
  <div class="cycle-options" bind:this={menu} popover="manual" role="menu" tabindex="-1" aria-label={`${label} options`}
    ontoggle={event=>open=(event as Event&{newState:string}).newState==='open'} onkeydown={menuKey}>
    {#each options as option}<button role="menuitemradio" aria-checked={option.value===value} onclick={()=>choose(option)}>{option.label}</button>{/each}
  </div>
</span>
<style>
  .cycle-menu{display:inline-flex;min-width:0;max-width:min(180px,44vw)}
  .cycle-value{font:10px var(--mono);line-height:18px;color:#8fa99b;padding:0;border:0;border-radius:0;background:transparent;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;touch-action:pan-y;user-select:none;-webkit-touch-callout:none}
  .cycle-value:hover,.cycle-value[aria-expanded=true]{color:#c6dfcf;background:transparent}
  .cycle-options{position:fixed;inset:auto;margin:0;padding:4px 0;border:0;background:#101b17;color:#bad1c5;box-shadow:0 5px 22px #0007;overflow:auto}
  .cycle-options::backdrop{background:transparent}
  .cycle-options button{display:block;width:100%;font:11px var(--mono);line-height:18px;text-align:left;color:#8fa99b;border:0;border-radius:0;background:transparent;padding:1px 9px}
  .cycle-options button[aria-checked=true]{color:#b6f29a}.cycle-options button:hover,.cycle-options button:focus-visible{background:#1a2b22;color:#d3e6d9;outline:0}
</style>
