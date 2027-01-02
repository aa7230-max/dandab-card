# ☁️ 구름 자동 동기화 (`clover-sync.js`)

단답카드의 **가벼운 학습 기록**을 구름 서버(D1)에 손으로 JSON 백업하지 않아도 자동으로 저장하고,
앱을 새로 깔거나 다른 기기에서 연결하면 자동으로 되살려 주는 기능이에요.
기존 수동 백업(`백업 내보내기/가져오기`, Android `💾 기록` → `dandab-backup.json`)과
기존 `구름 서버 (무료 AI · 기기 간 저장)` 연결은 그대로 남아 있어요.

## 쓰는 법 (사용자 1회 입력)

1. 단답카드 홈 → **⚙ 설정** → **AI · 동기화** → **🃏 구름 자동 동기화** 칸
2. 구름 앱 → **설정** → **글래스** → **[주소·열쇠 보기]** 에서 복사한 열쇠(**`gk_…`** 또는 서버에 설정된 글래스 열쇠)를 넣고 **[연결]**
   - 구름 서버 비밀번호(`APP_TOKEN`)는 **안 돼요** — 넣으면 서버가 401을 줘요.
   - 앱은 접두사(`gk_`)로 미리 막지 않아요. 서버(`server/src/bridge.js` `bridgeKey`)는 `GLASSES_API_KEY`/`OPENAI_BRIDGE_KEY`가 설정돼 있으면 **그 값을 그대로** 글래스 열쇠로 쓰고, 없을 때만 `APP_TOKEN`에서 파생한 `gk_…` 값을 써요. 그래서 `f…`처럼 `gk_`로 시작하지 않는 글래스 열쇠도 그대로 보내 서버가 판정해요.
   - 연결이 실패(401·주소 오류 등)해도 입력칸에 넣은 열쇠는 지워지지 않아요(고쳐서 다시 **[연결]**). 칸을 비우는 건 **[해제]** 때만이에요.
   - 서버 주소는 기본값 `https://si-character-server.seacat.workers.dev` (바꿀 수 있어요)
3. 끝. 그 뒤로는
   - 기록이 바뀌면 **3초 뒤 자동 저장**(PUT)
   - 앱을 열 때·다시 돌아올 때 자동 확인(GET) → 새 기기·재설치 직후(이 기기에 기록이 없을 때)는 **서버 기록을 자동 복원**
   - `[지금 동기화]` = 바로 한 번 더, `[해제]` = 이 기기의 열쇠만 지움(기록은 그대로)

상태 표시: `동기화됨 · 방금 전` / `저장 대기 중…` / `동기화 중…` / `오프라인 · 대기 중` / `열쇠 필요` / `열쇠가 맞지 않아요` / `2MB 초과 · 동기화 안 함` / `동기화 실패 · 다시 시도`

## 서버 계약 (clover PR #491 — `server/src/dandab-sync.js`)

| | |
|---|---|
| Base URL | `https://si-character-server.seacat.workers.dev` |
| 인증 | `Authorization: Bearer <글래스 열쇠>` (`bridgeKey(env)` 값 그대로 — `gk_…` 파생 열쇠 또는 설정된 `GLASSES_API_KEY` · `APP_TOKEN`은 401) |
| GET `/v1/dandab/sync` | 저장 전 `200 { ok:true, updatedAt:0, version:0, data:null }` · 저장 후 `200 { ok:true, updatedAt:<ms>, version:<n>, data:{…} }` |
| PUT `/v1/dandab/sync` | `Content-Type: application/json` · 본문 `{ data, clientUpdatedAt?, deviceId? }` → `200 { ok:true, updatedAt, version }` |
| 한도 | 요청 본문 전체 **2 MiB(2,097,152B)** 초과 → `413 { ok:false, error:"payload_too_large", maxBytes }`, 분당 120회 초과 → `429 { ok:false, error:"rate_limited", retryAfter }` |
| CORS | `https://aa7230-max.github.io`, `https://localhost`, `http://localhost(:port)`, `capacitor://localhost`, `https://tauri.localhost` 등 허용 (APK WebView도 `https://aa7230-max.github.io` 출처) |

### 올리는 `data` 모양

```json
{
  "app": "dandab",
  "schema": "clover-sync-1",
  "savedAt": "2026-12-26T02:30:00.000Z",
  "keys": { "<localStorage 키>": "<그 키의 원래 문자열 값>", "…": "…" },
  "omitted": ["ek-gex:…"]   // 2MiB 한도 때문에 뺀 키가 있을 때만
}
```

