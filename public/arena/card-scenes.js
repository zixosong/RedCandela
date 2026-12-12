// Use atmospheric art at the frame edges and in the enlarged inspection view.
// Matching on the displayed aliases and character references keeps the mapping
// stable if cards move between packs.
const themes=[
 [1,/뱀|독|약초|venom|serpent|poison|orochimaru|sawatari|obanai/],
 [2,/항해|조타|물결|물가|바다|항구|tide|ocean|harbor|sea|jinbe/],
 [3,/불꽃|화염|불주먹|불의|불씨|열혈|불사|타오르|flame|fire|ember|rengoku/],
 [4,/번개|섬광|벼락|질풍|과충전|전기|thunder|lightning|electric|flash|killua/],
 [5,/서리|눈보라|빙룡|얼음|frost|snow|ice|blizzard|rukia/],
 [6,/치유|의무|의사|의원|회복|꽃|나비|medic|healer|recover|petal|bloom|butterfly/],
 [7,/그림자|저주|달|봉인|주술|shadow|moon|curse|seal|ritual/],
 [8,/기계|인조|조선공|원격|강철|발명가|장인|android|cyborg|gear|machine|iron|inventor|engine/],
 [9,/별|은하|지평선|시간|초월|공간|star|cosmic|galactic|void|spatial/],
 [10,/바위|암벽|모래|성벽|갑주|돌벽|stone|sand|wall|rock|bulwark/],
 [0,/닌자|숲|나무|ninja|forest|woodland|나루토|naruto/],
];
const defaults={
 'One Piece':2,'Naruto':0,'Bleach':7,'Demon Slayer':0,'Jujutsu Kaisen':11,
 'Dragon Ball':10,'Hunter × Hunter':0,'My Hero Academia':11,'Attack on Titan':10,
 'One-Punch Man':11,'Black Clover':0,'Chainsaw Man':11,Frieren:6,
};

export function cardScene(card){
 const cues=[...card.name,...card.references].join(' ').toLowerCase();
 return themes.find(([,pattern])=>pattern.test(cues))?.[0]??defaults[card.series[1]]??7;
}
