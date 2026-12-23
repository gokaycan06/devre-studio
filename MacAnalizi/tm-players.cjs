const clubs=require('./tm-rosters.json');
const catalog=require('./fc27.json').cards.filter(p=>p.gender==='M');
const clean=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/ø/g,'o').replace(/ł/g,'l').replace(/[^a-z0-9]/g,'');
const byName=new Map();
for(const p of catalog){for(const key of new Set([clean(p.name),clean(p.firstName+' '+p.lastName)])){if(!key)continue;if(!byName.has(key))byName.set(key,[]);byName.get(key).push(p);}}
const words=s=>String(s||'').split(/[\s\-.'’]+/).map(clean).filter(w=>w&&!['jr','junior'].includes(w));
const group=p=>p==='GK'?0:/B$/.test(p)?1:/M$/.test(p)?2:3;
const catalogWords=catalog.map(p=>({p,sets:[words(p.name),words(p.firstName+' '+p.lastName)]}));
const near=(a,b)=>a===b||a.length>=3&&b.length>=3&&(a.startsWith(b)||b.startsWith(a));
const inside=(a,b)=>a.length>0&&a.every(w=>b.some(v=>near(w,v)));
// Kulüp içinde isim parçaları, yoksa soyadı + mevki; kulüp dışında yalnızca en az iki parçası tutan tek aday.
function loose(name,pos,club,used){
 const w=words(name),free=catalogWords.filter(c=>!used.has(c.p.id)&&(c.p.position==='GK')===(pos==='GK')),one=a=>a.length===1?a[0].p:null;
 const same=free.filter(c=>c.p.club===club),subset=c=>c.sets.some(v=>inside(w,v)||inside(v,w));
 return one(same.filter(subset))
  ||one(same.filter(c=>w.at(-1)?.length>=4&&c.sets.some(v=>v.includes(w.at(-1)))&&Math.abs(group(c.p.position)-group(pos))<=1))
  ||(w.length>=2?one(free.filter(c=>c.sets.some(v=>v.length>=2&&v.at(-1)===w.at(-1)&&(w.every(x=>v.includes(x))||v.every(x=>w.includes(x))))&&Math.abs(group(c.p.position)-group(pos))<=1)):null);
}
const tr={'37951':'Çorum FK','114':'Beşiktaş','36':'Fenerbahçe','6890':'Başakşehir','126':'Çaykur Rizespor','10484':'Kasımpaşa','820':'Gençlerbirliği','2832':'Gaziantep'};
const positions={'Goalkeeper':'GK','Centre-Back':'CB','Left-Back':'LB','Right-Back':'RB','Defensive Midfield':'CDM','Central Midfield':'CM','Attacking Midfield':'CAM','Left Midfield':'LM','Right Midfield':'RM','Left Winger':'LW','Right Winger':'RW','Centre-Forward':'ST','Second Striker':'CF'};
const rows=[],exact=new Map(),owner=new Map(),used=new Set();
for(const club of clubs){
 const votes=new Map();for(const person of club.players){const options=byName.get(clean(person.name));if(options?.length===1&&options[0].league===club.league){const c=options[0].club;votes.set(c,(votes.get(c)||0)+1);}}
 const winner=[...votes].sort((a,b)=>b[1]-a[1])[0];club.eaClub=winner?.[1]>=5?winner[0]:null;
 for(const person of club.players){
 const keeper=person.position==='Goalkeeper',options=(byName.get(clean(person.name))||[]).filter(p=>(p.position==='GK')===keeper),local=options.filter(p=>p.club===club.eaClub);
 const p=local.length===1?local[0]:options.length===1?options[0]:null;if(!p)continue;
 const prev=owner.get(p.id);if(prev){if(p.club!==club.eaClub)continue;exact.delete(prev);}
 exact.set(person.id,p);owner.set(p.id,person.id);used.add(p.id);
 }
}
for(const club of clubs){
 for(const person of club.players){
 let p=exact.get(person.id)||null;
 if(!p){p=loose(person.name,positions[person.position]||'CM',club.eaClub,used);if(p){used.add(p.id);if(process.env.ESLESME)console.log(club.name,'|',person.name,'→',p.name,'/',p.firstName,p.lastName,p.rating,p.club);}}
 const photo=person.imageUrl?.startsWith('https://')&&!/default|portrait\/header\/0_|portrait\/big\/0_/i.test(person.imageUrl)?person.imageUrl:p?.img||'';
 rows.push([club.league,tr[club.id]||club.name,person.name,positions[person.position]||p?.position||'—',p?.altPositions.join(',')||'',p?.rating??null,...['pac','sho','pas','dri','def','phy'].map(key=>p?.stats[key]??null),photo,club.id,person.id,p?.img||'']);
 }
}
module.exports=rows;
