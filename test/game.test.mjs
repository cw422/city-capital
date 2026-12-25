import test from 'node:test';
import assert from 'node:assert/strict';
import {MAP,GAME_VERSION,SIDE,GROUPS,SYMBOLS,boardPosition,groupSet,isAutomatic,offline,current,action,property,rent,STATION_RENTS,stationCount,buildCost,sellHouseValue,monopoly,assets,acting,botCommand,net} from '../src/engine.mjs';
const rand=(a,b)=>{let items=[(a-.5)/6,(b-.5)/6];return ()=>items.shift()??.1};
const fresh=(auction=true)=>offline({cash:2500,capacity:3,auction,limit:30},'local','Nick');
test('64 perimeter cells, 44 cities in 11 four-city provinces, 8 event tiles',()=>{
  assert.equal(GAME_VERSION,3);assert.equal(MAP.length,64);assert.equal(SIDE,16);
  assert.equal(MAP.filter(x=>x.type==='city').length,44);assert.equal(GROUPS.length,11);
  for(let i=0;i<GROUPS.length;i++)assert.equal(MAP.filter(x=>x.type==='city'&&x.group===i).length,4);
  for(const type of ['chance','surprise','station'])assert.equal(MAP.filter(x=>x.type===type).length,4);
  assert.equal(MAP.filter(x=>x.type==='utility').length,2);
  const positions=MAP.map((_,i)=>boardPosition(i));assert.equal(new Set(positions.map(x=>x.join(','))).size,64);
  assert(positions.every(([r,c])=>r>=1&&r<=17&&c>=1&&c<=17&&[r,c].some(x=>x===1||x===17)));
});
test('roll, buy, rent, turn, round',()=>{let s=fresh(false);s.players[0].pos=MAP.length-2;action(s,0,{type:'roll'},rand(1,2));assert.equal(current(s).pos,1);assert.equal(current(s).cash,2800);assert.equal(s.phase,'buy');action(s,0,{type:'buy'});assert.equal(property(s,1).owner,0);action(s,0,{type:'end'});assert.equal(s.turn,1);s.players[1].pos=MAP.length-2;action(s,1,{type:'roll'},rand(1,2));assert.equal(s.players[1].cash,2800-rent(s,1));assert.equal(s.players[0].cash,2700+rent(s,1));action(s,1,{type:'end'});s.phase='end';action(s,2,{type:'end'});assert.equal(s.turn,0);assert.equal(s.round,2)});
test('multi-player auction awards highest bidder',()=>{const s=fresh();s.players[0].pos=MAP.length-2;action(s,0,{type:'roll'},rand(1,2));action(s,0,{type:'decline'});assert.equal(s.phase,'auction');action(s,0,{type:'bid',amount:70});action(s,1,{type:'bid',amount:80});action(s,2,{type:'pass'});action(s,0,{type:'pass'});assert.equal(s.phase,'end');assert.equal(property(s,1).owner,1);assert.equal(s.players[1].cash,2420)});
test('construction, even build, mortgage and redeem, trading',()=>{const s=fresh(false);groupSet(1).forEach(i=>s.properties[i]={owner:0,level:0,mortgaged:false});assert(monopoly(s,1,0));action(s,0,{type:'build',i:1});assert.equal(property(s,1).level,1);assert.throws(()=>action(s,0,{type:'build',i:1}));assert.throws(()=>action(s,0,{type:'mortgage',i:2}));action(s,0,{type:'sellHouse',i:1});action(s,0,{type:'mortgage',i:1});assert.equal(rent(s,1),0);action(s,0,{type:'redeem',i:1});assert(monopoly(s,1,0));s.properties[6]={owner:1,level:0,mortgaged:false};action(s,0,{type:'trade',to:1,give:[1],take:[6],pay:50});action(s,1,{type:'tradeAccept',tradeRevision:1});assert.equal(property(s,1).owner,1);assert.equal(property(s,6).owner,0)});
test('debt and mortgage settlement',()=>{const s=fresh(false);s.players[0].cash=0;s.properties[1]={owner:0,level:0,mortgaged:false};s.players[0].pos=MAP.length-4;action(s,0,{type:'roll'},rand(1,2));assert.equal(s.phase,'debt');assert(s.debt.amount>0);action(s,0,{type:'mortgage',i:1});assert.equal(s.phase,'debt');action(s,0,{type:'bankrupt'});assert.equal(s.players[0].out,true);assert.equal(s.turn,1)});
test('bots complete entire games without invalid states',()=>{for(let i=0;i<20;i++){const s=offline({cash:1500,capacity:4,auction:true,limit:30},'solo','Test');s.players.forEach(p=>p.bot=true);let ticks=0;while(s.status==='playing'&&ticks++<10000){const id=acting(s);const cmd=botCommand(s);assert(cmd);action(s,id,cmd);assert(s.players.every(p=>p.cash>=0));assert(Object.values(s.properties).every(p=>p.level>=0&&p.level<=5));}assert.equal(s.status,'finished');assert(Number.isInteger(s.winner))}});

