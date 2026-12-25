import {makeApi} from './api.mjs';
function d1Store(db){
 const rowToRoom=x=>x?{code:x.code,rev:x.rev,game:JSON.parse(x.game),members:JSON.parse(x.members),botAt:x.bot_at,updated:x.updated}:null;
 return {async get(code){return rowToRoom(await db.prepare('SELECT * FROM rooms WHERE code=?').bind(code).first())},
 async insert(r){const x=await db.prepare('INSERT OR IGNORE INTO rooms(code,rev,game,members,bot_at,updated) VALUES(?,?,?,?,?,?)').bind(r.code,r.rev,JSON.stringify(r.game),JSON.stringify(r.members),r.botAt,r.updated).run();return x.meta.changes===1},
 async cas(r,old){const x=await db.prepare('UPDATE rooms SET rev=?,game=?,members=?,bot_at=?,updated=? WHERE code=? AND rev=?').bind(r.rev,JSON.stringify(r.game),JSON.stringify(r.members),r.botAt,r.updated,r.code,old).run();return x.meta.changes===1}}
}
export default {async fetch(request,env){const u=new URL(request.url);if(u.pathname.startsWith('/api/')){if(u.pathname!=='/api/health'&&!env.DB)return new Response(JSON.stringify({error:'联机数据库尚未绑定'}),{status:503,headers:{'content-type':'application/json'}});return makeApi(d1Store(env.DB))(request)}const file=ASSET_FILES[u.pathname==='/'?'/index.html':u.pathname]??null;if(!file)return new Response('Not found',{status:404});return new Response(file.body,{headers:{'content-type':file.type,'cache-control':'no-cache','x-content-type-options':'nosniff','referrer-policy':'same-origin'}})}};
