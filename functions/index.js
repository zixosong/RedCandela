import {randomInt} from 'node:crypto';
import {initializeApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore,FieldPath} from 'firebase-admin/firestore';
import {onRequest} from 'firebase-functions/v2/https';
import {applyAction} from './shared/game-actions.js';
import {initial,migrate,duel,makeTeam,best,dateKey} from './shared/progression.js';
import {variant,freeCopies,removeCopies,addCard} from './shared/card-variants.js';
import {storyLength,towerLength} from './shared/adventure.js';
import {administrator,canRematch,recordMatch,reverseBattle,marketFee,safeBalance,whole,uidLike,idLike,nicknameKey} from './policy.js';

initializeApp();
const db=getFirestore();
const players=db.collection('players');
const openListings=db.collection('market-open');
const saleTicks=db.collection('market-sales');
const tradeOffers=db.collection('trade-offers');
const friendships=db.collection('friends');
const queue=db.collection('duel-queue');
const matches=db.collection('duel-matches');
const secretRandom=()=>randomInt(0,2**46)/2**46;
const expiry=()=>new Date(Date.now()+86_400_000);

function fail(message,status=400){throw Object.assign(new Error(message),{status})}
function userId(id){if(!uidLike(id))fail('player');return id}
function row(snap){if(!snap.exists)fail('player',404);return snap.data()}
function allowed(value){if(value.banned)fail('suspended',403);return value}
function stateOf(value){return migrate(JSON.parse(value.state))}
function cleanName(value){return value.name||'Red Candela'}
function profileView(doc){
 const value=doc.data();
 return {uid:doc.id,name:cleanName(value),motto:value.motto??'',featured:value.featured??0,progress:value.progress??0};
}
function savedFields(s){
 return {state:JSON.stringify(s),name:s.name,motto:s.motto,featured:s.featured,progress:best(s),
  searchKey:s.shareProfile===false||!s.name?'':nicknameKey(s.name)};
}
const pair=(a,b)=>friendships.doc([a,b].sort().map(encodeURIComponent).join('!'));
const canAsk=(uid,target)=>{userId(target);if(uid===target)fail('self');return target};
function needsVariant(id){if(!variant(id))fail('card');return id}
const cardCount=(id,qty)=>{needsVariant(id);if(!whole(qty,1,100))fail('quantity');return qty};
const ticket=(collection,id)=>{if(!idLike(id))fail('order');return collection.doc(id)};
const account=(uid,token)=>db.runTransaction(async tx=>{
 const ref=players.doc(uid),snap=await tx.get(ref);
 if(snap.exists)return {state:stateOf(allowed(snap.data())),admin:administrator(token,process.env)};
 const s=migrate(initial('ko'));
 s.name=String(token.name??'').trim().slice(0,24);s.shareProfile=false;
 tx.create(ref,savedFields(s));
 return {state:s,admin:administrator(token,process.env)};
});
async function mutate(uid,kind,args,requestId){
 if(!idLike(requestId)||!args||typeof args!=='object'||Array.isArray(args))fail('request');
 const ref=players.doc(uid),receipt=ref.collection('receipts').doc(requestId);
 return db.runTransaction(async tx=>{
  const [p,prior]=await tx.getAll(ref,receipt), value=allowed(row(p));
  if(prior.exists){
   const stored=prior.data();
   if(stored.kind!==kind)fail('request');
   return {state:stateOf(value),payload:JSON.parse(stored.payload)};
  }
  const s=stateOf(value);
  const payload=applyAction(s,kind,args,secretRandom);
  if(payload===null)fail('requirements',409);
  tx.update(ref,savedFields(s));
  tx.create(receipt,{kind,payload:JSON.stringify(payload),expiresAt:expiry()});
  return {state:s,payload};
 });
}
async function users(uid,data){
 const name=nicknameKey(String(data.q??'').trim());
 if(!name)return {players:[]};
 const people=await players.orderBy('searchKey').startAt(name).endAt(name+'\uf8ff').limit(25).get();
 return {players:people.docs.filter(x=>x.id!==uid&&!x.data().banned).map(profileView)};
}
async function leaderboard(){
 const data=await players.orderBy('progress','desc').limit(100).get();
 return {leaders:data.docs.filter(doc=>doc.get('searchKey')&&!doc.get('banned')).slice(0,30).map(profileView)};
}
async function friendList(uid){
 const rows=await friendships.where('members','array-contains',uid).limit(100).get();
 const ids=rows.docs.map(d=>d.get('members').find(k=>k!==uid));
 const profiles=ids.length?await db.getAll(...ids.map(id=>players.doc(id))):[];
 const index=new Map(profiles.filter(d=>d.exists&&!d.data().banned).map(doc=>[doc.id,profileView(doc)]));
 return {friends:rows.docs.flatMap(d=>{
  const peer=d.get('members').find(k=>k!==uid),profile=index.get(peer);
  return profile?[{...profile,status:d.get('accepted')?'friend':d.get('sender')===uid?'sent':'received'}]:[];
 })};
}
async function friendAction(uid,data){
 const peer=canAsk(uid,data.uid),r=pair(uid,peer);
 return db.runTransaction(async tx=>{
  const [owner,other,edge]=await tx.getAll(players.doc(uid),players.doc(peer),r);
  allowed(row(owner));allowed(row(other));
  if(data.kind==='add'){
   if(!edge.exists)tx.create(r,{members:[uid,peer],sender:uid,accepted:false,createdAt:Date.now()});
  }else if(data.kind==='accept'){
   if(!edge.exists||edge.get('sender')===uid)fail('request');
   tx.update(r,{accepted:true});
  }else if(data.kind==='remove'){
   if(edge.exists)tx.delete(r);
  }else fail('friend-action');
  return {ok:true};
 });
}
async function friendBattle(uid,data){
 const peer=canAsk(uid,data.uid),[a,b,friend]=await db.getAll(players.doc(uid),players.doc(peer),pair(uid,peer));
 if(!friend.exists||!friend.get('accepted'))fail('friend-only',403);
 const result=duel(makeTeam(stateOf(allowed(row(a)))),makeTeam(stateOf(allowed(row(b)))),secretRandom);
 if(!result)fail('empty-deck');
 return {result,loot:null};
}

