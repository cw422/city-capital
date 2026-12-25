import test from 'node:test';
import assert from 'node:assert/strict';
import {makeApi} from '../src/api.mjs';
import {groupSet,buildCost} from '../src/engine.mjs';
const data=new Map();const store={async get(c){return structuredClone(data.get(c)||null)},async insert(r){if(data.has(r.code))return false;data.set(r.code,structuredClone(r));return true},async cas(r,old){if(data.get(r.code)?.rev!==old)return false;data.set(r.code,structuredClone(r));return true}};
const api=makeApi(store);
async function request(path,{data,token,version='3'}={}){const res=await api(new Request('https://example.test'+path,{method:data===undefined?'GET':'POST',headers:{'x-city-capital-version':version,...(token?{'x-room-token':token}:{}),...(data!==undefined?{'content-type':'application/json'}:{})},...(data!==undefined?{body:JSON.stringify(data)}:{})}));return {status:res.status,...await res.json()}}
test('two clients create, join, chat, start, sync and reject other-player action',async()=>{let host=await request('/api/rooms',{data:{name:'Alpha',settings:{capacity:4,bots:1}}});assert.equal(host.status,201);assert(host.token);const path='/api/rooms/'+host.code;let guest=await request(path+'/join',{data:{name:'Beta'}});assert.equal(guest.status,201);assert.notEqual(guest.token,host.token);assert.equal(guest.state.players.length,2);assert.equal((await request(path)).status,401);assert.equal((await request(path,{token:'incorrect'})).status,403);
 let d=await request(path,{token:host.token});assert.equal(d.state.players.length,2);assert(!JSON.stringify(d).includes(guest.token));
 let wrong=await request(path+'/action',{token:guest.token,data:{revision:d.revision,command:{type:'start'}}});assert.equal(wrong.status,400);
 let chat=await request(path+'/action',{token:guest.token,data:{revision:d.revision,command:{type:'chat',text:'你好'}}});assert.equal(chat.status,200);assert.equal(chat.state.chat.at(-1).text,'你好');
 let stale=await request(path+'/action',{token:host.token,data:{revision:d.revision,command:{type:'start'}}});assert.equal(stale.status,409);
 let started=await request(path+'/action',{token:host.token,data:{revision:chat.revision,command:{type:'start'}}});assert.equal(started.status,200);assert.equal(started.state.status,'playing');assert.equal(started.state.players.length,3);assert.equal(started.state.players.filter(x=>x.bot).length,1);
 let g=await request(path,{token:guest.token});assert.equal(g.state.status,'playing');assert.equal(g.id,1);assert.equal(g.revision,started.revision);
 let refused=await request(path+'/action',{token:guest.token,data:{revision:g.revision,command:{type:'roll'}}});assert.equal(refused.status,400);
 let roll=await request(path+'/action',{token:host.token,data:{revision:g.revision,command:{type:'roll'}}});assert.equal(roll.status,200);let sync=await request(path,{token:guest.token});assert.deepEqual(sync.state.dice,roll.state.dice);assert.equal(sync.state.players[0].pos,roll.state.players[0].pos);assert.equal(sync.revision,roll.revision);
});

test('version guard, unique lobby symbols and online human autopilot',async()=>{
 assert.equal((await request('/api/rooms',{data:{name:'Old'},version:'2'})).status,409);
 const host=await request('/api/rooms',{data:{name:'A',symbol:'♥',settings:{capacity:2}}});assert.equal(host.status,201);assert.equal(host.state.version,3);assert.equal(host.state.players[0].symbol,'♥');
 const path='/api/rooms/'+host.code;
 let guest=await request(path+'/join',{data:{name:'B',symbol:'♥'}});assert.equal(guest.status,201);assert.notEqual(guest.state.players[1].symbol,'♥');
 let changed=await request(path+'/action',{token:guest.token,data:{revision:guest.revision,command:{type:'token',symbol:'♞'}}});assert.equal(changed.status,200);assert.equal(changed.state.players[1].symbol,'♞');
 let started=await request(path+'/action',{token:host.token,data:{revision:changed.revision,command:{type:'start'}}});assert.equal(started.status,200);
 let auto=await request(path+'/action',{token:host.token,data:{revision:started.revision,command:{type:'auto',enabled:true}}});assert.equal(auto.status,200);assert.equal(auto.state.players[0].auto,true);
 data.get(host.code).botAt=Date.now()-1;
 let advanced=await request(path,{token:guest.token});assert(advanced.revision>auto.revision);assert(advanced.state.log.some(l=>l.kind==='roll'));
 let stopped=await request(path+'/action',{token:host.token,data:{revision:advanced.revision,command:{type:'auto',enabled:false}}});assert.equal(stopped.status,200);assert.equal(stopped.state.players[0].auto,false);
 data.get(host.code).game.version=2;
 assert.equal((await request(path,{token:host.token})).status,409);
});

test('online build rejects a stale or missing price quote and accepts the refreshed price',async()=>{
 const host=await request('/api/rooms',{data:{name:'Builder',settings:{capacity:2}}});
 const path='/api/rooms/'+host.code;
 const guest=await request(path+'/join',{data:{name:'Guest'}});
 const started=await request(path+'/action',{token:host.token,data:{revision:guest.revision,command:{type:'start'}}});
 const stored=data.get(host.code);groupSet(1).forEach(i=>stored.game.properties[i]={owner:0,level:0,mortgaged:false});
 const send=command=>request(path+'/action',{token:host.token,data:{revision:started.revision,command}});
 for(const command of [{type:'build',i:1},{type:'build',i:1,expectedCost:50}]){const bad=await send(command);assert.equal(bad.status,400);assert.match(bad.error,/刷新/)}
 assert.equal(data.get(host.code).game.players[0].cash,2500);assert.equal(data.get(host.code).game.properties[1].level,0);
 const built=await send({type:'build',i:1,expectedCost:buildCost(1)});assert.equal(built.status,200);assert.equal(built.state.players[0].cash,2400);assert.deepEqual(built.state.properties[1].buildPayments,[100]);
});