- `keys` 는 **허용 목록**(아래)의 localStorage 항목을 원문 그대로 담아요. 복원도 같은 키에 그대로 써요.
- `dandab2`(메인 상태 S)만 JSON을 풀어 **사진 값(`data:image/...`)과 기기 전용 prefs를 지운 뒤** 다시 문자열로 담아요.
  - 지우는 prefs: `lastAff`·`lastPh`(화면 열 때마다 무작위로 바뀌는 오늘의 한마디 — 매번 헛 PUT을 만들고 기기마다 달라요), `look`(밝기·테마·색·글자 크기), `mute`·`vol_*`·`snd_*`(소리), `pad`·`padTab`(입력), `autosay`, `groupYr`, `folder`(마지막 위치).
  - 남기는 것: `status`·`user`·`edits`·`marks`·`folders`(사진 뺀)`·`session`·`unsent`·`prefs.examBest`(시험 최고점수)·`prefs.subject/mode/scope/shuffle/sel`.
- `savedAt` 은 매번 달라지지만 변경 비교는 `keys`+`omitted` 로 만든 해시(`contentHash`)로 해요.

## 저장소 키 전수 조사 (무엇을 올리고 무엇을 빼나)

### 올리는 키 (허용 목록 = `clover-sync.js` 의 `EXACT` / `PREFIX`)

| tier | 키 | 저장하는 곳 | 내용 |
|---|---|---|---|
| 0 | `dandab2` | `index.html` | 메인 공부 기록 `S`: `status`(카드별 앎/모름) · `user`(내가 만든 과목) · `edits`(고친 답) · `marks.wrong/later`(오답·다시 보기) · `folders`(폴더, **표지 사진 `photo` 값은 빼고**) · `prefs`(주제·모드·시험 최고점수 `examBest` 등) · `session`/`sessionAt`(이어 풀기) · `unsent` |
| 0 | `dandab-worksheet-v1` | `worksheets.js` | 오늘의 학습지 풀이(입력·채점) |
| 0 | `dandab-gichul-v1` | `gichul/index.html` | 실기 기출 풀이 |
| 0 | `dandab-teach-v1` | `index.html` · `teach-elec.js` | 따라 배우기 수업 기록(`lessons`·`wrong`·`reviews`·`log`) |
| 0 | `ek-prog-v1` | `restore/index.html` | 실기 복원 문제 체크(k/d)·오답·암기카드·기록·모의 (`st`·`wrong`·`later`·`rec`·`mocks`·`tm`·`at`) |
| 0 | `ssib-bm` · `ssib-why` | `pilgi/index.html` | 필기 기출 북마크 · 이유 |
| 0 | `ssib-wrong` | `pilgi/index.html` | 문제별 틀린 횟수 |
| 0 | `ssib-srs` | `pilgi/index.html` | 암기카드 간격 반복(`lv`·`due`) |
| 0 | `study-done` | `study/index.html` | 실기 학습 노트 "외웠어요" 체크 |
| 0 | `gasGameDone` · `gasGameV2` | `game.html` | 현장 게임 푼 문제 · 진도/오답 |
| 1 | `ssib-sess` | `pilgi/index.html` | 필기 기출 풀이 회차(답안·점수·시간) — 보조 기록 |
| 1 | `grum-study` | `restore/index.html` | 복원 문제에서 구름이랑 같이 본 기록(최근 30) |
| 1 | `grum-study-log` | `index.html` | 카드 공부에서 구름이랑 같이 본 회차 기록(최근 20) |
| 2 | `ek-my:<문제키>` | `restore/index.html` | 복원 문제 "내가 쓴 답" (문제별) |
| 2 | `ek-gex:<문제키>` | `restore/index.html` | 복원 문제 구름이 해설 (문제별) |

- tier 2 → tier 1 순서로 **큰 것부터** 빼서 본문을 2MiB 아래로 맞춰요(`omitted`에 기록).
- 핵심(tier 0)만으로 2MiB를 넘으면 잘라 올리지 않고 `2MB 초과 · 동기화 안 함`으로 멈춰요(조용히 잘못된 기록을 올리지 않아요).

### 올리지 않는 키 (허용 목록에 없음 = 절대 안 올림 / 서버가 보내도 안 씀)

| 키 | 저장하는 곳 | 왜 빼나 |
|---|---|---|
| `dandab-clover-sync-auth` | `clover-sync.js` | **구름 열쇠(글래스 열쇠)·동기화 기준**. 이 기기 localStorage에만. 이름에 `auth`가 있어 Android 자동 백업(`MainActivity.SKIP_RE`)에서도 빠짐 |
| `dandab-clover-sync-shadow` | `clover-sync.js` | 덮어쓰기 전 이 기기 기록 보관본(기기 안에만 · `[↩ 덮어쓰기 전 기록 되살리기]`) |
| `dandab-grum-v1`, `dandab-grum-v1-bak`, `dandab-grum-seen` | `index.html` | 기존 '구름 서버(무료 AI·기기 간 저장)' 연결 정보 — **서버 비밀번호(APP_TOKEN)** 포함 |
| `game-integrations-config-v1`, `game-integrations-local-v1` | `integrations.js` | Supabase/Dify/Langflow 열쇠·설정 |
| `dandab-ollama`, `dandab-tiny` | `index.html` | 기기 전용 AI 설정(맥미니 주소·작은 AI 상태) |
| `dandab-teach-quest-pack` | `index.html` | 지금 만든 수업 팩(카드 글 복사본 — 다시 만들 수 있고 커요) |
| `ek-ink:<문제키>` | `restore/index.html` | 문제 위 필기 획 |
| `ssib-memo` | `pilgi/index.html` | 문제 위 펜 메모(획) |
| `ek-sim-stack`, `ek-subj`, `ek-gex-auto`, `ek-gsheet`, `ek-navpos`, `dandab-restore-seen` | `restore/index.html` | 화면 상태·위치 |
| `ssib-year`, `ssib-cf`, `ssib-open`, `ssib-2027` | `pilgi/index.html` | 마지막 선택(연도·카드 필터·열어둔 회차·2027 4과목 기준 보기 토글) |
| `study-exam` | `study/index.html` | 마지막 고른 시험 탭 |
| `gasGameSnapshot` | `game.html` | 이어하기용 현재 위치·큐(임시 세션) |
| `dandab.status`, `dandab.custom` | `index.html` | 예전 형식(첫 실행 때 `dandab2`로 옮겨짐) |
| (IndexedDB `dandab-restore`) | `restore/index.html` | 복원 문제 데이터·사진(`씨캣복원-데이터.json`·`사진1/2.json`) — **사진이 든 대용량**이라 동기화 대상이 아님. 기기에서 직접 가져와요 |

### 기존 💾 기록 / 백업 JSON 과의 관계 (호환 100%)

| 만드는 곳 | 모양 | 어디에 |
|---|---|---|
| 웹 `백업 내보내기` (`#bk-export`) | `{ app:"dandab", v:1, at, status, user, edits, marks }` | ✅ 그대로 남음 |
| 웹 `이 기기 내용 복사하기` / 붙여넣기 (`backupData`) | `{ app:"dandab", v:1, at, status, user, edits, marks, folders }` | ✅ 그대로 남음 |
| Android `💾 기록` 자동 백업 (`MainActivity`) | `{ app:"dandab", at:<ISO>, data:{ <localStorage 키>: <원문> } }` (`SKIP_RE` 키 제외) → `다운로드/단답카드/dandab-backup.json` | ✅ 그대로 남음 (Android 코드·워크플로 변경 없음) |
| 구름 자동 동기화 (`clover-sync.js`) | `{ app:"dandab", schema:"clover-sync-1", savedAt, keys:{…}, omitted? }` | 서버 `dandab_sync` 표 + 이 기기 기억 |

