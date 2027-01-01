const http=require('http'),fs=require('fs');
let db={users:[],msgs:[]};
try{db=JSON.parse(fs.readFileSync('data.json'))}catch(e){} if(!db.statuses)db.statuses=[];
const save=()=>fs.writeFileSync('data.json',JSON.stringify(db));
const send=(r,o)=>{r.writeHead(200,{'Content-Type':'application/json'});r.end(JSON.stringify(o))};
const body=q=>new Promise(ok=>{let d='';q.on('data',c=>d+=c);q.on('end',()=>ok(JSON.parse(d||'{}')))});
const me=t=>db.users.find(u=>u.token==t);
http.createServer(async(q,r)=>{
let u=new URL(q.url,'http://x'),p=u.pathname;
if(p=='/'){r.writeHead(200,{'Content-Type':'text/html'});return r.end(fs.readFileSync('index.html'))}if(['/.well-known/assetlinks.json','/manifest.json','/sw.js','/icon-192.png','/icon-512.png','/icon.svg'].includes(p)){try{let f=fs.readFileSync('.'+p);r.writeHead(200,{'Content-Type':p.endsWith('assetlinks.json')?'application/json':p.endsWith('.json')?'application/manifest+json':p.endsWith('.js')?'text/javascript':p.endsWith('.svg')?'image/svg+xml':'image/png'});return r.end(f)}catch(e){r.writeHead(404);return r.end('Not found')}}
if(p=='/register'){let b=await body(q);
if(!b.name||!b.pass)return send(r,{error:'Weka jina na password'});
let code;do{code='MC-'+Math.floor(100000+Math.random()*900000)}
while(db.users.find(x=>x.code==code));
if(db.users.some(x=>x.name.toLowerCase()==b.name.toLowerCase()))return send(r,{error:'Jina hili lipo, ingia kwa code yako'});let user={name:b.name,pass:b.pass,code,token:Math.random().toString(36).slice(2)};
db.users.push(user);save();return send(r,user)}
if(p=='/login'){let b=await body(q);
let user=db.users.find(x=>x.code==b.code&&x.pass==b.pass);
return send(r,user||{error:'Code ama password si sahihi'})}
if(p=='/find'){let user=db.users.find(x=>x.code==u.searchParams.get('code'));
return send(r,user?{name:user.name,code:user.code}:{error:'Huyo mtu hajapatikana'})}
if(p=='/send'){let b=await body(q),from=me(b.token);
if(!from)return send(r,{error:'Login tena'});
if(Buffer.byteLength(b.text||'')>5000000)return send(r,{error:'Message imezidi 1 KB'})
let to=db.users.find(x=>x.code==b.to);
if(!to)return send(r,{error:'Recipient hajapatikana'});
if(b.id&&db.msgs.some(x=>x.id==b.id))return send(r,{ok:1});let m={id:b.id||null,from:from.code,to:to.code,text:b.text,audio:b.audio||null,image:b.image||null,time:Date.now()};
db.msgs.push(m);save();return send(r,m)}
if(p=='/status'){let b=await body(q),from=me(b.token);if(!from)return send(r,{error:'no'});db.statuses.push({code:from.code,name:from.name,image:b.image||null,time:Date.now()});save();return send(r,{ok:1})}
if(p=='/statuses'){let b=await body(q);if(!me(b.token))return send(r,{error:'no'});return send(r,db.statuses.filter(x=>Date.now()-x.time<864e5).slice(-50))}
if(p=='/delete'){let b=await body(q),from=me(b.token);if(!from)return send(r,{error:'no'});db.msgs=db.msgs.filter(m=>b.all?!(m.from==from.code&&m.to==b.to):!(m.time==b.time&&m.from==from.code));save();return send(r,{ok:1})}
  if(p=='/deletestatus'){let b=await body(q),from=me(b.token);if(!from)return send(r,{error:'no'});db.statuses=db.statuses.filter(x=>!(x.code==from.code&&x.time==b.time));save();return send(r,{ok:1})}
if(p=='/edit'){let b=await body(q),from=me(b.token);if(!from)return send(r,{error:'no'});let m=db.msgs.find(m=>m.time==b.time&&m.from==from.code);if(m&&b.text&&b.text.trim()){m.text=b.text.slice(0,1000);m.edited=1;save()}return send(r,{ok:1})}
  if(p=='/chats'){let from=me(u.searchParams.get('token'));if(!from)return send(r,[]);let codes=[...new Set(db.msgs.filter(m=>m.to==from.code||m.from==from.code).map(m=>m.from==from.code?m.to:m.from))];return send(r,codes.map(c=>{let user=db.users.find(x=>x.code==c);return{name:user?user.name:c,code:c}}))}
if(p=='/unread'){let from=me(u.searchParams.get('token'));if(!from)return send(r,{});let c={};db.msgs.forEach(m=>{if(m.to==from.code&&!m.read)c[m.from]=(c[m.from]||0)+1});return send(r,c)}
if(p=='/unread'){let from=me(u.searchParams.get('token'));if(!from)return send(r,{});let c={};db.msgs.forEach(m=>{if(m.to==from.code&&!m.read)c[m.from]=(c[m.from]||0)+1});return send(r,c)}
if(p=='/messages'){let from=me(u.searchParams.get('token')),other=u.searchParams.get('with');
if(!from)return send(r,{error:'Login tena'});
db.msgs.forEach(m=>{if(m.from==other&&m.to==from.code)m.read=1});save();return send(r,db.msgs.filter(m=>
(m.from==from.code&&m.to==other)||(m.from==other&&m.to==from.code)))}
send(r,{error:'Not found'});
}).listen(process.env.PORT||3000,()=>console.log('MyChat iko http://localhost:3000'));
