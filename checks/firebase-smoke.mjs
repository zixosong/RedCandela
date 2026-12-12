import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';

const authOrigin='http://127.0.0.1:9099';
const host='http://127.0.0.1:5000';
const direct=process.env.RC11_DIRECT_HANDLER==='1';
let appTest;
if(direct){
 assert.ok(process.env.FIREBASE_AUTH_EMULATOR_HOST&&process.env.FIRESTORE_EMULATOR_HOST,'Use Firebase demo emulators');
 const {createServer}=await import('node:http');
 const {game}=await import('../functions/index.js');
 appTest=createServer(async(req,res)=>{
  const payload=[];
  for await(const data of req)payload.push(data);
  req.body=JSON.parse(Buffer.concat(payload).toString());
  req.get=name=>req.headers[name.toLowerCase()];
  req.is=type=>req.get('content-type')?.startsWith(type);
  res.set=(name,value)=>{res.setHeader(name,value);return res};
  res.status=code=>{res.statusCode=code;return res};
  res.json=data=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data));return res};
  await game(req,res);
 });
 await new Promise(resolve=>appTest.listen(5002,'127.0.0.1',resolve));
 appTest.unref();
}
const apiOrigin=direct?'http://127.0.0.1:5002':host;
const label=Date.now().toString(36);
async function auth(email,sub){
 const response=await fetch(authOrigin+'/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=demo-key',{
  method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({requestUri:host,returnSecureToken:true,postBody:new URLSearchParams({
   providerId:'google.com',id_token:JSON.stringify({email,sub,email_verified:true,name:sub})
  }).toString()})
 });
 const body=await response.json();
 assert.ok(response.ok,JSON.stringify(body));
 return {uid:body.localId,token:body.idToken};
}
async function api(user,cmd,data={},status=200){
 const headers={'Content-Type':'application/json'};
 if(user)headers.Authorization='Bearer '+user.token;
 const r=await fetch(apiOrigin+'/api/game',{method:'POST',headers,body:JSON.stringify({cmd,data})});
 const body=await r.json();
 assert.equal(r.status,status,cmd+': '+JSON.stringify(body).slice(0,550));
 return body;
}
const mutate=(u,action,args={},requestId=randomUUID())=>api(u,'mutate',{action,args,requestId});
const {apiKey,projectId}=await (await fetch(host+'/__/firebase/init.json')).json();
assert.equal(projectId,'demo-red-candela');
assert.ok(apiKey);

const [a,b,admin]=await Promise.all([
 auth('alice-'+label+'@example.test','alice-'+label),
 auth('bob-'+label+'@example.test','bob-'+label),
 auth('zixoson@gmail.com','local-admin')
]);
await api(null,'account',{},401);
assert.equal((await api(a,'account')).admin,false);
assert.equal((await api(b,'account')).admin,false);
assert.equal((await api(admin,'account')).admin,true);
await api(a,'admin',{uid:b.uid,kind:'read'},403);
const publicName='Trail '+label;
await mutate(b,'profile',{name:publicName,motto:'testing',share:true,featured:0});
assert.ok((await api(a,'users',{q:publicName})).players.some(p=>p.uid===b.uid));
const initialA=(await api(a,'account')).state;
const receipt=randomUUID();
const first=await mutate(a,'daily',{},receipt),retried=await mutate(a,'daily',{},receipt);
assert.equal(first.state.gold,initialA.gold+500);
assert.equal(first.state.gold,retried.state.gold);
const story=await mutate(a,'adventure',{mode:'story',number:1});
assert.equal(story.state.story,1);
assert.equal(story.payload.result.winner,0);
const tower=await mutate(a,'tower');
assert.equal(tower.payload.next,1);
assert.equal((await mutate(a,'adventure',{mode:'tower',number:1})).payload.next,2);
await api(a,'friendAction',{uid:b.uid,kind:'add'});
assert.equal((await api(b,'friendList')).friends.find(p=>p.uid===a.uid).status,'received');
await api(a,'friendBattle',{uid:b.uid},403);
await api(b,'friendAction',{uid:a.uid,kind:'accept'});
const before=(await api(a,'account')).state.gold;
assert.equal((await api(a,'friendBattle',{uid:b.uid})).loot,null);
assert.equal((await api(a,'account')).state.gold,before);
await api(admin,'admin',{uid:a.uid,kind:'card',id:0,amount:5});
await api(admin,'admin',{uid:b.uid,kind:'card',id:1,amount:5});
const listing=randomUUID();
await api(a,'marketPost',{id:0,qty:2,price:250,requestId:listing});
assert.ok((await api(b,'marketList',{id:0})).listings.some(x=>x.id===listing));
const buyId=randomUUID();
const purchased=await api(b,'marketFill',{id:listing,requestId:buyId});
const replay=await api(b,'marketFill',{id:listing,requestId:buyId});
assert.equal(purchased.state.cards[0].copies,3);
assert.equal(replay.state.gold,purchased.state.gold);
assert.ok((await api(b,'marketList',{id:0})).history.some(x=>x.price===250&&x.qty===2));
const offer=randomUUID();
await api(a,'tradePost',{uid:b.uid,give:0,want:1,qty:1,wanted:1,requestId:offer});
assert.ok((await api(b,'tradeList')).offers.some(x=>x.id===offer));
const trade=await api(b,'tradeFill',{id:offer,accept:true,requestId:randomUUID()});
assert.equal(trade.state.cards[0].copies,4);
assert.equal(trade.state.cards[1].copies,5);
await api(admin,'admin',{uid:a.uid,kind:'card',id:0,amount:3});
const pending=randomUUID();
await api(a,'marketPost',{id:0,qty:1,price:440,requestId:pending});
await api(admin,'admin',{kind:'market-remove',order:pending});
assert.ok(!(await api(a,'marketList',{id:0})).listings.some(x=>x.id===pending));
const adjusted=await api(admin,'admin',{uid:b.uid,kind:'level',id:0,amount:2});
assert.equal(adjusted.state.cards[0].level,2);

for(let i=0;i<2;i++){
 assert.equal((await api(a,'matchmake')).waiting,true);
 const m=await api(b,'matchmake');
 const peer=await api(a,'matchmake');
 assert.equal(m.id,peer.id);
 assert.equal(m.result.events[0].side,1-peer.result.events[0].side);
 await api(b,'leaveQueue',{id:m.id});
 await api(a,'leaveQueue',{id:peer.id});
}
assert.equal((await api(a,'matchmake')).waiting,true);
assert.equal((await api(b,'matchmake')).waiting,true);
await api(admin,'admin',{uid:b.uid,kind:'ban',value:true});
await api(b,'account',{},403);
await api(admin,'admin',{uid:b.uid,kind:'ban',value:false});
assert.equal((await api(b,'account')).admin,false);
if(appTest)await new Promise(resolve=>appTest.close(resolve));
console.log('Firebase Hosting, Auth, saved progress, receipt replay, friends, rewardless duels, market purchases, price history, direct swaps, repeat-match limits and admin verified.');