async function marketList(data){
 const cardId=data.id;
 const product=cardId===undefined?openListings:openListings.where('cardId','==',needsVariant(cardId));
 let query=product.orderBy('at','desc').orderBy(FieldPath.documentId(),'desc');
 if(data.cursor!==undefined&&data.cursor!==null){
  if(!Array.isArray(data.cursor)||!whole(data.cursor[0],0,Number.MAX_SAFE_INTEGER)||!idLike(data.cursor[1]))fail('cursor');
  query=query.startAfter(...data.cursor);
 }
 const open=await query.limit(41).get(),batch=open.docs.slice(0,40);
 const listings=batch.map(doc=>({id:doc.id,...doc.data()})).sort((a,b)=>a.price/a.qty-b.price/b.qty);
 const last=batch.at(-1),cursor=open.size>40?[last.get('at'),last.id]:null;
 let history=[];
 if(cardId!==undefined){
  const prices=await saleTicks.where('cardId','==',cardId).orderBy('at','desc').limit(30).get();
  history=prices.docs.map(d=>d.data()).reverse();
 }
 return {listings,history,cursor};
}
async function marketPost(uid,data){
 const qty=cardCount(data.id,data.qty),price=data.price;
 if(!whole(price,10,100_000_000))fail('price');
 const ref=players.doc(uid),listing=ticket(openListings,data.requestId);
 const cap=openListings.where('seller','==',uid).limit(20);
 return db.runTransaction(async tx=>{
  const [owner,prior]=await tx.getAll(ref,listing), active=await tx.get(cap),s=stateOf(allowed(row(owner)));
  if(prior.exists)return {state:s};
  const receipt=ref.collection('receipts').doc(data.requestId), seen=await tx.get(receipt);
  if(seen.exists)return {state:s};
  if(active.size>=20||!removeCopies(s,data.id,qty))fail('stock',409);
  tx.create(listing,{seller:uid,sellerName:cleanName(owner.data()),cardId:data.id,qty,price,at:Date.now()});
  tx.create(receipt,{kind:'marketPost',payload:'{}',expiresAt:expiry()});
  tx.update(ref,savedFields(s));
  return {state:s};
 });
}
async function marketFill(uid,data){
 const listing=ticket(openListings,data.id),ref=players.doc(uid),receipt=ref.collection('receipts').doc(idLike(data.requestId)?data.requestId:fail('request'));
 return db.runTransaction(async tx=>{
  const [owner,snap,seen]=await tx.getAll(ref,listing,receipt), s=stateOf(allowed(row(owner)));
  if(seen.exists)return {state:s};
  if(!snap.exists)fail('order',409);
  const l=snap.data();
  if(data.cancel){
   if(l.seller!==uid)fail('owner',403);
   addCard(s,l.cardId,l.qty);
  }else{
   if(l.seller===uid||s.gold<l.price)fail('gold',409);
   const seller=players.doc(l.seller),sellerState=stateOf(allowed(row(await tx.get(seller))));
   const fee=marketFee(l.price);
   s.gold-=l.price;
   sellerState.gold=safeBalance(sellerState.gold,l.price-fee);
   addCard(s,l.cardId,l.qty);
   tx.update(seller,savedFields(sellerState));
   tx.set(saleTicks.doc(snap.id),{cardId:l.cardId,qty:l.qty,price:l.price,at:Date.now()});
  }
  tx.delete(listing);tx.update(ref,savedFields(s));
  tx.create(receipt,{kind:'marketFill',payload:'{}',expiresAt:expiry()});
  return {state:s};
 });
}
async function tradeList(uid){
 const data=await tradeOffers.where('members','array-contains',uid).limit(60).get();
 return {offers:data.docs.map(d=>({id:d.id,...d.data()}))};
}
async function tradePost(uid,data){
 const peer=canAsk(uid,data.uid),give=needsVariant(data.give),want=needsVariant(data.want);
 const qty=cardCount(give,data.qty),wanted=cardCount(want,data.wanted);
 if(give===want)fail('same-card');
 const offer=ticket(tradeOffers,data.requestId),a=players.doc(uid),b=players.doc(peer),edge=pair(uid,peer);
 const receipt=a.collection('receipts').doc(data.requestId);
 return db.runTransaction(async tx=>{
  const [sender,target,relation,seen]=await tx.getAll(a,b,edge,receipt);
  const owned=await tx.get(tradeOffers.where('sender','==',uid).limit(20));
  const s=stateOf(allowed(row(sender)));allowed(row(target));
  if(seen.exists)return {state:s};
  if(!relation.get('accepted'))fail('friend-only',403);
  if(owned.size>=20||!removeCopies(s,give,qty))fail('stock',409);
  tx.create(offer,{sender:uid,receiver:peer,members:[uid,peer],senderName:cleanName(sender.data()),receiverName:cleanName(target.data()),give,want,qty,wanted,at:Date.now()});
  tx.update(a,savedFields(s));
  tx.create(receipt,{kind:'tradePost',payload:'{}',expiresAt:expiry()});
  return {state:s};
 });
}
async function tradeFill(uid,data){
 const offer=ticket(tradeOffers,data.id),ref=players.doc(uid),receipt=ref.collection('receipts').doc(idLike(data.requestId)?data.requestId:fail('request'));
 return db.runTransaction(async tx=>{
  const [snapshot,mine,seen]=await tx.getAll(offer,ref,receipt),mineState=stateOf(allowed(row(mine)));
  if(seen.exists)return {state:mineState};
  if(!snapshot.exists)fail('trade',409);
  const o=snapshot.data();
  if(!o.members.includes(uid))fail('owner',403);
  const sender=players.doc(o.sender),source=uid===o.sender?mine.data():row(await tx.get(sender));
  if(data.accept===true)allowed(source);
  const senderState=uid===o.sender?mineState:stateOf(source);
  if(data.accept===true){
   if(uid!==o.receiver||!removeCopies(mineState,o.want,o.wanted))fail('stock',409);
   addCard(mineState,o.give,o.qty);addCard(senderState,o.want,o.wanted);
  }else addCard(senderState,o.give,o.qty);
  tx.delete(offer);
  tx.update(sender,savedFields(senderState));
  if(sender.id!==ref.id)tx.update(ref,savedFields(mineState));
  tx.create(receipt,{kind:'tradeFill',payload:'{}',expiresAt:expiry()});
  return {state:mineState};
 });
}
function teamPower(team){return team.reduce((n,c)=>n+c.hp+c.atk*3,0)}
async function matchmake(uid){
 const now=Date.now(), ref=players.doc(uid),wait=queue.doc(uid),match=matches.doc();
 const candidates=queue.where('end','>',now).limit(35);
 return db.runTransaction(async tx=>{
  const own=await tx.get(ref),me=allowed(row(own)),s=stateOf(me);
  if(me.pendingMatch){
   const saved=await tx.get(matches.doc(me.pendingMatch));
   if(saved.exists){
    const game=saved.data(),mine=game.players[0]===uid?0:1;
    return {id:saved.id,result:mine===0?JSON.parse(game.result):reverseBattle(JSON.parse(game.result)),loot:game.loot[mine],state:s};
   }
  }
  const myTeam=makeTeam(s);
  if(!myTeam.length)fail('empty-deck');
  const options=(await tx.get(candidates)).docs.filter(d=>d.id!==uid&&canRematch(me,d.id,now));
  const matching=options.length?await tx.getAll(...options.map(d=>players.doc(d.id))):[];
  const chosen=matching.flatMap(doc=>{
   if(!doc.exists)return [];
   const value=doc.data();
   if(value.banned||value.pendingMatch||!canRematch(value,uid,now))return [];
   const other=stateOf(value),team=makeTeam(other);
   return team.length?[{doc,value,other,team}]:[];
  }).sort((a,b)=>Math.abs(teamPower(a.team)-teamPower(myTeam))-Math.abs(teamPower(b.team)-teamPower(myTeam)))[0];
  if(!chosen){
   if(me.pendingMatch)tx.update(ref,{pendingMatch:null});
   tx.set(wait,{end:now+26000,expiresAt:expiry()});
   return {waiting:true};
  }
  const {doc,other,team,value}=chosen;
  const starts=secretRandom()<.5;
  const outcome=starts?duel(myTeam,team,secretRandom):reverseBattle(duel(team,myTeam,secretRandom));
  const loot=[null,null];
  if(outcome.winner!==-1){
   const winner=outcome.winner===0?s:other,loser=outcome.winner===0?other:s;
   winner.rating=(winner.rating??1000)+24;loser.rating=Math.max(800,(loser.rating??1000)-16);
   const day=dateKey();
   if(winner.rankedDay!==day){winner.rankedDay=day;winner.rankedWins=0}
   if(winner.rankedWins<20){winner.rankedWins++;winner.gold=safeBalance(winner.gold,90);winner.gem=safeBalance(winner.gem,2);loot[outcome.winner]={gold:90,gem:2,ink:0}}
  }
  tx.create(match,{players:[uid,doc.id],result:JSON.stringify(outcome),loot,expiresAt:expiry()});
  tx.update(ref,{...savedFields(s),pendingMatch:match.id,matchHistory:recordMatch(me,doc.id,now)});
  tx.update(doc.ref,{...savedFields(other),pendingMatch:match.id,matchHistory:recordMatch(value,uid,now)});
  tx.delete(wait);tx.delete(queue.doc(doc.id));
  return {id:match.id,result:outcome,loot:loot[0],state:s};
 });
}
async function leaveQueue(uid,data){
 const ref=players.doc(uid);
 return db.runTransaction(async tx=>{
  const player=await tx.get(ref);
  if(data.id&&player.get('pendingMatch')===data.id)tx.update(ref,{pendingMatch:null});
  tx.delete(queue.doc(uid));return {ok:true};
 });
}
async function adminCancel(uid,data){
 const market=data.kind==='market-remove';
 const ref=ticket(market?openListings:tradeOffers,data.order);
 return db.runTransaction(async tx=>{
  const order=row(await tx.get(ref));
  const target=market?order.seller:order.sender,player=players.doc(target);
  const s=stateOf(row(await tx.get(player)));
  addCard(s,market?order.cardId:order.give,order.qty);
  tx.update(player,savedFields(s));
  tx.delete(ref);
  tx.create(db.collection('admin-audit').doc(),{actor:uid,target,change:JSON.stringify(data),at:Date.now()});
  return {state:s};
 });
}
async function adminAction(uid,token,data){
 if(!administrator(token,process.env))fail('admin',403);
 if(data.kind==='market-remove'||data.kind==='trade-remove')return adminCancel(uid,data);
 const target=userId(data.uid),ref=players.doc(target);
 return db.runTransaction(async tx=>{
  const raw=row(await tx.get(ref)),s=stateOf(raw);
  if(data.kind==='read')return {target:profileView({id:target,data:()=>raw}),banned:!!raw.banned,state:s};
  const changes={};
  if(data.kind==='currency'&&['gold','gem','ink'].includes(data.field)&&whole(data.amount,-1e9,1e9))s[data.field]=safeBalance(s[data.field],data.amount);
  else if(data.kind==='card'&&variant(data.id)&&whole(data.amount,-10000,10000)&&data.amount!==0){
   if(data.amount>0)addCard(s,data.id,data.amount);
   else if(!removeCopies(s,data.id,-data.amount))fail('protected-stock',409);
  }else if(data.kind==='level'&&variant(data.id)&&s.cards[data.id]&&whole(data.amount,1,35)){
   s.cards[data.id].level=data.amount;
  }else if(data.kind==='progress'&&whole(data.story,0,storyLength)&&whole(data.tower,0,towerLength)){
   s.story=data.story;s.towerBest=data.tower;s.towerRun=null;
  }else if(data.kind==='ban'&&typeof data.value==='boolean'&&target!==uid){
   changes.banned=data.value;
   if(data.value)tx.delete(queue.doc(target));
  }else fail('admin-action');
  tx.update(ref,{...savedFields(s),...changes});
  tx.create(db.collection('admin-audit').doc(),{actor:uid,target,change:JSON.stringify(data),at:Date.now()});
  return {state:s,banned:changes.banned??!!raw.banned};
 });
}
const handlers={account:(uid,data,token)=>account(uid,token),mutate:(uid,data)=>mutate(uid,data.action,data.args,data.requestId),
 users,leaderboard,friendList,friendAction,friendBattle,marketList:(_uid,data)=>marketList(data),marketPost,marketFill,tradeList,tradePost,tradeFill,
 matchmake,leaveQueue,admin:(uid,data,token)=>adminAction(uid,token,data)};
export const game=onRequest({region:'asia-northeast3',maxInstances:15,timeoutSeconds:45},async(req,res)=>{
 res.set('Cache-Control','private, no-store');
 if(req.method!=='POST')return res.status(405).json({error:'method'});
 try{
  const bearer=/^Bearer (\S+)$/.exec(req.get('authorization')??'')?.[1];
  if(!bearer)fail('login',401);
  let token;
  try{token=await getAuth().verifyIdToken(bearer)}catch{fail('login',401)}
  if(!req.is('application/json')||!req.body||Buffer.byteLength(JSON.stringify(req.body))>12000)fail('input');
  const {cmd,data={}}=req.body;
  if(typeof cmd!=='string'||!Object.hasOwn(handlers,cmd)||!data||typeof data!=='object'||Array.isArray(data))fail('command');
  if(cmd!=='account')allowed(row(await players.doc(token.uid).get()));
  const result=await handlers[cmd](token.uid,data,token);
  return res.json(result);
 }catch(error){
  if(!error.status)console.error('Red Candela',error.message);
  return res.status(whole(error.status,400,499)?error.status:500).json({error:error.status?error.message:'server'});
 }
});
