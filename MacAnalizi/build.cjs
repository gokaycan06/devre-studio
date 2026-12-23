const fs=require('fs'),vm=require('vm');process.chdir(__dirname);
const a=vm.runInNewContext(fs.readFileSync('catalog.src','utf8')+';archive'),fc=require('./fc27.json');
a.fc=require('./tm-players.cjs');
const ext=fs.readFileSync('extension.src','utf8').replace('function eleven(team){','function eleven(team, formations=shapeSlots[0]){').replace('function analyze(){','function analyze(){if(mode===0)return matchAnalysis();').replace('clubEnabled=true;const [group',"clubEnabled=true;document.body.classList.add('fut');if(i===0)return footballScreen();return arenaScreen();const [group");
const core=fs.readFileSync('core.src','utf8').replace('İkinci yarıda hangi takım daha çok şut çeker?','Maç sonu olasılıkları');
const comment=fs.readFileSync('comment.src','utf8').replace('const context=[','const context=footballContext||[');
fs.writeFileSync('app.js',['const archive='+JSON.stringify(a)+';','const seasonRows='+fs.readFileSync('history.json','utf8')+';',core,ext,fs.readFileSync('matchday.src','utf8'),'const sporlar='+fs.readFileSync('sporlar.json','utf8')+';',fs.readFileSync('arena.src','utf8'),comment].join('\n'));
console.log(a.fc.length,new Set(a.fc.map(p=>p[1])).size);

