const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws');
const PORT=process.env.PORT||3000,ROOM_MAX=30,TOTAL_MAX=240;
const PRE=['안녕하세요!','같이 낚시해요','월척이다!','불멍 좋다','초롱 예뻐요','잘 가요~'];
const PUB=path.join(__dirname,'public');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.webmanifest':'application/manifest+json; charset=utf-8','.png':'image/png','.json':'application/json; charset=utf-8'};
const srv=http.createServer((q,r)=>{
 const url=(q.url||'/').split('?')[0];
 if(url==='/health'){r.end('ok');return}
 const rel=url==='/'?'index.html':url.replace(/^\/+/,'');
 const file=path.join(PUB,rel);
 if(!file.startsWith(PUB)||!fs.existsSync(file)||!fs.statSync(file).isFile()){
  r.writeHead(200,{'Content-Type':TYPES['.html'],'Cache-Control':'no-cache'});
  r.end(fs.readFileSync(path.join(PUB,'index.html')));return}
 r.writeHead(200,{'Content-Type':TYPES[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});
 r.end(fs.readFileSync(file))});
const wss=new WebSocketServer({server:srv,maxPayload:1024});
let nid=1;const P=new Map();
const num=(v,a,b)=>Math.max(a,Math.min(b,+v||0));
const roomCount=r=>{let n=0;P.forEach(p=>{if(p.room===r)n++});return n};
const pickRoom=()=>{for(let r=1;r<=TOTAL_MAX/ROOM_MAX;r++)if(roomCount(r)<ROOM_MAX)return r;return 0};
const sendRoom=(room,o)=>{const s=JSON.stringify(o);wss.clients.forEach(c=>{if(c.readyState===1&&c.room===room)c.send(s)})};
wss.on('connection',ws=>{
 if(wss.clients.size>TOTAL_MAX){ws.close(1013,'full');return}
 const id=nid++;ws.lastChat=0;ws.alive=true;ws.room=0;
 ws.on('pong',()=>{ws.alive=true});
 ws.on('message',d=>{let m;try{m=JSON.parse(d)}catch(e){return}
  if(m.t==='join'&&!P.has(id)){const room=pickRoom();if(!room){ws.close(1013,'full');return}ws.room=room;
   P.set(id,{id,room,name:String(m.name||'캠퍼').slice(0,12),col:num(m.col,0,5)|0,hat:num(m.hat,0,3)|0,x:8,z:12,f:'f',fr:0,fi:0});
   ws.send(JSON.stringify({t:'hi',id,room}))}
  else if(m.t==='pos'&&P.has(id)){const p=P.get(id);p.x=num(m.x,-62,62);p.z=num(m.z,-62,62);p.f=['f','b','l','r'].includes(m.f)?m.f:'f';p.fr=num(m.fr,0,2)|0;p.fi=m.fi?1:0}
  else if(m.t==='chat'&&P.has(id)&&PRE.includes(m.m)&&Date.now()-ws.lastChat>1500){ws.lastChat=Date.now();sendRoom(ws.room,{t:'c',id,m:m.m})}});
 ws.on('close',()=>P.delete(id));ws.on('error',()=>{});
});
setInterval(()=>{const rooms={};P.forEach(p=>{(rooms[p.room]=rooms[p.room]||[]).push([p.id,p.name,p.col,+p.x.toFixed(2),+p.z.toFixed(2),p.f,p.fr,p.fi,p.hat])});
 Object.keys(rooms).forEach(r=>sendRoom(+r,{t:'s',p:rooms[r]}))},100);
setInterval(()=>wss.clients.forEach(c=>{if(!c.alive){c.terminate();return}c.alive=false;c.ping()}),30000);
srv.listen(PORT,()=>console.log('listening '+PORT));
