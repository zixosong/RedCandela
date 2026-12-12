# Red Candela

스토리를 메인으로 한 카드 수집·자동전투 게임. 이 폴더 안의 파일을 GitHub 저장소 루트에 올리면 된다. `public/`에 게임 화면과 이미지·음원이 있고, `functions/`에 Firebase 서버가 있다.

## Firebase에 배포

1. Firebase 콘솔에서 프로젝트와 기본 Firestore 데이터베이스를 만든다. Cloud Functions 배포에는 **Blaze 요금제**가 필요하다. 기존 프로젝트를 쓸 경우 기존 Hosting과 Firestore 설정이 필요한 다른 앱과 공유되는지 확인한다.
2. **Authentication → Sign-in method → Google**을 활성화한다. 프로젝트의 지원 이메일을 지정한다. 기본 `PROJECT-ID.web.app` 주소를 권장하며, 커스텀 도메인을 쓰면 Authentication의 Authorized domains에 추가한다. 웹 SDK 설정은 Firebase Hosting의 `/__/firebase/init.json`에서 읽는다.
3. Node.js 22 환경에서 저장소 루트에 들어가 아래 명령을 실행한다. `PROJECT-ID`는 Firebase 콘솔에 표시되는 실제 프로젝트 ID로 바꾼다.

   ```bash
   npm install -g firebase-tools
   firebase login
   firebase deploy --project PROJECT-ID --only firestore,functions,hosting
   ```

   프로젝트의 `firebase.json`이 이미 포함돼 있어 Firestore 규칙, 인덱스, Hosting, 서버 경로를 지정한다. 공유 게임 코드는 배포할 때 `scripts/sync-game.mjs`가 서버 쪽으로 복사한다. Firestore 거래 인덱스의 상태가 아직 빌드 중이면 활성 상태가 된 뒤 거래 화면에서 다시 검색한다.

4. 배포 주소를 열고 프로필에서 **Google로 로그인**한다. `zixoson@gmail.com`으로 로그인하면 서버가 이메일 확인 여부와 Google 로그인 방식을 검증한 뒤 관리자 메뉴를 표시한다. Firebase에 이미 있는 Google 계정을 사용한다. 관리 이메일을 바꾸거나 UID까지 고정하려면 `functions/.env.example`을 `functions/.env`로 복사하고 수정한 뒤 Functions를 다시 배포한다.

GitHub 커밋으로 Hosting을 자동 배포하고 싶다면 최초 전체 배포 후, 저장소 루트에서 `firebase init hosting:github --project PROJECT-ID`로 연결한다. 이 워크플로는 웹 파일에 대한 것이다. `functions/`, `public/arena/game-actions.js` 및 전투·카드 로직 또는 Firestore 설정을 변경한 커밋은 위의 전체 배포 명령으로 함께 반영한다.

