import {makeHarborUI,words} from './harbor-ui.js';
import {stock,skill,hasBuff,imprint,afkStatus,playerLevel,batchLimit,items} from './harbor.js';
import {observeSession,signIn,signOut,gameRequest} from './firebase-session.js';
import {makeOnlineUI,drawMarketChart} from './online-ui.js';
import {applyAction} from './game-actions.js';
import {variant,variants,variantId,starColors,denominator,fusionCosts,freeCopies} from './card-variants.js';
import {chapters,chapterSize,storyLength,towerLength,raids,adventureStage,canStart} from './adventure.js';
import {cardScene} from './card-scenes.js';
import {createCode,parseCode} from './duel-codes.js';
import * as E from './progression.js';
import {roster,packs,label} from './roster.js';
import {text} from './text.js';
import {wakeAudio,sound,music,configureAudio,suspendMusicForReveal,playRevealCue} from '../audio.js';

const s=E.state,app=document.querySelector('#app'),modal=document.querySelector('#dialog');
const ko=()=>s.lang==='ko',tr=a=>Array.isArray(a)?a[ko()?0:1]:a;
const t=k=>tr(words[k]??text[k]??k), num=n=>Number(n).toLocaleString(ko()?'ko-KR':'en-US');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
s.friends??=[];
const defaultVolume=E.initial().volume;
s.volume={...defaultVolume,...s.volume};
s.revealOdds??=10000;
const sections=['home','story','raid','tower','draw','vault','deck','versus','match','market','profile','backpack','etch','afk'];
const screens=[...sections,'shop','missions','admin','enhance','pass','calendar','portals','raidStore'];
const uiArt={home:0,vault:1,draw:2,deck:3,tower:4,versus:5,profile:6,settings:7,shop:15,missions:1,story:16,raid:17,market:18,match:19,admin:20,backpack:1,etch:21,enhance:7,pass:23,calendar:15,portals:4,raidStore:18,afk:7};
const displayStat=n=>{
 const magnitude=n>=1e9?[1e9,'B']:n>=1e6?[1e6,'M']:n>=10000?[1000,'K']:null;
 return magnitude?new Intl.NumberFormat(ko()?'ko-KR':'en-US',{maximumFractionDigits:2}).format(n/magnitude[0])+magnitude[1]:num(n);
};
const packOrder=[...packs].sort((a,b)=>a.milestone-b.milestone);
const packArt=p=>'art/interface/pack-'+p.art+'.webp';
const cardBack=p=>'art/interface/back-'+p.art+'.webp';
const actionArt={settings:7,roll:14,skip:14,fight:12,duel:12,'friend-duel':12,step:12,fuse:21,'adventure-fight':12,'tower-start':4,play:13,daily:15,claim:15,buy:15,pack:14,tower:4,guide:6,mute:7,lang:7};
const theatreImages=[];
let bagTab='all',bagQuery='',sortBy='default',favoriteOnly=false,craftCard=0,craftTarget='crown',craftHistory=[];
let autoSpin=false,autoTimer=0,lastPulled=null,raidDifficulty=0,packReveal=null;
const icon=(key,cls='medal-icon')=>'<img class="'+cls+'" src="arena/design/'+key+'.webp" alt="">';
const statItem=(key,asset,value)=>'<div class="stat-item">'+icon(asset)+'<div><span>'+t(key)+'</span><strong>'+value+'</strong></div></div>';
const sectionTitle=(key,asset)=>'<h2 class="section-title">'+icon(asset)+t(key)+'</h2>';
const buttonImage=name=>new URL('./buttons/'+name+'.webp',import.meta.url).href;
const btn=(action,title,{k='',cls='',disabled=false,pressed,alt,art}={})=>{
 const image=art??(action==='nav'?uiArt[k]:actionArt[action]);
 const skin=image===undefined?'':' style="--button-art:url('+buttonImage('ui-'+image)+')"';
 return '<button type="button" class="btn '+cls+'"'+skin+' data-action="'+action+'" data-k="'+esc(k)+'" '+(alt?'aria-label="'+esc(alt)+'" ':'')+(disabled?'disabled ':'')+(pressed===undefined?'':'aria-pressed="'+pressed+'"')+'>'+(title.includes('<')?title:'<span class="btn-caption">'+title+'</span>')+'</button>';
};
let page='home',packId=0,chapterId=0,filterRole='all',visibleCount=36,query='',owned=false,choice=null,left=0,right=1,modalType='',battle=null,cursor=0,timer=0,drawTimer=0;
const lang=()=>{document.documentElement.lang=s.lang;const v=s.volume;configureAudio({mute:s.muted,masterVolume:v.master,musicVolume:v.music,battleVolume:v.battle,uiVolume:v.ui,buttonVolume:v.button,rewardVolume:v.rewardSound})};
lang();
const loadingMessage=app.querySelector('.load-screen p');
if(loadingMessage)loadingMessage.textContent=t('loading');

const trait=c=>tr(label[c.trait]);
const effect=c=>label[c.trait][ko()?2:3];
const src=c=>'arena/'+c.art;
const punchFrame='arena/fx/saitama-hit.webp';
const scenePath=id=>new URL('./scenes/'+id+'.webp',import.meta.url).href;
const rankLabel=stars=>stars===6?t('redStar'):stars+' '+t('stars');
const rankMarkup=stars=>'<span class="card-rank rank-'+stars+'" role="img" aria-label="'+esc(rankLabel(stars))+'">'+
 Array.from({length:stars===6?1:stars},()=>'<img src="arena/design/candelastar-'+stars+'.webp" alt="">').join('')+'</span>';
