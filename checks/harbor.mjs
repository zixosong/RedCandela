import assert from 'node:assert/strict';
import {applyAction} from '../public/arena/game-actions.js';
import {initial,migrate,odds,autoDeck,batches,packOdds,singleOddsCutoff} from '../public/arena/progression.js';
import {removeCopies,variant,variantsInPack,variantOdds} from '../public/arena/card-variants.js';
import {harborAction,hasBuff,imprint,stock,afkStatus,afkLimit,batchLimit,playerLevel,points} from '../public/arena/harbor.js';
import {packs} from '../public/arena/roster.js';
import {adventureStage,battleAdventure,startTower} from '../public/arena/adventure.js';

const s=migrate(initial('ko'));
const now=Date.parse('2026-12-12T00:00:00Z');
assert.equal(stock(s,'tickets'),2);
assert.ok(harborAction(s,'skill-buy',{id:'duration',count:2}));
assert.equal(harborAction(s,'skill-buy',{id:'pace',count:5}),null);
assert.ok(harborAction(s,'item-use',{id:'luck'},Math.random,now));
assert.ok(hasBuff(s,'luck',now+11*60_000));
assert.equal(hasBuff(s,'luck',now+12*60_000),false);
assert.equal(stock(s,'luck'),1);
assert.ok(odds(s,variant(1500),now)>odds(s,variant(1500),now+12*60_000));
for(const {id} of packs){
 assert.ok(variantsInPack(id).reduce((sum,c)=>sum+odds(s,c,now),0)<1);
}

const gold=s.gold;
assert.ok(applyAction(s,'ticket-draw',{},()=>.31));
assert.equal(s.rolls,25);
assert.equal(s.gold,gold);
assert.equal(stock(s,'tickets'),1);

assert.deepEqual(applyAction(s,'imprint',{cardId:0,count:5,stop:'moor'},()=>.5),{results:['moor']});
assert.equal(stock(s,'compass'),5);
assert.equal(imprint(s,0).id,'moor');
s.cards[0].copies=24;
assert.ok(applyAction(s,'protect-card',{id:0}));
assert.equal(removeCopies(s,0,1),false);
assert.equal(applyAction(s,'fuse',{id:0}),null);
assert.ok(applyAction(s,'protect-card',{id:0}));
assert.ok(applyAction(s,'fuse',{id:0}));

for(let day=0;day<7;day++){
 const date=now+day*86400000;
 assert.deepEqual(harborAction(s,'login-reward',{},Math.random,date),{day:day+1});
 assert.equal(harborAction(s,'login-reward',{},Math.random,date),null);
}
assert.equal(harborAction(s,'pass',{tier:1}),null);
s.rolls=90;
assert.ok(harborAction(s,'pass',{tier:1}));
assert.equal(harborAction(s,'pass',{tier:1}),null);
const normal=adventureStage('raid',1,0);
const hard=adventureStage('raid',1,2);
assert.ok(hard.gold>normal.gold);
assert.ok(hard.hazards[0].hp>normal.hazards[0].hp);
assert.equal(harborAction(s,'raid-shop',{id:'tickets'}),null);
console.log('Harbor checks passed');

const afk=migrate(initial('ko'));
assert.equal(batchLimit(afk),5);
assert.equal(playerLevel(afk),1);
const before=points(afk);
afk.rolls=100;
assert.equal(playerLevel(afk),2);
assert.equal(points(afk),before+1);
assert.ok(applyAction(afk,'skill-buy',{id:'batch',count:1}));
assert.equal(batchLimit(afk),10);
assert.equal(applyAction(afk,'draw',{pack:0,count:15}),null);
assert.ok(applyAction(afk,'draw',{pack:0,count:10},()=>.31));
assert.ok(harborAction(afk,'afk-start',{},Math.random,now));
assert.equal(harborAction(afk,'afk-start',{},Math.random,now+1000),null);
assert.equal(afkStatus(afk,now+afkLimit+5*60_000).minutes,480);
const claimAt=now+650000;
const loot=harborAction(afk,'afk-claim',{},Math.random,claimAt);
assert.equal(loot.gold,1200);
assert.equal(loot.compass,2);
assert.equal(harborAction(afk,'afk-claim',{},Math.random,claimAt),null);
assert.ok(harborAction(afk,'afk-stop',{},Math.random,claimAt+20000));
assert.equal(afkStatus(afk,claimAt+afkLimit).milliseconds,70000);
assert.equal(harborAction(afk,'afk-claim',{},Math.random,claimAt+afkLimit).gold,120);

const tower=migrate(initial('ko'));
autoDeck(tower);startTower(tower);
const first=battleAdventure(tower,'tower',1,()=>.3);
assert.equal(first.result.winner,0);
tower.towerRun=null;startTower(tower);
const replay=battleAdventure(tower,'tower',1,()=>.3);
assert.ok(first.loot.gold>replay.loot.gold&&replay.loot.gold>120);
assert.ok(first.loot.gem>replay.loot.gem&&replay.loot.gem>=2);
console.log('AFK, player levels, batch sizes and tower rewards passed');

const decade=migrate(initial('ko'));
decade.gold=3000;
const drawCounts=()=>batches(decade);
assert.deepEqual(drawCounts(),[1,5]);
assert.ok(applyAction(decade,'skill-buy',{id:'batch',count:1}));
assert.deepEqual(drawCounts(),[1,5,10]);
assert.equal(applyAction(decade,'draw',{pack:0,count:100}),null);
decade.rolls=2000;
assert.ok(applyAction(decade,'skill-buy',{id:'batch',count:10}));
assert.deepEqual(drawCounts(),[1,5,10,20,100]);
const hundred=applyAction(decade,'draw',{pack:0,count:100},()=>.31);
assert.equal(hundred.found.length,100);
assert.equal(applyAction(decade,'draw',{pack:0,count:1000}),null);
assert.ok(applyAction(decade,'skill-buy',{id:'batch',count:8}));
assert.deepEqual(drawCounts(),[1,5,10,20,100,200,500,1000]);
const large=applyAction(decade,'draw',{pack:0,count:1000},()=>.31);
assert.equal(large.found.length,1000);
assert.equal(large.newCards.length,0);
assert.equal(decade.gold,1900);
assert.equal(decade.recent.length,12);
assert.equal(decade.rolls,3100);
assert.equal(applyAction(decade,'draw',{pack:0,count:1001}),null);
console.log('10, 100 and 1,000 draw thresholds and purchases passed');

const boost=migrate(initial('ko'));
boost.harbor.skills.fortune=8;
boost.harbor.buffs.luck=Date.now()+60000;
for(const {id} of packs){
 const base=packOdds(boost,id),single=packOdds(boost,id,true);
 assert.ok(Math.abs(base.reduce((a,b)=>a+b,0)-single.reduce((a,b)=>a+b,0))<1e-10);
 for(const [index,c] of variantsInPack(id).entries()){
  if(variantOdds(c)<=singleOddsCutoff)assert.ok(Math.abs(single[index]/base[index]-10)<1e-9);
  else assert.ok(single[index]<base[index]);
 }
}
const guaranteed=applyAction(boost,'draw',{pack:0,count:1},()=>0);
const found=guaranteed.found[0];
assert.ok(variantOdds(variant(found))<=singleOddsCutoff);
assert.ok(Math.abs(guaranteed.odds[found]/odds(boost,variant(found))-10)<1e-9);
console.log('Single draws preserve total odds and apply 10× to rare cards');
