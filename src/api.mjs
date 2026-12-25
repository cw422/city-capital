import {newLobby,normalizeSettings,player,start,acting,botCommand,action,asser,event,BOT_NAMES,GAME_VERSION,chooseSymbol,setSymbol,isAutomatic,MAP,buildCost} from './engine.mjs';
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
const codePattern=/^[A-Z2-9]{6}$/;
const token=()=>crypto.randomUUID()+'-'+crypto.randomUUID();
const newCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('');
const rng=()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296;
const member=(room,auth)=>Object.keys(room.members).find(id=>room.members[id]===auth);
const result=(r,id)=>({code:r.code,id:Number(id),revision:r.rev,state:r.game});
function botAt(s){return s.status==='playing'&&isAutomatic(s.players[acting(s)])?Date.now()+650:0}
export function makeApi(store){
 return async function api(req){
  try{
   const u=new URL(req.url),path=u.pathname.split('/').filter(Boolean),method=req.method;
   if(path[0]!=='api')return null;
   if(path[1]==='health'&&method==='GET')return json({ok:true,version:'3.0.2'});
   if(req.headers.get('x-city-capital-version')!==String(GAME_VERSION))return json({error:'游戏已升级到 64 格省份版，请刷新页面后重新开局'},409);
   let data={};if(method==='POST'){const body=await req.text();if(body.length>12000)return json({error:'请求太大'},413);try{data=JSON.parse(body)}catch{return json({error:'无效 JSON'},400)}}
   if(path[1]==='rooms'&&path.length===2&&method==='POST'){
    for(let i=0;i<5;i++){const code=newCode(),secret=token(),r={code,rev:1,game:newLobby(data.settings,data.name,data.symbol),members:{0:secret},botAt:0,updated:Date.now()};if(await store.insert(r))return json({...result(r,0),token:secret},201)}
    return json({error:'创建房间失败，请稍后再试'},503)
   }
   if(path[1]!=='rooms'||!codePattern.test(path[2]||''))return json({error:'无效房间'},404);
   const code=path[2];
   if(path[3]==='join'&&method==='POST'){
    for(let n=0;n<4;n++){const r=await store.get(code);if(!r)return json({error:'房间不存在'},404);if(r.game.version!==GAME_VERSION)return json({error:'旧版房间无法兼容新棋盘，请重新创建房间'},409);if(r.game.status!=='lobby')return json({error:'游戏已开始，请使用原设备重新连接'},409);if(r.game.players.length>=r.game.settings.capacity)return json({error:'房间已满'},409);
     const id=r.game.players.length,secret=token();r.members[id]=secret;r.game.players.push(player(id,data.name,false,chooseSymbol(r.game.players,data.symbol)));event(r.game,r.game.players[id].name+' 加入了房间');const previous=r.rev;r.rev++;r.updated=Date.now();if(await store.cas(r,previous))return json({...result(r,id),token:secret},201)}
    return json({error:'房间正在更新，请重试'},409)
   }
   const auth=req.headers.get('x-room-token')||(req.headers.get('authorization')||'').replace(/^Bearer /,'');
   if(!auth)return json({error:'请先加入房间'},401);
   let r=await store.get(code);if(!r)return json({error:'房间不存在'},404);if(r.game.version!==GAME_VERSION)return json({error:'旧版房间无法兼容新棋盘，请重新创建房间'},409);let id=member(r,auth);if(id===undefined)return json({error:'房间凭证无效'},403);id=Number(id);
   if(method==='GET'&&path.length===3){
    if(r.botAt>0&&r.botAt<=Date.now()){
     const cmd=botCommand(r.game);if(cmd){const previous=r.rev;action(r.game,acting(r.game),cmd,rng);r.rev++;r.updated=Date.now();r.botAt=botAt(r.game);if(!await store.cas(r,previous))r=await store.get(code)}
    }
    return json(result(r,id))
   }
   if(method==='POST'&&path[3]==='action'){
    if(Number(data.revision)!==r.rev)return json({...result(r,id),error:'房间状态已更新，请重试'},409);
    const cmd=data.command??{},s=r.game;
    if(cmd.type==='chat'){const text=String(cmd.text??'').trim().slice(0,200);asser(text,'不能发送空白消息');const last=s.chat.filter(x=>x.pid===id).at(-1);asser(!last||Date.now()-last.time>600,'请稍后再发送');s.chat.push({id:++s.seq,pid:id,name:s.players[id].name,text,time:Date.now()});s.chat=s.chat.slice(-75)}
    else if(s.status==='lobby'){
     if(cmd.type==='token'){setSymbol(s,id,cmd.symbol)}else{asser(id===s.host,'只有房主可以设置或开始');
     if(cmd.type==='settings'){s.settings=normalizeSettings(cmd.settings);s.settings.capacity=Math.max(s.settings.capacity,s.players.length);s.settings.bots=Math.min(s.settings.bots,s.settings.capacity-s.players.length)}
     else if(cmd.type==='start'){const bots=Math.min(s.settings.bots,s.settings.capacity-s.players.length);for(let i=0;i<bots;i++){const j=s.players.length;s.players.push(player(j,BOT_NAMES[j-1],true,chooseSymbol(s.players)))}start(s)}
     else throw Error('房间尚未开局')}
    }else{if(cmd.type==='build'){const i=Number(cmd.i);asser(MAP[i]?.type==='city'&&cmd.expectedCost===buildCost(i),'建设费用已调整，请刷新页面后重试')}action(s,id,cmd,rng);}
    const previous=r.rev;r.rev++;r.updated=Date.now();r.botAt=botAt(s);if(!await store.cas(r,previous)){const latest=await store.get(code);return json({...result(latest,id),error:'房间状态已更新，请重试'},409)}return json(result(r,id))
   }
   return json({error:'接口不存在'},404)
  }catch(error){if(error instanceof Error&&!/D1_|SQLITE_|database|binding/i.test(error.message))return json({error:error.message},400);console.error('Room request failed');return json({error:'服务器暂时不可用'},503)}
 }
}
