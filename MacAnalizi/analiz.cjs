// Zaman sırasıyla yürüyen değerlendirme: her maç yalnız önceki maçlarla tahmin edilir. Ayar ilk dönemde seçilir, başarı son %30'da ölçülür.
const sig=x=>1/(1+Math.exp(-x));
function elo(games,{k,home=0,scale=400,carry=1,seasonOf}){const r=new Map(),out=[];let season;const g=t=>r.get(t)??1500;
 for(const m of games){const s=seasonOf?.(m);if(season!==undefined&&s!==season)for(const [t,v] of r)r.set(t,1500+(v-1500)*carry);season=s;
  const d=g(m.a)-g(m.b)+(m.neutral?0:home),p=1/(1+10**(-d/scale));out.push({p,d,m});const mult=m.margin?Math.log(Math.abs(m.margin)+1)*2.2/((m.y?d:-d)*.001+2.2):1,delta=k*mult*(m.y-p);r.set(m.a,g(m.a)+delta);r.set(m.b,g(m.b)-delta);}
 return {r,out};}
const loss=o=>o.reduce((s,{p,m})=>s-Math.log(Math.max(1e-6,m.y?p:1-p)),0)/o.length;
function evaluate(games,grid,seasonOf){const cut=Math.floor(games.length*.7),warm=Math.floor(games.length*.15);let best;
 for(const c of grid){const o=elo(games,{...c,seasonOf}).out,l=loss(o.slice(warm,cut));if(!best||l<best.l)best={l,c};}
 const e=elo(games,{...best.c,seasonOf}),t=e.out.slice(cut);const bins=Array.from({length:5},()=>({n:0,win:0,sum:0}));
 for(const {p,m} of t){const f=Math.max(p,1-p),w=(p>=.5)===Boolean(m.y),b=bins[Math.min(4,Math.floor((f-.5)*10))];b.n++;b.sum+=f;b.win+=w?1:0;}
 return {ratings:e.r,config:best.c,out:e.out,test:{n:t.length,correct:t.filter(({p,m})=>(p>=.5)===Boolean(m.y)).length,home:t.filter(({m})=>m.y).length,logloss:+loss(t).toFixed(4),bins}};}
const grid=(ks,homes,carries=[1])=>ks.flatMap(k=>homes.flatMap(home=>carries.map(carry=>({k,home,carry}))));
module.exports={evaluate,grid,elo,sig};
