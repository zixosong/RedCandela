import {harborState,skill,hasBuff,imprint,stock,grant,batchLimit} from './harbor.js';
import {variant,variantsInPack,variantOdds,addCard,stats,canEquip,rarityPower} from './card-variants.js';
import {starterSupplies} from './new-cards.js';
import {roster,packs,towers,combatEffects} from './roster.js';

const key='red-candela.2d.v1';
export const persistence={
 read(){try{return JSON.parse(globalThis.localStorage?.getItem(key)||'null')}catch{return null}},
 write(state){try{globalThis.localStorage?.setItem(key,JSON.stringify(state));return true}catch{return false}}
};
const deck=()=>({attack:[0,1,2,3],support:[...starterSupplies,null]});
export function initial(lang=globalThis.navigator?.language.startsWith('ko')?'ko':'en'){
 return {version:2,lang,gold:1800,gem:45,ink:35,rolls:0,unlocked:[0],cards:Object.fromEntries([...roster.slice(0,6).map(c=>c.id),...starterSupplies].map(id=>[id,{level:1,copies:1}])),
  decks:Array.from({length:3},deck),active:0,wins:[0,0,0,0],claimed:[],recent:[],day:'',name:'',motto:'',featured:0,muted:false,volume:{master:.58,music:.42,battle:.61,ui:.63,button:.8,rewardSound:.9},tutorial:false,story:0,towerBest:0,towerRun:null,raids:{},friends:[]};
}
export function migrate(s){
 s.story??=0;s.towerBest??=0;s.towerRun??=null;s.raids??={};s.friends??=[];
 if(!s.seasonGrant&&s.rolls>0){s.gold+=1200;s.gem+=35;s.ink+=20}
 if((s.version??1)<2){
  for(const id of starterSupplies)s.cards[id]??={level:1,copies:1};
  for(const d of s.decks){
   const former=d.support.filter(id=>variant(id)?.role==='attack');
   d.support=[...starterSupplies,null];
   for(const id of former){
    const slot=d.attack.indexOf(null);
    if(slot>=0&&canEquip(s,d,id,'attack',slot))d.attack[slot]=id;
   }
  }
  s.version=2;
 }
 s.seasonGrant=true;harborState(s);
 return s;
}
export const state=migrate(persistence.read()??initial());
export const save=()=>persistence.write(state);
export const luck=s=>s.rolls>=10000?5:s.rolls>=1000?4:s.rolls>=100?3:s.rolls>=10?2:1;
export const nextLuck=s=>[10,100,1000,10000].find(limit=>s.rolls<limit)??null;
export const best=s=>(s.story??0)+(s.towerBest??0)+s.wins.reduce((total,n)=>total+n,0);
export const drawShortcuts=[1,5,10,20,100,200,500,1000];
export function batches(s){
 const limit=batchLimit(s);
 return [...new Set([...drawShortcuts,limit].filter(n=>n<=limit))].sort((a,b)=>a-b);
}
export const available=(s,p)=>s.unlocked.includes(p.id);
export function openPack(s,id){
 const pack=packs[id];
 if(!pack||available(s,pack)||best(s)<pack.milestone||s.gem<pack.unlock)return false;
 s.gem-=pack.unlock;s.unlocked.push(id);
 for(const role of ['attack','support']){
  const member=variantsInPack(id).filter(c=>c.role===role&&c.stars===1).sort((a,b)=>variantOdds(b)-variantOdds(a))[0];
  s.cards[member.id]??={level:1,copies:1};
  s.recent.unshift(member.id);
 }
 s.recent.splice(12);
 return true;
}
export const pool=variantsInPack;
export function odds(s,card,now=Date.now()){
 const base=variantOdds(card.baseId===undefined?variant(card.id):card);
 const boost=base<.002?skill(s,'fortune')*.03+(hasBuff(s,'luck',now)?.35:0):0;
 return base*(1+boost);
}

export const singleOddsCutoff=1/200;
export function packOdds(s,id,single=false,now=Date.now()){
 const cards=pool(id);
 const weights=cards.map(card=>odds(s,card,now));
 if(!single)return weights;
 const boosted=cards.map(card=>variantOdds(card)<=singleOddsCutoff);
 const total=weights.reduce((sum,weight)=>sum+weight,0);
 const rare=weights.reduce((sum,weight,i)=>sum+(boosted[i]?weight:0),0);
 if(!rare||rare===total)return weights;
 const multiplier=Math.min(10,total/rare);
 const commonScale=(total-rare*multiplier)/(total-rare);
 return weights.map((weight,i)=>weight*(boosted[i]?multiplier:commonScale));
}

