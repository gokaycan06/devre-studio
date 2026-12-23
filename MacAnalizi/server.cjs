const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const files={'/':'index.html','/app.js':'app.js','/lol.js':'lol.js','/football.js':'football.js','/style.css':'style.css'};
const model='claude-sonnet-5-6';
async function comment(req,res){
 const reply=(status,body)=>res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}).end(JSON.stringify(body));
 if(req.headers.origin!=='http://'+req.headers.host||!/^127\.0\.0\.1:\d+$/.test(req.headers.host)||req.method!=='POST'||req.headers['content-type']!=='application/json')return reply(403,{error:'Yerel sayfadan istek gerekli.'});
 try{
 let raw='';
 for await(const part of req){raw+=part;if(raw.length>6000)return reply(413,{error:'İstek çok uzun.'});}
 const {context}=JSON.parse(raw);
 if(typeof context!=='string'||!context.trim())return reply(400,{error:'Analiz bulunamadı.'});
 if(!process.env.AIMO_API_KEY)return reply(503,{error:'Sunucuda AIMO anahtarı eksik.'});
 const response=await fetch('https://aimo.morten.com.tr/v1/chat/completions',{
 method:'POST',redirect:'error',signal:AbortSignal.timeout(45000),
 headers:{Authorization:'Bearer '+process.env.AIMO_API_KEY,'Content-Type':'application/json'},
 body:JSON.stringify({model,max_tokens:2000,messages:[
 {role:'system',content:'Türkçe konuşan bir veri analistisin. Verilen panel verilerini üç kısa cümlede yorumla. Sayıları koru. Tahmin, simülasyon ve gözlemi ayır. Nedensellik veya kesin sonuç iddia etme. Ayrıca bahis önerme.'},
 {role:'user',content:context}]})});
 if(!response.ok)return reply(502,{error:'AIMO isteği tamamlanamadı (HTTP '+response.status+').'});
 const body=await response.json(),text=body.choices?.[0]?.message?.content;
 if(typeof text!=='string'||!text.trim())return reply(502,{error:'AIMO boş yanıt verdi.'});
 reply(200,{text,model});
 }catch{reply(502,{error:'AIMO bağlantısı tamamlanamadı. Tekrar deneyebilirsin.'});}
}
http.createServer((req,res)=>{
 if(req.url==='/api/comment')return comment(req,res);
 const file=files[req.url];if(typeof file!=='string'){res.writeHead(404).end();return;}
 fs.readFile(path.join(__dirname,file),(err,body)=>{
 if(err){res.writeHead(500).end();return;}
 const ext=path.extname(file);res.writeHead(200,{'Content-Type':({'.js':'application/javascript','.html':'text/html','.css':'text/css'})[ext]+'; charset=utf-8'}).end(body);});
}).listen(Number(process.argv[2]||8765),'127.0.0.1',()=>console.log('Sunucu hazır'));


