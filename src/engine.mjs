export const GROUPS=[
 {name:'西南',color:'#a47653',price:100},{name:'华南',color:'#e47e57',price:150},
 {name:'华中',color:'#d0a138',price:200},{name:'东北',color:'#4aa88a',price:240},
 {name:'西北',color:'#4b9bc4',price:280},{name:'东南',color:'#a183cb',price:320},
 {name:'华东',color:'#d96994',price:370},{name:'华北',color:'#466db8',price:430}];
const city=(name,group,extra=0)=>({name,type:'city',group,price:GROUPS[group].price+extra});
const special=(name,type,icon,price=0)=>({name,type,icon,price});
export const MAP=[
 special('启程','start','↗'),city('昆明',0),city('贵阳',0,10),special('机遇','chance','?'),city('成都',0,20),special('南站','station','▰',200),city('重庆',0,30),city('南宁',1),special('城市基金','fund','◇'),city('海口',1,10),city('广州',1,20),city('深圳',1,30),
 special('休息区','rest','☕'),city('长沙',2),city('武汉',2,10),special('电力公司','utility','ϟ',150),city('郑州',2,20),special('东站','station','▰',200),city('南昌',2,30),city('沈阳',3),special('机遇','chance','?'),city('哈尔滨',3,10),city('长春',3,20),city('大连',3,30),
 special('免税广场','rest','★'),city('兰州',4),city('西宁',4,10),special('城市基金','fund','◇'),city('西安',4,20),special('北站','station','▰',200),city('乌鲁木齐',4,30),city('福州',5),special('水务公司','utility','≈',150),city('厦门',5,10),city('宁波',5,20),city('杭州',5,30),
 special('监管区','jail','⚑'),city('合肥',6),city('苏州',6,10),special('税费','tax','¥'),city('南京',6,20),special('西站','station','▰',200),city('上海',6,30),city('石家庄',7),special('机遇','chance','?'),city('济南',7,10),city('天津',7,20),city('北京',7,30)];
