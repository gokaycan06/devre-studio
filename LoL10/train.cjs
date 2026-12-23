const fs=require('node:fs');
process.chdir(__dirname);
const [header,...lines]=fs.readFileSync('matches.csv','utf8').trim().split(/\r?\n/);
const columns=header.split(',');
const rows=lines.map(line=>{
 const v=line.split(',').map(Number),get=k=>v[columns.indexOf(k)];
 return {x:[get('blueGoldDiff'),get('blueExperienceDiff'),...['Kills','Dragons','TowersDestroyed','Heralds'].map(k=>get('blue'+k)-get('red'+k))],y:get('blueWins')};
});
let seed=493;
for(let i=rows.length-1;i>0;i--){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0;
 const j=seed%(i+1);[rows[i],rows[j]]=[rows[j],rows[i]];
}
const cut=Math.floor(rows.length*.8),train=rows.slice(0,cut),test=rows.slice(cut);
const scale=train[0].x.map((_,i)=>Math.sqrt(train.reduce((s,r)=>s+r.x[i]**2,0)/cut));
const w=Array(7).fill(0);
function prob(x){return 1/(1+Math.exp(-x.reduce((s,v,i)=>s+v*w[i]/scale[i],w[6])));}
for(let epoch=0;epoch<360;epoch++){
 const gradient=w.map(()=>0);
 for(const {x,y} of train){
  const error=prob(x)-y;gradient[6]+=error;
  x.forEach((v,i)=>gradient[i]+=error*v/scale[i]);
 }
 w.forEach((_,i)=>w[i]-=.3*gradient[i]/cut);
}
const bins=Array.from({length:10},()=>({n:0,wins:0,sum:0}));
let correct=0,gold=0,brier=0;
for(const {x,y} of test){
 const p=prob(x),bin=bins[Math.min(9,Math.floor(p*10))];
 bin.n++;bin.wins+=y;bin.sum+=p;
 correct+=Number((p>=.5)===Boolean(y));gold+=Number((x[0]>=0)===Boolean(y));brier+=(p-y)**2;
}
const data={w,scale,bins,test:test.length,cut,correct,gold,brier:brier/test.length,demos:test.slice(0,100)};
fs.writeFileSync('model.js','const data='+JSON.stringify(data)+';');
console.log({cut,test:test.length,correct,gold,brier:data.brier});
