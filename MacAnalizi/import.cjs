const fs=require('node:fs');
const base='https://raw.githubusercontent.com/statsbomb/open-data/master/data/';
async function json(path){const res=await fetch(base+path);if(!res.ok)throw Error(path+' '+res.status);return res.json();}
async function run(){
const rows=[];
for(const season of [3,106]){
 const matches=await json('matches/43/'+season+'.json');
 for(let i=0;i<matches.length;i+=5){
 const chunk=await Promise.all(matches.slice(i,i+5).map(async m=>{
 const events=await json('events/'+m.match_id+'.json');
 const names=[m.home_team.home_team_name,m.away_team.away_team_name];
 const shots=[0,0],goals=[0,0],second=[0,0],corners=[0,0];
 const stats=Object.fromEntries(["passes","accurate","onTarget","fouls","yellow","red","recoveries","xg","possession"].map(k=>[k,[0,0]])); let lastTime=0,lastTeam=-1;
 for(const e of events){
 const t=names.indexOf(e.team.name);if(t<0)continue;
 if(e.period===1){
 const clock=e.timestamp.split(':').reduce((s,n)=>s*60+Number(n),0);
 if(lastTeam>=0)stats.possession[lastTeam]+=Math.max(0,clock-lastTime);
 lastTeam=names.indexOf(e.possession_team?.name);lastTime=clock;
 if(e.pass){stats.passes[t]++;if(!e.pass.outcome)stats.accurate[t]++;}
 if(e.shot){stats.xg[t]+=e.shot.statsbomb_xg||0;if(['Goal','Saved','Saved to Post'].includes(e.shot.outcome.name))stats.onTarget[t]++;}
 if(e.type.name==='Foul Committed')stats.fouls[t]++;
 if(e.type.name==='Ball Recovery'&&!e.ball_recovery?.recovery_failure)stats.recoveries[t]++;
 const card=e.foul_committed?.card?.name||e.bad_behaviour?.card?.name;
 if(card==='Yellow Card'||card==='Second Yellow')stats.yellow[t]++;
 if(card==='Red Card'||card==='Second Yellow')stats.red[t]++;
 
 if(e.type.name==='Shot'){shots[t]++;if(e.shot.outcome.name==='Goal')goals[t]++;}
 if(e.type.name==='Own Goal For')goals[t]++;
 if(e.pass?.type?.name==='Corner')corners[t]++;
 }else if(e.period===2 && e.type.name==='Shot')second[t]++;
 }
 const duration=stats.possession.reduce((a,b)=>a+b,0);stats.possession=stats.possession.map(v=>Math.round(100*v/duration));return {stats,season,names,shots,goals,corners,second};
 }));rows.push(...chunk);
 }
}
fs.writeFileSync(__dirname+'/football.js','const football='+JSON.stringify(rows)+';');console.log(rows.length);
}
run().catch(e=>{console.error(e);process.exitCode=1});