export const COLORS=['#ec785d','#4a91ec','#a77ce0','#28b995','#e5af3e','#e5649c'];
export const SYMBOLS=['◆','●','▲','■','✦','⬟'];
export const BOT_NAMES=['海风','山丘','森林','星辰','云朵'];
export const TYPES={city:'城市地产',station:'交通枢纽',utility:'公用事业',start:'起点',rest:'公共区域',chance:'机遇',fund:'城市基金',tax:'城市税费',jail:'监管区'};
export const DESCRIPTIONS={start:'每次经过或抵达启程，获得起点奖励。',rest:'在这里免费休息。',chance:'触发一张随机机遇卡。',fund:'触发城市基金事件。',tax:'支付 ¥150 城市税费。',jail:'普通到访不会受到监管。被事件送入监管区时，需掷出双骰同点或支付 ¥100 才能离开。'};
export function normalizeSettings(v={}){return {cash:[1500,2500,3500,5000].includes(+v.cash)?+v.cash:2500,limit:[0,30,50,80,120].includes(+v.limit)?+v.limit:50,bonus:[200,300,400].includes(+v.bonus)?+v.bonus:300,auction:v.auction!==false,capacity:Math.min(6,Math.max(2,Math.round(+v.capacity)||4)),bots:Math.min(5,Math.max(0,Math.round(+v.bots)||0))}}
export function cleanName(v){return String(v??'').trim().slice(0,14)||'玩家'}
export function player(id,name,bot=false){return {id,name:cleanName(name),bot,cash:0,pos:0,jail:0,out:false,color:COLORS[id],symbol:SYMBOLS[id]}}
export function newLobby(settings,name){const opt=normalizeSettings(settings);return {version:2,status:'lobby',settings:opt,players:[player(0,name)],properties:{},host:0,turn:0,round:1,phase:'lobby',dice:[1,1],doubles:0,extra:false,message:'等待玩家加入',log:[],chat:[],seq:0,auction:null,trade:null,debt:null,winner:null,lastMove:null}}
export function asser(ok,msg='当前操作不允许'){if(!ok)throw new Error(msg)}
export function start(s){asser(s.status==='lobby'&&s.players.length>=2,'至少需要两位玩家');s.status='playing';s.players.forEach(p=>p.cash=s.settings.cash);s.phase='roll';s.message=s.players[0].name+'，请掷骰';event(s,'游戏开始，每位玩家获得 ¥'+s.settings.cash);return s}
export function offline(settings,mode,name){const s=newLobby(settings,name);for(let i=1;i<s.settings.capacity;i++)s.players.push(player(i,mode==='solo'?BOT_NAMES[i-1]:'玩家 '+(i+1),mode==='solo'));start(s);return s}
export const current=s=>s.players[s.turn];
export function event(s,text,kind='event'){s.log.unshift({id:++s.seq,text,kind});s.log=s.log.slice(0,100)}
export function property(s,i){return s.properties[i]??null}
export function assets(s,p){return MAP.map((t,i)=>i).filter(i=>property(s,i)?.owner===p)}
export function groupSet(i){return MAP.map((t,j)=>t.type==='city'&&t.group===MAP[i].group?j:-1).filter(j=>j>=0)}
export function monopoly(s,i,p){return MAP[i].type==='city'&&groupSet(i).every(j=>property(s,j)?.owner===p&&!property(s,j).mortgaged)}
export function buildCost(i){return Math.ceil(MAP[i].price*.5/10)*10}
export function net(s,p){return p.cash+assets(s,p.id).reduce((a,i)=>a+(s.properties[i].mortgaged?Math.floor(MAP[i].price/2):MAP[i].price)+s.properties[i].level*buildCost(i),0)}
export function rent(s,i){const t=MAP[i],o=property(s,i);if(!o||o.mortgaged)return 0;if(t.type==='station')return 25*2**Math.max(0,assets(s,o.owner).filter(j=>MAP[j].type==='station'&&!property(s,j).mortgaged).length-1);if(t.type==='utility')return s.dice.reduce((a,b)=>a+b,0)*(assets(s,o.owner).filter(j=>MAP[j].type==='utility'&&!property(s,j).mortgaged).length===2?10:4);const b=Math.round(t.price*.13/5)*5;return o.level?b*[1,4,10,19,32,48][o.level]:monopoly(s,i,o.owner)?b*2:b}
export function finish(s,reason){s.status='finished';s.phase='finished';s.extra=false;s.auction=null;s.trade=null;s.debt=null;const rank=[...s.players].sort((a,b)=>Number(a.out)-Number(b.out)||net(s,b)-net(s,a));s.winner=rank[0].id;s.message=rank[0].name+' 赢得了比赛！';event(s,reason+' '+s.message,'win')}
function endPhase(s){s.phase='end';s.message=current(s).name+'，'+(s.extra?'可以再掷一次':'结束回合或管理资产')}
function payment(s,p,amount,to=null,msg=''){if(amount<=0)return;const transfer=Math.min(p.cash,amount);p.cash-=transfer;if(to!==null)s.players[to].cash+=transfer;event(s,p.name+' '+msg+' ¥'+transfer,'money');if(transfer<amount){s.debt={debtor:p.id,creditor:to,amount:amount-transfer};s.phase='debt';s.message=p.name+' 还需偿付 ¥'+s.debt.amount+'，请出售建筑或抵押资产';s.extra=false}}
function settle(s,p){if(!s.debt||s.debt.debtor!==p.id)return;const d=s.debt,v=Math.min(p.cash,d.amount);p.cash-=v;d.amount-=v;if(d.creditor!==null)s.players[d.creditor].cash+=v;if(d.amount===0){s.debt=null;endPhase(s);event(s,p.name+' 已偿清欠款','money')}else s.message='尚欠 ¥'+d.amount+'，请继续筹资'}
function jail(s,p){p.pos=36;p.jail=3;s.extra=false;s.doubles=0;s.lastMove={id:++s.seq,pid:p.id,to:36,steps:0};endPhase(s);s.message=p.name+' 进入监管区';event(s,s.message,'event')}
function move(s,p,n,bonus=true){const old=p.pos;p.pos=(old+n+MAP.length)%MAP.length;if(bonus&&old+n>=MAP.length){p.cash+=s.settings.bonus;event(s,p.name+' 经过启程，获得 ¥'+s.settings.bonus,'money')}s.lastMove={id:++s.seq,pid:p.id,from:old,to:p.pos,steps:n}}
function land(s,p,rng,depth=0){endPhase(s);const i=p.pos,t=MAP[i],o=property(s,i);event(s,p.name+' 抵达 '+t.name,'move');if(t.price){if(!o){s.phase='buy';s.message=t.name+' 尚未出售，购买价 ¥'+t.price}else if(o.owner===p.id){s.message='自己的地产 '+t.name+'，无需支付租金'}else if(o.mortgaged){s.message='此地产已抵押，无租金'}else{const due=rent(s,i);s.message='向 '+s.players[o.owner].name+' 支付 ¥'+due+' 租金';payment(s,p,due,o.owner,'支付租金')}return}
 if(t.type==='tax'){s.message='城市税费 ¥150';payment(s,p,150,null,'缴纳税费');return}
 if((t.type==='chance'||t.type==='fund')&&depth<3){const cards=t.type==='chance'?['补贴','投资回报','维修','罚款','合作奖金','监管','前进','后退']:['分红','公共建设','返税','捐助','创业'];const card=cards[Math.floor(rng()*cards.length)];const delta={补贴:220,投资回报:160,维修:-120,罚款:-80,合作奖金:300,分红:150,公共建设:-100,返税:180,捐助:-70,创业:250}[card];event(s,p.name+' 抽到「'+card+'」','card');if(delta!==undefined){if(delta>0){p.cash+=delta;s.message=card+'：获得 ¥'+delta;event(s,p.name+' 获得 ¥'+delta,'money')}else{s.message=card+'：支付 ¥'+(-delta);payment(s,p,-delta,null,card)}return}
 if(card==='监管'){jail(s,p);return}move(s,p,card==='前进'?4:-3,card==='前进');land(s,p,rng,depth+1);return}
 s.message=t.type==='rest'?t.name+'：免费休息':t.type==='jail'?'普通到访监管区':'欢迎返回启程'}