test('negotiation preserves ownership until latest counteroffer is accepted; notes and revisions',()=>{
 const s=fresh(false);s.properties[1]={owner:0,level:0,mortgaged:false};s.properties[6]={owner:1,level:0,mortgaged:false};
 action(s,0,{type:'trade',to:1,give:[1],take:[6],pay:100});
 assert.equal(s.trade.revision,1);assert.equal(acting(s),1);
 assert.throws(()=>action(s,2,{type:'tradeNote',text:'not allowed'}));
 action(s,1,{type:'tradeNote',text:'再加 ¥50？'});
 assert.equal(s.trade.history.length,2);assert.equal(s.trade.revision,1);
 assert.throws(()=>action(s,1,{type:'tradeCounter',give:[6],take:[1],pay:-99999,tradeRevision:1}));
 action(s,1,{type:'tradeCounter',give:[6],take:[1],pay:-150,tradeRevision:1});
 assert.equal(s.trade.revision,2);assert.equal(s.trade.from,1);assert.equal(acting(s),0);
 assert.throws(()=>action(s,0,{type:'tradeAccept',tradeRevision:1}));
 assert.equal(property(s,1).owner,0);assert.equal(s.players[0].cash,2500);
 action(s,0,{type:'tradeCounter',give:[1],take:[6],pay:120,tradeRevision:2});
 assert.equal(s.trade.revision,3);assert.equal(acting(s),1);
 action(s,1,{type:'tradeAccept',tradeRevision:3});
 assert.equal(s.trade,null);assert.equal(property(s,1).owner,1);assert.equal(property(s,6).owner,0);
 assert.equal(s.players[0].cash,2380);assert.equal(s.players[1].cash,2620);assert.equal(s.phase,'roll');
});
test('either trade party can end negotiation without transferring assets',()=>{
 const s=fresh();s.properties[1]={owner:0,level:0,mortgaged:false};action(s,0,{type:'trade',to:1,give:[1],take:[],pay:-80});
 assert.throws(()=>action(s,2,{type:'tradeCancel'}));action(s,1,{type:'tradeCancel'});assert.equal(s.trade,null);assert.equal(property(s,1).owner,0);assert.equal(s.players[1].cash,2500);
});
test('surprise grants a one-use rent pass',()=>{
 const s=fresh(false);s.players[0].pos=6;let draws=[.01,.2,.2];action(s,0,{type:'roll'},()=>draws.shift());assert.equal(s.players[0].pos,9);assert.equal(s.players[0].rentPass,1);
 s.phase='roll';s.players[0].pos=MAP.length-2;s.properties[1]={owner:1,level:0,mortgaged:false};action(s,0,{type:'roll'},rand(1,2));
 assert.equal(s.players[0].rentPass,0);assert.equal(s.players[0].cash,2800);assert.equal(s.players[1].cash,2500);
});
test('humans choose unique symbols and enable or stop automated play outside their turn',()=>{
 const s=offline({capacity:3,limit:30},'local','Nick',SYMBOLS.at(-1));assert.equal(s.players[0].symbol,SYMBOLS.at(-1));
 assert.throws(()=>action(s,1,{type:'token',symbol:s.players[0].symbol}));action(s,1,{type:'token',symbol:'♥'});assert.equal(s.players[1].symbol,'♥');
 action(s,1,{type:'auto',enabled:true});assert(isAutomatic(s.players[1]));assert.equal(botCommand(s),null);
 action(s,0,{type:'auto',enabled:true});assert.equal(botCommand(s).type,'roll');action(s,0,botCommand(s),rand(1,2));
 assert.equal(s.players[0].pos,3);action(s,0,{type:'auto',enabled:false});assert.equal(botCommand(s),null);
});

