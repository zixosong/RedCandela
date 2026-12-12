const dayKey=ms=>new Date(ms).toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});
export const items={
 luck:{name:['항해자의 행운약','Navigator’s Fortune'],desc:['10분간 희귀 카드 확률 증가','Boosts rare-card odds for 10 minutes'],art:0,price:180,minutes:10},
 speed:{name:['순풍의 약병','Tailwind Vial'],desc:['10분간 자동 뽑기 대기시간 단축','Shortens auto-roll delay for 10 minutes'],art:1,price:145,minutes:10},
 vigor:{name:['불꽃 강장제','Ember Tonic'],desc:['10분간 스토리·탑·레이드 공격력 8% 증가','+8% ATK in PvE for 10 minutes'],art:2,price:220,minutes:10},
 hourglass:{name:['불씨 모래시계','Ember Hourglass'],desc:['다음 상자 보상으로 사용할 수 있는 교환 재료','A material used for harbor exchanges'],art:3,price:180},
 tickets:{name:['즉시 개봉권','Instant Pack Ticket'],desc:['첫 불꽃 팩 25회 무료 개봉','Open 25 First Flame packs free'],art:4,price:350},
 compass:{name:['새김 나침반','Etching Compass'],desc:['카드의 추가 특성을 다시 뽑는 데 사용','Rerolls a card’s additional trait'],art:5,price:90},
 seal:{name:['레이드 인장','Raid Seal'],desc:['레이드 상점에서 쓰는 교환 재료','Raid shop exchange currency'],art:6},
 ledger:{name:['항로 장부','Voyage Ledger'],desc:['장부 한 권을 개봉권 2장으로 교환','Exchange one ledger for two instant tickets'],art:7,price:500},
};
export const traits=[
 {id:'ember',name:['잔불','Afterglow'],atk:.025,hp:0,weight:40},
 {id:'moor',name:['닻의 결속','Anchor Bond'],atk:0,hp:.035,weight:30},
 {id:'gale',name:['순풍','Fair Wind'],atk:.047,hp:.016,weight:17},
 {id:'aegis',name:['등대의 가호','Beacon Ward'],atk:.02,hp:.07,weight:9},
 {id:'eclipse',name:['일식','Eclipse'],atk:.072,hp:.07,weight:3.5},
 {id:'crown',name:['붉은 왕관','Crimson Crown'],atk:.10,hp:.10,weight:.5},
];
const batchCaps=[5,10,15,20,25,30,35,40,45,50,75,100,150,200,300,400,500,650,800,1000];
export const upgrades=[
 {id:'batch',name:['동시 개봉','Packs per draw'],desc:['한도를 올리면 10·100·1,000회 버튼이 열려요.','Raise the limit to unlock 10, 100 and 1,000-draw buttons.'],max:batchCaps.length-1},
 {id:'fortune',name:['행운','Fortune'],desc:['희귀 카드 확률 +3% / 단계','Rare-card odds +3% per point'],max:8},
 {id:'pace',name:['개봉 속도','Opening Pace'],desc:['자동 개봉 간격 −90ms / 단계','Auto-open delay −90ms per point'],max:8},
 {id:'duration',name:['물약 지속','Potion Duration'],desc:['물약 지속시간 +1분 / 단계','Potions last 1 minute longer per point'],max:8},
 {id:'vitality',name:['탐험 체력','Voyager Vitality'],desc:['스토리·탑·레이드 체력 +2% / 단계','PvE HP +2% per point'],max:8},
];
export const season=[['compass',2],['tickets',1],['luck',2],['vigor',2],['ledger',1],['tickets',3],['compass',8],['hourglass',3],['tickets',5],['ledger',3]];
export function harborState(s){
 return s.harbor??={items:{luck:2,speed:2,vigor:1,compass:6,tickets:2},buffs:{},skills:{},imprints:{},claimed:[],dayStep:0,day:'',raidWins:0};
}
export const hasBuff=(s,id,now=Date.now())=>(s.harbor?.buffs[id]??0)>now;
export const skill=(s,id)=>s.harbor?.skills[id]??0;
export const stock=(s,id)=>s.harbor?.items[id]??0;
export function grant(s,id,count){const h=harborState(s);h.items[id]=(h.items[id]??0)+count}
const consume=(s,id,count=1)=>{if(stock(s,id)<count)return false;grant(s,id,-count);return true};
export const playerXp=s=>s.rolls+s.story*40+s.towerBest*25+(s.harbor?.raidWins??0)*70;
export const playerLevel=s=>1+Math.floor(playerXp(s)/100);
export const points=s=>Math.max(0,5+playerLevel(s)-Object.values(s.harbor?.skills??{}).reduce((a,b)=>a+b,0));
export const batchLimit=(s,rank=skill(s,'batch'))=>batchCaps[rank]??batchCaps[0];