- [Firebase Hosting 설정](https://firebase.google.com/docs/hosting/full-config)
- [Cloud Functions와 Hosting 연결](https://firebase.google.com/docs/hosting/functions)
- [웹 Google 로그인](https://firebase.google.com/docs/auth/web/google-signin)
- [Firebase Hosting GitHub 연동](https://firebase.google.com/docs/hosting/github-integration)
- [Firebase 요금제](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans)

## 테스트

```bash
node checks/game.mjs
node checks/harbor.mjs
npm ci --prefix functions
node scripts/sync-game.mjs
firebase emulators:exec --project demo-red-candela --only auth,firestore,functions,hosting "node checks/firebase-smoke.mjs"
```

Functions 에뮬레이터에서 Unix 소켓을 사용할 수 없는 환경은 위 마지막 줄 대신 아래 명령으로 동일한 함수 핸들러를 직접 검증할 수 있다.

```bash
RC11_DIRECT_HANDLER=1 firebase emulators:exec --project demo-red-candela --only auth,firestore,hosting "node checks/firebase-smoke.mjs"
```

통합 테스트는 로컬 Firebase 에뮬레이터에 테스트 계정을 생성해 프로필 검색, 친구, 매칭, 거래, 권한을 검증한다. 앱의 공개 주소나 실제 Google 계정을 수정하지 않는다.

## 게임 동작

- 카드팩 6종에 캐릭터와 장비·지형 카드가 분류된다. 황금 태양과 은빛 달은 고유한 공격·지원 카드 풀을 갖고, 진행도 10과 21에 각각 해금할 수 있다. 기존 저장의 카드와 팩 해금 상태는 유지된다. 각 팩의 고유 뒷면은 개봉과 카드 상세 미리보기에서 확인할 수 있다.

- 항구 지도에서 시설로 이동한다. 가방에서 물약·개봉권을 사용하고, 새김 공방에서 카드 추가 특성을 뽑는다. 노리는 특성이 나오면 자동 새김이 멈춘다.
- 즉시 개봉권 한 장으로 첫 불꽃 팩을 25회 뽑는다. 묵직한 압축 효과 뒤, 설정한 기본 확률 이하의 카드가 있으면 8초 터널 영상이 재생되고 가장 희귀한 카드 한 장의 뒷면이 나타난다. 터널과 카드 등장 동안 배경음악을 멈춘다. 두 번째 효과음의 1.88초 박자에서 카드가 자동으로 뒤집히고, 음원이 끝난 뒤 1초 후 화면을 누르면 결과로 넘어가며 배경음악이 이어진다. 결과 화면은 뒷면으로 시작하며 한 번 누르면 희귀한 순서로 모든 카드 앞면과 확률이 보인다. 같은 카드는 수량으로 합쳐 표시한다.
- 7일 출석, 항해 패스, 능력 연구가 진행도에 맞춰 보상을 제공한다. 레이드는 세 가지 난이도가 있고, 승리 후 받은 인장을 전용 상점에서 교환할 수 있다.

- 스토리 8장·64전, 하루 레이드 4종, 탑 100층. 전투는 자동 재생되고 특성·보호막·회복에 반응해 턴 사이 간격을 늘린다. 탑은 승리한 뒤 다음 층 버튼을 눌러 진행하고, 메뉴로 나갔다 들어오면 진행 중인 도전을 이어간다.
- 같은 카드의 별이 하나 오를 때마다 기본 뽑기 확률은 10분의 1, 같은 강화 레벨의 DMG와 HP는 4배가 된다. 5성 다음은 붉은 별 한 개로 표시한다. 공격 카드의 기본 수치는 희귀도와 같은 비율로 조정되며 첫 1/2 카드의 기본 스탯은 DMG 7, HP 14다. 합성은 12·14·16·18·20장으로 다음 별을 만들고, 장착 중인 복사본과 대표 카드는 보호한다.
- 온라인 진행은 Firebase 계정 기준이다. 기존 ChatGPT Sites의 저장과 게스트 저장을 온라인 거래 재화로 가져오는 기능은 제공하지 않는다. Firebase 프로젝트에서 첫 로그인 시 새 온라인 세이브를 만든다.
- 친구 대전은 상대가 저장한 덱과 자동전투하며 보상은 없다. 랜덤 대전은 동시에 검색 중인 실제 계정만 연결하고, 같은 상대와 한 번 연속 재대전한 뒤에는 일시적으로 제외한다.
- 시장은 게임 골드만 사용한다. 등록 카드와 교환에 제시한 카드는 처리 때까지 보관되고, 결제·이전·반환을 Firestore 트랜잭션으로 처리한다. 완료된 거래가 해당 카드의 단가 차트에 표시된다.

희귀 개봉 영상은 `public/arena/design/rare-reveal-tunnel.mp4`에 포함돼 있다.

- 플레이어 경험치 100마다 레벨이 오르고 포인트 하나를 얻는다. 기본 동시 개봉 한도는 5회이며, 기존 8단계까지는 5회씩 늘어나고 이후 단계는 50, 75, 100, 150, 200, 300, 400, 500, 650, 800, 1,000회로 늘어난다. 큰 버튼으로 1회와 현재 최대 횟수를 뽑는다. 오른쪽에는 한도 안의 1·5·10·20·100·200·500·1,000회 버튼이 보인다. 1회 뽑기는 기본 확률이 1/200 이하인 카드에 10배를 적용하며, 다른 카드의 확률을 내려 전체 당첨 확률을 유지한다. 확률표에서는 묶음과 1회 뽑기의 실제 확률을 함께 보여준다. 25회 즉시 개봉권은 별도다.
- AFK 정박은 최대 8시간 보관된다. 정박 중 검은 화면을 켜면 로비 렌더링과 배경음악이 멈춘다. 서버는 수령 시 실제 경과 시간과 보상을 계산한다.
