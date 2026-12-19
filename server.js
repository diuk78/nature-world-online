const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws');
const PORT=process.env.PORT||3000,MAX=50;
const PRE=['안녕하세요!','같이 낚시해요','월척이다!','불멍 좋다','초롱 예뻐요','잘 가요~'];
const html=fs.readFileSync(path.join(__dirname,'public','index.html'));
const srv=http.createServer((q,r)=>{if(q.url==='/health'){r.end('ok');return}r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html)});
const wss=new WebSocketServer({server:srv,maxPayload:1024});
let nid=1;const P=new Map();
const num=(v,a,b)=>Math.max(a,Math.min(b,+v||0));
const bc=o=>{const s=JSON.stringify(o);wss.clients.forEach(c=>{if(c.readyState===1)c.send(s)})};
wss.on('connection',ws=>{
 if(wss.clients.size>MAX){ws.close(1013,'full');return}
 const id=nid++;ws.lastChat=0;ws.alive=true;
 ws.on('pong',()=>{ws.alive=true});
 ws.on('message',d=>{let m;try{m=JSON.parse(d)}catch(e){return}
  if(m.t==='join'){P.set(id,{id,name:String(m.name||'캠퍼').slice(0,12),col:num(m.col,0,5)|0,x:8,z:12,f:'f',fr:0,fi:0});ws.send(JSON.stringify({t:'hi',id}))}
  else if(m.t==='pos'&&P.has(id)){const p=P.get(id);p.x=num(m.x,-40,40);p.z=num(m.z,-40,40);p.f=['f','b','l','r'].includes(m.f)?m.f:'f';p.fr=num(m.fr,0,2)|0;p.fi=m.fi?1:0}
  else if(m.t==='chat'&&P.has(id)&&PRE.includes(m.m)&&Date.now()-ws.lastChat>1500){ws.lastChat=Date.now();bc({t:'c',id,m:m.m})}});
 ws.on('close',()=>P.delete(id));ws.on('error',()=>{});
});
setInterval(()=>bc({t:'s',p:[...P.values()].map(p=>[p.id,p.name,p.col,+p.x.toFixed(2),+p.z.toFixed(2),p.f,p.fr,p.fi])}),100);
setInterval(()=>wss.clients.forEach(c=>{if(!c.alive){c.terminate();return}c.alive=false;c.ping()}),30000);
srv.listen(PORT,()=>console.log('listening '+PORT));