function next(s){if(s.extra&&!current(s).out&&!current(s).jail){s.extra=false;s.phase='roll';s.message='双骰同点，再掷一次！';return}
 for(let n=1;n<=s.players.length;n++){const i=(s.turn+1)%s.players.length;if(i===0){s.round++;if(s.settings.limit&&s.round>s.settings.limit){s.round=s.settings.limit;finish(s,'达到设定轮数。');return}}s.turn=i;if(!s.players[i].out)break}
 s.doubles=0;s.extra=false;s.phase=current(s).jail?'jail':'roll';s.message=current(s).name+'，'+(current(s).jail?'尝试解除监管':'请掷骰')}
function bankrupt(s,p){const creditor=s.debt?.creditor??null;for(const i of assets(s,p.id)){const o=property(s,i);if(creditor!==null){s.properties[i]={owner:creditor,level:0,mortgaged:o.mortgaged}}else delete s.properties[i]}p.out=true;p.cash=0;s.debt=null;s.extra=false;event(s,p.name+' 宣告破产','event');if(s.players.filter(q=>!q.out).length<=1)finish(s,'只剩一位玩家。');else next(s)}
function chooseAuction(s){const a=s.auction;const live=a.eligible.filter(id=>!a.passed.includes(id));if(!live.length||(live.length===1&&a.highest===live[0])){if(a.highest!==null&&a.bid>0){const p=s.players[a.highest];p.cash-=a.bid;s.properties[a.tile]={owner:p.id,level:0,mortgaged:false};event(s,p.name+' 以 ¥'+a.bid+' 拍得 '+MAP[a.tile].name,'trade')}else event(s,MAP[a.tile].name+' 流拍','trade');s.auction=null;endPhase(s);return}
 for(let n=1;n<=s.players.length;n++){const id=(a.bidder+n)%s.players.length;if(live.includes(id)&&id!==a.highest){a.bidder=id;s.message=s.players[id].name+'，请竞价或退出';return}}
}
function openAuction(s){const p=current(s),eligible=s.players.filter(q=>!q.out&&q.cash>=10).map(q=>q.id);if(!eligible.length){endPhase(s);return}s.auction={tile:p.pos,bid:0,highest:null,eligible,passed:[],bidder:eligible.includes(p.id)?p.id:eligible[0]};s.phase='auction';s.message='竞拍 '+MAP[p.pos].name;event(s,'开启 '+MAP[p.pos].name+' 的拍卖','trade')}
export function acting(s){if(s.status!=='playing')return null;if(s.trade)return s.trade.to;if(s.phase==='auction')return s.auction.bidder;return s.turn}
export function tradeValue(s,i,to){const t=MAP[i];return t.price*(t.type==='city'&&groupSet(i).filter(j=>property(s,j)?.owner===to).length>=2?1.45:1)}
function tradeItems(s,ids,owner){asser(Array.isArray(ids)&&ids.length<=32&&new Set(ids).size===ids.length,'交易地块无效');return ids.map(i=>{asser(Number.isInteger(i)&&MAP[i]?.price,'无效地块');const o=property(s,i);asser(o?.owner===owner&&!o.mortgaged&&o.level===0&&(!groupSet(i).some(j=>property(s,j)?.level>0)||MAP[i].type!=='city'),'只能交易无建筑、未抵押的地产');return i})}
export function action(s,pid,cmd,rng=Math.random){asser(s.status==='playing','游戏尚未开始或已结束');const p=s.players[pid];asser(p&&!p.out,'不是有效玩家');const type=cmd?.type;
 if(s.trade){const t=s.trade;if(type==='tradeCancel'&&pid===t.from){s.trade=null;s.message=t.previous;event(s,p.name+' 撤回交易','trade');return s}asser(pid===t.to&&['tradeAccept','tradeReject'].includes(type),'等待交易回应');if(type==='tradeAccept'){const from=s.players[t.from],to=s.players[t.to];tradeItems(s,t.give,from.id);tradeItems(s,t.take,to.id);asser(from.cash>=t.pay&&to.cash>=-t.pay,'交易资金不足');t.give.forEach(i=>s.properties[i].owner=to.id);t.take.forEach(i=>s.properties[i].owner=from.id);from.cash-=t.pay;to.cash+=t.pay;event(s,from.name+' 与 '+to.name+' 完成交易','trade')}else event(s,p.name+' 拒绝交易','trade');s.trade=null;s.message=t.previous;return s}
 if(s.phase==='auction'){const a=s.auction;asser(pid===a.bidder,'等待其他玩家竞价');if(type==='bid'){const amount=Number(cmd.amount);asser(Number.isInteger(amount)&&amount>=a.bid+10&&amount<=p.cash,'请输入有效竞价');a.bid=amount;a.highest=pid;event(s,p.name+' 出价 ¥'+amount,'trade')}else if(type==='pass'){a.passed.push(pid);event(s,p.name+' 退出竞拍','trade')}else throw Error('请竞价或退出');chooseAuction(s);return s}
 asser(pid===s.turn,'尚未轮到你');const manageable=['roll','end','jail','debt'].includes(s.phase);
 if(type==='roll'){asser(['roll','jail'].includes(s.phase),'现在不能掷骰');const inJail=s.phase==='jail';const d=[Math.floor(rng()*6)+1,Math.floor(rng()*6)+1],same=d[0]===d[1];s.dice=d;s.extra=false;event(s,p.name+' 掷出 '+d.join(' + '),'roll');if(inJail){if(same){p.jail=0;event(s,p.name+' 掷出双骰，解除监管')}else{p.jail--;if(p.jail>0){endPhase(s);s.message='监管剩余 '+p.jail+' 次尝试';return s}payment(s,p,100,null,'解除监管');if(s.debt)return s}}else if(same){s.doubles++;if(s.doubles>=3){jail(s,p);return s}s.extra=true}else s.doubles=0;move(s,p,d[0]+d[1]);land(s,p,rng);return s}
 if(type==='bail'){asser(s.phase==='jail'&&p.cash>=100,'无法支付保证金');p.cash-=100;p.jail=0;s.phase='roll';s.message='已解除监管，请掷骰';event(s,p.name+' 支付 ¥100 解除监管','money');return s}
 if(type==='buy'){asser(s.phase==='buy'&&MAP[p.pos].price&&!property(s,p.pos),'没有可购买的地产');const t=MAP[p.pos];asser(p.cash>=t.price,'现金不足');p.cash-=t.price;s.properties[p.pos]={owner:pid,level:0,mortgaged:false};event(s,p.name+' 买下 '+t.name+' · ¥'+t.price,'trade');endPhase(s);return s}
 if(type==='decline'){asser(s.phase==='buy','现在不能放弃');if(s.settings.auction)openAuction(s);else endPhase(s);return s}
 if(type==='end'){asser(s.phase==='end','请先完成当前操作');next(s);return s}
 if(type==='bankrupt'){asser(s.phase==='debt','只有欠款时能够宣告破产');bankrupt(s,p);return s}
 if(type==='trade'){asser(manageable&&s.phase!=='debt','现在不能发起交易');const q=s.players[Number(cmd.to)];asser(q&&q.id!==pid&&!q.out,'交易对象无效');const give=tradeItems(s,cmd.give,pid),take=tradeItems(s,cmd.take,q.id),pay=Number(cmd.pay);asser((give.length||take.length)&&Number.isInteger(pay)&&p.cash>=pay&&q.cash>=-pay,'交易内容或资金无效');s.trade={from:pid,to:q.id,give,take,pay,previous:s.message};s.message='等待 '+q.name+' 回应交易';event(s,p.name+' 向 '+q.name+' 发起交易','trade');return s}
 asser(manageable,'现在不能管理资产');const i=Number(cmd.i),o=property(s,i),t=MAP[i];asser(o?.owner===pid&&t?.price,'你不拥有该地产');
 if(type==='build'){asser(s.phase!=='debt'&&t.type==='city'&&monopoly(s,i,pid)&&!o.mortgaged&&o.level<5&&groupSet(i).every(j=>o.level<=property(s,j).level)&&p.cash>=buildCost(i),'需要完整区域、足够现金并均衡建设');p.cash-=buildCost(i);o.level++;event(s,p.name+' 升级 '+t.name+' 至 '+(o.level===5?'商业中心':o.level+' 级'),'trade')}
 else if(type==='sellHouse'){asser(o.level>0&&groupSet(i).every(j=>o.level>=property(s,j).level),'请优先出售最高级建筑');o.level--;p.cash+=Math.floor(buildCost(i)/2);event(s,p.name+' 出售 '+t.name+' 的建筑','trade')}
 else if(type==='mortgage'){asser(!o.mortgaged&&!o.level&&(t.type!=='city'||groupSet(i).every(j=>!(property(s,j)?.level))),'请先出售该区域所有建筑');o.mortgaged=true;p.cash+=Math.floor(t.price/2);event(s,p.name+' 抵押 '+t.name,'trade')}
 else if(type==='redeem'){const cost=Math.ceil(t.price*.55);asser(s.phase!=='debt'&&o.mortgaged&&p.cash>=cost,'现金不足或地产未抵押');o.mortgaged=false;p.cash-=cost;event(s,p.name+' 赎回 '+t.name,'trade')}
 else throw Error('未知操作');settle(s,p);return s
}
export function botCommand(s){const id=acting(s),p=s.players[id];if(!p?.bot)return null;
 if(s.trade){const t=s.trade,offer=t.give.reduce((a,i)=>a+tradeValue(s,i,id),0)+t.pay,request=t.take.reduce((a,i)=>a+tradeValue(s,i,t.from),0);return {type:offer>=request*1.12&&p.cash+t.pay>=150?'tradeAccept':'tradeReject'}}
 if(s.phase==='auction'){const a=s.auction,t=MAP[a.tile],max=t.price*(t.type==='city'&&groupSet(a.tile).some(i=>property(s,i)?.owner===id)?1.2:.85);return a.bid+10<=Math.min(max,p.cash-350)?{type:'bid',amount:a.bid+10}:{type:'pass'}}
 if(s.phase==='buy')return {type:p.cash>=MAP[p.pos].price+260?'buy':'decline'};
 if(s.phase==='roll'||s.phase==='jail'){if(s.phase==='jail'&&p.cash>900)return {type:'bail'};const i=assets(s,id).filter(i=>MAP[i].type==='city'&&monopoly(s,i,id)&&property(s,i).level<5&&groupSet(i).every(j=>property(s,i).level<=property(s,j).level)&&p.cash>800+buildCost(i))[0];if(i!==undefined)return {type:'build',i};return {type:'roll'}}
 if(s.phase==='end')return {type:'end'};
 if(s.phase==='debt'){const i=assets(s,id).find(i=>property(s,i).level>0&&groupSet(i).every(j=>property(s,i).level>=property(s,j).level));if(i!==undefined)return {type:'sellHouse',i};const j=assets(s,id).find(i=>!property(s,i).mortgaged&&!property(s,i).level&&(MAP[i].type!=='city'||groupSet(i).every(j=>!property(s,j)?.level)));return j!==undefined?{type:'mortgage',i:j}:{type:'bankrupt'}}
 return null
}
