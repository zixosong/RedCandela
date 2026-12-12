const props=[
 [0,'흑요석 용암교','Obsidian Bridge','warm'],
 [1,'치유의 돌샘','Healing Spring','spring'],
 [2,'해구의 닻','Trench Anchor','anchor'],
 [3,'자수정 온실','Amethyst Conservatory','orchid'],
 [4,'태양 방패','Solar Shield','sun-shield'],
 [5,'은월 나침반','Lunar Compass','compass'],
 [0,'불씨 요새','Ember Bastion','bastion'],
 [4,'황혼의 모래시계','Twilight Hourglass','hourglass'],
 [0,'조수의 수정동굴','Tidal Crystal Cave','tide'],
];
export const starterSupplies=[1800,1836,1848];
const casts=[
 ['강철의 연금술사','Fullmetal Alchemist',[
  ['에드워드 엘릭','Edward Elric',1,'gale',2],['알폰스 엘릭','Alphonse Elric',2,'peace',7],['로이 머스탱','Roy Mustang',4,'breath',0],
 ]],
 ['카우보이 비밥','Cowboy Bebop',[
  ['스파이크 스피겔','Spike Spiegel',2,'flash',9],['페이 발렌타인','Faye Valentine',5,'gale',4],['제트 블랙','Jet Black',0,'stretch',6],
 ]],
 ['트라이건','Trigun',[
  ['밧슈 더 스탬피드','Vash the Stampede',4,'three',8],['니콜라스 D. 울프우드','Nicholas D. Wolfwood',2,'vow',4],['메릴 스트라이프','Meryl Stryfe',0,'flash',2],
 ]],
 ['던전밥','Delicious in Dungeon',[
  ['라이오스 투덴','Laios Touden',0,'three',1],['마르실 도나토','Marcille Donato',1,'breath',6],['센시','Senshi',1,'peace',7],
 ]],
 ['모브 사이코 100','Mob Psycho 100',[
  ['카게야마 시게오','Shigeo Kageyama',5,'ember',3],['레이겐 아라타카','Reigen Arataka',0,'stretch',4],['하나자와 테루키','Teruki Hanazawa',3,'flash',10],
 ]],
 ['유유백서','Yu Yu Hakusho',[
  ['우라메시 유스케','Yusuke Urameshi',4,'golden',8],['쿠라마','Kurama',1,'saw',3],['히에이','Hiei',3,'gale',5],
 ]],
 ['슈타인즈 게이트','Steins;Gate',[
  ['오카베 린타로','Rintaro Okabe',3,'stretch',10],['마키세 크리스','Kurisu Makise',5,'flash',6],['아마네 스즈하','Suzuha Amane',4,'three',4],
 ]],
 ['이누야샤','Inuyasha',[
  ['이누야샤','Inuyasha',1,'ember',2],['히구라시 카고메','Kagome Higurashi',2,'breath',3],['셋쇼마루','Sesshomaru',3,'gale',1],
 ]],
 ['신세기 에반게리온','Neon Genesis Evangelion',[
  ['이카리 신지','Shinji Ikari',2,'vow',9],['아스카 랑그레이','Asuka Langley Soryu',4,'golden',7],['아야나미 레이','Rei Ayanami',5,'peace',5],
 ]],
 ['코드 기아스','Code Geass',[
  ['를르슈 람페르지','Lelouch Lamperouge',3,'limit',5],['C.C.','C.C.',5,'vow',10],['쿠루루기 스자쿠','Suzaku Kururugi',2,'three',9],
 ]],
 ['소울 이터','Soul Eater',[
  ['마카 알반','Maka Albarn',1,'gale',1],['소울 에반스','Soul Evans',3,'saw',8],['데스 더 키드','Death the Kid',2,'flash',11],
 ]],
 ['페어리 테일','Fairy Tail',[
  ['나츠 드래그닐','Natsu Dragneel',4,'ember',0],['루시 하트필리아','Lucy Heartfilia',1,'breath',6],['엘자 스칼렛','Erza Scarlet',5,'three',5],
 ]],
];
const entry=(index,pack,role,name,n,atk,hp,trait,motion,series)=>({
 id:1800+index*6,pack,role,name,n,atk,hp,trait,motion,series,references:name,
 strikeTravel:6+index*.23,strikeTilt:(index%11-5)*1.8,strikeLift:4+(index*7%19)*.55,
 art:'images/'+(1800+index*6)+'.webp',
});
export const newCards=[
 ...props.map(([pack,ko,en,trait],i)=>entry(i,pack,'support',[ko,en],260+pack*290+i*139,2+pack,4+pack*2,trait,0,['항구 유물','Harbor Relics'])),
 ...casts.flatMap(([ko,en,cards])=>cards.map((c)=>({c,series:[ko,en]}))).map(({c:[ko,en,pack,trait,motion],series},i)=>
  entry(i+props.length,pack,'attack',[ko,en],4200+pack*12800+i*470,9+pack*4+i%5,18+pack*9+i%7,trait,motion,series)),
];