test('railway station rent doubles per unmortgaged station, including trade, mortgage and redemption',()=>{
 const s=offline({capacity:3,cash:2500},'local','Nick');
 const stations=MAP.map((t,i)=>t.type==='station'?i:-1).filter(i=>i>=0);
 const [a,b,c,d]=stations;
 assert.deepEqual(STATION_RENTS,[25,50,100,200]);
 assert.equal(rent(s,a),0);
 for(let i=0;i<stations.length;i++){s.properties[stations[i]]={owner:0,level:0,mortgaged:false};assert.equal(stationCount(s,0),i+1);for(const j of stations.slice(0,i+1))assert.equal(rent(s,j),STATION_RENTS[i])}
 s.players[1].pos=a-3;s.turn=1;s.phase='roll';const ownerCash=s.players[0].cash,visitorCash=s.players[1].cash;
 action(s,1,{type:'roll'},rand(1,2));
 assert.equal(s.players[1].pos,a);assert.equal(s.players[0].cash,ownerCash+200);assert.equal(s.players[1].cash,visitorCash-200);
 s.turn=0;s.phase='roll';action(s,0,{type:'mortgage',i:d});
 assert.equal(rent(s,d),0);assert.equal(stationCount(s,0),3);assert.equal(rent(s,a),100);
 action(s,0,{type:'redeem',i:d});assert.equal(rent(s,a),200);
 action(s,0,{type:'trade',to:1,give:[d],take:[],pay:-200});action(s,1,{type:'tradeAccept',tradeRevision:1});
 assert.equal(stationCount(s,0),3);assert.equal(rent(s,a),100);assert.equal(stationCount(s,1),1);assert.equal(rent(s,d),25);
});

test('construction costs full list price per level, tracks actual investment and sells at half cost',()=>{
 const s=fresh(false),group=groupSet(1);group.forEach(i=>s.properties[i]={owner:0,level:0,mortgaged:false});
 for(const i of MAP.keys())if(MAP[i].type==='city')assert.equal(buildCost(i),MAP[i].price);
 const p=s.players[0],initialCash=p.cash,initialNet=net(s,p);
 action(s,0,{type:'build',i:1,expectedCost:100});assert.equal(p.cash,initialCash-100);assert.equal(net(s,p),initialNet);assert.deepEqual(property(s,1).buildPayments,[100]);
 assert.equal(sellHouseValue(s,1),50);action(s,0,{type:'sellHouse',i:1});assert.equal(p.cash,initialCash-50);assert.equal(net(s,p),initialNet-50);
 assert.throws(()=>action(s,0,{type:'build',i:1,expectedCost:50}),/建设费用已调整/);
 p.cash=99;assert.throws(()=>action(s,0,{type:'build',i:1}));assert.equal(p.cash,99);assert.equal(property(s,1).level,0);
 p.cash=5000;for(let level=1;level<=5;level++)for(const i of group)action(s,0,{type:'build',i});
 assert.equal(property(s,1).level,5);assert.equal(property(s,1).buildPayments.length,5);assert.throws(()=>action(s,0,{type:'build',i:1}));
 assert.equal(sellHouseValue(s,1),50);action(s,0,{type:'sellHouse',i:1});assert.equal(property(s,1).level,4);
});

test('legacy constructions retain the old cost while new upgrades charge the new cost',()=>{
 const s=fresh(false),group=groupSet(1),p=s.players[0];group.forEach(i=>s.properties[i]={owner:0,level:1,mortgaged:false});
 const i=1,oldValue=25,initial=net(s,p);
 assert.equal(sellHouseValue(s,i),oldValue);
 assert.equal(initial,p.cash+group.reduce((sum,j)=>sum+MAP[j].price+Math.ceil(MAP[j].price*.5/10)*10,0));
 action(s,0,{type:'build',i});assert.deepEqual(property(s,i).buildPayments,[50,100]);assert.equal(net(s,p),initial);
 assert.equal(sellHouseValue(s,i),50);action(s,0,{type:'sellHouse',i});assert.equal(sellHouseValue(s,i),oldValue);assert.equal(net(s,p),initial-50);
 action(s,0,{type:'sellHouse',i});assert.equal(property(s,i).level,0);assert.equal(net(s,p),initial-75);
});
