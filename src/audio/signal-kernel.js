// SPDX-License-Identifier: 0BSD
/** One reader per modulation link. Compile bounded data into closures, never eval score text.
 * Keep this function self-contained: its source also installs the identical worklet kernel.
 * Every node is specialised once at build time (no per-sample switch, string compare or allocation),
 * and coefficients that need exp/cos are recomputed only when their argument changes. */
export function createSignalReader(program, rate, names=['s'], seed=1) {
  const finite=x=>Number.isFinite(x)?Math.max(-1e6,Math.min(1e6,x)):0;
  const LOG001=Math.log(0.001);
  const pole=seconds=>seconds>0?Math.exp(-1/(seconds*rate)):0;
  const settlePole=seconds=>seconds>0?Math.exp(LOG001/(seconds*rate)):0;
  // memo(fn): the last argument and its coefficient, so a constant time costs one exp per formula, not per sample.
  const memo=fn=>{let last=NaN,value=0;return v=>v===last?value:(last=v,value=fn(v));};
  let rng=seed>>>0||1;
  const next=()=>{rng=Math.imul(rng^rng>>>15,2246822507);rng=Math.imul(rng^rng>>>13,3266489917);return ((rng^=rng>>>16)>>>0)/4294967296;};
  const build=n=>{
    if(n.kind==='number'){const v=n.value;return ()=>v;}
    if(n.kind==='variable'){
      if(n.name==='t')return (x,t)=>t;
      if(n.name==='u')return (x,t,u)=>u;
      const index=names.indexOf(n.name);return index<0?()=>0:x=>x[index]??0;
    }
    if(n.kind==='unary'){const a=build(n.value);return n.op==='-'?(x,t,u)=>-a(x,t,u):a;}
    if(n.kind==='binary'){
      const l=build(n.left),r=build(n.right);
      switch(n.op){
        case '+':return (x,t,u)=>l(x,t,u)+r(x,t,u);
        case '-':return (x,t,u)=>l(x,t,u)-r(x,t,u);
        case '*':return (x,t,u)=>l(x,t,u)*r(x,t,u);
        case '/':return (x,t,u)=>{const b=r(x,t,u);return b===0?0:finite(l(x,t,u)/b);};
        default:return (x,t,u)=>finite(l(x,t,u)**r(x,t,u));
      }
    }
    const f=n.args.map(build),[f0,f1,f2,f3]=f;
    switch(n.name){
      case 'sin':return (x,t,u)=>Math.sin(f0(x,t,u));
      case 'cos':return (x,t,u)=>Math.cos(f0(x,t,u));
      case 'abs':return (x,t,u)=>Math.abs(f0(x,t,u));
      case 'tanh':return (x,t,u)=>Math.tanh(f0(x,t,u));
      case 'step':return (x,t,u)=>f0(x,t,u)>=0?1:0;
      case 'min':return (x,t,u)=>{let v=f0(x,t,u);for(let i=1;i<f.length;i++)v=Math.min(v,f[i](x,t,u));return v;};
      case 'max':return (x,t,u)=>{let v=f0(x,t,u);for(let i=1;i<f.length;i++)v=Math.max(v,f[i](x,t,u));return v;};
      case 'clip':return (x,t,u)=>{const v=f0(x,t,u),lo=f1(x,t,u),hi=f2(x,t,u);return Math.max(lo,Math.min(hi,v));};
      case 'fold':return (x,t,u)=>{
        const v0=f0(x,t,u),lo=f1(x,t,u),hi=f2(x,t,u),span=hi-lo;if(!(span>0))return lo;
        let v=(v0-lo)%(2*span);if(v<0)v+=2*span;return finite(v>span?hi-(v-span):lo+v);
      };
      case 'lag':case 'settle':{const p=memo(n.name==='lag'?pole:settlePole);let state=0;return (x,t,u)=>{const v=f0(x,t,u);state=finite(v+p(f1(x,t,u))*(state-v));return state;};}
      case 'lp':case 'hp':{
        const p=memo(hz=>Math.exp(-2*Math.PI*Math.max(0,Math.min(rate*.49,hz))/rate));let state=0;const high=n.name==='hp';
        return (x,t,u)=>{const v=f0(x,t,u);state=finite(v+p(f1(x,t,u))*(state-v));return high?finite(v-state):state;};
      }
      case 'bp':{
        let lastF=NaN,lastQ=NaN,b0=0,b2=0,a1=0,a2=0,s1=0,s2=0;
        return (x,t,u)=>{
          const x0=f0(x,t,u),hz=f1(x,t,u),q0=f2(x,t,u);
          if(hz!==lastF||q0!==lastQ){lastF=hz;lastQ=q0;const freq=Math.max(1,Math.min(rate*.49,hz)),q=Math.max(0.01,Math.min(100,q0));
            const w0=2*Math.PI*freq/rate,alpha=Math.sin(w0)/(2*q),cosw=Math.cos(w0),a0=1+alpha;b0=alpha/a0;b2=-alpha/a0;a1=(-2*cosw)/a0;a2=(1-alpha)/a0;}
          const y=finite(b0*x0+s1);s1=finite(-a1*y+s2);s2=finite(b2*x0-a2*y);return y;
        };
      }
      case 'cleanclip':return (x,t,u)=>{
        // SC: clean = x*(1-q*dist*.4); clipped = (x*(1+q*dist*4)).clip(-.9,.9); out = clean+clipped.
        const v=f0(x,t,u),q=f1(x,t,u),dist=f2?Math.max(0,Math.min(1,f2(x,t,u))):0.4;
        return finite(v*(1-q*dist*0.4)+Math.max(-0.9,Math.min(0.9,v*(1+q*dist*4))));
      };
      case 'follow':{const pa=memo(pole),pr=memo(pole);let state=0;return (x,t,u)=>{
        const level=Math.abs(f0(x,t,u)),a=f1(x,t,u),r=f2(x,t,u),p=level>state?pa(a):pr(r);state=finite(level+p*(state-level));return state;};}
      case 'edge':{let armed=false;return (x,t,u)=>{const v=f0(x,t,u),hi=f1(x,t,u),lo=f2(x,t,u);
        if(!armed&&v>=hi){armed=true;return 1;}if(armed&&v<=lo)armed=false;return 0;};}
      case 'cross':{let previous=0,seen=false;return (x,t,u)=>{
        const delta=f0(x,t,u)-(f1?f1(x,t,u):0),prev=previous;previous=delta;
        if(!seen){seen=true;return 0;}return (delta>=0&&prev<0)||(delta<0&&prev>=0)?1:0;};}
      case 'pulse':{let previous=0,remain=0;return (x,t,u)=>{
        const v=f0(x,t,u),s=f1(x,t,u);if(v>0&&previous<=0)remain=Math.max(0,s)*rate;previous=v;
        if(remain>0){remain--;return 1;}return 0;};}
      case 'decay':{const p=memo(pole);let previous=0,state=0;return (x,t,u)=>{
        const v=f0(x,t,u),s=f1(x,t,u),fired=v>0&&previous<=0;previous=v;state=fired?1:state*p(s);return state;};}
      case 'decay2':{const pa=memo(pole),pb=memo(pole);let previous=0,a=0,b=0;return (x,t,u)=>{
        const v=f0(x,t,u),at=f1(x,t,u),rt=f2(x,t,u),fired=v>0&&previous<=0;previous=v;
        if(fired){a=1;b=1;}else{a*=pa(at);b*=pb(rt);}return finite(Math.max(0,b-a));};}
      case 'decay2sc':{
        // SC Decay2: two unnormalised integrators fed by the input level (60 dB times), so a held gate accumulates.
        const pa=memo(settlePole),pb=memo(settlePole);let a=0,b=0;
        return (x,t,u)=>{const v=f0(x,t,u),at=f1(x,t,u),rt=f2(x,t,u);a=v+pa(at)*a;b=v+pb(rt)*b;return finite(b-a);};
      }
      case 'osc':{let phase=0;return (x,t,u)=>{phase+=f0(x,t,u)/rate;phase-=Math.floor(phase);return Math.sin(2*Math.PI*phase);};}
      case 'saw':{let phase=0;return (x,t,u)=>{phase+=f0(x,t,u)/rate;phase-=Math.floor(phase);return 2*phase-1;};}
      case 'dust':return (x,t,u)=>{
        // SC Dust: an impulse of random height 0..1 with mean density f0 per second.
        const p=Math.max(0,f0(x,t,u))/rate,z=next();return z<p?z/p:0;
      };
      case 'formlet':{
        // SC Formlet: (decay resonator) − (attack resonator), each R=.001^(1/(t·sr)), out .25·(y0−y2).
        let lastW=NaN,lastA=NaN,lastD=NaN,d1=0,d2=0,t1=0,t2=0,yd1=0,yd2=0,ya1=0,ya2=0;
        const coef=(w,s,out)=>{const R=s>0?Math.exp(LOG001/(s*rate)):0,R2=R*R;out[0]=2*R*(2*R*Math.cos(w)/(1+R2));out[1]=-R2;};
        const tmp=new Float64Array(2);
        return (x,t,u)=>{
          const x0=f0(x,t,u),hz=f1(x,t,u),attack=f2(x,t,u),decay=f3(x,t,u);
          if(hz!==lastW||attack!==lastA||decay!==lastD){lastW=hz;lastA=attack;lastD=decay;const w=2*Math.PI*Math.max(0,Math.min(rate*.49,hz))/rate;
            coef(w,decay,tmp);d1=tmp[0];d2=tmp[1];coef(w,attack,tmp);t1=tmp[0];t2=tmp[1];}
          const yd=finite(x0+d1*yd1+d2*yd2),ya=finite(x0+t1*ya1+t2*ya2),out=.25*((yd-yd2)-(ya-ya2));
          yd2=yd1;yd1=yd;ya2=ya1;ya1=ya;return finite(out);
        };
      }
      case 'hold':{let previous=0,state=0;return (x,t,u)=>{const v=f0(x,t,u),g=f1(x,t,u);if(g>0&&previous<=0)state=v;previous=g;return state;};}
      case 'interval':{let previous=0,state=0,elapsed=0,seen=false;return (x,t,u)=>{
        const g=f0(x,t,u);elapsed+=1/rate;if(g>0&&previous<=0){state=seen?elapsed:0;elapsed=0;seen=true;}previous=g;return state;};}
      case 'since':{let previous=0,elapsed=0,seen=false;return (x,t,u)=>{
        const g=f0(x,t,u);if(g>0&&previous<=0){elapsed=0;seen=true;}else if(seen)elapsed+=1/rate;previous=g;return seen?elapsed:0;};}
      case 'n':{let phase=0,level=0,target=0;return (x,t,u)=>{
        const hz=Math.max(0,Math.min(rate*.49,f0(x,t,u))),order=f1(x,t,u)|0;phase+=hz/rate;
        while(phase>=1){phase-=1;level=target;
          if(order===0)target=next()*2-1;else if(order===1)target=next()*2-1;else target=Math.max(-1,Math.min(1,target+.5*(next()*2-1)));}
        return order===0?finite(level):finite(level+(target-level)*phase);};}
      case 'delay':{
        // Circular buffer up to 1 s — SC dryR uses DelayC(..., 0.011).
        const maxSamples=Math.max(1,Math.ceil(rate)+1),buf=new Float64Array(maxSamples);let w=0;
        return (x,t,u)=>{
          const input=f0(x,t,u),sec=Math.max(0,Math.min(1,f1(x,t,u))),samples=Math.min(maxSamples-1,Math.round(sec*rate));
          const out=samples===0?input:buf[(w-samples+maxSamples)%maxSamples];buf[w]=input;w=(w+1)%maxSamples;return finite(out);
        };
      }
      case 'comb':case 'allpass':{
        // SC CombC/AllpassC: buffer holds x+fb·delayed, fb=.001^(delay/decay) (sign of decay kept); linear, not cubic, interpolation.
        const size=Math.ceil(rate)+2,buf=new Float64Array(size),comb=n.name==='comb';let w=0,lastD=NaN,lastDecay=NaN,fb=0;
        return (x,t,u)=>{
          const input=f0(x,t,u),d=Math.max(1,Math.min(size-2,f1(x,t,u)*rate)),decay=f2(x,t,u);
          if(d!==lastD||decay!==lastDecay){lastD=d;lastDecay=decay;fb=decay===0?0:Math.sign(decay)*Math.exp(LOG001*(d/rate)/Math.abs(decay));}
          const r=w-d+size,i=Math.floor(r),frac=r-i,i0=i%size,delayed=buf[i0]+(buf[(i0+1)%size]-buf[i0])*frac;
          const write=finite(input+fb*delayed);buf[w]=write;w=(w+1)%size;
          return finite(comb?delayed:delayed-fb*write);
        };
      }
      case 'mix':return (x,t,u)=>{const a=f0(x,t,u);return a+(f1(x,t,u)-a)*f2(x,t,u);};
      case 'range':return (x,t,u)=>{const lo=f1(x,t,u);return lo+(f2(x,t,u)-lo)*(f0(x,t,u)+1)*.5;};
      case 'Y':{
        // Y/1 controller (src/core/hybrid-systems.ts) per sample: memory m, adaptive threshold θ, hysteresis h, refractory .08 s.
        const regimes=n.args[1].value,[s,mem,pl]=n.args.slice(2).map(a=>a.value/9),dt=1/rate;
        const km=-Math.expm1(-dt/(.1*100**mem)),kt=-Math.expm1(-dt/1.5),h=(.19-.18*s)/(regimes-1);
        let q=0,m=.5,theta=.5,age=1;
        return (x,t,u)=>{
          const v=Math.max(0,Math.min(1,f0(x,t,u)));m+=(v-m)*km;theta+=(.5+pl*(m-.5)-theta)*kt;theta=Math.max(0,Math.min(1,theta));age+=dt;
          if(age>=.08){const b=k=>Math.max(h,Math.min(1-h,(k+1)/regimes+theta-.5));
            if(q<regimes-1&&v>=b(q)+h){q++;age=0;}else if(q>0&&v<=b(q-1)-h){q--;age=0;}}
          return q;
        };
      }
      default:return ()=>0;
    }
  };
  const read=build(program);
  return (sample,seconds,phase)=>finite(read(sample,seconds,phase));
}
