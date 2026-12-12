import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {roster,packs} from '../public/arena/roster.js';
import {initial,migrate,setSlot,autoDeck,draw,makeTeam,duel,openPack} from '../public/arena/progression.js';
import {variant,variantsInPack,variants,variantOdds,variantId,fusionCosts,fuse,freeCopies,stats} from '../public/arena/card-variants.js';
import {adventureStage,battleAdventure,startTower,storyLength,towerLength,raids} from '../public/arena/adventure.js';
import {createCode,parseCode} from '../public/arena/duel-codes.js';
import {administrator,canRematch,recordMatch,reverseBattle} from '../functions/policy.js';

assert.equal(variants.length,roster.length*6);
assert.equal(new Set(variants.map(c=>c.id)).size,variants.length);
assert.equal(new Set(roster.map(c=>c.references[1].toLowerCase())).size,roster.length);
assert.deepEqual(stats(variant(0)),{atk:7,hp:14});
assert.deepEqual(stats(variant(18)),{atk:7_500_000,hp:15_000_000});
for(const c of roster){
 for(let star=1;star<6;star++){
  const lower=variant(variantId(c.id,star)),upper=variant(variantId(c.id,star+1));
  const first=stats(lower,17),second=stats(upper,17);
  assert.equal(second.atk,first.atk*4);
  assert.equal(second.hp,first.hp*4);
  assert.ok(Math.abs(variantOdds(lower)/variantOdds(upper)-10)<1e-9);
 }
}
for(let grade=1;grade<=6;grade++){
 assert.ok(existsSync(new URL('../public/arena/design/candelastar-'+grade+'.webp',import.meta.url)));
}
assert.equal(variant(305).baseId,5);
assert.equal(variant(1805).baseId,1800);
assert.equal(variant(1805).stars,6);
const old=migrate({...initial('ko'),version:1,cards:{0:{level:1,copies:1},3:{level:10,copies:2}},decks:[{attack:[0,null,null,null],support:[3,null,null,null]}]});
assert.equal(old.cards[3].level,10);
assert.equal(old.cards[3].copies,2);
assert.equal(old.decks[0].attack[1],3);
assert.ok(old.decks[0].support.filter(id=>id!==null).every(id=>variant(id).role==='support'));
assert.ok(roster.filter(c=>c.role==='support').every(c=>c.id>=1800));
assert.equal(variantOdds(variant(variantId(0,6))),1/200000);
assert.equal(packs.length,6);
const allBaseCards=new Set();
for(const {id,art} of packs){
 const pack=variantsInPack(id);
 assert.ok(existsSync(new URL('../public/art/interface/pack-'+art+'.webp',import.meta.url)));
 assert.ok(existsSync(new URL('../public/art/interface/back-'+art+'.webp',import.meta.url)));
 assert.ok(existsSync(new URL('../public/arena/design/reveal-'+art+'.webp',import.meta.url)));
 assert.ok(pack.some(c=>c.role==='attack')&&pack.some(c=>c.role==='support'));
 for(const c of pack.filter(c=>c.stars===1)){
  assert.equal(c.pack,id);
  assert.ok(!allBaseCards.has(c.id));
  allBaseCards.add(c.id);
 }
 assert.ok(pack.reduce((sum,c)=>sum+variantOdds(c),0)<1);
 assert.ok(pack.every((c,i)=>i===0||variantOdds(c)>=variantOdds(pack[i-1])));
}
assert.equal(allBaseCards.size,roster.length);
for(const id of [4,5]){
 const pack=packs[id],s=migrate(initial('ko'));
 assert.equal(openPack(s,id),false);
 assert.equal(draw(s,id,1,()=>.6),null);
 s.story=pack.milestone;
 const gems=s.gem,gold=s.gold;
 assert.equal(openPack(s,id),true);
 assert.equal(openPack(s,id),false);
 assert.equal(s.gem,gems-pack.unlock);
 const result=draw(s,id,5,()=>.6);
 assert.equal(result.found.length,5);
 assert.ok(result.found.every(key=>variant(key).pack===id));
 assert.equal(s.gold,gold-5*pack.price);
}
for(let i=1;i<fusionCosts.length;i++){
 assert.ok(fusionCosts[i]>fusionCosts[i-1]);
 assert.ok(fusionCosts[i]>10);
}
const starter=migrate(initial('ko'));
starter.cards[0].copies=13;
assert.equal(freeCopies(starter,0),12);
assert.equal(fuse(starter,0),300);
assert.equal(starter.cards[0].copies,1);
assert.equal(starter.cards[300].copies,1);
assert.ok(setSlot(starter,300,'attack',3));
assert.equal(setSlot(starter,0,'attack',1),false);
assert.ok(stats(variant(300)).atk>stats(variant(0)).atk);
assert.equal(parseCode(createCode(starter)).deck.attack[3],300);
assert.equal(draw(starter,0,10,()=>.31),null);
const pulls=draw(starter,0,5,()=>.31);
assert.equal(pulls.found.length,5);
assert.ok(pulls.found.every((id,i)=>i===0||variantOdds(variant(id))>=variantOdds(variant(pulls.found[i-1]))));
assert.ok(makeTeam(starter).every(u=>u.hp>u.atk));
assert.equal(battleAdventure(starter,'story',2),null);
assert.equal(battleAdventure(starter,'story',1,()=>.7).result.winner,0);
assert.equal(starter.story,1);
assert.equal(battleAdventure(starter,'raid',1),null);
for(const [mode,count] of [['story',storyLength],['tower',towerLength],['raid',raids.length]]){
 for(let n=1;n<=count;n++){
  const stage=adventureStage(mode,n);
  assert.ok(stage.hazards.every(u=>{
   const c=variant(u.id);return c&&u.hp>u.atk&&(c.role==='attack'?u.trait:u.support)===c.trait;
  }));
 }
 assert.equal(adventureStage(mode,count+1),null);
}
const ready=migrate(initial('ko'));
for(const id of [0,1,2,3,4,5,18,19,20,21,22,23])ready.cards[variantId(id,6)]={level:35,copies:2};
autoDeck(ready);
assert.equal(startTower(ready),1);
for(let n=1;n<=100;n++){
 const battle=battleAdventure(ready,'tower',n,()=>0);
 assert.equal(battle?.result.winner,0,'Tower floor '+n);
 assert.equal(battle.next,n===100?null:n+1);
}
assert.equal(ready.towerBest,100);
assert.equal(ready.towerRun,null);
for(let n=1;n<=storyLength;n++)assert.equal(battleAdventure(ready,'story',n,()=>0)?.result.winner,0,'Story stage '+n);
for(let n=1;n<=raids.length;n++){
 const result=battleAdventure(ready,'raid',n,()=>0);
 assert.equal(result?.result.winner,0,'Raid '+n);
 assert.equal(battleAdventure(ready,'raid',n),null);
}
const normal=duel(makeTeam(ready),makeTeam(starter),()=>0);
const reversed=reverseBattle(normal);
assert.equal(reversed.winner,1-normal.winner);
assert.deepEqual(reversed.events[0].hpBefore,[normal.events[0].hpBefore[1],normal.events[0].hpBefore[0]]);
const player={};
assert.equal(canRematch(player,'peer',1000),true);
player.matchHistory=recordMatch(player,'peer',1000);
assert.equal(canRematch(player,'peer',2000),true);
player.matchHistory=recordMatch(player,'peer',2000);
assert.equal(canRematch(player,'peer',3000),false);
assert.equal(canRematch(player,'peer',122001),true);
const email='test-admin@example.com';
const env={ADMIN_EMAIL:email,ADMIN_UID:'authorized'};
const token={email,email_verified:true,firebase:{sign_in_provider:'google.com'},uid:'authorized'};
assert.ok(administrator(token,env));
assert.ok(!administrator({...token,email_verified:false},env));
assert.ok(!administrator({...token,uid:'other'},env));
assert.ok(!administrator({...token,firebase:{sign_in_provider:'password'}},env));
for(const c of roster)assert.ok(existsSync(new URL('../public/arena/'+c.art,import.meta.url)));
const audio=readFileSync(new URL('../public/audio.js',import.meta.url),'utf8');
for(const file of ['inventory','pack-open'])assert.ok(audio.includes(file)&&existsSync(new URL('../public/assets/audio/sfx/'+file+'.mp3',import.meta.url)));
console.log('Passed: card variants, exact odds, fusion, deck caps, 64 story stages, 100 tower floors, 4 raids, matchmaking rules, and assets.');
