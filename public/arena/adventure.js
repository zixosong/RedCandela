import {harborState,grant} from './harbor.js';
import {roster} from './roster.js';
import {variantId,rarityPower} from './card-variants.js';
import {dailyProgress,dateKey,duel,makeTeam} from './progression.js';

export const chapters=[
 {name:['검은 돛의 항구','Harbor of Black Sails'],series:'One Piece',boss:'Crocodile',scene:2},
 {name:['숨결의 산길','Mountain of Breath'],series:'Demon Slayer',boss:'Akaza',scene:0},
 {name:['그림자 마을','Village of Shadows'],series:'Naruto',boss:'Itachi',scene:7},
 {name:['장막 아래 도시','City Under the Veil'],series:'Jujutsu Kaisen',boss:'Sukuna',scene:11},
 {name:['영혼의 경계','Threshold of Souls'],series:'Bleach',boss:'Aizen',scene:5},
 {name:['최후의 사냥','The Last Hunt'],series:'Hunter × Hunter',boss:'Meruem',scene:10},
 {name:['무너진 영웅 도시','City of Fallen Heroes'],series:'One-Punch Man',boss:'Boros',scene:11},
 {name:['별 너머의 결전','Battle Beyond the Stars'],series:'Dragon Ball',boss:'Frieza',scene:9},
];
export const chapterSize=8;
export const storyLength=chapters.length*chapterSize;
export const towerLength=100;
export const raids=[
 {name:['푸른 불사조 토벌','Blue Phoenix Raid'],series:'One Piece',boss:'Marco',scene:2,unlock:8},
 {name:['주술의 왕 토벌','King of Curses Raid'],series:'Jujutsu Kaisen',boss:'Sukuna',scene:7,unlock:20},
 {name:['외계 패왕 토벌','Alien Overlord Raid'],series:'One-Punch Man',boss:'Boros',scene:11,unlock:36},
 {name:['은하 폭군 토벌','Galactic Tyrant Raid'],series:'Dragon Ball',boss:'Frieza',scene:9,unlock:52},
];
function themed(theme,rank,count,guard,mode){
 const cast=roster.filter(c=>c.series[1]===theme.series);
 const attack=cast.filter(c=>c.role==='attack'&&c.id!==18);
 const supports=roster.filter(c=>c.role==='support');
 const boss=cast.find(c=>c.references[1].toLowerCase().includes(theme.boss.toLowerCase()))??attack.at(-1);
 const rarityStep=mode==='tower'?.055:mode==='raid'?.071:.066;
 const scale=rarityPower(2*10**((rank-1)*rarityStep));
 const party=Array.from({length:count},(_,i)=>{
  const source=guard&&i===count-1?boss:attack[(rank*3+i*5)%attack.length];
  const stars=rank>78?5:rank>55?4:rank>32?3:rank>14?2:1;
  const hp=mode==='raid'?45:mode==='tower'?17:14,atk=mode==='raid'?15:mode==='tower'?5:3;
  const bossFactor=source===boss&&guard?(mode==='raid'?1.58:1.24):1;
  return {id:variantId(source.id,stars),hp:Math.round((hp+i*2)*scale*bossFactor),atk:Math.round((atk+i)*scale*(bossFactor>1?1.17:1)),
   name:source.name,trait:source.role==='attack'?source.trait:'',support:source.role==='support'?source.trait:(rank>12&&supports.length?supports[(rank+i)%supports.length].trait:''),ward:guard&&i===count-1?Math.floor(hp*scale*.10):0};
 });
 return party;
}
export function adventureStage(mode,number,difficulty=0){
 if(!Number.isInteger(number)||number<1)return null;
 if(mode==='story'&&number<=storyLength){
  const chapter=Math.floor((number-1)/chapterSize),theme=chapters[chapter],guard=number%chapterSize===0;
  const count=number<=3?1:number<=14?2:number<=34?3:4;
  return {mode,number,theme,guard,scene:theme.scene,chapter,hazards:themed(theme,number,count,guard,mode),
   gold:105+number*8+(guard?325:0),gem:guard?24:5,ink:guard?24:7};
 }
 if(mode==='tower'&&number<=towerLength){
  const theme=chapters[Math.floor((number-1)/10)%chapters.length],guard=number%10===0||number===100;
  const count=number<=9?1:number<=29?2:number<=54?3:4;
  return {mode,number,theme,guard,scene:theme.scene,hazards:themed(theme,number,count,guard,mode),
   gold:360+number*22+(guard?900:0)+(number===100?5000:0),gem:5+Math.floor(number/6)+(guard?15:0),ink:12+Math.floor(number/4)+(guard?25:0)};
 }
 if(mode==='raid'&&raids[number-1]){
  const theme=raids[number-1],tier=[0,1,2].includes(difficulty)?difficulty:0,rank=theme.unlock+8+tier*11;
  return {mode,number,theme,difficulty:tier,guard:true,scene:theme.scene,hazards:themed(theme,rank,number<3?1:2,true,mode),
   gold:(700+number*350)*(tier+1),gem:38+number*14+tier*16,ink:35+number*11+tier*10};
 }
 return null;
}
export function canStart(s,mode,number){
 const stage=adventureStage(mode,number);
 if(!stage)return false;
 if(mode==='story')return number<=s.story+1;
 if(mode==='raid')return s.story>=stage.theme.unlock&&s.raids[number]!==dateKey();
 return s.towerRun?.next===number;
}
export function startTower(s){
 if(!s.towerRun)s.towerRun={next:1};
 return s.towerRun.next;
}
export function battleAdventure(s,mode,number,rng=Math.random,difficulty=0){
 if(!canStart(s,mode,number))return null;
 const stage=adventureStage(mode,number,difficulty);
 const result=duel(makeTeam(s,undefined,true),stage.hazards,rng);
 if(!result)return null;
 let loot=null;
 if(result.winner===0){
  const first=mode==='story'?number>s.story:mode==='tower'?number>s.towerBest:true;
  loot=first?{gold:stage.gold,gem:stage.gem,ink:stage.ink}:{gold:Math.max(1,Math.floor(stage.gold*.04)),gem:0,ink:0};
  if(mode==='tower'){
   if(!first)loot={gold:120+number*10+(stage.guard?300:0),gem:2+Math.floor(number/10)+(stage.guard?6:0),
    ink:5+Math.floor(number/6)+(stage.guard?8:0)};
   const compass=stage.guard?(first?6:2):first&&number%5===0?2:0;
   if(compass){grant(s,'compass',compass);loot.compass=compass}
  }
  s.gold+=loot.gold;s.gem+=loot.gem;s.ink+=loot.ink;
  if(first)dailyProgress(s).floors++;
  if(mode==='story')s.story=Math.max(s.story,number);
  if(mode==='tower'){
   s.towerBest=Math.max(s.towerBest,number);
   s.towerRun=number<towerLength?{next:number+1}:null;
  }
  if(mode==='raid'){s.raids[number]=dateKey();harborState(s).raidWins++;grant(s,'seal',number+(stage.difficulty??0));}
 }else if(mode==='tower')s.towerRun=null;
 return {result,loot,stage,next:mode==='tower'?s.towerRun?.next??null:null};
}
