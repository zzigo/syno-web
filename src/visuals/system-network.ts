// SPDX-License-Identifier: 0BSD
import {systemNetwork} from '../core/system-network';
import type {CompiledScore} from '../core/types';
import type {SignalPlotData} from '../audio/signal-plot';
import {drawSignalPlot} from './signal-plot';
import type {SystemsViewOptions} from './systems';
const cache=new WeakMap<CompiledScore,ReturnType<typeof systemNetwork>>();
const moved=new Map<string,{from:number;to:number;at:number}>();
export type NetworkLive={controls?:{name:string;value:number}[];probe?:(name?:string)=>{value:number;min:number;max:number}|undefined};
let hover:number[]|undefined;
export const setSystemsHover=(point:number[]|undefined)=>{hover=point;};
// Each family keeps the green, only tinted: events lean amber, filters blue, nonlinear olive.
const FAMILIES:[string[],string][]=[[['cross','pulse','dust','edge','decay2sc','decay2','decay','hold'],'#a39a7c'],[['bp','lp','hp','comb','allpass','formlet','delay','follow'],'#7a9ca0'],[['clip','fold','tanh','cleanclip'],'#9da57a'],[['step','settle','lag'],'#8eaa7f'],[['osc','saw','n','sin','cos'],'#7fa893']];
const tint=(functions:string[])=>FAMILIES.find(([names])=>functions.some(f=>names.includes(f[0]==='Y'?'step':f)))?.[1];
const geometry=new WeakMap<CompiledScore,{key:string;positions:Map<string,number[]>;labels:Map<string,{x:number;y:number;max:number;side:boolean}>;edges:{path:Path2D;feedback:boolean;trigger:boolean}[];graphTop:number}>();
// UPPAAL's grammar (locations, guards, dashed synchronisations) in syNo's own fog: muted greens, only what is active glows.
const ink='#8ea597',dim='#3f584b',edge='rgba(86,118,101,.32)',name='#7f9889',guard='#4f6d5c',sync='rgba(120,170,165,.38)',loc='#55705f',fill='#0b1211',lime='#c4dda7',violet='rgba(150,140,180,.55)';
const TRIGGERS=['cross','pulse','dust','edge'],SHOWN=['osc','saw','comb','allpass','formlet','dust','bp','lp','hp','settle','lag','decay2sc','decay2','hold','fold','clip','tanh','cleanclip','delay','cross','pulse','n'];
const mono=(px:number)=>`${px}px ui-monospace,monospace`;
/** General systems use their explicit dataflow graph, not a synthetic Y controller.
 * Controls ($x=[=n]) are declarations, listed above the graph like UPPAAL's Declarations, not drawn as nodes. */