const afkMinute=60_000;
export const afkLimit=8*60*afkMinute;
const savedAfk=s=>s.harbor?.afk??{since:null,banked:0,paidMinutes:0};
export function afkStatus(s,now=Date.now()){
 const afk=savedAfk(s),running=afk.since!==null;
 const milliseconds=Math.min(afkLimit,afk.banked+(running?Math.max(0,now-afk.since):0));
 const minutes=Math.floor(milliseconds/afkMinute),from=afk.paidMinutes,to=from+minutes;
 return {running,milliseconds,minutes,full:milliseconds===afkLimit,gold:minutes*120,gem:minutes*2,ink:minutes*4,
  compass:Math.floor(to/5)-Math.floor(from/5),vigor:Math.floor(to/20)-Math.floor(from/20)};
}
export const passLevel=s=>Math.min(season.length,Math.floor((s.rolls+s.story*15+s.towerBest*7)/90));
export const rankName=rating=>(rating>=1600?['홍옥','Ruby']:rating>=1300?['황금','Gold']:rating>=1100?['은빛','Silver']:['청동','Bronze']);
export const imprint=(s,id)=>traits.find(t=>t.id===s.harbor?.imprints[id]);
export function harborAction(s,action,args={},rng=Math.random,now=Date.now()){
 const h=harborState(s),id=args.id;
 switch(action){
 case 'afk-start':
 case 'afk-stop':
 case 'afk-claim':{
  const afk=h.afk??={since:null,banked:0,paidMinutes:0};
  const status=afkStatus(s,now);
  if(action==='afk-start'){
   if(status.running||status.full)return null;
   afk.since=now;return {};
  }
  if(action==='afk-stop'){
   if(!status.running)return null;
   afk.banked=status.milliseconds;afk.since=null;return {};
  }
  if(!status.minutes)return null;
  afk.banked=status.milliseconds-status.minutes*afkMinute;
  if(status.running)afk.since=now;
  afk.paidMinutes+=status.minutes;
  s.gold+=status.gold;s.gem+=status.gem;s.ink+=status.ink;
  if(status.compass)grant(s,'compass',status.compass);
  if(status.vigor)grant(s,'vigor',status.vigor);
  return status;
 }
 case 'harbor-buy':{
  const item=Object.hasOwn(items,id)?items[id]:null;
  if(!item?.price||s.gold<item.price)return null;
  s.gold-=item.price;grant(s,id,1);return {};
 }
 case 'raid-shop':
  if(!Object.hasOwn({luck:1,tickets:1,compass:1},id)||!consume(s,'seal',2))return null;
  grant(s,id,id==='compass'?3:1);return {};
 case 'item-use':{
  const item=Object.hasOwn(items,id)?items[id]:null;
  if(!item?.minutes||!consume(s,id))return null;
  h.buffs[id]=Math.max(now,h.buffs[id]??0)+(item.minutes+skill(s,'duration'))*60_000;return {};
 }
 case 'exchange':
  if(!['ledger','hourglass'].includes(id)||!consume(s,id))return null;
  grant(s,id==='ledger'?'tickets':'compass',2);return {};
 case 'skill-buy':{
  const spec=upgrades.find(x=>x.id===id),n=args.count;
  if(!spec||!Number.isInteger(n)||n<1||n>points(s)||skill(s,id)+n>spec.max)return null;
  h.skills[id]=skill(s,id)+n;return {};
 }
 case 'skill-reset':
  if(s.ink<12||!Object.keys(h.skills).length)return null;
  s.ink-=12;h.skills={};return {};
 case 'imprint':{
  const cardId=args.cardId,limit=args.count,selected=args.stop;
  if(!Number.isInteger(cardId)||!s.cards[cardId]||!Number.isInteger(limit)||limit<1||limit>5||!traits.some(x=>x.id===selected))return null;
  const results=[];
  for(let i=0;i<limit&&consume(s,'compass');i++){
   let roll=rng()*100;const found=traits.find(t=>(roll-=t.weight)<0)??traits[0];
   h.imprints[cardId]=found.id;results.push(found.id);
   if(found.id===selected)break;
  }
  return results.length?{results}:null;
 }
 case 'login-reward':{
  if(h.day===dayKey(now))return null;
  h.dayStep=h.day===dayKey(now-86400000)?h.dayStep%7+1:1;h.day=dayKey(now);
  const gifts=[['tickets',1],['luck',2],['compass',3],['speed',2],['vigor',2],['ledger',1],['tickets',4]];
  grant(s,...gifts[h.dayStep-1]);return {day:h.dayStep};
 }
 case 'pass':{
  const tier=args.tier;
  if(!Number.isInteger(tier)||tier<1||tier>passLevel(s)||h.claimed.includes(tier))return null;
  grant(s,...season[tier-1]);h.claimed.push(tier);return {};
 }
 default:return null;
 }
}
