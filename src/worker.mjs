import {makeApi} from './api.mjs';
function d1Store(db){
 const rowToRoom=x=>x?{code:x.code,rev:x.rev,game:JSON.parse(x.game),members:JSON.parse(x.members),botAt:x.bot_at,updated:x.updated}:null;
 return {async get(code){return rowToRoom(await db.prepare('SELECT * FROM rooms WHERE code=?').bind(code).first())},
 async insert(r){const x=await db.prepare('INSERT OR IGNORE INTO rooms(code,rev,game,members,bot_at,updated) VALUES(?,?,?,?,?,?)').bind(r.code,r.rev,JSON.stringify(r.game),JSON.stringify(r.members),r.botAt,r.updated).run();return x.meta.changes===1},
 async cas(r,old){const x=await db.prepare('UPDATE rooms SET rev=?,game=?,members=?,bot_at=?,updated=? WHERE code=? AND rev=?').bind(r.rev,JSON.stringify(r.game),JSON.stringify(r.members),r.botAt,r.updated,r.code,old).run();return x.meta.changes===1}}
}
const PAGES_ORIGIN='https://cw422.github.io';
function cors(origin,env){
 if(origin!==(env.PAGES_ORIGIN||PAGES_ORIGIN))return null;
 return {'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, X-Room-Token, X-City-Capital-Version, Authorization','Access-Control-Max-Age':'600','Vary':'Origin'};
}
export default {async fetch(request,env){const u=new URL(request.url);if(u.pathname.startsWith('/api/')){
 const headers=cors(request.headers.get('Origin'),env);
 if(request.method==='OPTIONS')return new Response(null,{status:headers?204:403,headers:headers||{}});
 let response;
 if(u.pathname!=='/api/health'&&!env.DB)response=new Response(JSON.stringify({error:'联机数据库尚未绑定'}),{status:503,headers:{'content-type':'application/json'}});
 else response=await makeApi(d1Store(env.DB))(request);
 if(headers){const merged=new Headers(response.headers);Object.entries(headers).forEach(([k,v])=>merged.set(k,v));return new Response(response.body,{status:response.status,headers:merged})}
 return response
 }const file=ASSET_FILES[u.pathname==='/'?'/index.html':u.pathname]??null;if(!file)return new Response('Not found',{status:404});return new Response(file.body,{headers:{'content-type':file.type,'cache-control':'no-cache','x-content-type-options':'nosniff','referrer-policy':'same-origin'}})}};