## 동작 규칙

### 저장(업로드)
- 앱이 동기화 대상 키를 바꾸면(`localStorage.setItem` 감지 + `storage` 이벤트) → `dirty` 표시 → **3초 디바운스** 후 PUT.
- 다른 하위 페이지(`pilgi/`·`restore/` 등)나 Android 파일 복원이 바꾼 경우: 동기화할 때 스냅샷 **해시(`contentHash`)** 가 지난번과 달라졌으면 이 기기가 바뀐 것으로 보고 올려요.
- 앱이 뒤로 가거나(`visibilitychange` hidden · `pagehide`) 바뀐 게 있으면 기다리지 않고 바로 올려요.
- 오프라인·실패 → `dirty`만 남기고 `오프라인 · 대기 중` / `동기화 실패`. **다음 변경 · `online` 이벤트 · 앱 복귀(`visibilitychange`) · 60초 뒤** 자동 재시도.
- 401(열쇠 틀림) 동안은 자동 재시도하지 않아요(요청을 쏟아내지 않게). 열쇠를 고치고 다시 연결하거나 `[지금 동기화]`로 확인.
- 429는 서버가 준 `retryAfter`초 뒤에, 5xx·네트워크 오류는 60초 뒤에 다시.

### 불러오기(다운로드)와 충돌 규칙 — `decide()`
앱 시작 시, 화면 복귀 시(15초 간격), 앱을 오래 열어 둘 때(60초 간격) GET 한 번 → 판단:

