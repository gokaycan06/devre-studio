const fs=require('fs');const rows=require('./superlig.json');
async function load(m){const r=await fetch('https://site.api.espn.com/apis/site/v2/sports/soccer/tur.1/summary?event='+m.id,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error(r.status);const d=await r.json();const teams=m.names.map((_,i)=>d.header.competitions[0].competitors.find(t=>t.homeAway===(i?'away':'home')).id);
m.lineup=teams.map(id=>d.rosters?.find(t=>t.team.id===id)?.roster.filter(p=>p.starter).map(p=>p.athlete.displayName)||[]);
const ev=(d.keyEvents||[]).filter(e=>e.scoringPlay||/red-card|yellow-card-red|second-yellow/i.test(e.type.type)).map(e=>{const min=Number(e.clock.displayValue.match(/^\d+/)?.[0]);return [min,e.scoringPlay?'G':'R',teams.indexOf(e.team?.id),e.clock.displayValue];}).filter(e=>e[2]>=0);
m.timeline=teams.every((_,i)=>m.score[i]===ev.filter(e=>e[1]==='G'&&e[2]===i).length)?ev:null;
}
(async()=>{for(let i=0;i<rows.length;i+=5)await Promise.all(rows.slice(i,i+5).map(m=>load(m).catch(()=>{m.timeline=null})));fs.writeFileSync(__dirname+'/history.json',JSON.stringify(rows));console.log('Doğrulanan olay akışı',rows.filter(m=>m.timeline).length);})();
