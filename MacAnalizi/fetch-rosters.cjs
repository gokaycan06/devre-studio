// Transfermarkt 2026/27 kadrolarını hız sınırına uyarak çeker; yarıda kalırsa kaldığı yerden sürer.
const fs=require('node:fs');
const leagues={TR1:'Trendyol Süper Lig',GB1:'Premier League',ES1:'LALIGA EA SPORTS',IT1:'Serie A Enilive',FR1:"Ligue 1 McDonald's",L1:'Bundesliga'};
const own=__dirname+'/tm-cache.json',other=__dirname+'/tm-progress.json';
const read=f=>{try{return JSON.parse(fs.readFileSync(f,'utf8'));}catch{return {};}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function get(path){
 let errors=0,limited=0;
 for(;;){
  await sleep(1700);
  let r;try{r=await fetch('https://transfermarkt-api.fly.dev/'+path+'?season_id=2026',{signal:AbortSignal.timeout(45000)});}
  catch(e){if(++errors>=5)throw Error(path+' '+e.message);await sleep(3000*errors);continue;}
  if(r.status===429){if(++limited>60)throw Error(path+' 429');await sleep(1000*(Number(r.headers.get('retry-after'))||1)+2000);continue;}
  if(!r.ok){if(++errors>=5)throw Error(path+' '+r.status);await sleep(3000*errors);continue;}
  return r.json();
 }
}
(async()=>{
 const cache=read(own),clubs=[],failed=[];
 for(const [id,league] of Object.entries(leagues)){
  const key='league:'+id;if(!cache[key]){const list=await get('competitions/'+id+'/clubs');if(String(list.seasonId)!=='2026'||list.clubs.length<18)throw Error('Lig listesi '+id);cache[key]=list.clubs;fs.writeFileSync(own,JSON.stringify(cache));}
  clubs.push(...cache[key].map(c=>({...c,league})));
 }
 console.log('kulüp',clubs.length);
 for(const [n,c] of clubs.entries()){
  if(!cache[c.id]){
   const shared=read(other)[c.id];
   if(shared?.players?.length>=11)cache[c.id]=shared;
   else try{const d=await get('clubs/'+c.id+'/players');if(!(d.players?.length>=11))throw Error('kadro '+d.players?.length);cache[c.id]={...c,updatedAt:d.updatedAt,players:d.players.map(({id,name,position,imageUrl})=>({id,name,position,imageUrl}))};}
   catch(e){failed.push(c.name);console.log('HATA',c.name,e.message);continue;}
   fs.writeFileSync(own,JSON.stringify(cache));
  }
  if((n+1)%10===0)console.log(new Date().toLocaleTimeString(),n+1+'/'+clubs.length);
 }
 const done=clubs.filter(c=>cache[c.id]).map(c=>({...c,...cache[c.id],league:c.league}));
 if(!failed.length)fs.writeFileSync(__dirname+'/tm-rosters.json',JSON.stringify(done));
 console.log('BİTTİ',done.length,done.reduce((s,c)=>s+c.players.length,0),'eksik:',failed.join(', ')||'yok');
 if(failed.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