export function draw(s,id,count,rng=Math.random,ticket=false){
 const p=packs[id];
 if(!p||!available(s,p)||(ticket?(id!==0||count!==25||stock(s,'tickets')<1):!batches(s).includes(count)||s[p.currency]<p.price*count))return null;
 const table=pool(id),result={found:[],newCards:[],misses:0,ink:0,odds:{}};
 if(ticket)grant(s,'tickets',-1);else s[p.currency]-=p.price*count;
 const weights=packOdds(s,id,!ticket&&count===1);
 let total=0;
 const cumulative=weights.map(weight=>total+=weight);
 s.rolls+=count;
 dailyProgress(s).draws+=count;
 for(let i=0;i<count;i++){
  const roll=rng();
  let low=0,high=table.length;
  while(low<high){
   const middle=Math.floor((low+high)/2);
   if(roll<cumulative[middle])high=middle;
   else low=middle+1;
  }
  const hit=table[low];
  if(!hit){result.misses++;continue}
  if(!s.cards[hit.id])result.newCards.push(hit.id);
  addCard(s,hit.id);
  result.odds[hit.id]=weights[low];
  result.found.push(hit.id);s.recent.unshift(hit.id);s.recent.splice(12);
 }
 result.found.sort((a,b)=>variantOdds(variant(a))-variantOdds(variant(b)));
 result.ink=Math.floor(s.rolls/5)-Math.floor((s.rolls-count)/5);
 s.ink+=result.ink;s.recent.splice(12);
 return result;
}
export const stat=stats;
export function upgrade(s,id,count=1){
 const c=s.cards[id],n=Math.min(count,35-(c?.level??35));
 if(!c||!Number.isInteger(n)||n<1||s.ink<n||s.gold<n*3)return false;
 c.level+=n;s.ink-=n;s.gold-=n*3;return true;
}
export function setSlot(s,id,role,slot){
 if(!['attack','support'].includes(role)||!Number.isInteger(slot)||slot<0||slot>3)return false;
 const row=s.decks[s.active][role];
 if(id===null){row[slot]=null;return true}
 if(!canEquip(s,s.decks[s.active],id,role,slot))return false;
 row[slot]=id;return true;
}
export function autoDeck(s){
 const deck=s.decks[s.active];
 for(const role of ['attack','support']){
  const score=c=>{const v=stats(c,s.cards[c.id].level);return v.hp+3*v.atk};
  const owned=Object.keys(s.cards).map(Number).map(variant).filter(c=>c?.role===role).sort((a,b)=>score(b)-score(a));
  deck[role].fill(null);
  for(let i=0;i<4;i++)deck[role][i]=owned.find(c=>canEquip(s,deck,c.id,role,i))?.id??null;
 }
}
export const unlockedTower=(s,index)=>Boolean(towers[index])&&(index===0||s.wins[index-1]>=10);
export const canChallenge=(s,index,floor)=>unlockedTower(s,index)&&Number.isInteger(floor)&&floor>=1&&floor<=30&&floor<=s.wins[index]+1;
export function trial(index,floor){
 const tier=index*7+floor,guard=floor%5===0,scale=rarityPower(2*10**((tier-1)*.065));
 return {index,floor,guard,gold:25+floor*2+index*12,gem:guard?3+index:1,ink:2+Math.floor(floor/8)+index,
  hazards:Array.from({length:1+Number(floor>=4)+Number(floor>=9)+Number(floor>=17)},(_,i)=>({
   id:null,name:guard?['시련의 핵','Trial Core']:['봉인의 파편','Seal Fragment'],trait:guard?'peace':'',support:'',
   hp:Math.round((18+i*2+(guard?10:0))*scale),atk:Math.round((4+i+(guard?4:0))*scale),
   ward:guard?Math.round(2*scale):index%2===1?Math.round(scale):0
  }))};
}
export function clear(s,stage,result){
 if(result.winner!==0||!canChallenge(s,stage.index,stage.floor))return null;
 if(stage.floor<=s.wins[stage.index]){
  s.gold++;
  return {gold:1,gem:0,ink:0};
 }
 s.wins[stage.index]=stage.floor;s.gold+=stage.gold;s.gem+=stage.gem;s.ink+=stage.ink;dailyProgress(s).floors++;
 return {gold:stage.gold,gem:stage.gem,ink:stage.ink};
}
export const dateKey=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});
export function daily(s,day=dateKey()){
 if(s.day===day)return false;
 s.day=day;s.gold+=500;s.gem+=15;s.ink+=12;return true;
}
export function dailyProgress(s){
 const date=dateKey();
 if(s.dailyProgress?.date!==date)s.dailyProgress={date,draws:0,floors:0,claimed:[]};
 return s.dailyProgress;
}
export function missions(s){
 const day=dailyProgress(s);
 return [
  {id:'daily-draw',name:['팩 10회 뽑기','Open 10 packs'],value:day.draws,goal:10,gold:150,ink:8},
  {id:'daily-climb',name:['새 층 1개 클리어','Clear a new floor'],value:day.floors,goal:1,gold:180,ink:10},
 ].map(m=>({...m,claimed:day.claimed.includes(m.id)}));
}
export function claimMission(s,id){
 const m=missions(s).find(task=>task.id===id);
 if(!m||m.claimed||m.value<m.goal)return false;
 dailyProgress(s).claimed.push(id);s.gold+=m.gold;s.ink+=m.ink;return true;
}
export const shop=[
 {id:'ink',name:['잉크 묶음','Ink bundle'],currency:'ink',count:10,cost:'gold',price:36},
 {id:'gold',name:['골드 주머니','Gold pouch'],currency:'gold',count:45,cost:'gem',price:2},
];
export function purchase(s,id){
 const item=shop.find(x=>x.id===id);
 if(!item||s[item.cost]<item.price)return false;
 s[item.cost]-=item.price;s[item.currency]+=item.count;return true;
}
export function milestones(s){
 return [
  ['first',['첫 봉인','First seal'],best(s),1,35,1],
  ['hundred',['첫 100회 탐색','First 100 draws'],s.rolls,100,45,1],
  ['collection',['열 명의 동료','Ten companions'],Object.keys(s.cards).length,10,65,2],
  ['tenth',['첨탑의 열 번째 층','Tenth floor of the Spire'],s.towerBest??0,10,180,8],
  ['twenty',['스무 개의 봉인','Twenty seals'],best(s),20,80,4],
 ].map(([id,name,value,goal,gold,gem])=>({id,name,value,goal,gold,gem,claimed:s.claimed.includes(id)}));
}
export function claim(s,id){
 const m=milestones(s).find(x=>x.id===id);
 if(!m||m.value<m.goal||m.claimed)return false;
 s.claimed.push(id);s.gold+=m.gold;s.gem+=m.gem;return true;
}

