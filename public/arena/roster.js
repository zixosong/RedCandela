import {newCards} from './new-cards.js';
import {createEffect} from './expansion-effects.js';
import {additions,expansionEffects} from './expansion.js';

const card=(id,pack,role,ko,en,n,atk,hp,trait)=>({id,pack,role,name:[ko,en],n,atk,hp,trait,art:'images/'+id+'.webp'});
export const roster=[
 card(0,0,'attack','고무 선장','Rubber Captain',200,110,408,'stretch'),
 card(1,0,'attack','호흡 검사','Breath Swordsman',260,117,415,'breath'),
 card(2,0,'attack','번개 소년','Lightning Prodigy',410,126,390,'flash'),
 card(3,0,'support','벚꽃 의무관','Petal Medic',360,73,283,'petal'),
 card(4,0,'support','육성의 수도승','Six-Dot Monk',570,80,297,'solar'),
 card(5,0,'support','서리 사신','Frost Reaper',945,89,314,'white'),
 card(6,1,'attack','삼도류 항해자','Three-Blade Voyager',1800,133,439,'three'),
 card(7,1,'attack','대나무 수호자','Bamboo Guardian',2600,128,498,'ember'),
 card(8,1,'attack','녹색 낚싯대','Green Angler',3600,156,429,'vow'),
 card(9,1,'support','청록 발명가','Teal Inventor',2100,92,329,'capsule'),
 card(10,1,'support','정시의 주술사','Overtime Exorcist',4700,102,321,'ratio'),
 card(11,1,'support','보랏빛 제자','Violet Apprentice',7300,112,342,'ward'),
 card(12,2,'attack','바람의 선봉','Gale Vanguard',12000,177,466,'gale'),
 card(13,2,'attack','톱니 심장','Sawtooth Heart',36000,181,489,'saw'),
 card(14,2,'attack','평화의 거인','Titan of Peace',120000,194,563,'peace'),
 card(15,2,'support','저격왕','Sling King',15500,112,385,'seed'),
 card(16,2,'support','나비 약사','Butterfly Apothecary',47300,123,358,'nectar'),
 card(17,2,'support','소원의 메아리','Wish Echo',89000,130,389,'wish'),
 card(18,3,'attack','대머리 영웅','Bald Hero',1000000000000,285,830,'bald'),
 card(19,3,'attack','안대의 주술사','Blindfold Sorcerer',700000000,226,672,'limit'),
 card(20,3,'attack','황금 격투가','Golden Brawler',3000000,232,614,'golden'),
 card(21,3,'support','고대 엘프 마법사','Ancient Elf Mage',420000,142,454,'ancient'),
 card(22,3,'support','공간의 외과의','Spatial Surgeon',1600000,149,462,'room'),
 card(23,3,'support','천둥의 발걸음','Thunderstep',6800000,158,470,'shunpo'),
 ...additions,
];
const legacyReferences=[
 ['원피스','One Piece','몽키 D. 루피','Monkey D. Luffy'],
 ['귀멸의 칼날','Demon Slayer','카마도 탄지로','Tanjiro Kamado'],
 ['헌터×헌터','Hunter × Hunter','키르아 조르딕','Killua Zoldyck'],
 ['나루토','Naruto','하루노 사쿠라','Sakura Haruno'],
 ['드래곤볼','Dragon Ball','크리링','Krillin'],
 ['블리치','Bleach','쿠치키 루키아','Rukia Kuchiki'],
 ['원피스','One Piece','롤로노아 조로','Roronoa Zoro'],
 ['귀멸의 칼날','Demon Slayer','카마도 네즈코','Nezuko Kamado'],
 ['헌터×헌터','Hunter × Hunter','곤 프릭스','Gon Freecss'],
 ['드래곤볼','Dragon Ball','부르마','Bulma'],
 ['주술회전','Jujutsu Kaisen','나나미 켄토','Kento Nanami'],
 ['장송의 프리렌','Frieren','페른','Fern'],
 ['진격의 거인','Attack on Titan','리바이 아커만','Levi Ackerman'],
 ['체인소 맨','Chainsaw Man','덴지','Denji'],
 ['나의 히어로 아카데미아','My Hero Academia','올마이트','All Might'],
 ['원피스','One Piece','우솝','Usopp'],
 ['귀멸의 칼날','Demon Slayer','코쵸 시노부','Shinobu Kocho'],
 ['헌터×헌터','Hunter × Hunter','아르카 조르딕','Alluka Zoldyck'],
 ['원펀맨','One-Punch Man','사이타마','Saitama'],
 ['주술회전','Jujutsu Kaisen','고죠 사토루','Satoru Gojo'],
 ['드래곤볼','Dragon Ball','손오공','Goku'],
 ['장송의 프리렌','Frieren','프리렌','Frieren'],
 ['원피스','One Piece','트라팔가 로','Trafalgar Law'],
 ['블리치','Bleach','시호인 요루이치','Yoruichi Shihouin'],
];
for(const [id,[ko,en,korean,english]] of legacyReferences.entries()){
 roster[id].series=[ko,en];
 roster[id].references=[korean,english];
}
const themedLineups=[
 {pack:4,cards:[
  144,145,148,149,150,151,190,200,241,242,244,
  143,146,147,153,154,160,189,192,193,194,202,212,
  140,141,142,152,156,157,188,191,196,201,204,205,
  139,155,158,159,161,185,186,233,
 ]},
 {pack:5,cards:[
  51,52,53,54,55,71,74,79,261,
  56,57,58,61,62,68,72,73,83,89,91,92,
  59,60,64,65,66,67,75,77,78,81,82,100,
  69,70,76,87,88,90,96,114,
 ]},
];
for(const {pack,cards} of themedLineups){
 for(const id of cards)roster[id].pack=pack;
}
export const packs=[
 {id:0,name:['첫 불꽃','First Flame'],art:'standard',currency:'gold',price:1,milestone:0,unlock:0,accent:'#ff9568'},
 {id:1,name:['초록 숲','Green Grove'],art:'attack',currency:'gold',price:2,milestone:6,unlock:4,accent:'#79e1ad'},
 {id:2,name:['푸른 파도','Blue Tide'],art:'tide',currency:'gold',price:3,milestone:14,unlock:8,accent:'#81bbff'},
 {id:3,name:['보랏빛 꿈','Purple Dream'],art:'astral',currency:'gem',price:1,milestone:28,unlock:16,accent:'#d4a6f8'},
 {id:4,name:['황금 태양','Golden Sun'],art:'iron',currency:'gold',price:2,milestone:10,unlock:6,accent:'#e2a373'},
 {id:5,name:['은빛 달','Silver Moon'],art:'moonlit',currency:'gold',price:4,milestone:21,unlock:12,accent:'#bbc6ff'},
];
const roleEffects={...expansionEffects};
for(const c of roster){
 if(c.role==='support'){
  c.role='attack';
  c.trait='converted-'+c.id;
  roleEffects[c.trait]=createEffect(c);
 }
}
for(const c of newCards)if(c.role==='support')roleEffects[c.trait]=createEffect(c);
roster.push(...newCards);
export const works=[...new Map(roster.map(card=>[card.series[1],card.series])).values()];
export const combatEffects=roleEffects;
export const label={
 ...Object.fromEntries(Object.entries(roleEffects).map(([id,trait])=>[id,trait.namedLabel])),
 stretch:['탄성 반동','Elastic recoil','첫 번째 피격 피해 25% 감소.','Reduces the first hit taken by 25%.'],
 breath:['고른 호흡','Measured breath','두 번째 공격마다 피해 35% 증가.','Every second attack deals 35% more damage.'],
 flash:['선제 섬광','Opening flash','첫 공격 피해 45% 증가.','The first attack deals 45% more damage.'],
 petal:['벚꽃 회복','Petal recovery','연결 카드의 두 번째 공격 후 최대 HP 14% 회복.','After their second attack, linked card heals 14% max HP.'],
 solar:['태양권','Solar guard','연결 카드가 출전할 때 최대 HP 18% 보호막.','Linked card enters with a shield for 18% max HP.'],
 white:['흰 달','White moon','연결 카드의 세 번째 공격에 적 최대 HP 6% 추가 피해.','Linked card’s third attack adds 6% of enemy max HP.'],
 three:['삼연격','Threefold cut','세 번째 공격마다 피해 65% 증가.','Every third attack deals 65% more damage.'],
 ember:['깨어난 불씨','Awakened ember','HP가 50% 미만일 때 공격 피해 26% 증가.','Deals 26% more damage below 50% HP.'],
 vow:['모험의 맹세','Adventurer’s vow','상대 처치 시 최대 HP 16% 회복.','Restores 16% max HP on knockout.'],
 capsule:['휴대 방벽','Capsule barrier','두 번째 피격 직전에 최대 HP 17% 보호막.','Grants a 17% max HP shield before the second hit.'],
 ratio:['약점 비율','Weak-point ratio','연결 카드의 두 번째 공격 피해 32% 증가.','Boosts the linked card’s second attack by 32%.'],
 ward:['장막 치유','Veil healing','출전 시 보호막 10%, 세 번째 공격 후 HP 12% 회복.','10% shield on entry, then 12% heal after the third attack.'],
 gale:['바람 절개','Gale incision','첫 공격이 보호막을 깨고 피해 20% 증가.','First attack breaks shields and deals 20% more damage.'],
 saw:['톱니의 식사','Sawtooth feast','짝수 공격은 피해의 16%만큼 회복.','Even attacks heal for 16% of damage dealt.'],
 peace:['한발 더','Stand tall','HP가 처음 35% 이하가 되면 최대 HP 17% 보호막.','Gains a 17% max HP shield the first time HP falls below 35%.'],
 seed:['튀어 오르는 씨앗','Spring seed','첫 공격이 적 최대 HP 7% 추가 피해.','Adds 7% enemy max HP to the linked card’s first attack.'],
 nectar:['저무는 독','Twilight nectar','세 번째 공격 피해 44% 증가.','Boosts the linked card’s third attack by 44%.'],
 wish:['끝나지 않은 소원','Lingering wish','전투당 1회, 연결 카드가 치명타를 버티고 HP 1로 생존.','Once per duel, a linked card survives a lethal hit at 1 HP.'],
 bald:['한 방의 법칙','One-hit law','즉사 20%. 실패할 때마다 +10%p, 최대 70%. 성공 시 초기화. 피해 30% 감소, 체력 절반 이하 피해 1.5배.','20% knockout chance. +10 points per miss, capped at 70%, resets on proc. 30% mitigation and 1.5× damage at half HP.'],
 limit:['무한의 거리','Infinite distance','첫 두 번 받는 피해 24% 감소.','Reduces the first two hits taken by 24%.'],
 golden:['전투의 열기','Battle heat','공격할 때마다 피해 9% 증가, 최대 36%.','Attacks gain 9% damage per action, capped at 36%.'],
 ancient:['천 년의 가호','Millennial ward','출전 시 보호막 24%, 두 번째 공격 후 HP 15% 회복.','24% shield on entry and 15% heal after the second attack.'],
 room:['수술실의 전술','Operating field','연결 카드가 쓰러지면 다음 카드에 최대 HP 20% 보호막.','On linked knockout, the next ally receives a 20% max HP shield.'],
 shunpo:['질풍의 보폭','Flash step','연결 카드의 첫 타격 +20%, 첫 피격 −26%.','Linked first attack +20%, linked first hit taken −26%.'],
};
export const towers=[['등대 첨탑','Beacon Spire'],['쇄도하는 종','Storm Belfry'],['황혼 원형전','Dusk Ring'],['유성의 관문','Meteor Gate']];