| 상황 | 결정 |
|---|---|
| 서버 비어 있음 · 이 기기에 기록 있음(또는 바뀜) | **PUT** (올리기) |
| 서버 비어 있음 · 이 기기도 빔 | 아무것도 안 함 |
| **이 기기에 기록이 없음(재설치·새 기기)** | **무조건 서버 기록을 복원**(그림자 보관 불필요) |
| 이 기기가 비었고 `dirty`(진도를 다 지운 것) | **PUT** — 서버도 그 상태로 비움 |
| 서버 `updatedAt` == 기준값(서버 그대로) · 이 기기 변경 없음 | 할 일 없음 |
| 서버 그대로 · 이 기기가 바뀜 | **PUT** |
| 서버가 그동안 바뀜 · 이 기기 깨끗함 | **서버 기록 복원** |
| 서버가 바뀜 · 이 기기도 바뀜 · 이 기기 변경 시각 > 서버 `updatedAt` | **PUT** (이 기기가 최신) |
| 서버가 바뀜 · 이 기기도 바뀜 · 서버가 최신 | **서버 기록 복원 + 이 기기 기록 그림자 보관** |
| 처음 연결 · 양쪽에 기록 | 서버 `updatedAt` ≥ 이 기기 기록 안의 가장 늦은 시각(ms) → 서버 기록 + 그림자 / 아니면 **PUT** |

**실수 방지 가드**
- 다른 기기 기록으로 덮어쓰기 전, 이 기기 기록을 `dandab-clover-sync-shadow`에 보관하고 **`[↩ 덮어쓰기 전 기록 되살리기]`** 버튼을 보여 줘요.
- 복원은 허용 목록의 키만, 문자열 값만 써요(서버가 이상한 키를 섞어 보내도 무시).
- 4초 안에 새로고침이 반복되면 무한 복원을 막아요(`sessionStorage` 표시).
- 복원 뒤 앱 메모리 상태가 옛 기록으로 되덮지 않도록 페이지를 새로고침해요.

## 보안 (공개 저장소 원칙)
- 실제 `gk_…` 열쇠·개인 이메일·비밀번호는 코드·문서·테스트·커밋에 없어요. 테스트는 문자열을 붙여 만든 **가짜 열쇠**만 써요.
- 앱은 열쇠 접두사로 미리 막지 않고(빈 값만 막음) 서버의 401 판정을 따르고, 401이면 `cfg.key`를 저장하지 않되 입력칸에 넣은 값은 남겨 둬요.
- 열쇠는 사용자가 입력한 기기의 `localStorage('dandab-clover-sync-auth')`에만 저장하고, URL·상태 문구·오류 메시지·콘솔 어디에도 원문을 찍지 않아요.
- URL은 `https://`만, 요청은 `Authorization` 헤더로만 보내요(쿼리 문자열에 열쇠를 붙이지 않음).
- 올리는 본문에서 열쇠·다른 통합 열쇠·사진(`data:image`)을 빼요. 본문 2MiB 상한(서버도 413).
- Android CI(`.github/workflows/android.yml`)·서명 설정은 건드리지 않았어요.

## 한계·참고
- 이 스크립트는 메인 페이지(`index.html`)에만 붙어요. `pilgi/`·`restore/`·`gichul/`·`study/`·`game.html` 에서 공부한 것은 단답카드 홈으로 돌아오거나 앱을 다시 열 때 해시 비교로 감지해 올라가요.
- 오프라인용 단일 HTML 파일(`오프라인용 파일 저장`)에는 이 스크립트가 없어서 설정 칸이 숨겨져 보여요.
- 서버 한도는 열쇠 주인 한 명 기준의 기록 한 벌(`dandab_sync.owner = 'owner'`)이에요.
- `구름 서버 (무료 AI · 기기 간 저장)`(APP_TOKEN, `/v1/sync`)과는 별개 저장소(`/v1/dandab/sync`)이고 서로 건드리지 않아요.

## 시험

```bash
node --test tools/clover-sync.test.mjs
```

- 직렬화/역직렬화(`buildSnapshot`·`applySnapshot`·`sanitizeDandab2`), 사진·비밀 키 제외, 2MiB 가드(tier 2→1 순 제거 · 핵심 초과 시 멈춤),
  디바운스, 빈 로컬 복원, 충돌(최신 우선·그림자 보관·되살리기), 오프라인/401/413/429/500/네트워크 실패,
  열쇠 비노출, Android 자동 백업 제외(`SKIP_RE`), `index.html`·`sw.js` 연결을 확인해요.