export function makeTeam(s,decks=s.decks[s.active],pve=false){
 return decks.attack.flatMap((id,slot)=>{
  const c=variant(id),sp=variant(decks.support[slot]);
  if(!c||c.role!=='attack'||!s.cards[id])return [];
  const base=stat(c,s.cards[id].level),mark=imprint(s,id);
  base.atk=Math.round(base.atk*(1+(mark?.atk??0)+(pve&&hasBuff(s,'vigor')?.08:0)));
  base.hp=Math.round(base.hp*(1+(mark?.hp??0)+(pve?skill(s,'vitality')*.02:0)));
  const assist=sp?.role==='support'?s.cards[sp.id]:null;
  if(!assist)return [{...base,id,trait:c.trait,support:''}];
  const bonus=stat(sp,assist.level);
  return [{atk:base.atk+Math.max(1,Math.round(bonus.atk*.08)),hp:base.hp+Math.max(1,Math.round(bonus.hp*.08)),id,trait:c.trait,support:sp.trait}];
 });
}
export function duel(teamA,teamB,rng=Math.random){
 if(!teamA.length||!teamB.length)return null;
 const setup=t=>t.map(c=>({...c,max:c.hp,shield:0,actions:0,hits:0,granted:false,saved:false,chance:.2}));
 const teams=[setup(teamA),setup(teamB)],active=[0,0],events=[];
 const current=i=>teams[i][active[i]];
 const pct=(x,n)=>Math.round(x.max*n);
 function entry(i){
  const u=current(i),attack=combatEffects[u.trait],support=combatEffects[u.support];
  u.shield+=pct(u,{solar:.18,ward:.10,ancient:.24}[u.support]??0)+(u.ward??0);
  if(attack?.kind===9)u.shield+=pct(u,attack.p);
  if(support?.kind===0)u.shield+=pct(u,support.p);
 }
 entry(0);entry(1);
 for(let turn=0;turn<240&&current(0)&&current(1);turn++){
  const side=turn%2,other=1-side,a=current(side),b=current(other);a.actions++;b.hits++;
  const strike=a.actions,defending=b.hits;
  const hpBefore=[current(0).hp,current(1).hp];
  const attack=combatEffects[a.trait],defense=combatEffects[b.trait];
  const aid=combatEffects[a.support],guard=combatEffects[b.support];
  const triggered=new Set();
  const mark=trait=>triggered.add(trait);
  let scale=1,bonus=0,mirror=1;
  if(attack){
   const conditions=[
    b.hp<=b.max/2,strike%attack.turn===0,strike===1,a.hp<=a.max/2,strike===1
   ];
   if(conditions[attack.kind]){
    if(attack.kind===4)b.shield=0;
    scale*=1+attack.p;mark(a.trait);
   }
   if(attack.kind===7&&strike%attack.turn===0){bonus+=pct(b,attack.p);mark(a.trait)}
  }
  if(aid){
   if((aid.kind===2&&strike===aid.turn)||((aid.kind===9||aid.kind===11)&&strike===1)){
    if(aid.kind===11)b.shield=0;
    scale*=1+aid.p;mark(a.support);
   }
   if(aid.kind===5&&strike===aid.turn){bonus+=pct(b,aid.p);mark(a.support)}
  }
  if(defense?.kind===8&&defending<=defense.turn){mirror*=1-defense.p;mark(b.trait)}
  if(guard?.kind===3&&defending===guard.turn){b.shield+=pct(b,guard.p);mark(b.support)}
  if(guard?.kind===4&&defending<=guard.turn){mirror*=1-guard.p;mark(b.support)}

  const atk=(trait,condition,mult)=>{if(a.trait===trait&&condition){scale*=mult;if(mult!==1)mark(trait)}};
  atk('breath',strike%2===0,1.35);atk('flash',strike===1,1.45);atk('three',strike%3===0,1.65);
  atk('ember',a.hp<a.max/2,1.26);atk('golden',true,1+Math.min(.36,.09*(strike-1)));atk('bald',a.hp<=a.max/2,1.5);
  if(a.trait==='gale'&&strike===1){b.shield=0;scale*=1.2;mark(a.trait)}
  if(a.support==='ratio'&&strike===2){scale*=1.32;mark(a.support)}
  if(a.support==='nectar'&&strike===3){scale*=1.44;mark(a.support)}
  if(a.support==='shunpo'&&strike===1){scale*=1.2;mark(a.support)}
  if(a.support==='seed'&&strike===1){bonus+=pct(b,.07);mark(a.support)}
  if(a.support==='white'&&strike===3){bonus+=pct(b,.06);mark(a.support)}
  if(b.support==='capsule'&&defending===2){b.shield+=pct(b,.17);mark(b.support)}
  if(b.support==='shunpo'&&defending===1){mirror*=.74;mark(b.support)}
  if(b.trait==='stretch'&&defending===1){mirror*=.75;mark(b.trait)}
  if(b.trait==='limit'&&defending<=2){mirror*=.76;mark(b.trait)}
  if(b.trait==='bald'){mirror*=.70;mark(b.trait)}
  const instant=a.trait==='bald'&&rng()<a.chance;
  if(a.trait==='bald')a.chance=instant?.2:Math.min(.7,a.chance+.1);
  const raw=instant?b.hp:Math.round((a.atk*scale+bonus)*mirror);
  const block=instant?0:Math.min(b.shield,raw);b.shield-=block;
  const damage=Math.min(b.hp,raw-block);b.hp-=damage;
  if(b.hp===0&&!b.saved&&(b.support==='wish'||guard?.kind===8)){
   b.hp=guard?Math.max(1,pct(b,guard.p)):1;b.saved=true;mark(b.support);
  }
  if(b.hp>0&&b.hp<=b.max/2&&guard?.kind===7&&!b.saved){
   b.hp+=pct(b,guard.p);b.saved=true;mark(b.support);
  }
  if(b.hp>0&&b.trait==='peace'&&!b.granted&&b.hp<=b.max*.35){b.granted=true;b.shield+=pct(b,.17);mark(b.trait)}
  let heal=0;
  if(attack?.kind===5&&b.hp===0){heal+=pct(a,attack.p);mark(a.trait)}
  if(attack?.kind===6&&strike%attack.turn===0){heal+=Math.round(damage*attack.p);mark(a.trait)}
  if(aid?.kind===1&&strike===aid.turn){heal+=pct(a,aid.p);mark(a.support)}
  if(aid?.kind===10&&b.hp===0){heal+=pct(a,aid.p);mark(a.support)}
  const transfer=b.hp===0&&(b.support==='room'?.2:guard?.kind===6?guard.p:0);
  if(transfer&&teams[other][active[other]+1])mark(b.support);
  if(a.trait==='saw'&&strike%2===0)heal+=Math.round(damage*.16);
  if(a.trait==='vow'&&b.hp===0)heal+=pct(a,.16);
  if(a.support==='petal'&&strike===2)heal+=pct(a,.14);
  if(a.support==='ancient'&&strike===2)heal+=pct(a,.15);
  if(a.support==='ward'&&strike===3)heal+=pct(a,.12);
  heal=Math.min(a.max-a.hp,heal);a.hp+=heal;
  if(instant)mark(a.trait);
  if(heal&&a.support)mark(a.support);
  events.push({side,active:[...active],hpBefore,hp:[current(0).hp,current(1).hp],shield:[current(0).shield,current(1).shield],damage,block,heal,instant,triggered:[...triggered],turn:turn+1});
  if(b.hp===0){active[other]++;if(current(other)){entry(other);if(transfer)current(other).shield+=pct(current(other),transfer)}}
 }
 return {winner:current(0)&&!current(1)?0:current(1)&&!current(0)?1:-1,teams:[teamA,teamB],events};
}
