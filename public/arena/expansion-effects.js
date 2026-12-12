// The same numbers drive each effect and its localized description.
const attackPatterns=[
 ['추격','Pursuit',(p)=>['적 HP가 절반 이하일 때 피해 '+p+'% 증가.',p+'% extra damage against enemies at or below half HP.']],
 ['박자 전환','Tempo shift',(p,n)=>[n+'회 공격할 때마다 피해 '+p+'% 증가.','Every '+n+' attacks, deals '+p+'% extra damage.']],
 ['선봉','Vanguard',(p)=>['첫 공격 피해 '+p+'% 증가.','First attack damage increases by '+p+'%.']],
 ['결의','Resolve',(p)=>['자신의 HP가 절반 이하일 때 피해 '+p+'% 증가.','Deals '+p+'% extra damage at or below half HP.']],
 ['보호막 파쇄','Shield fracture',(p)=>['첫 공격이 보호막을 제거하고 피해 '+p+'% 증가.','The first attack breaks shields and deals '+p+'% extra damage.']],
 ['전투 중 회복','Field recovery',(p)=>['상대를 쓰러뜨리면 최대 HP '+p+'% 회복.','Restore '+p+'% max HP on knockout.']],
 ['동력 흡수','Power siphon',(p,n)=>[n+'번째 공격마다 준 피해의 '+p+'%를 회복.','Every '+n+' attacks, heal for '+p+'% of damage dealt.']],
 ['추가 타격','Follow-through',(p,n)=>[n+'번째 공격마다 적 최대 HP '+p+'% 추가 피해.','Every '+n+' attacks, add '+p+'% of enemy max HP as damage.']],
 ['침착한 방어','Composure',(p,n)=>['첫 '+n+'회 피격 피해 '+p+'% 감소.','Reduce the first '+n+' incoming hits by '+p+'%.']],
 ['전열 방벽','Frontline ward',(p)=>['출전 시 최대 HP '+p+'% 보호막.','Enter with a shield for '+p+'% of max HP.']],
];
const supportPatterns=[
 ['호위','Escort',(p)=>['연결 카드가 출전할 때 최대 HP '+p+'% 보호막.','Linked ally enters with a '+p+'% max HP shield.']],
 ['응급 처치','First aid',(p,n)=>['연결 카드의 '+(n===1?'첫':n+'번째')+' 공격 후 최대 HP '+p+'% 회복.','Restore '+p+'% max HP after the linked ally attacks '+n+' times.']],
 ['전술 교본','Tactical drill',(p,n)=>['연결 카드의 '+(n===1?'첫':n+'번째')+' 공격 피해 '+p+'% 증가.','Boost the linked ally’s '+(n===1?'first':'second')+' attack by '+p+'%.']],
 ['방패 대기','Standby shield',(p,n)=>['연결 카드가 '+(n===1?'처음':'두 번째로')+' 피격되기 직전에 최대 HP '+p+'% 보호막.','Shield for '+p+'% max HP before the linked ally takes hit '+n+'.']],
 ['초동 방어','Opening defense',(p,n)=>['연결 카드의 첫 '+n+'회 피격 피해 '+p+'% 감소.','Reduce the linked ally’s first '+n+' incoming hits by '+p+'%.']],
 ['엄호 사격','Cover shot',(p,n)=>['연결 카드의 '+(n===1?'첫':n+'번째')+' 공격에 적 최대 HP '+p+'% 추가 피해.','On the linked ally’s '+(n===1?'first':'second')+' attack, add '+p+'% of enemy max HP as damage.']],
 ['후속 호위','Relief shield',(p)=>['연결 카드가 쓰러지면 다음 아군에게 최대 HP '+p+'% 보호막.','When the linked ally falls, shield the next ally for '+p+'% max HP.']],
 ['반격 보급','Counter rations',(p)=>['연결 카드의 HP가 처음 절반 이하가 되면 최대 HP '+p+'% 회복.','Heal '+p+'% max HP the first time the linked ally falls to half HP.']],
 ['막판 구호','Last-second aid',(p)=>['전투 중 한 번, 연결 카드가 치명상을 버티고 최대 HP '+p+'%로 생존.','Once per linked ally, survive a lethal hit at '+p+'% max HP.']],
 ['선제 지휘','Opening command',(p)=>['연결 카드 첫 공격 피해 '+p+'% 증가.','Boost the linked ally’s first attack by '+p+'%.']],
 ['박수 갈채','Victory cheer',(p)=>['연결 카드가 적을 쓰러뜨리면 최대 HP '+p+'% 회복.','When the linked ally defeats an enemy, heal '+p+'% max HP.']],
 ['돌파 허가','Breach signal',(p)=>['첫 공격 시 연결 카드가 적 보호막을 제거하고 피해 '+p+'% 증가.','The linked ally’s first attack breaks shields and deals '+p+'% more damage.']],
];

const attackPower=[18,20,20,22,12,10,14,4,11,13];
const supportPower=[13,12,20,13,12,4,15,9,3,16,10,10];
const attackRepeat={1:1,6:1,7:1,8:1};
const supportRepeat={1:1,2:1,3:1,4:1,5:1};
const attackHints=[[/방패|암벽|갑주의|수호자|문지기/,9],[/두 번|삼안|겹|톱날|도복/,1],[/섬광|벼락|발도|돌풍|음속/,2],[/맹세|후계자|계승자|각성/,3],[/파괴|붕괴|맞|갑옷|검귀|격파/,4],[/혈류|뿔|흡혈/,6],[/사수|궁수|투수|투척/,7],[/차분|냉정|침묵|경비/,8]];
const supportHints=[[/의원|의사|의무관|치유|약사|의학생|실술사/,1],[/책사|지휘|반장|교관|사부|교본/,2],[/막|방벽|파수꾼|공사|조선공/,0],[/정찰|척후|수렵|사격수|사수/,5],[/요리사|보급|배달|물자/,7],[/길잡이|조종사|조력자|후속|구조/,6],[/가면|은신|변신|회피/,4],[/소원|계약|사령|운명/,8],[/연주|음향|방송|가수/,9],[/비늘|감식|연구|실험|습득/,3],[/봉인|부적|제거|말소/,11]];

export function createEffect(card){
 const isSupport=card.role==='support',patterns=isSupport?supportPatterns:attackPatterns;
 const hints=isSupport?supportHints:attackHints;
 const kind=hints.find(([regex])=>regex.test(card.name[0]))?.[1]??(card.id*7+Math.floor(card.id/11))%patterns.length;
 const [ko,en,description]=patterns[kind];
 const power=(isSupport?supportPower:attackPower)[kind];
 const variance=Math.floor(card.id/7)%5;
 const percent=power+Math.floor((card.pack+variance)*(power<6?.33:1.2));
 const turn=(isSupport?supportRepeat:attackRepeat)[kind]?1+(card.id%2)+(kind===1&& !isSupport?1:0):1;
 const namedLabel=[card.name[0]+' · '+ko,card.name[1]+' · '+en,...description(percent,turn)];
 return {kind,p:percent/100,turn,namedLabel};
}