const currentRatio=c=>'1 / '+num(Math.round(1/E.odds(s,c)));
function card(c,{action='inspect',force=false,stats,punch=false,detail=false,showOdds=false,count=false,eager=false,reveal=false,liveHp}={}){
 const own=s.cards[c.id],st=stats??E.stat(c,own?.level??1);
 const grade=c.stars??1;
 const name=tr(c.name),traitName=trait(c),prefix=name+' · ';
 const shortTrait=traitName.startsWith(prefix)?traitName.slice(prefix.length):traitName;
 const hp=liveHp!==undefined&&liveHp!==st.hp?displayStat(liveHp)+'<small>/'+displayStat(st.hp)+'</small>':displayStat(st.hp);
 const overlay='<div class="card-inscription">'+rankMarkup(grade)+'<strong>'+esc(name)+'</strong></div>'+
  '<div class="card-footer"><div class="card-dossier"><b>'+esc(shortTrait)+'</b>'+(detail?'<p>'+esc(effect(c))+'</p>':'')+'</div>'+
  '<div class="card-combat-stats"><span class="card-damage"><i>DMG</i><b>'+displayStat(st.atk)+'</b></span>'+
  '<span class="card-health"><i>HP</i><b>'+hp+'</b></span></div></div>';
 const chance=showOdds?currentRatio(c):'';
 const odds=chance?'<span class="card-odds'+(chance.length>18?' small-odds':'')+'">'+chance+'</span>':'';
 const quantity=count&&own?.copies>1?'<span class="card-copies">×'+num(own.copies)+'</span>':'';
 const data='<div class="hero-card grade-'+grade+(detail?' detailed-card':'')+(reveal?' turning-card':'')+'" style="--grade:'+starColors[grade]+'"><img src="'+src(c)+'" alt="" loading="'+(eager||punch||detail?'eager':'lazy')+'">'+
  (reveal?'<img class="reveal-card-back" src="'+cardBack(packs[c.pack])+'" alt="">':'')+
  (punch?'<img class="punch-pose" src="'+punchFrame+'" alt="">':'')+(own?.locked?'<span class="card-lock" aria-label="'+t('protect')+'">◆</span>':'')+overlay+odds+quantity+'</div>';
 return action?btn(action,data,{k:c.id,alt:tr(c.name)+' · '+rankLabel(grade),cls:'card-link '+(!own&&!force?'unowned':'')}):data;
}
const harbor=makeHarborUI({s,t,tr,num,esc,btn,icon,heading:(...args)=>heading(...args),card});
function rollTools(){
 return '<div class="roll-dock row">'+btn('auto-spin',t('autospin')+' · '+(autoSpin?'ON':'OFF'),{pressed:autoSpin,art:13})+
  btn('odds',t('odds'),{art:2})+'</div>';
}
function drawButtons(pack){
 const limit=batchLimit(s);
 const countLabel=n=>ko()?'×'+num(n)+'회 뽑기':'Draw ×'+num(n);
 const available=E.batches(s);
 const large=[1,limit].map(n=>btn('roll',
  '<span class="draw-caption"><strong>×'+num(n)+'</strong><small>'+t('drawOnceLabel')+' · '+num(n*pack.price)+' '+t(pack.currency)+'</small>'+
  (n===1?'<span class="single-bonus">'+t('singleBoost')+'</span>':'')+'</span>',
  {k:n,cls:'draw-amount primary',alt:countLabel(n),disabled:s[pack.currency]<n*pack.price})).join('');
 const shortcuts=E.drawShortcuts.filter(n=>available.includes(n)).map(n=>
  btn('roll',num(n)+(ko()?'회':'×'),{k:n,cls:'draw-shortcut',alt:countLabel(n),disabled:s[pack.currency]<n*pack.price})).join('');
 return '<div class="draw-buttons"><div class="draw-main">'+large+'</div><div class="draw-shortcuts" aria-label="'+t('drawShortcuts')+'">'+shortcuts+'</div></div>';
}
function wallet(){
 return ['gold','gem','ink'].map(key=>'<div class="wallet-token" title="'+t(key)+'">'+icon(key)+'<span class="sr">'+t(key)+'</span><b>'+num(s[key])+'</b></div>').join('');
}
let afkBlack=false,afkTicker=0;
function render(){
 clearInterval(afkTicker);
 lang();
 app.removeAttribute('aria-busy');
 if(afkBlack){
  app.innerHTML='<section class="afk-black"><button type="button" data-action="afk-bright" aria-label="'+t('afkReturn')+'">'+t('afkReturn')+'</button></section>';
  return;
 }
 app.innerHTML='<div class="frame" data-view="'+page+'"'+(page==='battle'&&battle?.stage?' data-trial':'')+(page==='vault'&&owned?' data-inventory':'')+'><header class="bar"><button class="brand" data-action="nav" data-k="home" aria-label="Red Candela">'+icon('crest')+'<span>RED<br>CANDELA</span></button><div class="wallet">'+wallet()+'</div>'+btn('settings','<img src="art/interface/settings.webp" alt="">',{cls:'setting',alt:t('settings')})+'</header><nav class="nav" aria-label="'+t('home')+'">'+[...sections,...(session.admin?['admin']:[])].map(k=>btn('nav',t(k),{k,pressed:page===k})).join('')+'</nav><section class="page">'+({home,story,raid,draw:packsPage,vault,deck,tower,versus,profile,shop,missions,battle:battlePage,market:()=>online.market(marketData,marketSelected,tradeTarget),match:()=>harbor.rank()+online.match(matchWaiting),admin:online.admin,afk,backpack:()=>harbor.backpack(bagTab,bagQuery),etch:()=>harbor.craft(craftCard,craftTarget,craftHistory),enhance:harbor.research,pass:()=>harbor.rewards(),calendar:()=>harbor.rewards(true,E.dateKey()),portals:harbor.portals,raidStore:()=>heading('raidStore',t('emblems')+' · '+stock(s,'seal'))+harbor.supplies(true)}[page]??home)()+'</section></div>';
 drawMarketChart(app.querySelector('#market-chart'),marketData.history,t('noSales'));
 if(page==='afk')afkTicker=setInterval(updateAfk,1000);
}
const heading=(k,sub='')=>'<header class="view-title"><h1>'+t(k)+'</h1>'+(sub?'<p>'+sub+'</p>':'')+'</header>';
function home(){
 const c=variant(lastPulled??s.featured)??variant(0);
 return harbor.home('<div class="harbor-draw-panel">'+rollTools()+drawButtons(packs[0])+'</div>','<div class="harbor-last">'+card(c,{force:true,showOdds:true,eager:true})+'</div>')+
  '<div class="summary">'+statItem('collection','archive-mark',num(Object.keys(s.cards).length)+' <em>/ '+variants.length+'</em>')+
  statItem('story','mission-mark',s.story+' <em>/ '+storyLength+'</em>')+statItem('tower','tower-mark',num(s.towerBest))+statItem('rollCount','roll-mark',num(s.rolls))+statItem('level','achievement-mark',num(playerLevel(s)))+'</div>';
}
function afkDuration(milliseconds){
 const total=Math.floor(milliseconds/1000),hours=Math.floor(total/3600),minutes=Math.floor(total/60)%60;
 return [hours,minutes,total%60].map(value=>String(value).padStart(2,'0')).join(':');
}
function afk(){
 const state=afkStatus(s);
 return heading('afk',t('afkHint'))+'<section class="afk-cabin"><div><h2>'+t('afkAccrued')+'</h2>'+
  '<p class="afk-clock"><time id="afk-clock">'+afkDuration(state.milliseconds)+'</time><span> / 08:00:00</span></p>'+
  '<p id="afk-rate">'+t(state.full?'afkFull':state.running?'afkRunning':'afkPaused')+'</p><small>'+t('afkRateHint')+'</small></div>'+
  '<div class="afk-totals">'+['gold','gem','ink','compass','vigor'].map(key=>'<dl><dt>'+esc(items[key]?tr(items[key].name):t(key))+'</dt>'+
  '<dd data-afk-value="'+key+'">'+num(state[key])+'</dd></dl>').join('')+'</div>'+
  '<div class="row">'+btn(state.running?'afk-stop':'afk-start',t(state.running?'afkStop':'afkStart'),{art:13,disabled:state.full&&!state.running})+
  btn('afk-claim',t('claim'),{cls:'primary',art:15,disabled:!state.minutes})+
  (state.running?btn('afk-dark',t('afkDark'),{art:7}):'')+'</div></section>';
}
function updateAfk(){
 if(document.hidden)return;
 const clock=app.querySelector('#afk-clock');if(!clock)return;
 const state=afkStatus(s);
 clock.textContent=afkDuration(state.milliseconds);
 app.querySelector('#afk-rate').textContent=t(state.full?'afkFull':state.running?'afkRunning':'afkPaused');
 for(const field of app.querySelectorAll('[data-afk-value]'))field.textContent=num(state[field.dataset.afkValue]);
 const claim=app.querySelector('[data-action="afk-claim"]');
 if(claim)claim.disabled=busy||!state.minutes;
}
function taskRows(items){
 return items.map(m=>'<div class="task"><span>'+esc(tr(m.name))+'</span><small>'+num(Math.min(m.goal,m.value))+' / '+num(m.goal)+'</small>'+btn('claim',t(m.claimed?'received':'claim'),{k:m.id,disabled:m.claimed||m.value<m.goal})+'</div>').join('');
}
function missions(){
 return heading('missions')+'<div class="row">'+btn('nav',t('calendar'),{k:'calendar'})+btn('nav',t('pass'),{k:'pass'})+btn('daily',t('daily'),{disabled:s.day===E.dateKey()})+'</div><div class="lower-home"><section>'+sectionTitle('dailyMissions','mission-mark')+taskRows(E.missions(s))+'</section><section>'+sectionTitle('achievements','achievement-mark')+taskRows(E.milestones(s))+'</section></div>';
}
function shop(){
 return heading('shop',t('shopHint'))+'<div class="shop-grid">'+E.shop.map(item=>'<section>'+icon(item.currency)+
  '<h2>'+esc(tr(item.name))+'</h2><p>+'+num(item.count)+' '+t(item.currency)+'</p>'+
  btn('buy',num(item.price)+' '+t(item.cost),{k:item.id,cls:'primary',disabled:s[item.cost]<item.price})+'</section>') .join('')+'</div>'+harbor.supplies();
}
function packsPage(){
 const p=packs[packId],open=E.available(s,p),floor=E.best(s),ready=floor>=p.milestone&&s.gem>=p.unlock;
 const recent=variant(lastPulled);
 return heading('draw')+rollTools()+(recent?'<div class="roll-recent">'+card(recent,{force:true,showOdds:true,eager:true})+'</div>':'')+'<div class="pack-tabs">'+packOrder.map(p=>btn('pack',esc(tr(p.name)),{k:p.id,pressed:p.id===packId})).join('')+'</div><div class="pack-hero" style="--ink:'+p.accent+'"><div class="pack-object"><img class="pack-wrapper" src="'+packArt(p)+'" alt=""><img class="pack-back-preview" src="'+cardBack(p)+'" alt="'+t('cardBack')+'"></div><div class="pack-info"><h2>'+esc(tr(p.name))+'</h2><div class="data-strip"><span>'+t('stars')+' <strong class="pack-rank-range">'+rankMarkup(1)+'–'+rankMarkup(6)+'</strong></span><span>'+t('rollCount')+' <strong>'+num(s.rolls)+'</strong></span><span>'+t('maxBatch')+' <strong>'+num(batchLimit(s))+'</strong></span></div>'
 +(open?'<p>'+t('newDrawTip')+'</p>':'<p>'+t('unlockExplain')+'</p><p>'+t('clearCount')+' '+floor+' / '+p.milestone+' · '+t('gem')+' '+p.unlock+'</p>'+btn('unlock',t('unseal'),{k:p.id,cls:'primary',disabled:!ready}))+'</div></div>'+
 (open?drawButtons(p):'')+'<h2>'+t('pool')+'</h2>'+cardFilter()+'<div class="catalog-list">'+grid()+'</div>';
}
function cardFilter(){
 return '<div class="filters"><label><span class="sr">'+t('search')+'</span><input id="search" placeholder="'+t('search')+'" value="'+esc(query)+'"></label><div>'+['all','attack','support'].map(k=>btn('filter',t(k),{k,pressed:filterRole===k})).join('')+'</div>'+btn('owned',t('showOwned'),{pressed:owned})+btn('favorite-filter',t('favorite'),{pressed:favoriteOnly})+'<label><span class="sr">'+t('sort')+'</span><select id="card-sort">'+['default','Rarity','Power','Owned'].map(k=>'<option value="'+k+'" '+(sortBy===k?'selected':'')+'>'+t(k==='default'?'sortDefault':'sort'+k)+'</option>').join('')+'</select></label></div>';
}
const catalogKey=value=>value.toLowerCase().normalize('NFKC').replace(/[\p{P}\p{S}\s]+/gu,'');
function filtered(){
 const q=catalogKey(query),pool=page==='draw'?E.pool(packId).filter(c=>c.stars===1):(owned||page==='deck'?Object.keys(s.cards).map(Number).map(variant).filter(Boolean):roster.map(c=>variant(c.id)));
 const cards=pool.filter(c=>(!favoriteOnly||s.cards[c.id]?.locked)&&(filterRole==='all'||filterRole===c.role)&&(!owned||s.cards[c.id])&&
   [...c.name,...c.series,...c.references].some(name=>catalogKey(name).includes(q)));
 const value=c=>{const st=E.stat(c,s.cards[c.id]?.level??1);return st.atk*3+st.hp};
 if(sortBy==='Rarity')cards.sort((a,b)=>denominator(b)-denominator(a));
 if(sortBy==='Power')cards.sort((a,b)=>value(b)-value(a));
 if(sortBy==='Owned')cards.sort((a,b)=>(s.cards[b.id]?.copies??0)-(s.cards[a.id]?.copies??0));
 return cards;
}
function grid(){
 const cards=filtered();
 if(!cards.length)return '<p class="catalog-empty">'+t('notFound')+'</p>';
 const content=cards.slice(0,visibleCount).map(c=>card(c,{action:page==='deck'?'assign-card':'inspect',force:page==='draw',showOdds:owned,count:owned,eager:page==='deck'})).join('');
 const more=cards.length>visibleCount?btn('more-cards',t('moreCards')+' · '+num(cards.length-visibleCount)):'';
 return '<p class="catalog-count" role="status">'+num(Math.min(visibleCount,cards.length))+' / '+num(cards.length)+'</p><div class="cards">'+content+'</div>'+(more?'<div class="catalog-more">'+more+'</div>':'');
}
function updateGrid(){const list=app.querySelector('.catalog-list');if(list)list.innerHTML=grid();}
function vault(){return heading('vault',Object.keys(s.cards).length+' / '+variants.length)+'<div class="pack-tabs">'+btn('vault-mode',t('catalog'),{k:'all',pressed:!owned})+btn('vault-mode',t('inventory'),{k:'owned',pressed:owned})+'</div>'+cardFilter()+'<div class="catalog-list">'+grid()+'</div>'}
function deck(){
 const d=s.decks[s.active];
 return heading('deck')+'<div class="deck-tools">'+[0,1,2].map(i=>btn('preset',t('selectPreset')+' '+(i+1),{k:i,pressed:s.active===i})).join('')+btn('auto',t('autofill'))+'</div><div class="deck-content"><section class="paired"><div class="deck-labels"><span>'+t('attack')+'</span><span>'+t('support')+'</span></div>'+Array.from({length:4},(_,i)=>'<div class="pair"><small>0'+(i+1)+'</small>'+['attack','support'].map(role=>{
  const id=d[role][i],c=variant(id),key=role+':'+i;
  return btn('slot',c?'<img class="deck-slot-portrait" src="'+src(c)+'" alt=""><strong>'+rankMarkup(c.stars)+' '+esc(tr(c.name))+'</strong>':'<span class="plus">+</span><strong>'+t(role)+'</strong>',{k:key,pressed:choice===key});
 }).join('')+'</div>').join('')+ (choice?btn('remove',t('clearSlot'),{k:choice}):'')+'</section><section class="deck-roster"><p class="deck-hint">'+t(choice?'chooseCard':'selectSlot')+'</p>'+cardFilter()+'<div class="catalog-list">'+grid()+'</div></section></div>';
}
const storyNarration=[
 ['붉은 불꽃의 조각을 찾아 검은 돛의 항구로 향했다. 모래 남작이 마지막 부두를 지키고 있다.','The first ember is hidden at the harbor. The Sand Baron guards the last pier.'],
 ['안개 낀 산길을 가르는 발자국을 따라, 어둠 속 힘의 근원을 추적한다.','Follow the tracks through the mountain mist to the source of power.'],
 ['사라진 봉화의 흔적이 그림자 마을로 이어진다. 환술을 뚫고 길을 밝혀야 한다.','The missing beacon leads to the Village of Shadows. Break the illusion to light the way.'],
 ['한밤의 도시에 장막이 내려왔다. 길목을 되찾고 장막의 주인과 맞선다.','A veil falls over the city. Reclaim its crossings and confront the curse.'],
 ['경계의 종이 울리면 두 세계의 문이 열린다. 마지막 검문을 통과해야 한다.','The bells open a passage between two worlds. Pass the last guard.'],
 ['숲의 깊은 곳에서 사냥이 끝난다. 불꽃을 차지하겠다는 왕의 선언을 막는다.','The hunt ends deep in the forest. Stop the king from taking the flame.'],
 ['폐허에 돌아온 영웅들 위로 별빛이 떨어진다. 낯선 함선의 수장을 쓰러뜨린다.','Starlight falls over the ruins. Defeat the lord of the ship overhead.'],
 ['마지막 불꽃은 지평선 너머에 있다. 폭군을 쓰러뜨리고 원래 자리로 되돌린다.','The final ember lies beyond the horizon. Overthrow the tyrant and bring it home.'],
];
function stageButton(mode,number,done,ready,boss){
 const art=buttonImage('button-sheet-floors-'+(boss?done?5:ready?3:4:done?2:ready?0:1));
 return '<button type="button" class="btn floor-button" style="--floor:url('+art+')" data-action="adventure-preview" data-k="'+mode+':'+number+'" '+(ready?'':'disabled')+
  '><b>'+number+'</b><small>'+t(done?'cleared':ready?boss?'boss':'attempt':'lock')+'</small></button>';
}
function story(){
 const first=chapterId*chapterSize+1;
 const theme=chapters[chapterId];
 return heading('story',t('storyMain'))+'<div class="pack-tabs adventure-tabs">'+chapters.map((c,i)=>btn('chapter',esc(tr(c.name)),{k:i,art:16,pressed:i===chapterId})).join('')+
  '</div><section class="adventure-banner" style="--episode:url('+scenePath(theme.scene)+')"><div><h2>'+esc(tr(theme.name))+'</h2><p>'+tr(storyNarration[chapterId])+'</p></div>'+
  '<div class="floors">'+Array.from({length:chapterSize},(_,i)=>stageButton('story',first+i,first+i<=s.story,canStart(s,'story',first+i),i===chapterSize-1)).join('')+'</div></section>';
}
function raid(){
 return heading('raid',t('raidHint'))+'<div class="pack-tabs">'+['easy','hard','expert'].map((k,i)=>btn('raid-depth',t(k),{k:i,pressed:i===raidDifficulty,art:17})).join('')+btn('nav',t('raidStore'),{k:'raidStore'})+btn('nav',t('portals'),{k:'portals'})+'</div>'+'<div class="raids-list">'+raids.map((r,i)=>{
  const stage=adventureStage('raid',i+1,raidDifficulty),boss=variant(stage.hazards.at(-1).id);
  return '<article class="raid-encounter" style="--episode:url('+scenePath(r.scene)+')">'+card(boss,{action:'',force:true,stats:stage.hazards.at(-1),eager:true})+'<div><h2>'+esc(tr(r.name))+'</h2>'+
   '<p>'+t('boss')+' · '+esc(tr(boss.name))+'</p><p>'+t('reward')+' '+num(stage.gold)+' '+t('gold')+' · '+num(stage.gem)+' '+t('gem')+'</p>'+
   btn('adventure-preview',t(s.story<r.unlock?'lock':s.raids[i+1]===E.dateKey()?'cleared':'attempt'),{k:'raid:'+(i+1),art:17,disabled:!canStart(s,'raid',i+1)})+
   '<small>'+t('story')+' '+r.unlock+' '+t('cleared')+'</small></div></article>';
 }).join('')+'</div>';
}
function tower(){
 const next=s.towerRun?.next??1,stage=adventureStage('tower',next);
 return heading('tower',t('endlessRule'))+'<div class="tower-crest">'+icon('tower-mark')+'<div><h2>'+t('bestFloor')+' '+s.towerBest+' / '+towerLength+'F</h2><p>'+esc(tr(stage.theme.name))+'</p></div></div>'+
  '<div class="tower-squad">'+stage.hazards.map(u=>card(variant(u.id),{action:'',force:true,stats:u,eager:true})).join('')+'</div>'+
  btn('tower-start',t(s.towerRun?'resumeTower':'startTower')+' · '+next+'F',{cls:'primary',disabled:busy});
}
function versus(){
 const picks=(side,selected)=>'<div class="preset-picker"><h2>'+t(side==='left'?'teamA':'teamB')+'</h2><div class="row">'+[0,1,2].map(i=>btn(side,t('selectPreset')+' '+(i+1),{k:i,pressed:selected===i})).join('')+'</div><div class="samples">'+s.decks[selected].attack.filter(n=>n!==null).map(n=>card(variant(n),{action:''})).join('')+'</div></div>';
 return heading('versus',t('versusHint'))+'<div class="duel-picks">'+picks('left',left)+picks('right',right)+'</div>'+btn('duel',t('start'),{cls:'primary',disabled:left===right});
}
function social(){
 const list=s.friends.map(parseCode).filter(Boolean);
 return '<section class="social"><h2>'+t('friends')+'</h2><p>'+t('socialHint')+'</p><div class="social-codes"><label>'+t('shareCode')+'<input id="share-code" value="'+esc(createCode(s))+'" readonly>'+btn('copy-code',t('copy'))+'</label><form id="friend-code"><label>'+t('importCode')+'<input name="code" maxlength="2048" required></label><button class="btn">'+t('addFriend')+'</button></form></div><div class="saved-players">'+list.map((f,i)=>'<article>'+card(variant(f.record.featured),{action:''})+'<section><h3>'+esc(f.record.name||t('playName'))+'</h3><p>'+esc(f.record.motto)+'</p><small>'+t('collection')+' '+f.record.collected+'/'+variants.length+' · '+t('clearCount')+' '+f.record.floors+'</small><div class="row">'+btn('friend-duel',t('invite'),{k:i})+btn('friend-remove',t('removeFriend'),{k:i})+'</div></section></article>').join('')+'</div></section>';
}
let busy=false,session={user:null,admin:false,ready:false},onlineData={friends:[],players:[]},marketData={},marketSelected=null,tradeTarget=null;
let matchWaiting=false,matchTimer=0,offlineSnapshot=null;
const online=makeOnlineUI({t,tr,esc,num,btn,state:s,session:()=>session,heading,rankMarkup,rankLabel});
const request=(cmd,data={})=>{
 if(!session.user)throw Error('login');
 return gameRequest(session.user,cmd,data);
};
function restore(state){
 // Sound and appearance preferences are device-local.
 const {lang,muted,volume,friends,revealOdds}=s;
 for(const key of Object.keys(s))delete s[key];
 Object.assign(s,E.migrate(state),{lang,muted,volume,friends,revealOdds});
}
function save(){
 if(!session.user)E.save();
 try{localStorage.setItem('red-candela.preferences',JSON.stringify({lang:s.lang,muted:s.muted,volume:s.volume,revealOdds:s.revealOdds}))}catch{}
}
try{Object.assign(s,JSON.parse(localStorage.getItem('red-candela.preferences')??'{}'))}catch{}
s.volume={...defaultVolume,...s.volume};
lang();
async function command(cmd,data={},change=false){
 try{
  const reply=await request(cmd,data);
  if(change&&reply.state)restore(reply.state);
  return reply;
 }catch(error){toast(t('error_'+error.message)===('error_'+error.message)?t('cloudRetry'):t('error_'+error.message));return null}
}
async function moveGame(action,args={}){
 if(busy)return null;
 busy=true;
 try{
  if(session.user){
   const payload=await command('mutate',{action,args,requestId:crypto.randomUUID()},true);
   return payload?.payload??null;
  }
  const payload=applyAction(s,action,args);
  if(payload!==null)save();
  else toast(t('cannot'));
  return payload;
 }finally{busy=false}
}
async function refreshFriends(){
 if(!session.user)return;
 const response=await command('friendList');
 if(response){onlineData.friends=response.friends;if(page==='profile')render()}
}
async function refreshMarket(append=false){
 if(!session.user)return;
 if(!append)await command('account',{},true);
 const reply=await command('marketList',{...(marketSelected===null?{}:{id:marketSelected}),cursor:append?marketData.cursor:null});
 const trades=await command('tradeList');
 if(reply){marketData={...reply,...trades,listings:append?[...(marketData.listings??[]),...reply.listings]:reply.listings};if(page==='market')render()}
}
function stopMatch(notify=true){
 clearTimeout(matchTimer);matchTimer=0;
 if(matchWaiting&&notify&&session.user)void request('leaveQueue').catch(()=>{});
 matchWaiting=false;
}
async function pollMatch(){
 if(!matchWaiting||page!=='match'||!session.user)return;
 const found=await command('matchmake',{},true);
 if(!matchWaiting||page!=='match')return;
 if(found?.result){
  stopMatch(false);
  startBattle(found,'match');
  void request('leaveQueue',{id:found.id}).catch(()=>{});
 }else if(found?.waiting)matchTimer=setTimeout(pollMatch,3700);
 else{stopMatch();render()}
}
function parseProduct(value){
 const raw=String(value).trim(),match=/#(\d+)$/.exec(raw);
 if(!match&&!/^\d+$/.test(raw)){
  const query=catalogKey(raw);
  return query?variants.find(c=>c.stars===1&&[...c.name,...c.references].some(name=>catalogKey(name).includes(query)))?.id??null:null;
 }
 const id=Number(match?.[1]??raw);
 return variant(id)?id:null;
}
function profile(){
 const feature=variant(s.featured)??variant(0);
 return heading('profile')+'<div class="profile"><section class="feature">'+card(feature,{force:true})+'</section><div><form id="profile"><label>'+t('name')+'<input name="name" maxlength="24" value="'+esc(s.name)+'" placeholder="'+t('playName')+'"></label><label>'+t('motto')+'<input name="motto" maxlength="60" value="'+esc(s.motto)+'"></label><label>'+t('featured')+'<select name="featured">'+Object.keys(s.cards).map(Number).map(variant).filter(Boolean).map(c=>'<option value="'+c.id+'" '+(c.id===s.featured?'selected':'')+'>'+esc(tr(c.name))+' '+rankLabel(c.stars)+'</option>').join('')+ '</select></label>'+(session.user?'<label class="share-profile"><input name="share" type="checkbox" '+(s.shareProfile?'checked':'')+'> '+t('shareProfile')+'</label>':'')+'<button type="submit" class="btn primary">'+t('save')+'</button></form><div class="summary profile-summary">'+statItem('collection','archive-mark',Object.keys(s.cards).length+' <em>/ '+variants.length+'</em>')+statItem('clearCount','tower-mark',E.best(s))+'</div></div></div><h2>'+t('recent')+'</h2><div class="cards">'+[...new Set(s.recent.filter(id=>variant(id)))].slice(0,10).map(i=>card(variant(i),{action:''})).join('')+(s.recent.length?'':'<p>'+t('noRecent')+'</p>')+'</div>'+online.profile(onlineData)+social();
}
let dialogTrigger=null,stopRevealCue=()=>{};
function dialog(title,body){
 const kind=modalType.split(':',1)[0],opening=kind.startsWith('roll')||kind.startsWith('result');
 const locked=opening&&kind!=='result';
 if(!app.inert)dialogTrigger=document.activeElement;
 app.inert=true;
 modal.innerHTML='<div class="shade shade-'+kind+(opening?' shade-theatre':'')+'"><section class="dialog dialog-'+kind+'" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><header><h2 id="dialog-title">'+title+'</h2>'+
  (locked?'':btn('close','×',{cls:'x',alt:t('close')}))+'</header>'+body+'</section></div>';
 modal.querySelector('button:enabled')?.focus({preventScroll:true});
}
function close(){
 if(packReveal&&modalType.startsWith('inspect:')){showResults(true);return}
 clearTimeout(drawTimer);stopRevealCue();suspendMusicForReveal(false);packReveal=null;modalType='';modal.replaceChildren();app.inert=false;
 if(autoSpin)queueSpin();
 if(dialogTrigger?.isConnected)dialogTrigger.focus({preventScroll:true});
 dialogTrigger=null;
}
function inspect(id,motion=false,back=false){
 const c=variant(id),own=s.cards[id];if(!c)return;
 modalType='inspect:'+id;
 const next=c.stars<6?variant(variantId(c.baseId,c.stars+1)):null,cost=next?fusionCosts[c.stars]:0;
 const mark=imprint(s,id);
 const fusion=own&&next?'<p>'+t('fusionNeed')+' '+num(freeCopies(s,id))+' / '+cost+'</p>'+btn('fuse',t('fuse')+' → '+rankMarkup(next.stars),{k:id,art:21,disabled:freeCopies(s,id)<cost}):'';
 dialog(esc(tr(c.name)),'<div class="detail scene-detail"><figure class="card-face-preview">'+(back?'<img class="detail-card-back" src="'+cardBack(packs[c.pack])+'" alt="'+t('cardBack')+'">':card(c,{action:'',force:true,punch:motion&&c.baseId===18,detail:true}))+
  btn('inspect-face',t(back?'cardFront':'cardBack'),{k:id,pressed:back,art:2})+'</figure>'+
  (motion?'<img class="preview-fx" src="arena/fx/attack-fx-'+attackFx(c,{block:0,damage:1,heal:0})+'.webp" alt="">':'')+
  '<section><p>'+esc(tr(packs[c.pack].name))+' · '+esc(tr(c.series))+'</p><dl><dt>'+t('baseOdds')+'</dt><dd>'+currentRatio(c)+'</dd>'+
  '<dt>'+t('trait')+'</dt><dd><b>'+esc(trait(c))+'</b><p>'+esc(effect(c))+'</p>'+(c.role==='support'?'<p>'+t('supportStats')+'</p>':'')+'</dd>'+
  (own?'<dt>'+t('owned')+'</dt><dd>×'+num(own.copies)+' · Lv. '+own.level+(mark?' · '+esc(tr(mark.name)):'')+'</dd>':'')+'</dl>'+
  '<div class="star-choices">'+Array.from({length:6},(_,i)=>btn('inspect',rankMarkup(i+1),{k:variantId(c.baseId,i+1),pressed:c.stars===i+1,alt:rankLabel(i+1)})).join('')+'</div>'+
  btn('preview-motion',t('previewMotion'),{k:id})+
  (own?'<div class="row">'+[0,1,2,3].map(n=>btn('equip-card',t('equip')+' '+(n+1),{k:id+':'+n})).join('')+'</div>'+btn('protect-card',t(own.locked?'unprotect':'protect'),{k:id})+btn('craft-card',t('etch'),{k:id})+btn('upgrade-multi',t('levelBatch'),{k:id,disabled:own.level>=35||s.gold<3||s.ink<1})+btn('upgrade',t('levelUp')+' · 3 '+t('gold')+' + 1 '+t('ink'),{k:id,cls:'primary',disabled:own.level>=35||s.gold<3||s.ink<1}):'')+fusion+'</section></div>');
}
function guide(){
 modalType='guide';
 dialog(t('guide'),'<p class="guide-copy">'+t('guideText')+'</p>'+btn('dismiss-guide',t('dismissGuide'),{cls:'primary'}));
}
function settings(){
 modalType='settings';dialog(t('settings'),'<div class="settings"><div><h3>'+t('language')+'</h3>'+['ko','en'].map(k=>btn('lang',t(k),{k,pressed:s.lang===k})).join('')+'</div><div><h3>'+t('volume')+'</h3>'+btn('mute',t('mute'),{pressed:s.muted})+'<div class="audio-levels">'+Object.entries(s.volume).map(([id,v])=>'<label for="vol-'+id+'">'+t(id)+'<input type="range" id="vol-'+id+'" data-volume="'+id+'" min="0" max="1" step="0.05" value="'+v+'"></label>').join('')+'</div></div><label class="reveal-setting" for="reveal-odds">'+t('revealOdds')+' <span>1 / </span><input id="reveal-odds" type="number" min="2" max="100000000000000000" step="1" value="'+s.revealOdds+'"></label><p>'+t('revealOddsHint')+'</p><h3>'+t('guide')+'</h3><p>'+t('guideText')+'</p></div>');
}
const exactRatio=probability=>{
 if(!(probability>0))return '—';
 const reciprocal=1/probability;
 const rounded=reciprocal<100?Math.round(reciprocal*100)/100:Math.round(reciprocal);
 const exact=Math.abs(rounded-reciprocal)<=Math.max(1e-9,reciprocal*Number.EPSILON*4);
 return (exact?'':'≈ ')+'1 / '+num(rounded);
};
function oddsDialog(){
 modalType='odds';
 const id=page==='home'?0:packId,table=E.pool(id),now=Date.now();
 const base=table.filter(c=>c.stars===1).sort((a,b)=>denominator(a)-denominator(b));
 const normal=E.packOdds(s,id,false,now),single=E.packOdds(s,id,true,now);
 const slots=new Map(table.map((c,i)=>[c.id,i]));
 const line=(c,weights)=>Array.from({length:6},(_,i)=>exactRatio(weights[slots.get(variantId(c.baseId,i+1))])).join(' · ');
 dialog(t('odds'),'<p>'+t('singleBoostHint')+'</p><div class="odds-table">'+base.map(c=>'<div><b>'+esc(tr(c.name))+'</b>'+
  '<span>'+t('normalDrawOdds')+' '+line(c,normal)+'<br>'+t('singleDrawOdds')+' '+line(c,single)+'</span></div>').join('')+'</div>');
}
function queueSpin(){
 clearTimeout(autoTimer);
 if(!autoSpin||modalType||document.hidden||!['home','draw'].includes(page))return;
 autoTimer=setTimeout(()=>void spin(1,true),Math.max(400,1250-skill(s,'pace')*90-(hasBuff(s,'speed')?260:0)));
}
async function spin(count,automatic=false,ticket=false){
 if(busy){if(automatic)queueSpin();return}
 const view=page,id=ticket||page==='home'?0:packId;
 const result=await moveGame(ticket?'ticket-draw':'draw',{pack:id,count});
 if(page!==view)return;
 if(!result){if(automatic){autoSpin=false;render()}return}
 lastPulled=result.found[0]??lastPulled;
 render();showRoll(result,count,id);
}
const fullPackArt=p=>'arena/design/reveal-'+p.art+'.webp';
const baseRatio=c=>'1 / '+num(denominator(c));
const hiddenCard=p=>'<img class="sealed-card-back" src="'+cardBack(p)+'" alt="'+t('cardBack')+'">';
function showRoll(result,n,id){
 const pack=packs[id],quantities=new Map();
 for(const key of result.found)quantities.set(key,(quantities.get(key)??0)+1);
 const entries=Array.from(quantities,([key,count])=>({card:variant(key),count})).sort((a,b)=>denominator(b.card)-denominator(a.card));
 const top=entries[0]?.card;
 packReveal={result,n,pack,entries,top:top&&denominator(top)>=s.revealOdds?top:null};
 modalType='roll';
 const scene=fullPackArt(pack);
 for(const path of [scene,cardBack(pack)])new Image().src=path;
 const duration=n===1?1280:920;
 dialog(t('summon'),'<div class="pack-pressure" style="--scene:url('+scene+');--pressure-time:'+duration+'ms"><img class="pressure-wrapper" src="'+packArt(pack)+'" alt=""><span class="pressure-ring" aria-hidden="true"></span><span class="pressure-flare" aria-hidden="true"></span></div>');
 setTimeout(()=>{if(modalType==='roll')sound('pack-impact')},Math.round(duration*.315));
 drawTimer=setTimeout(()=>packReveal?.top?startRareShow():showResults(false),duration);
}
function startRareShow(){
 modalType='roll-tunnel';
 suspendMusicForReveal(true);
 dialog(t('rareSignal'),'<div class="rare-tunnel-stage"><video class="rare-tunnel" muted autoplay playsinline preload="auto" src="arena/design/rare-reveal-tunnel.mp4"></video></div>');
 const tunnel=modal.querySelector('.rare-tunnel');
 const playing=()=>{
  stopRevealCue();
  stopRevealCue=playRevealCue('rare-tunnel',{offset:tunnel.currentTime});
 };
 for(const event of ['pause','waiting'])tunnel.addEventListener(event,()=>{if(tunnel.isConnected)stopRevealCue()});
 tunnel.addEventListener('playing',playing);
 const finish=()=>{
  if(modalType!=='roll-tunnel'||!tunnel.isConnected)return;
  stopRevealCue();showRareCard();
 };
 tunnel.addEventListener('ended',finish,{once:true});
 tunnel.addEventListener('error',finish,{once:true});
 drawTimer=setTimeout(finish,18000);
}
function showRareCard(){
 clearTimeout(drawTimer);
 const {pack,top}=packReveal;
 modalType='roll-preview';
 dialog(t('rareSignal'),'<div class="rare-card-stage" style="--scene:url('+fullPackArt(pack)+')">'+
  '<div class="rare-card-pair"><div class="rare-card-cover">'+hiddenCard(packs[top.pack])+'</div>'+
  '<div class="rare-card-face" aria-hidden="true">'+card(top,{force:true,action:'',eager:true,detail:true})+'</div></div>'+
  '<div class="rare-result-prompt"></div></div>');
 const stage=modal.querySelector('.rare-card-stage');
 const flip=()=>{
  if(!stage.isConnected)return;
  stage.classList.add('rare-front');
  stage.querySelector('.rare-card-cover').setAttribute('aria-hidden','true');
  stage.querySelector('.rare-card-face').removeAttribute('aria-hidden');
 };
 const unlock=()=>{
  if(!stage.isConnected)return;
  flip();clearTimeout(drawTimer);
  drawTimer=setTimeout(()=>{
   if(!stage.isConnected)return;
   modalType='roll-ready';
   stage.classList.add('rare-exit-ready');
   stage.querySelector('.rare-result-prompt').innerHTML=btn('pack-results',t('tapResults'),{cls:'primary'});
   stage.querySelector('[data-action="pack-results"]').focus({preventScroll:true});
  },1000);
 };
 drawTimer=setTimeout(unlock,10000);
 stopRevealCue=playRevealCue('rare-card',{beat:1.88,onBeat:flip,onEnd:unlock,fallbackDuration:3.87});
}
function showResults(front,animate=false){
 if(!packReveal)return;
 stopRevealCue();suspendMusicForReveal(false);
 const {result,n,entries}=packReveal;
 const open=front||!entries.length;
 modalType=open?'result':'result-closed';
 const rewards=entries.length?'<div class="cards reveal-grid">'+entries.map(({card:c,count},index)=>
  '<div class="reveal-entry" style="--reveal-delay:'+Math.min(index,10)*32+'ms">'+
  (open?card(c,{action:'inspect',eager:index<12,reveal:animate&&index<24}):hiddenCard(packs[c.pack]))+
  (open?'<p>'+(result.odds?.[c.id]?exactRatio(result.odds[c.id]):baseRatio(c))+' · '+(result.newCards.includes(c.id)?'<b>'+t('new')+'</b> · ':'')+'×'+num(count)+'</p>':'')+'</div>').join('')+'</div>':
  '<div class="empty-reveal">'+icon('empty-chest','empty-chest')+'<p>'+t('emptyPull')+'</p></div>';
 dialog(t('drawResult'),'<div class="reveal-summary"><span>'+icon('roll-mark')+t('rollCount')+' +'+num(n)+'</span>'+(n===1?'<span class="single-bonus">'+t('singleBoost')+'</span>':'')+'<span>'+
  icon('archive-mark')+t('misses')+' '+num(result.misses)+'</span><span>'+icon('ink')+t('ink')+' +'+num(result.ink)+'</span></div>'+
  rewards+(open?btn('close',t('done'),{cls:'primary'}):btn('flip-all',t('flipAll'),{cls:'primary'})));
}
function stagePreview(mode,number){
 if(!canStart(s,mode,number))return;
 const stage=adventureStage(mode,number,raidDifficulty);
 modalType='stage';
 dialog(esc(tr(stage.theme.name))+' · '+(mode==='raid'?t('boss'):number),
  '<div class="encounter-squad">'+stage.hazards.map(u=>card(variant(u.id),{action:'',force:true,eager:true})).join('')+'</div><p>'+
  t(stage.guard?'boss':'enemy')+' · '+stage.hazards.map(u=>esc(tr(u.name))).join(' · ')+'</p>'+
  btn('adventure-fight',t('start'),{k:mode+':'+number,cls:'primary'}));
}
async function beginAdventure(mode,number){
 const packet=await moveGame('adventure',{mode,number,difficulty:mode==='raid'?raidDifficulty:0});
 if(packet)startBattle(packet,mode);
}
function startBattle(packet,origin='versus',isNext=false){
 if(!packet?.result){toast(t('cannot'));return}
 const running=true;
 close();clearTimeout(timer);timer=0;cursor=0;
 battle={...packet,origin,running,transition:false};
 page='battle';music(origin==='raid'?'raid':'battle');
 sound('battle-start');render();
 if(!isNext)window.scrollTo(0,0);
 scheduleBattle(1000);
}
function scheduleBattle(ms){
 clearTimeout(timer);timer=0;
 if(battle?.running)timer=setTimeout(advanceBattle,ms);
}
function attackFx(card,event){
 if(!card||card.baseId===18||event.instant)return 0;
 if(event.block>=event.damage)return 7;
 if(event.heal>0)return 6;
 return ({0:1,1:4,2:1,3:3,4:2,5:1,6:5,7:7,8:2,9:7,10:0,11:1})[card.motion??cardScene(card)];
}
function battlePage(){
 if(!battle)return '';
 const {result,stage,loot}=battle,e=result.events[cursor-1],prior=result.events[cursor-2],finished=cursor>=result.events.length;
 const active=e?.active??[0,0];
 const fighters=result.teams.map((row,i)=>{
  const u=row[active[i]],c=variant(u.id),hp=e?.hp[i]??u.hp,before=e?.hpBefore[i]??u.hp,hit=e&&i!==e.side;
  const popped=!e||Boolean(prior&&prior.active[i]!==active[i]);
  const actor=e?result.teams[e.side][active[e.side]]:null,power=variant(actor?.id);
  const fx=hit?'<img class="battle-fx" aria-hidden="true" src="arena/fx/attack-fx-'+attackFx(power,e)+'.webp" alt="">':'';
  const picture=card(c,{action:'',eager:true,detail:true,stats:u,liveHp:hp,punch:Boolean(e&&!hit&&c.baseId===18)});
  const trajectory=c.strikeTravel?(' style="--travel:'+c.strikeTravel+'%;--tilt:'+c.strikeTilt+'deg;--lift:'+c.strikeLift+'%"'):'';
  return '<div class="fighter '+(e?(hit?'hit':'strike'):'')+' '+(popped?'card-arrival ':'')+' f'+i+'" data-motion="'+(c.motion??cardScene(c))%6+'"'+trajectory+'>'+picture+fx+
   '<div class="health" role="meter" aria-label="'+t('hp')+'" aria-valuemin="0" aria-valuemax="'+u.hp+'" aria-valuenow="'+hp+'"><i style="--before:'+Math.max(0,before/u.hp*100)+'%;--hp:'+Math.max(0,hp/u.hp*100)+'%"></i></div>'+
   '<div class="squad portrait-squad">'+row.map((unit,j)=>'<img src="'+src(variant(unit.id))+'" alt="" class="'+(j<active[i]?'spent':j===active[i]?'active':'')+'">').join('')+'</div></div>';
 }).join('<div class="vs">'+icon('versus-mark','versus-mark')+'<span>VS</span></div>');
 const triggered=e?[...new Set(e.triggered)].filter(id=>label[id]):[];
 const record=e?esc(tr(variant(result.teams[e.side][e.active[e.side]].id).name))+' · '+t(e.instant?'ko':'hit')+' '+displayStat(e.damage)+(e.block?' · '+t('shield')+' '+num(e.block):'')+(e.heal?' · '+t('healed')+' '+num(e.heal):''):t('entering');
 const title=finished?result.winner===-1?'tie':stage?result.winner===0?'win':'loss':result.winner===0?'winnerA':'winnerB':'turn';
 const totals=finished&&!battle.next?'<div class="battle-totals"><b>'+t('battleStats')+'</b><span>'+t('turns')+' '+result.events.length+'</span><span>'+t('dealt')+' '+displayStat(result.events.reduce((n,e)=>n+(e.side===0?e.damage:0),0))+'</span><span>'+t('taken')+' '+displayStat(result.events.reduce((n,e)=>n+(e.side===1?e.damage:0),0))+'</span></div>':'';
 const subtitle=stage?esc(tr(stage.theme.name))+' · '+(stage.mode==='tower'?stage.number+'F':stage.number):t(battle.origin);
 const controls=finished&&battle.next?btn('tower-next',t('nextFloor')+' · '+battle.next+'F',{cls:'primary',art:4,disabled:battle.transition||busy}):
  finished?btn('nav',t('replay'),{k:battle.origin,cls:'primary'}):btn('play',t(battle.running?'pause':'play'))+(!battle.running?btn('step',t('next'),{cls:'primary'}):'');
 return '<header class="view-title battle-header"><h1>'+t(title)+(finished?'':' '+Math.max(cursor,1))+'</h1><p>'+subtitle+'</p></header><div class="battle-field '+(!cursor?'intro':'')+'">'+fighters+'</div>'+
  '<p class="battle-record" role="status">'+record+'</p>'+(triggered.length?'<p class="trait-signal">'+triggered.map(id=>esc(tr(label[id]))).join(' · ')+'</p>':'')+
  '<div class="battle-buttons">'+(finished&&loot?'<b>'+num(loot.gold)+' '+t('gold')+' · '+num(loot.gem)+' '+t('gem')+' · '+num(loot.ink)+' '+t('ink')+(loot.compass?' · '+num(loot.compass)+' '+esc(tr(items.compass.name)):'')+'</b>':'')+
  controls+(!finished||battle.next?btn('nav',t('replay'),{k:battle.origin}):'')+'</div>'+totals;
}
function redrawBattle(){app.querySelector('.page').innerHTML=battlePage()}
async function advanceBattle(){
 timer=0;
 const activeBattle=battle;
 if(!activeBattle||activeBattle.transition)return;
 const {result,next}=activeBattle;
 if(cursor>=result.events.length){
  if(!next)return;
  activeBattle.transition=true;
  const packet=await moveGame('adventure',{mode:'tower',number:next});
  if(battle!==activeBattle)return;
  activeBattle.transition=false;
  if(packet)startBattle(packet,'tower',true);
  else{activeBattle.running=false;redrawBattle()}
  return;
 }
 const e=result.events[cursor++];
 sound(e.instant?'ko':e.triggered.length?'skill':'hit');
 redrawBattle();
 if(cursor>=result.events.length){
  sound(result.winner===0?(activeBattle.loot?'reward':'victory'):'defeat');
  activeBattle.running=false;
  return;
 }
 scheduleBattle(900);
}
function toast(value){
 const old=document.querySelector('.toast');old?.remove();
 const el=document.createElement('p');el.className='toast';el.role='status';el.textContent=value;document.body.append(el);setTimeout(()=>el.remove(),1500);
}
function go(target){
 if(page==='match'&&target!=='match')stopMatch();
 if(!['home','draw'].includes(target)){autoSpin=false;clearTimeout(autoTimer)}
 clearTimeout(timer);timer=0;battle=null;packReveal=null;close();page=target;
 if(page==='story')chapterId=Math.min(chapters.length-1,Math.floor(s.story/chapterSize));query='';choice=null;
 if(page==='etch'&&!s.cards[craftCard])craftCard=Number(Object.keys(s.cards)[0]??0);
 filterRole='all';visibleCount=36;favoriteOnly=false;owned=page==='deck';music('hub');render();window.scrollTo(0,0);
 if(page==='profile')void refreshFriends();
 if(page==='market')void refreshMarket();
 if(page==='draw'&&!theatreImages.length){
  for(const art of ['rift','rewards']){
   const preload=new Image();
   preload.src=new URL('./design/'+art+'.webp',import.meta.url).href;
   theatreImages.push(preload);
  }
 }
}
async function playAction(action,k){
 const i=Number(k);
 switch(action){
 case 'nav':if(screens.includes(k)&&(k!=='admin'||session.admin)){go(k);if(k==='vault')sound('inventory')}return;
 case 'sail':{
  const pin=[...app.querySelectorAll('.harbor-pin')].find(p=>p.dataset.k===k),avatar=app.querySelector('.harbor-traveler');
  if(avatar&&pin){
   avatar.style.setProperty('--x',pin.style.getPropertyValue('--x'));
   avatar.style.setProperty('--y',pin.style.getPropertyValue('--y'));
   clearTimeout(autoTimer);
   setTimeout(()=>{if(page==='home')go(k)},440);
  }else go(k);
  return;
 }
 case 'settings':settings();return;
 case 'odds':oddsDialog();return;
 case 'auto-spin':autoSpin=!autoSpin;render();queueSpin();return;
 case 'pack-results':if(modalType==='roll-ready')showResults(false);return;
 case 'flip-all':if(modalType==='result-closed'){sound('flip');showResults(true,true)}return;
 case 'bag-tab':bagTab=k;break;
 case 'favorite-filter':favoriteOnly=!favoriteOnly;visibleCount=36;break;
 case 'harbor-buy':case 'raid-shop':case 'item-use':case 'exchange':
  if(await moveGame(action,{id:k}))sound('reward');
  break;
 case 'login-reward':if(await moveGame('login-reward'))sound('reward');break;
 case 'pass-reward':if(await moveGame('pass',{tier:i}))sound('reward');break;
 case 'skill-buy':{const [id,count]=k.split(':');await moveGame('skill-buy',{id,count:Number(count)});break}
 case 'skill-reset':await moveGame('skill-reset');break;
 case 'afk-start':case 'afk-stop':await moveGame(action);break;
 case 'afk-claim':{
  if(await moveGame(action))sound('reward');break;
 }
 case 'afk-dark':
  if(afkStatus(s).running){afkBlack=true;suspendMusicForReveal(true);render()}
  return;
 case 'afk-bright':afkBlack=false;suspendMusicForReveal(false);render();return;
 case 'reroll':{
  const result=await moveGame('imprint',{cardId:craftCard,count:i,stop:craftTarget});
  if(result){craftHistory=result.results;sound('reward')}
  break;
 }
 case 'craft-card':craftCard=i;craftHistory=[];go('etch');return;
 case 'raid-depth':raidDifficulty=i;break;
 case 'ticket-open':await spin(25,false,true);return;
 case 'protect-card':if(await moveGame('protect-card',{id:i})){render();inspect(i)}return;
 case 'equip-card':{
  const [id,slot]=k.split(':').map(Number),c=variant(id);
  if(c&&await moveGame('slot',{id,slot,role:c.role}))toast(t('saved'));
  return;
 }
 case 'upgrade-multi':{
  const count=Math.min(35-s.cards[i].level,Math.floor(s.gold/3),s.ink);
  if(await moveGame('upgrade',{id:i,count})){render();inspect(i);sound('reward')}
  return;
 }
 case 'guide':guide();return;
 case 'dismiss-guide':await moveGame('guide');close();break;
 case 'close':close();return;
 case 'lang':s.lang=k;save();render();settings();return;
 case 'mute':s.muted=!s.muted;lang();save();settings();return;
 case 'daily':if(await moveGame('daily'))sound('reward');break;
 case 'claim':if(await moveGame('claim',{id:k}))sound('reward');break;
 case 'pack':packId=i;visibleCount=36;break;
 case 'unlock':if(await moveGame('unlock',{id:i}))sound('reward');break;
 case 'roll':await spin(i);return;
 case 'inspect':inspect(i);return;
 case 'inspect-face':
  inspect(i,false,modal.querySelector('.detail-card-back')===null);
  modal.querySelector('[data-action="inspect-face"]')?.focus({preventScroll:true});
  return;
 case 'preview-motion':sound('hit');inspect(i,true);return;
 case 'upgrade':if(await moveGame('upgrade',{id:i})){render();inspect(i);sound('reward')}return;
 case 'fuse':{const result=await moveGame('fuse',{id:i});if(result){render();inspect(result.next);sound('reward')}return}
 case 'filter':filterRole=k;visibleCount=36;break;
 case 'owned':owned=!owned;visibleCount=36;break;
 case 'vault-mode':owned=k==='owned';visibleCount=36;if(owned)sound('inventory');break;
 case 'buy':if(await moveGame('purchase',{id:k}))sound('reward');break;
 case 'more-cards':visibleCount+=36;updateGrid();return;
 case 'preset':await moveGame('preset',{id:i});choice=null;break;
 case 'slot':choice=k;filterRole=k.split(':')[0];break;
 case 'remove':{const [role,slot]=k.split(':');await moveGame('slot',{id:null,role,slot:Number(slot)});break}
 case 'assign-card':{
  if(!choice){inspect(i);return}
  const [role,slot]=choice.split(':');
  if(await moveGame('slot',{id:i,role,slot:Number(slot)}))choice=null;
  break;
 }
 case 'auto':await moveGame('auto');break;
 case 'chapter':chapterId=i;break;
 case 'adventure-preview':{const [mode,number]=k.split(':');stagePreview(mode,Number(number));return}
 case 'adventure-fight':{const [mode,number]=k.split(':');await beginAdventure(mode,Number(number));return}
 case 'tower-next':void advanceBattle();return;
 case 'tower-start':{const run=await moveGame('tower');if(run)await beginAdventure('tower',run.next);return}
 case 'left':left=i;break;
 case 'right':right=i;break;
 case 'duel':
  if(left!==right)startBattle({result:E.duel(E.makeTeam(s,s.decks[left]),E.makeTeam(s,s.decks[right]))});
  return;
 case 'step':void advanceBattle();return;
 case 'play':
  if(!battle)return;
  battle.running=!battle.running;
  if(battle.running)scheduleBattle(400);
  else{clearTimeout(timer);timer=0}
  redrawBattle();return;
 case 'copy-code':{
  const input=document.querySelector('#share-code');input.select();
  navigator.clipboard?.writeText(input.value).then(()=>toast(t('copied'))).catch(()=>{});
  return;
 }
 case 'friend-remove':s.friends.splice(i,1);break;
 case 'friend-duel':{const guest=parseCode(s.friends[i]??'');if(guest)startBattle({result:E.duel(E.makeTeam(s),E.makeTeam(guest,guest.deck))},'profile');return}
 case 'login':
  try{await signIn()}catch(error){toast(t(error.message==='firebase-configuration'?'firebaseHint':'cloudRetry'))}
  return;
 case 'logout':await signOut().catch(()=>toast(t('cloudRetry')));return;
 case 'friends-refresh':await command('account',{},true);await refreshFriends();return;
 case 'rankings':{const ranked=await command('leaderboard');if(ranked){onlineData.leaders=ranked.leaders;render()}return}
 case 'market-refresh':void refreshMarket();return;
 case 'friend-add':case 'friend-accept':case 'friend-delete':
  if(await command('friendAction',{uid:k,kind:action==='friend-delete'?'remove':action.slice(7)})){
   toast(t('saved'));await refreshFriends();
  }
  return;
 case 'friend-play':{
  const reply=await command('friendBattle',{uid:k});
  if(reply)startBattle(reply,'profile');
  return;
 }
 case 'friend-trade':
  tradeTarget=onlineData.friends.find(x=>x.uid===k);go('market');return;
 case 'market-all':marketSelected=null;void refreshMarket();return;
 case 'market-more':void refreshMarket(true);return;
 case 'market-buy':case 'market-cancel':
  if(await command('marketFill',{id:k,cancel:action==='market-cancel',requestId:crypto.randomUUID()},true))await refreshMarket();
  return;
 case 'trade-accept':case 'trade-cancel':
  if(await command('tradeFill',{id:k,accept:action==='trade-accept',requestId:crypto.randomUUID()},true))await refreshMarket();
  return;
 case 'match-start':if(!matchWaiting){matchWaiting=true;render();void pollMatch()}return;
 case 'match-stop':stopMatch();break;
 default:return;
 }
 save();render();
}
document.addEventListener('pointerdown',event=>{
 if(event.button===0&&event.target.closest('button:not(:disabled)'))wakeAudio();
});
document.addEventListener('click',event=>{
 const button=event.target.closest('button');
 if(button?.disabled)return;
 if(modalType==='roll-ready'&&modal.contains(event.target)){showResults(false);return}
 if(modalType==='result-closed'&&modal.contains(event.target)){wakeAudio();sound('flip');showResults(true,true);return}
 const b=event.target.closest('[data-action]');
 if((!button&&!b)||b?.disabled)return;
 if(afkBlack&&b?.dataset.action==='afk-bright'){void playAction('afk-bright');return}
 wakeAudio();sound('click');
 if(b)void playAction(b.dataset.action,b.dataset.k);
});
let pressTimer=0,pressOrigin;
const cancelPress=()=>{clearTimeout(pressTimer);pressTimer=0;pressOrigin=null};
document.addEventListener('pointerdown',event=>{
 const card=event.target.closest('.card-link[data-action=inspect]');
 if(!card||event.button!==0)return;
 pressOrigin=[event.clientX,event.clientY];
 pressTimer=setTimeout(()=>{inspect(Number(card.dataset.k));cancelPress()},460);
});
document.addEventListener('pointermove',event=>{if(pressOrigin&&Math.hypot(event.clientX-pressOrigin[0],event.clientY-pressOrigin[1])>11)cancelPress()});
for(const event of ['pointerup','pointercancel','scroll'])document.addEventListener(event,cancelPress,true);
document.addEventListener('contextmenu',event=>{if(event.target.closest('.card-link'))event.preventDefault()});
document.addEventListener('input',event=>{
 if(Object.hasOwn(s.volume,event.target.dataset.volume)){s.volume[event.target.dataset.volume]=Number(event.target.value);lang();save();return}
 if(event.target.id==='bag-search'){
  bagQuery=event.target.value;const pos=event.target.selectionStart;render();
  const next=app.querySelector('#bag-search');next.focus();next.setSelectionRange(pos,pos);
  return;
 }
 if(event.target.id!=='search')return;
 query=event.target.value;visibleCount=36;updateGrid();
});
document.addEventListener('change',event=>{
 const {id,value}=event.target;
 const preview={button:'click',rewardSound:'reward'}[event.target.dataset.volume];
 if(preview){wakeAudio();sound(preview);return}
 if(id==='reveal-odds'){
  const odds=Number(value);
  s.revealOdds=Number.isFinite(odds)&&odds>=2?Math.min(100_000_000_000_000_000,Math.round(odds)):10000;
  event.target.value=s.revealOdds;save();return;
 }
 if(id==='card-sort'){sortBy=value;visibleCount=36;updateGrid()}
 if(id==='etch-card'){craftCard=Number(value);craftHistory=[];render()}
 if(id==='etch-target'){craftTarget=value;render()}
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)queueSpin()});
document.addEventListener('submit',async event=>{
 const form=event.target,f=new FormData(form);
 const val=key=>String(f.get(key)??''),n=key=>Number(f.get(key));
 event.preventDefault();
 switch(form.id){
 case 'players-search':{
  const people=await command('users',{q:val('q')});
  if(people){onlineData.players=people.players;render()}return;
 }
 case 'market-search':{
  const id=parseProduct(val('card'));
  if(id===null){toast(t('chooseCard'));return}
  marketSelected=id;await refreshMarket();return;
 }
 case 'market-post':
  if(await command('marketPost',{id:n('card'),qty:n('qty'),price:n('price'),requestId:crypto.randomUUID()},true))await refreshMarket();
  return;
 case 'trade-post':{
  const want=parseProduct(val('want'));
  if(want===null){toast(t('chooseCard'));return}
  if(await command('tradePost',{uid:val('uid'),give:n('give'),want,qty:n('qty'),wanted:n('wanted'),requestId:crypto.randomUUID()},true)){
   tradeTarget=null;await refreshMarket();
  }
  return;
 }
 case 'admin-controls':{
  const kind=val('kind'),reply=await command('admin',{uid:val('uid'),kind:kind==='unban'?'ban':kind,value:kind==='ban',amount:n('amount'),
   field:val('field'),id:n('id'),story:n('story'),tower:n('tower'),order:val('order')});
  if(reply)form.querySelector('output').textContent=t('saved')+' · '+t('gold')+' '+num(reply.state.gold)+' · '+t('gem')+' '+num(reply.state.gem)+
   ' · '+t('ink')+' '+num(reply.state.ink)+' · '+t('story')+' '+reply.state.story+' · '+t('tower')+' '+reply.state.towerBest+'F'+(reply.banned?' · '+t('error_suspended'):'');
  return;
 }
 case 'friend-code':{
  const guest=parseCode(val('code'));
  if(!guest){toast(t('badCode'));return}
  if(!s.friends.includes(guest.code)){s.friends.unshift(guest.code);s.friends.splice(50)}
  save();render();toast(t('saved'));return;
 }
 case 'profile':
  if(await moveGame('profile',{name:val('name'),motto:val('motto'),featured:n('featured'),share:!session.user||f.get('share')==='on'})){
   render();toast(t('saved'));if(session.user)void refreshFriends();
  }
  return;
 }
});
document.addEventListener('keydown',e=>{
 if(!modalType)return;
 if(e.key==='Escape'){
  if(modalType.startsWith('roll')||modalType==='result-closed')return;
  close();
 }else if(e.key==='Tab'){
  const focusable=[...modal.querySelectorAll('button:enabled,input:enabled,select:enabled')];
  const first=focusable[0],last=focusable.at(-1);
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}
 }
});
render();
let sessionGeneration=0;
void observeSession(async(user,ready)=>{
 const generation=++sessionGeneration;
 const previous=session.user;
 session.ready=ready;
 if(!user){
  if(previous&&offlineSnapshot){restore(offlineSnapshot);offlineSnapshot=null}
  session={user:null,admin:false,ready};
  if(page==='admin')go('home');else if(page!=='battle')render();
  return;
 }
 offlineSnapshot??=structuredClone(s);
 try{
  const account=await gameRequest(user,'account');
  if(generation!==sessionGeneration)return;
  session={user,ready,admin:account.admin};
  restore(account.state);
  if(page==='battle')go('home');else render();
  if(page==='profile')void refreshFriends();
  if(page==='market')void refreshMarket();
 }catch(error){toast(t(error.message==='suspended'?'error_suspended':'cloudRetry'))}
});
window.addEventListener('resize',()=>drawMarketChart(app.querySelector('#market-chart'),marketData.history,t('noSales')));
