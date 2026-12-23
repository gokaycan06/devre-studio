// veri/*.json -> sporlar.json : takımlar, oyuncular, maç arşivi, yürüyen Elo tahminleri ve test karnesi
const fs=require('fs');process.chdir(__dirname);
const {evaluate,grid}=require('./analiz.cjs');
const load=n=>JSON.parse(fs.readFileSync('veri/'+n+'.json','utf8'));
const round=(v,d=1)=>Number.isFinite(v)?+v.toFixed(d):null;
const text=s=>String(s||'').replace(/&#0?39;/g,"'").replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/\s+/g,' ').trim();
const out={};
// games: {a,b,y,sa,sb,date,...}; tahminler p alanına yazılır
function pack(key,games,g,seasonOf,extra){
 const r=evaluate(games,g,seasonOf);games.forEach((m,i)=>m.p=round(r.out[i].p,3));
 out[key]={...extra(r),config:r.config,test:{...r.test,bins:r.test.bins.map(b=>[b.n,b.win,round(b.sum,2)])},games:games.map(m=>[m.date,m.a,m.b,m.sa??null,m.sb??null,m.y,m.p,m.note||''])};
 const o=r.out.slice(Math.floor(r.out.length*.3)).filter(x=>x.m.margin);
 if(key==='el'||key==='nba'){const b=o.reduce((s,x)=>s+x.d*x.m.margin,0)/o.reduce((s,x)=>s+x.d**2,0);out[key].perElo=b;out[key].sd=Math.sqrt(o.reduce((s,x)=>s+(x.m.margin-b*x.d)**2,0)/o.length);}
 console.log(key,'maç',games.length,'takım',Object.keys(out[key].teams).length,'test',r.test.correct+'/'+r.test.n,'logloss',r.test.logloss);
}
const five=(players)=>{const need={G:2,F:2,C:1},pick=[];const s=players.filter(p=>!p.out&&p.min).sort((a,b)=>b.min-a.min);for(const p of s){const k=p.pos[0];if(need[k]){need[k]--;pick.push(p);}}for(const p of s)if(pick.length<5&&!pick.includes(p))pick.push(p);return pick.slice(0,5).sort((a,b)=>'GFC'.indexOf(a.pos[0])-'GFC'.indexOf(b.pos[0])).map(p=>p.name);};
const basketRow=p=>[p.name,p.pos,round(p.min),round(p.pts),round(p.reb),round(p.ast),round(p.stl),round(p.blk),round(p.tov),round(p.eff)];

{ // EuroLeague
 const d=load('el'),tr={ULK:'Fenerbahçe',IST:'Anadolu Efes',BES:'Beşiktaş',BAS:'Baskonia',PAM:'Valencia Basket',PAR:'Partizan',ZAL:'Žalgiris'};
 const nm=(code,f)=>tr[code]||d.clubs.find(c=>c.code===code)?.abbreviatedName||f||code;
 const games=[...d.gamesE2025,...d.gamesE2026].filter(g=>g.played&&g.score[0]!==g.score[1]&&g.score[0]>0).sort((a,b)=>a.date.localeCompare(b.date)).map(g=>({a:nm(g.home,g.names[0]),b:nm(g.away,g.names[1]),y:g.score[0]>g.score[1]?1:0,sa:g.score[0],sb:g.score[1],margin:g.score[0]-g.score[1],date:g.date.slice(0,10)}));
 const title=n=>n.split(', ').reverse().join(' ').toLowerCase().replace(/(^|[\s\-'’.])(\p{L})/gu,(m,a,b)=>a+b.toUpperCase()).replace(/\b(Ii|Iii|Iv)\b/g,s=>s.toUpperCase());
 pack('el',games,grid([8,14,20,28],[30,60,90,120],[.5,.75,1]),m=>m.date>='2026-08'?1:0,r=>({teams:Object.fromEntries(d.clubs.map(c=>{const name=nm(c.code),t=d.teams.find(t=>t.team.code===c.code);
  const st=new Map(d.players.map(p=>[p.player.code.replace(/^0+/,''),p]));const pc=s=>parseFloat(s);
  const players=d.people[c.code].map(p=>{const s=st.get(p.code.replace(/^0+/,''));return {name:title(p.name),pos:({Guard:'G',Forward:'F',Center:'C'})[p.pos]||'F',min:s?.minutesPlayed,pts:s?.pointsScored,reb:s?.totalRebounds,ast:s?.assists,stl:s?.steals,blk:s?.blocks,tov:s?.turnovers,eff:s?.pir};}).sort((a,b)=>(b.min||0)-(a.min||0));
  return [name,{lig:'EuroLeague',logo:c.images?.crest,elo:Math.round(r.ratings.get(name)??1500),xi:five(players),players:players.map(basketRow),avg:[pc(t.twoPointersPercentage),pc(t.threePointersPercentage),pc(t.freeThrowsPercentage),t.totalRebounds,t.assists,t.steals,t.blocks,t.turnovers,t.foulsCommited].map(v=>round(v))}];}))}));
}
{ // NBA
 const d=load('nba'),seen=new Map();for(const t of d.teams)for(const g of t.games)if(g.done&&g.score.every(Number.isFinite)&&g.score[0]!==g.score[1])seen.set(g.id,g);const known=new Set(d.teams.map(t=>t.name));
 const games=[...seen.values()].filter(g=>g.teams.every(t=>known.has(t))).sort((a,b)=>a.date.localeCompare(b.date)).map(g=>({a:g.teams[0],b:g.teams[1],y:g.score[0]>g.score[1]?1:0,sa:g.score[0],sb:g.score[1],margin:g.score[0]-g.score[1],date:g.date.slice(0,10)}));
 const lab=Object.fromEntries(d.labels),ath=new Map(d.ath.map(a=>[a.id,(c,n)=>a.cats[c]?.[lab[c].indexOf(n)]]));
 pack('nba',games,grid([8,14,20,28],[20,45,70,100],[.5,.75,1]),m=>m.date>='2026-08'?1:0,r=>({teams:Object.fromEntries(d.teams.map(t=>{
  const players=t.roster.map(p=>{const f=ath.get(p.id),o=n=>f?.('offensive',n),pts=o('avgPoints'),reb=f?.('general','avgRebounds'),ast=o('avgAssists'),stl=f?.('defensive','avgSteals'),blk=f?.('defensive','avgBlocks'),tov=o('avgTurnovers');
   return {name:p.name,pos:(p.pos||'F').replace('PG','G').replace('SG','G').replace('SF','F').replace('PF','F'),out:p.inj==='Out',min:f?.('general','avgMinutes'),pts,reb,ast,stl,blk,tov,eff:f?pts+reb+ast+stl+blk-tov-(o('avgFieldGoalsAttempted')-o('avgFieldGoalsMade'))-(o('avgFreeThrowsAttempted')-o('avgFreeThrowsMade')):undefined};}).sort((a,b)=>(b.min||0)-(a.min||0));
  const s=t.stats;return [t.name,{lig:'NBA',logo:t.logo,elo:Math.round(r.ratings.get(t.name)??1500),xi:five(players),players:players.map(p=>{const x=basketRow(p);if(p.out)x[0]+=' (sakat)';return x;}),avg:[100*s.avgTwoPointFieldGoalsMade/s.avgTwoPointFieldGoalsAttempted,s.threePointFieldGoalPct??s.threePointPct,s.freeThrowPct,s.avgRebounds,s.avgAssists,s.avgSteals,s.avgBlocks,s.avgTurnovers,s.avgFouls].map(v=>round(v))}];}))}));
}
{ // LoL
 const d=load('lol'),leagueOf={'LoL Champions Korea':'LCK','LoL EMEA Championship':'LEC','Tencent LoL Pro League':'LPL','League of Legends Championship Series':'LCS','Circuit Brazilian League of Legends':'CBLOL','League of Legends Championship Pacific':'LCP'};
 const num=v=>v===''||v==null?null:Number(v);
 const games=d.games.filter(g=>g.w===g.a||g.w===g.b).map(g=>({a:text(g.a),b:text(g.b),y:g.w===g.a?1:0,sa:num(g.ka),sb:num(g.kb),date:g.d.slice(0,10),note:text(g.t),l:g.l})).sort((x,y)=>x.date.localeCompare(y.date));
 const lig=new Map(),count=new Map(),last=new Map();for(const m of games)for(const t of [m.a,m.b]){count.set(t,(count.get(t)||0)+1);last.set(t,m.date);if(leagueOf[m.l])lig.set(t,leagueOf[m.l]);}
 const stat=new Map(d.stats.map(s=>[text(s.link)+'|'+s.role,s])),order=['Top','Jungle','Mid','Bot','Support'];
 pack('lol',games,grid([12,20,28,40],[0,15,30,50]),undefined,r=>({teams:Object.fromEntries([...lig].filter(([t])=>count.get(t)>=15&&last.get(t)>='2026-06').map(([t,l])=>{
  const players=d.players.filter(p=>text(p.team)===t).map(p=>{const s=stat.get(text(p.page)+'|'+p.role)||stat.get(text(p.id)+'|'+p.role);return {name:text(p.id),real:text(p.name),role:p.role,sub:p.sub==='1'||p.sub==='Yes',g:Number(s?.g||0),s};}).sort((a,b)=>order.indexOf(a.role)-order.indexOf(b.role)||a.sub-b.sub||b.g-a.g);
  const xi=order.map(o=>players.find(p=>p.role===o)?.name||null);
  return [t,{lig:l,elo:Math.round(r.ratings.get(t)),xi,players:players.map(({name,real,role,g,s})=>[name,real,role,g||null,...(s?[round((Number(s.k)+Number(s.a))/Math.max(1,Number(s.d)),2),round(+s.k),round(+s.d),round(+s.a),round(+s.cs,0)]:[null,null,null,null,null])])}];}))}));
}
{ // CS2 · Valve bölgesel sıralaması
 const d=load('cs'),m=new Map(),teams={};
 for(const [,t] of d.details){const me=text(t.match(/Team Name: (.+?)<br/)[1]);for(const x of t.matchAll(/\|\s*\d+ \|\s*(\d+) \| (\d{4}-\d\d-\d\d) \| (.+?)\s*\| ([WL]) /g))if(!m.has(x[1])){const o=text(x[3]),y=x[4]==='W'?1:0;m.set(x[1],me<o?{a:me,b:o,y,date:x[2],id:+x[1]}:{a:o,b:me,y:1-y,date:x[2],id:+x[1]});}
  teams[me]={lig:text(t.match(/Region: \[([^\]]+)/)?.[1]).replace('Europe','Avrupa').replace('Americas','Amerika').replace('Asia','Asya'),puan:Number(t.match(/Final Rank Value:\s*([\d.]+)/)[1]),sira:Number(t.match(/Global Rank: \[(\d+)/)[1]),xi:text(t.match(/Roster: (.+?)<br/)[1]).split(', ')};}
 const games=[...m.values()].sort((a,b)=>a.date.localeCompare(b.date)||b.id-a.id);
 pack('cs',games,grid([16,24,32,48,64],[0]),undefined,r=>{for(const [n,t] of Object.entries(teams)){t.elo=Math.round(r.ratings.get(n)??1500);t.players=t.xi.map(p=>[p]);}return {teams,kaynak:d.file};});
}
{ // Dota 2 · OpenDota
 const d=load('dota').filter(t=>t.players.length>=3),m=new Map(),day=s=>new Date(s*1000).toISOString().slice(0,10);
 for(const t of d)for(const x of t.matches)if(x.opp&&!m.has(x.id)){const a=text(t.name),b=text(x.opp);m.set(x.id,a<b?{a,b,y:x.win?1:0,sa:x.score[0],sb:x.score[1],at:x.at,date:day(x.at),note:text(x.league)}:{a:b,b:a,y:x.win?0:1,sa:x.score[1],sb:x.score[0],at:x.at,date:day(x.at),note:text(x.league)});}
 pack('dota',[...m.values()].sort((a,b)=>a.at-b.at),grid([16,24,32,48,64],[0]),undefined,r=>({teams:Object.fromEntries(d.map(t=>[text(t.name),{lig:'Profesyonel',logo:t.logo_url||undefined,elo:Math.round(r.ratings.get(text(t.name))??1500),puan:Math.round(t.rating),xi:t.players.slice(0,5).map(p=>text(p.name)),players:t.players.map(p=>[text(p.name),p.games_played,p.wins,round(100*p.wins/p.games_played)])}]))}));
}
{ // Valorant · vlr.gg sıralaması ve takım sayfaları
 const d=load('val'),teams={},m=new Map();
 for(const t of d){const roster=[...t.html.matchAll(/team-roster-item-name-alias">([\s\S]*?)<\/div>\s*(?:<div class="team-roster-item-name-real">([\s\S]*?)<\/div>)?([\s\S]*?)<\/a>/g)].map(x=>({name:text(x[1].replace(/<[^>]*>/g,'')),real:text(x[2]),role:text(x[3].match(/name-role[^>]*>([\s\S]*?)</)?.[1])}));
  const players=roster.filter(p=>!p.role||/^(sub|inactive)$/i.test(p.role)),name=text(t.name);
  teams[name]={lig:t.region,logo:t.logo?.startsWith('//')?'https:'+t.logo:undefined,elo:t.rating,rekor:t.record,xi:players.filter(p=>!p.role).slice(0,5).map(p=>p.name),players:players.map(p=>[p.name,p.real,p.role?'Yedek':'As'])};
  const recent=t.html.slice(t.html.indexOf('Recent Results'));for(const x of recent.split('class="wf-card fc-flex m-item"').slice(1)){const id=x.match(/data-match-id="(\d+)"/)?.[1],s=x.match(/m-item-result[^>]*>\s*<span>(\d+)<\/span>[\s\S]*?<span>(\d+)<\/span>/),o=x.match(/m-item-team text-of mod-right">[\s\S]*?m-item-team-name">\s*([\s\S]*?)\s*<\/span>/),dt=x.match(/(\d{4})\/(\d\d)\/(\d\d)/);
   if(id&&s&&o&&dt&&s[1]!==s[2]&&!m.has(id))m.set(id,[dt.slice(1).join('-'),name,text(o[1]),+s[1],+s[2],+s[1]>+s[2]?1:0,null,'']);}}
 out.val={teams,games:[...m.values()].sort((a,b)=>a[0].localeCompare(b[0]))};console.log('val maç',out.val.games.length,'takım',Object.keys(teams).length,'kadro',Object.values(teams).map(t=>t.xi.length).join(','));
}
{ // Satranç · FIDE klasik liste
 const rows=[...load('chess').h.matchAll(/profile\/(\d+)>([^<]+)<[\s\S]*?svg" height=20> (\w+)[\s\S]*?rating_column>(\d+)[\s\S]*?bday_column>(\d+)/g)];
 out.chess={teams:Object.fromEntries(rows.map((x,i)=>[text(x[2]).split(', ').reverse().join(' '),{lig:'FIDE ilk 100',elo:+x[4],ulke:x[3],dogum:+x[5],sira:i+1}])),games:[]};console.log('chess',rows.length);
}
{ // LoL 10. dakika modelinin ayrılmış test maçları, iki tarafın ham değerleriyle
 const [h,...l]=fs.readFileSync('../LoL10/matches.csv','utf8').trim().split(/\r?\n/),c=h.split(','),rows=l.map(x=>{const v=x.split(',').map(Number);return n=>v[c.indexOf(n)];});
 let seed=493;for(let i=rows.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%(i+1);[rows[i],rows[j]]=[rows[j],rows[i]];}
 const test=rows.slice(Math.floor(rows.length*.8)),mean=n=>round(rows.reduce((s,g)=>s+g(n),0)/rows.length,0);
 out.lol.demos=test.slice(0,100).map(g=>[...['TotalGold','TotalExperience','Kills','Dragons','TowersDestroyed','Heralds'].map(k=>[g('blue'+k),g('red'+k)]),g('blueWins')]);out.lol.mean=['TotalGold','TotalExperience','Kills'].map(k=>mean('blue'+k));
}
fs.writeFileSync('sporlar.json',JSON.stringify(out));console.log('boyut',(fs.statSync('sporlar.json').size/1024).toFixed(0)+' KB');
