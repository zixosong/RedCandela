import {items,traits,upgrades,season,harborState,points,stock,skill,passLevel,playerLevel,playerXp,batchLimit,imprint,rankName} from './harbor.js';
import {variant} from './card-variants.js';

export const words={
 afk:['AFK 정박지','AFK Dock'],afkHint:['정박하는 동안 최대 8시간까지 골드·보석·잉크·특성 재료가 쌓여요.','Build up gold, gems, ink and trait materials for up to 8 hours while docked.'],
 afkRateHint:['10분마다 골드 1,200 · 보석 20 · 잉크 40 · 새김 나침반 2','Every 10 minutes: 1,200 gold, 20 gems, 40 ink and 2 etching compasses'],afkAccrued:['수령할 수 있는 시간','Time ready to claim'],afkRunning:['정박 중','Docked'],afkPaused:['정박 중지','Docking stopped'],afkFull:['보관 한도에 도달했어요.','Storage limit reached.'],
 afkStart:['정박 시작','Start docking'],afkStop:['정박 중지','Stop docking'],afkDark:['검은 화면','Black screen'],afkReturn:['눌러서 정박지로 돌아가기','Tap to return to AFK dock'],
 xp:['경험치','XP'],drawOnceLabel:['뽑기','Draw'],drawShortcuts:['뽑기 횟수 바로 선택','Draw amount shortcuts'],singleBoost:['희귀 확률 ×10','Rare odds ×10'],singleBoostHint:['1회 뽑기는 기본 확률 1/200 이하 카드의 실제 등장 확률을 10배로 높여요.','A single draw increases the actual odds of cards with base odds of 1 in 200 or rarer tenfold.'],normalDrawOdds:['묶음','Batch'],singleDrawOdds:['1회','Single'],batchOpen:['묶음 개봉','Batch draw'],nextBatch:['다음 개봉 한도','Next draw limit'],
 harbor:['붉은 등대 항구','Red Beacon Harbor'],harborHint:['장소를 눌러 이동하고 시설을 열어 보세요.','Tap a location to travel and open its facility.'],
 backpack:['가방','Backpack'],enhance:['연구소','Research'],etch:['특성 공방','Etching Atelier'],pass:['항해 패스','Voyage Pass'],
 calendar:['7일 출석','Seven-day check-in'],portals:['항로 지도','Travel routes'],revealOdds:['희귀 연출 기준 확률','Cinematic odds threshold'],revealOddsHint:['기본 뽑기 확률이 이 값 이하인 카드 중 가장 희귀한 한 장을 연출합니다.','Show the cinematic for the rarest card at or below these base odds.'],tapResults:['화면을 눌러 결과 보기','Tap anywhere to view results'],flipAll:['화면을 눌러 모두 공개','Tap anywhere to reveal all'],cardBack:['카드 뒷면','Card back'],cardFront:['카드 앞면','Card front'],rollNow:['1회 뽑기','Draw one'],autospin:['자동 뽑기','Auto draw'],quickspin:['빠른 개봉','Quick reveal'],
 potions:['물약','Potions'],supplies:['개봉권·재료','Packs & materials'],raidStore:['레이드 교환소','Raid exchange'],
 currentBuffs:['활성 효과','Active effects'],odds:['확률표','Drop odds'],sort:['정렬','Sort'],sortRarity:['희귀한 순','Rarest first'],sortPower:['강한 순','Highest power'],
 sortOwned:['보유량 순','Most copies'],sortDefault:['기본 순','Catalog order'],favorite:['즐겨찾기','Favorites'],protect:['잠그기','Lock'],unprotect:['잠금 해제','Unlock'],
 equip:['덱에 장착','Equip in deck'],power:['전투력','Power'],levelBatch:['여러 단계 강화','Upgrade multiple levels'],packs25:['25회 즉시 개봉','Open 25 packs'],
 exchange:['교환','Exchange'],use:['사용','Use'],emptyBag:['이 분류에 아이템이 없어요.','There are no items in this category.'],
 imprint:['추가 특성','Imprint'],reroll:['특성 다시 뽑기','Reroll trait'],autorollTrait:['목표까지 최대 5회','Up to 5 rerolls'],stopAt:['정지 목표','Stop at'],
 unmarked:['새김 없음','No imprint'],chooseOwned:['보유 카드 선택','Select an owned card'],invest:['투자','Invest'],points:['연구 포인트','Research points'],
 resetResearch:['초기화 · 잉크 12','Reset · 12 ink'],streak:['연속 출석','Check-in streak'],emblems:['인장','Seals'],rewardReady:['보상 받기','Claim rewards'],
 seasonNote:['뽑기·스토리·탑 진행으로 항해 등급이 올라요.','Draw packs and advance in Story and Tower to earn voyage levels.'],
 battleStats:['전투 기록','Battle report'],turns:['턴','Turns'],dealt:['가한 피해','Damage dealt'],taken:['받은 피해','Damage taken'],
 easy:['탐색','Scout'],hard:['심층','Depths'],expert:['재앙','Calamity'],rank:['랭크 기록','Ranked record'],
 rareSignal:['희귀 카드 등장','Rare card found'],
};
const map=[
 ['vault','archive-mark',21,30],['etch','fortune-mark',15,63],['tower','tower-mark',51,21],['market','gold',77,32],
 ['raid','versus-mark',87,58],['draw','roll-mark',69,75],['story','mission-mark',42,67],['shop','ink',33,48],
];
export function makeHarborUI({s,t,tr,num,esc,btn,icon,heading,card}){
 const art=id=>'<img src="arena/design/harbor-item-'+items[id].art+'.webp" alt="" loading="lazy">';
 const desc=id=>esc(tr(items[id].desc));
 const chips=(list,selected,action)=>'<div class="pack-tabs">'+list.map(id=>btn(action,t(id),{k:id,pressed:selected===id})).join('')+'</div>';
 function home(rollControls,recent){
  return '<section class="harbor-world"><header><p>RED CANDELA</p><h1>'+t('harbor')+'</h1><p>'+t('harborHint')+'</p></header><div class="harbor-landmarks">'+
   map.map(([page,asset,x,y])=>'<button type="button" class="harbor-pin" style="--x:'+x+'%;--y:'+y+'%" data-action="sail" data-k="'+page+'">'+icon(asset)+t(page)+'</button>').join('')+
   '<i class="harbor-traveler" aria-hidden="true">'+icon('crest')+'</i></div><div class="harbor-dock">'+recent+'</div></section>'+rollControls+
   '<div class="harbor-shortcuts">'+['story','deck','backpack','enhance','afk','missions','calendar','pass','portals','match'].map(k=>btn('nav',t(k),{k})).join('')+'</div>';
 }
 function backpack(mode,query){
  const q=query.trim().toLowerCase();
  const available=Object.keys(items).filter(id=>stock(s,id)>0&&(mode==='all'||(mode==='potions')===Boolean(items[id].minutes))&&(!q||[...items[id].name,id].some(name=>name.toLowerCase().includes(q))));
  return heading('backpack')+chips(['all','potions','supplies'],mode,'bag-tab')+
   '<label class="bag-search"><span class="sr">'+t('search')+'</span><input id="bag-search" placeholder="'+esc(t('search'))+'" value="'+esc(query)+'"></label>'+
   '<div class="active-items"><b>'+t('currentBuffs')+'</b> '+Object.entries(harborState(s).buffs).filter(([,until])=>until>Date.now()).map(([id,until])=>'<span>'+art(id)+esc(tr(items[id].name))+' <span data-buff-time="'+until+'">'+Math.ceil((until-Date.now())/60000)+'m</span></span>').join('')+'</div>'+
   '<div class="bag-items">'+(available.length?available.map(id=>'<article class="bag-item">'+art(id)+'<div><small>×'+stock(s,id)+'</small><h2>'+esc(tr(items[id].name))+'</h2><p>'+desc(id)+'</p>'+
   (items[id].minutes?btn('item-use',t('use'),{k:id}):id==='tickets'?btn('ticket-open',t('packs25'),{art:14}):['ledger','hourglass'].includes(id)?btn('exchange',t('exchange'),{k:id}):id==='compass'?btn('nav',t('etch'),{k:'etch'}):btn('nav',t('raidStore'),{k:'raidStore'}))+
   '</div></article>').join(''):'<p>'+t('emptyBag')+'</p>')+'</div>';
 }
 function supplies(raid=false){
  const list=raid?['luck','compass','tickets']:Object.keys(items).filter(id=>items[id].price);
  return '<div class="bag-items">'+list.map(id=>'<article class="bag-item">'+art(id)+'<div><h2>'+esc(tr(items[id].name))+'</h2><p>'+desc(id)+'</p>'+
   btn(raid?'raid-shop':'harbor-buy',raid?'2 '+t('emblems'):num(items[id].price)+' '+t('gold'),{k:id,cls:'primary',disabled:raid?stock(s,'seal')<2:s.gold<items[id].price})+'</div></article>').join('')+'</div>';
 }
 function research(){
  const available=points(s);
  return heading('enhance')+'<div class="research-profile"><strong>'+t('level')+' '+num(playerLevel(s))+'</strong><span>'+t('xp')+' '+num(playerXp(s)%100)+' / 100</span><span>'+t('points')+' '+num(available)+'</span><span>'+t('maxBatch')+' '+num(batchLimit(s))+'</span></div><div class="research-rows">'+upgrades.map(upgrade=>{
   const current=skill(s,upgrade.id),max=Math.min(available,upgrade.max-current);
   return '<article><h2>'+esc(tr(upgrade.name))+' · '+current+' / '+upgrade.max+'</h2><p>'+esc(tr(upgrade.desc))+(upgrade.id==='batch'&&current<upgrade.max?' '+t('nextBatch')+' '+num(batchLimit(s,current+1)):'')+'</p>'+
    '<div class="row">'+btn('skill-buy','+1',{k:upgrade.id+':1',disabled:max<1})+btn('skill-buy','MAX +'+max,{k:upgrade.id+':'+max,disabled:max<1})+'</div></article>';
  }).join('')+'</div>'+btn('skill-reset',t('resetResearch'),{disabled:s.ink<12||!Object.keys(harborState(s).skills).length});
 }
 function craft(id,target,history){
  const selected=variant(id),owned=Object.entries(s.cards).map(([key])=>variant(Number(key))).filter(Boolean),mark=imprint(s,id);
  return heading('etch')+'<div class="etch-layout"><div class="etch-focus"><label>'+t('chooseOwned')+'<select id="etch-card">'+owned.map(c=>'<option value="'+c.id+'" '+(c.id===id?'selected':'')+'>'+esc(tr(c.name))+' '+(c.stars===6?t('redStar'):c.stars+' '+t('stars'))+'</option>').join('')+'</select></label>'+
   (selected?card(selected,{action:'',detail:false}):'')+'<p>'+t('imprint')+' · '+(mark?esc(tr(mark.name)):t('unmarked'))+'</p><p>'+art('compass')+' ×'+stock(s,'compass')+'</p>'+
   '<label>'+t('stopAt')+' <select id="etch-target">'+traits.map(trait=>'<option value="'+trait.id+'" '+(trait.id===target?'selected':'')+'>'+esc(tr(trait.name))+'</option>').join('')+'</select></label><div class="row">'+
   btn('reroll',t('reroll'),{k:1,disabled:!selected||!stock(s,'compass')})+btn('reroll',t('autorollTrait'),{k:5,disabled:!selected||!stock(s,'compass')})+'</div>'+
   (history.length?'<small>'+history.map(id=>esc(tr(traits.find(x=>x.id===id).name))).join(' → ')+'</small>':'')+
   '</div><div><h2>'+t('odds')+'</h2><ol class="trait-catalog">'+traits.map(trait=>'<li><b>'+esc(tr(trait.name))+'</b><span>'+trait.weight+'% · ATK +'+Math.round(trait.atk*1000)/10+'% · HP +'+Math.round(trait.hp*1000)/10+'%</span></li>').join('')+'</ol></div></div>';
 }
 function rewards(calendar=false,today=''){
  const h=harborState(s),level=passLevel(s),days=[['tickets',1],['luck',2],['compass',3],['speed',2],['vigor',2],['ledger',1],['tickets',4]];
  return calendar?heading('calendar')+'<p>'+t('streak')+' · '+h.dayStep+'/7</p><div class="voyage-track">'+days.map(([id,n],i)=>'<article class="'+(i<h.dayStep?'earned':'')+'">'+art(id)+'<b>'+num(i+1)+' · ×'+n+'</b><small>'+esc(tr(items[id].name))+'</small></article>').join('')+
  '</div>'+btn('login-reward',t(h.day===today?'received':'rewardReady'),{art:23,disabled:h.day===today}):
  heading('pass',t('seasonNote'))+'<p>'+t('level')+' · '+level+' / '+season.length+'</p><div class="voyage-track">'+season.map(([id,count],i)=>'<article>'+art(id)+'<b>'+num(i+1)+' · ×'+count+'</b><small>'+esc(tr(items[id].name))+'</small>'+btn('pass-reward',t(h.claimed.includes(i+1)?'received':level<=i?'lock':'claim'),{k:i+1,disabled:level<=i||h.claimed.includes(i+1),art:23})+'</article>').join('')+'</div>';
 }
 function portals(){
  return heading('portals',t('harborHint'))+'<div class="portal-list">'+map.map(([id,asset])=>btn('nav',icon(asset)+t(id),{k:id})).join('')+'</div>';
 }
 function rank(){
  return '<p class="rank-medallion">'+icon('achievement-mark')+'<b>'+t('rank')+' · '+esc(tr(rankName(s.rating??1000)))+'</b> '+num(s.rating??1000)+'</p>';
 }
 return {home,backpack,supplies,research,craft,rewards,portals,rank,chips};
}