export function drawSystemNetwork(c:CanvasRenderingContext2D,width:number,height:number,score:CompiledScore,traces:SignalPlotData[],time:number,options:SystemsViewOptions,background=false,full=false,liveData?:NetworkLive){
 const live=liveData?.controls;
 let network=cache.get(score);if(!network){network=systemNetwork(score);cache.set(score,network);}
 c.clearRect(0,0,width,height);const inset=background&&!full&&width>700?Math.min(width*.4,400):0,left=inset+24,right=width-24,w=right-left,top=background?42:24,bottom=height-64;
 c.save();c.textBaseline='middle';
 const text=(s:string,x:number,y:number,color=dim,px=11)=>{c.font=mono(px);c.fillStyle=color;c.fillText(s,x,y);};
 const observed=(label:string)=>traces.find(t=>t.label.replace(/^\$/,'')===label);
 const value=(label:string)=>{const p=observed(label)?.points;if(p)for(let i=p.length-1;i>=0;i--)if(p[i].t<=time)return p[i].value;return undefined;};
 const controls=network.nodes.filter(n=>n.control!==undefined),graph=network.nodes.filter(n=>n.control===undefined);
 const isControl=new Set(controls.map(n=>n.id));
 // Declarations stay out of the picture: one count line, and a control only while it moves (fades after ~4 s).
 let y=top;
 if(options.circuit&&controls.length){
  const now=performance.now()/1000;
  for(const n of controls){const v=live?.find(l=>l.name===n.label)?.value??n.control!,seen=moved.get(n.label);
   if(!seen)moved.set(n.label,{from:v,to:v,at:-Infinity});else if(+seen.to.toPrecision(3)!==+v.toPrecision(3)) // float32 audio params: compare what is shown
   moved.set(n.label,{from:seen.at>now-4?seen.from:seen.to,to:v,at:now});}
  text(`${controls.length} controls`,left,y,dim,10);let x=left+c.measureText(`${controls.length} controls`).width+18;
  for(const n of controls){const m=moved.get(n.label)!,age=now-m.at;if(!(age<4))continue;
   const fmt=(v:number)=>String(+v.toPrecision(3)),item=`${n.label} ${fmt(m.from)} → ${fmt(m.to)}`;c.globalAlpha=age<3?1:4-age;
   c.font=mono(10);if(x+c.measureText(item).width>right)break;text(n.label,x,y,name,10);text(`${fmt(m.from)} → ${fmt(m.to)}`,x+c.measureText(n.label+' ').width,y,guard,10);x+=c.measureText(item).width+18;c.globalAlpha=1;}
  y+=22;
 }
 const graphHeight=(bottom-y)*(options.signals?.66:1);
 const key=[width,height,inset,y,options.signals].join(':');let layout=geometry.get(score);
 if(!layout||layout.key!==key){
  // Depth without the control edges, so the first formulas start at the top row.
  const depth=new Map(graph.map(n=>[n.id,0])),flow=network.edges.filter(e=>!e.feedback&&!isControl.has(e.from)&&depth.has(e.from)&&depth.has(e.to));
  for(let pass=0;pass<graph.length;pass++){let changed=false;for(const e of flow)if(depth.get(e.to)!<depth.get(e.from)!+1){depth.set(e.to,depth.get(e.from)!+1);changed=true;}if(!changed)break;}
  const max=Math.max(1,...depth.values()),levels=new Map<number,typeof graph>();
  for(const n of graph)levels.set(depth.get(n.id)!,[...(levels.get(depth.get(n.id)!)??[]),n]);
  const positions=new Map<string,number[]>(),labels=new Map<string,{x:number;y:number;max:number;side:boolean}>();
  for(const [d,nodes] of levels)nodes.forEach((n,i)=>{
   const px=left+(i+.5)/nodes.length*w,py=y+18+d/max*(graphHeight-50),spacing=w/nodes.length;
   // Too narrow for the name? Alternate rows above/below so neighbours do not collide.
   const stagger=nodes.length>1&&spacing<n.label.length*6.7+16;positions.set(n.id,[px,py]);
   // A chain (one node per row) is drawn with rows close together: its name sits beside the node, not under it.
   labels.set(n.id,nodes.length===1?{x:px+14,y:py,max:24,side:true}:{x:px,y:stagger&&i%2?py-17:py+17,max:Math.max(3,Math.floor((stagger?spacing*2:spacing)/6.7)-1),side:false});
  });
  const edges:{path:Path2D;feedback:boolean;trigger:boolean}[]=[];
  for(const e of network.edges){if(isControl.has(e.from))continue;const a=positions.get(e.from),b=positions.get(e.to);if(!a||!b)continue;
   const from=network.nodes.find(n=>n.id===e.from)!,path=new Path2D();
   if(e.feedback)path.arc(a[0]+12,a[1]-8,13,0,Math.PI*1.8);else{path.moveTo(a[0],a[1]+8);path.bezierCurveTo(a[0],(a[1]+b[1])/2,b[0],(a[1]+b[1])/2,b[0],b[1]-9);path.moveTo(b[0]-4,b[1]-15);path.lineTo(b[0],b[1]-9);path.lineTo(b[0]+4,b[1]-15);}
   edges.push({path,feedback:!!e.feedback,trigger:from.functions.some(f=>TRIGGERS.includes(f))});
  }
  layout={key,positions,labels,edges,graphTop:y};geometry.set(score,layout);
 }
 const positions=layout.positions;
 if(options.circuit){
  for(const e of layout.edges){c.setLineDash(e.trigger?[4,4]:[]);c.strokeStyle=e.feedback?violet:e.trigger?sync:edge;c.stroke(e.path);}c.setLineDash([]);
  for(const n of graph){const [x,yy]=positions.get(n.id)!,v=value(n.label),regime=n.functions.some(f=>f[0]==='Y')||n.functions.includes('step')&&!n.functions.includes('osc'),on=v!==undefined&&(regime?v>=.5:Math.abs(v)>.001);
   c.beginPath();c.lineWidth=1.2;
   if(n.kind==='bus')c.rect(x-7,yy-7,14,14);
   else if(n.kind==='voice'){c.moveTo(x,yy+7);c.lineTo(x+7,yy-6);c.lineTo(x-7,yy-6);c.closePath();}
   else if(n.kind==='audio'){c.roundRect(x-9,yy-6,18,12,3);}
   else c.arc(x,yy,7,0,Math.PI*2);
   if(on){c.shadowColor='rgba(196,221,167,.55)';c.shadowBlur=regime?14:8;}c.fillStyle=on?(regime?'#2c4024':'#182416'):fill;c.fill();c.strokeStyle=on?'rgba(196,221,167,.8)':tint(n.functions)??loc;c.globalAlpha=on?1:.85;c.stroke();c.shadowBlur=0;c.globalAlpha=1;
   if(regime){c.beginPath();c.arc(x,yy,10.5,0,Math.PI*2);c.stroke();
    // A ring on each threshold crossing (≈.4 s), so a switch reads as an event, not only a new colour.
    const p=observed(n.label)?.points;if(p){let at=-Infinity;for(let i=p.length-1;i>0;i--){if(p[i].t>time)continue;if((p[i].value>=.5)!==(p[i-1].value>=.5)){at=p[i].t;break;}}
     const age=time-at;if(age>=0&&age<.4){c.beginPath();c.arc(x,yy,11+age*45,0,Math.PI*2);c.strokeStyle=`rgba(196,221,167,${.6*(1-age/.4)})`;c.stroke();}}}
   c.lineWidth=1;
   const l=layout.labels.get(n.id)!,label=n.label.length>l.max?n.label.slice(0,l.max-1)+'…':n.label;
   c.font=mono(11);const lw=c.measureText(label).width;text(label,l.side?l.x:x-lw/2,l.y,on?'#b7cfa4':name,11);
   const tags=n.functions.filter(f=>SHOWN.includes(f)).slice(0,2).join('·');
   if(tags){c.font=mono(9);const t=(regime?'≥ ':'')+tags,tc=tint(n.functions)??guard;c.globalAlpha=.7;if(l.side)text(t,l.x+lw+8,l.y,tc,9);else if(t.length<=l.max+2)text(t,x-c.measureText(t).width/2,l.y+(l.y>yy?12:-12),tc,9);c.globalAlpha=1;}
  }
 }
 let best:typeof graph[number]|undefined;
 if(options.circuit&&hover){
  let d=14;for(const n of graph){const [x,yy]=positions.get(n.id)!,dd=Math.hypot(x-hover[0],yy-hover[1]);if(dd<d){d=dd;best=n;}}
  const probed=best?.kind==='signal'?liveData?.probe?.(best.label):(liveData?.probe?.(),undefined);
  if(best){const [x,yy]=positions.get(best.id)!,fmt=(v:number)=>String(+v.toPrecision(3));
   const lines=[best.label,best.functions.filter(f=>SHOWN.includes(f)).join(' · ')||best.kind,probed?`${fmt(probed.value)}  ·  ${fmt(probed.min)} … ${fmt(probed.max)}`:best.kind==='signal'?'press play':''].filter(Boolean);
   c.font=mono(10);const bw=Math.max(...lines.map(s=>c.measureText(s).width))+16,bh=lines.length*14+8,bx=Math.min(right-bw,x+14),by=Math.max(top,yy-bh-10);
   c.fillStyle='rgba(8,13,12,.88)';c.strokeStyle='rgba(120,150,130,.35)';c.beginPath();c.roundRect(bx,by,bw,bh,4);c.fill();c.stroke();
   lines.forEach((s,i)=>text(s,bx+8,by+11+i*14,i===0?ink:i===2?'#c4dda7':tint(best!.functions)??guard,10));}
 }else if(liveData?.probe)liveData.probe();
 const selected=traces.filter(t=>t.points.length).slice(0,4).map(t=>({...t,points:t.points.filter(p=>p.t<=time)})),plotTop=layout.graphTop+graphHeight+6,plotHeight=Math.max(40,bottom-plotTop);
 if(options.signals){c.save();c.translate(left-35,plotTop);drawSignalPlot(c,w+51,plotHeight,selected,[],Math.min(8,Math.max(.5,time)),false,true);c.restore();}
 if(!network.nodes.length)text('ƒ → Σ',left,top+30,ink);
 c.restore();return {tick:Math.floor(time*100),regimes:0,nodes:network.nodes.length,records:0,pods:Number(options.circuit)+Number(options.signals),inset,kind:'network',edges:network.edges.length,observed:selected.length,controls:controls.length,hovered:best?.label};
}
