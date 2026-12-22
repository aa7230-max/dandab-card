/* 오늘의 학습지 (v66) — 전기기사 실기 + 산업안전 실기, 2027 제1회(필답 4/18).
   매일 추가법: 아래 WORKSHEETS 배열 맨 뒤에 하루치 객체 하나만 append 하면 된다.
   q 종류: num(숫자, tol 허용오차) / text(키워드 그룹 keys 중 need개 이상 포함이면 정답).
   진도·오답은 localStorage "dandab-worksheet-v1"에 기기별로 저장된다.
   영상: day.video={b64:"media/dayN-video.mp4.b64.txt",posterB64:"...",label:"..."} — 누를 때만 받아 디코딩해 재생(초기 로딩 무부담, SW 캐시 제외). 역률 설명은 전력 삼각형(P-Q-S)으로 한다.
   기출문제식 운영(2026-12-19 확정): 하루 6~8문제를 실제 실기 필답 문체로 낸다("다음 물음에 답하시오"·조건 제시·소문항).
   각 문제에 src(출처: 연도·회차가 단답카드/복원 데이터로 확인될 때만 표기, 아니면 "기출 유형 · 단답카드 챕터")와 vt(하루 영상 1편 안 해당 풀이 시작 초)를 넣는다.
   영상은 문제마다 따로 만들지 않는다 — 하루 1편(45~75초)에 문제별 풀이 구간을 넣고, 문제의 "🎬 이 문제 영상 풀이" 버튼이 그 구간으로 점프한다(토큰·용량 절약).
   기출 원문은 문제 자체만 활용하고 해설은 새로 쓴다. 공식은 보여주고 숫자만 대입하게 한다. */
(function(){
"use strict";
var WORKSHEETS=[
{
 id:"2026-12-18-day1", day:1, date:"2026-12-18", title:"역률과 재해지표", mins:15,
 goal:"전력 삼각형(P-Q-S)으로 콘덴서 용량 계산 + 도수율·강도율, 0 개수 함정 잡기",
 video:{b64:"media/day1-video.mp4.b64.txt",posterB64:"media/day1-poster.jpg.b64.txt",label:"🎬 영상 강의 보기 · 1분 54초 (역률 삼각형부터)"},
 scene:"🏭 공장 부하 100 kW, 역률 0.8. 전력 삼각형으로 봐요 — 가로 P는 고정, 세로 Q를 콘덴서가 줄여요. 역률을 0.95로 올리면 Q를 몇 kvar 줄여야 할까요?",
 anim:{type:"pf", steps:[
  {t:"삼각형: 가로 P 고정, 세로 Q가 길어요 (역률 0.8)", v:0.8},
  {t:"콘덴서 투입! 세로 Q가 짧아져요 — 줄어든 만큼이 Qc", v:0.88},
  {t:"역률 0.95 달성 — 같은 일, 더 적은 전류", v:0.95},
  {t:"재해지표: 도수율 6 · 강도율 0.18 → 종합재해지수 약 1.04", v:0.95, bars:[["도수율",6,6],["강도율",0.18,6],["종합",1.04,6]]}
 ]},
 qs:[
  {id:"qc1",tag:"⚡ 전기기사 실기 · 계산",src:"기출 유형 · 단답카드 전기 c2 (연도·회차 미확인)",vt:19,q:"어느 공장의 부하가 100 kW, 역률 0.8이다. 전력용 콘덴서를 설치하여 역률을 0.95로 개선하고자 한다. 다음 물음에 답하시오.\n콘덴서 용량 Qc = P (tanθ₁ − tanθ₂) [kvar]\n(tanθ₁=0.75, tanθ₂=0.329)\nQc = 100 × (0.75 − 0.329) = ? kvar",
   type:"num",ans:42.1,tol:0.6,unit:"kvar",
   hints:["삼각형 세로: Q1=100×0.75=75, Q2=100×0.329=32.9","줄어든 세로 Qc = 75 − 32.9"],
   sol:"삼각형으로: Q1=100×0.75=75, Q2=100×0.329=32.9, Qc=Q1−Q2=42.1 kvar. 가로 P는 그대로, 세로 Q를 42.1만큼 줄이는 거예요."},
  {id:"qc2",tag:"⚡ 전기기사 실기 · 기출 변형",src:"기출 변형 · 단답카드 전기 c2",vt:41,q:"부하 200 kW, 역률 0.75인 설비의 역률을 0.9로 개선하고자 한다. 콘덴서 용량을 구하시오.\nQc = 200 × (0.882 − 0.484) = ? kvar (tanθ₁=0.882, tanθ₂=0.484)",
   type:"num",ans:79.5,tol:0.8,unit:"kvar",
   hints:["괄호 먼저: 0.882 − 0.484 = 0.398","0.398 × 200"],
   sol:"삼각형으로: Q1=200×0.882=176.4, Q2=200×0.484=96.8, Qc=176.4−96.8=79.6 ≈ 79.5 kvar (tan 반올림 차이)."},
  {id:"pfeff",tag:"⚡ 전기기사 실기 · 단답",src:"기출 유형 · 단답카드 전기 c2 (연도·회차 미확인)",vt:52,q:"전력용 콘덴서를 설치하여 역률을 개선할 때의 효과 4가지를 쓰시오. (쉼표로 구분)",
   type:"text",need:4,keys:[["손실"],["전압강하","전압 강하"],["여유","용량"],["요금","전기요금"]],
   hints:["손실·전압·용량·돈, 네 방향으로 떠올려요"],
   sol:"전력손실 감소 / 전압강하 경감 / 설비용량 여유 증가 / 전기요금 절감."},
  {id:"freq",tag:"🦺 산업안전 실기 · 계산",src:"기출 유형 · 단답카드 산업안전 sc1 (연도·회차 미확인)",vt:60,q:"연근로시간 500,000시간인 사업장에서 재해가 3건 발생하였다. 도수율을 구하시오.\n도수율 = 재해건수 ÷ 연근로시간 × 1,000,000\n= 3 ÷ 500,000 × 1,000,000 = ?",
   type:"num",ans:6,tol:0.05,unit:"",
   hints:["1,000,000 ÷ 500,000 = 2","3 × 2"],
   sol:"도수율 = 6. 근로자 100만 시간당 재해 6건이라는 뜻이에요."},
  {id:"sev",tag:"🦺 산업안전 실기 · 계산",src:"기출 유형 · 단답카드 산업안전 sc1 (연도·회차 미확인)",vt:71,q:"위 사업장의 근로손실일수가 90일일 때 강도율을 구하시오.\n강도율 = 근로손실일수 ÷ 연근로시간 × 1,000\n= 90 ÷ 500,000 × 1,000 = ?",
   type:"num",ans:0.18,tol:0.01,unit:"",
   hints:["함정: 도수율은 ×1,000,000, 강도율은 ×1,000 — 0 개수!","90 × 1,000 = 90,000, ÷ 500,000"],
   sol:"강도율 = 0.18. 도수율(×100만)과 강도율(×1천)의 0 개수를 섞지 않는 게 핵심이에요."},
  {id:"fsi",tag:"🦺 산업안전 실기 · 계산",src:"기출 유형 · 단답카드 산업안전 sc1 (연도·회차 미확인)",vt:85,q:"도수율 6, 강도율 0.18인 사업장의 종합재해지수를 구하시오.\n종합재해지수 = √(도수율 × 강도율) = √(6 × 0.18) = √1.08 ≈ ?",
   type:"num",ans:1.04,tol:0.03,unit:"",
   hints:["1.04² = 1.0816, 거의 1.08"],
   sol:"종합재해지수 ≈ 1.04."},
  {id:"risk",tag:"🦺 산업안전 실기 · 단답",src:"기출 유형 · 단답카드 산업안전 sc2 (연도·회차 미확인)",vt:92,q:"위험성평가의 실시 절차 6단계를 순서대로 쓰시오. (쉼표로 구분)",
   type:"text",need:5,keys:[["사전준비","준비"],["요인","유해"],["결정","추정"],["감소","대책"],["공유","교육"],["기록","보존"]],
   hints:["준비 → 파악 → 결정 → 대책 → 공유 → 기록"],
   sol:"사전준비 → 유해·위험요인 파악 → 위험성 결정 → 감소대책 수립·실행 → 근로자 공유 → 기록·보존."}
 ],
 source:"출처: 단답카드 전기 c2 · 산업안전 sc1·sc2의 기출 유형 문제 (연도·회차는 카드에 없어 미표기 — 확인되는 문제부터 표기해요). 해설은 새로 썼어요. Q-Net 출제기준 원문 대조는 아직 미완료예요."
},
{
 id:"2026-12-19-day2", day:2, date:"2026-12-19", title:"수전설비와 위험성평가", mins:15,
 goal:"수용률 계산 + 피뢰기·CT 단답, 위험성 감소대책 순서와 병렬 신뢰도",
 video:{b64:"media/day2-video.mp4.b64.txt",posterB64:"media/day2-poster.jpg.b64.txt",label:"🎬 영상 풀이 보기 · 56초 (문제별 구간 점프)"},
 scene:"⚡ 수전설비를 점검하는 날이에요. 설비용량 500 kW, 최대수요 350 kW인 공장에서 수용률부터 구하고, 피뢰기와 CT의 안전 포인트를 확인해요.",
 qs:[
  {id:"demand",tag:"⚡ 전기기사 실기 · 계산",src:"기출 유형 · 단답카드 전기 c2 (연도·회차 미확인)",vt:5,q:"부하설비용량이 500 kW, 최대수요전력이 350 kW인 수용가의 수용률을 구하시오.\n수용률 = 최대수요전력 ÷ 부하설비용량 × 100 [%]\n= 350 ÷ 500 × 100 = ? %",
   type:"num",ans:70,tol:0.5,unit:"%",
   hints:["350 ÷ 500 = 0.7","0.7 × 100"],
   sol:"수용률 = 70 %. 설비 500 kW 중 실제로 가장 많이 쓴 게 350 kW라는 뜻이에요."},
  {id:"arrester",tag:"⚡ 전기기사 실기 · 단답",src:"기출 유형 · 단답카드 전기 c1 (연도·회차 미확인)",vt:12,q:"수전설비에 설치하는 피뢰기가 갖추어야 할 조건 4가지를 쓰시오. (쉼표로 구분)",
   type:"text",need:4,keys:[["제한전압"],["속류"],["방전내량","방전 내량"],["충격"]],
   hints:["제한전압은 낮게, 나머지는 크게·낮게 방향을 떠올려요"],
   sol:"제한전압이 낮을 것 / 속류 차단 능력이 클 것 / 방전내량이 클 것 / 충격 방전개시전압이 낮을 것. (상용주파 방전개시전압은 높을 것)"},
  {id:"ctopen",tag:"⚡ 전기기사 실기 · 단답",src:"기출 유형 · 단답카드 전기 c1 (연도·회차 미확인)",vt:21,q:"계기용 변류기(CT)의 2차측을 개방하면 안 되는 이유와, 점검 시 조치 방법을 쓰시오.",
   type:"text",need:2,keys:[["고전압","절연"],["단락"]],
   hints:["열면 전압이 치솟아요, 점검 때는 먼저 닫아(단락) 둬요"],
   sol:"2차측에 고전압이 유기되어 절연이 파괴될 수 있기 때문이며, 점검할 때는 2차측을 단락시킨다."},
  {id:"riskorder",tag:"🦺 산업안전 실기 · 단답",src:"기출 유형 · 단답카드 산업안전 sc2 (연도·회차 미확인)",vt:28,q:"위험성평가에서 위험성 감소대책의 우선순위를 순서대로 쓰시오. (쉼표로 구분)",
   type:"text",need:4,keys:[["제거","대체"],["공학"],["관리"],["보호구"]],
   hints:["없애기 → 설비로 막기 → 규칙으로 관리 → 보호구는 마지막"],
   sol:"제거·대체 → 공학적 대책 → 관리적 대책 → 개인보호구. 보호구는 마지막 수단이에요."},
  {id:"parallel",tag:"🦺 산업안전 실기 · 계산",src:"기출 유형 · 단답카드 산업안전 sc2 (연도·회차 미확인)",vt:36,q:"신뢰도가 각각 0.9인 두 장치를 병렬로 연결하였다. 전체 신뢰도를 구하시오.\n병렬 신뢰도 R = 1 − (1−R1)(1−R2)\n= 1 − (1−0.9)(1−0.9) = ?",
   type:"num",ans:0.99,tol:0.005,unit:"",
   hints:["둘 다 고장 날 확률: 0.1 × 0.1 = 0.01","1 − 0.01"],
   sol:"R = 0.99. 병렬은 하나만 살아도 되니 신뢰도가 올라가요. 직렬이면 0.9×0.9=0.81로 내려가요."},
  {id:"manager",tag:"🦺 산업안전 실기 · 단답",src:"기출 유형 · 단답카드 산업안전 sc1 (연도·회차 미확인)",vt:42,q:"제조업 등에서 안전보건관리책임자를 선임해야 하는 상시근로자 수는 몇 명 이상인지 쓰시오.\n상시근로자 ? 명 이상",
   type:"num",ans:50,tol:0,unit:"명",
   hints:["안전관리자 선임도 제조업 50명부터였어요"],
   sol:"상시근로자 50명 이상. (금융·보험 등 300명, 그 밖의 사업 100명, 건설업 공사금액 20억원 이상)"}
 ],
 source:"출처: 단답카드 전기 c1·c2 · 산업안전 sc1·sc2의 기출 유형 문제 (연도·회차는 카드에 없어 미표기). 해설은 새로 썼어요. Q-Net 출제기준 원문 대조는 아직 미완료예요."
}
,
{
 id:"2026-12-20-day3", day:3, date:"2026-12-20", title:"접지·피뢰와 안전보건관리", mins:15,
 goal:"병렬 접지저항·접촉전압 계산 + 피뢰설비 구성, 위원회 주기·관리규정·정기교육 숫자",
 video:{b64:"media/day3-video.mp4.b64.txt",posterB64:"media/day3-poster.jpg.b64.txt",label:"🎬 영상 풀이 보기 · 54초 (문제별 구간 점프)"},
 scene:"🌩️ 접지와 피뢰를 점검하는 날이에요. 접지극 5개를 병렬로 박은 공장에서 합성저항부터 구하고, 안전보건관리 숫자들을 확인해요.",
 qs:[
  {id:"groundpar",tag:"⚡ 전기기사 실기 · 계산",src:"기출 유형 · 단답카드 전기 c5 (연도·회차 미확인)",vt:6,q:"접지극 1개의 접지저항이 30 Ω이고, 같은 접지극 5개를 병렬로 시설하였다. 이용률 η=0.8일 때 합성 접지저항을 구하시오.\nRn = R1 ÷ (n × η) [Ω]\n= 30 ÷ (5 × 0.8) = ? Ω",
   type:"num",ans:7.5,tol:0.2,unit:"Ω",
   hints:["분모부터: 5 × 0.8 = 4","30 ÷ 4"],
   sol:"Rn = 7.5 Ω. 병렬 접지극은 서로 간섭해서 단순히 30÷5=6 Ω이 되지 않고, 이용률 η를 곱해 계산해요."},
  {id:"touchv",tag:"⚡ 전기기사 실기 · 계산",src:"기출 유형 · 단답카드 전기 c4 (연도·회차 미확인)",vt:13,q:"TT 계통에서 접지저항 RA=80 Ω, 누전차단기의 정격감도전류 IΔn=0.5 A이다. 다음 물음에 답하시오.\n접촉전압 조건 RA × IΔn ≤ 50 V\nRA × IΔn = 80 × 0.5 = ? V",
   type:"num",ans:40,tol:0.5,unit:"V",
   hints:["80 × 0.5는 80의 절반","50 V와 비교해 보세요"],
   sol:"80 × 0.5 = 40 V로 50 V 이하라 조건에 적합해요. TT·IT 계통은 이 접촉전압 조건으로 판정해요."},
  {id:"lps",tag:"⚡ 전기기사 실기 · 단답",src:"기출 유형 · 단답카드 전기 c5 (연도·회차 미확인)",vt:19,q:"피뢰설비를 구성하는 주요 부분 3가지를 쓰시오. (쉼표로 구분)",
   type:"text",need:3,keys:[["수뢰부"],["인하도선"],["접지"]],
   hints:["받아서(수뢰부) → 내려보내서(인하도선) → 땅으로(접지극)"],
   sol:"수뢰부(피뢰침·수평도체) / 인하도선 / 접지극. 여기에 등전위본딩으로 금속 부분의 전위차를 없애요."},
  {id:"committee",tag:"🦺 산업안전 실기 · 단답",src:"기출 유형 · 단답카드 산업안전 sc1 (연도·회차 미확인)",vt:27,q:"산업안전보건위원회와 도급 협의체의 회의 주기를 각각 쓰시오. (쉼표로 구분)",
   type:"text",need:2,keys:[["분기"],["매월","월1회","한달","한 달"]],
   hints:["위원회는 분기, 협의체는 매월이에요"],
   sol:"산업안전보건위원회는 분기마다, 도급 협의체는 매월 1회 이상 열어요. 위원회는 근로자·사용자 위원을 같은 수로 구성해요."},
  {id:"rules100",tag:"🦺 산업안전 실기 · 단답",src:"기출 유형 · 단답카드 산업안전 sc1 (연도·회차 미확인)",vt:33,q:"그 밖의 사업에서 안전보건관리규정을 작성해야 하는 상시근로자 수는 몇 명 이상인지 쓰시오.\n상시근로자 ? 명 이상",
   type:"num",ans:100,tol:0,unit:"명",
   hints:["농업·금융보험 등 열거 업종은 300명, 그 밖은 그보다 적어요"],
   sol:"상시근로자 100명 이상. (농업·어업·소프트웨어·금융보험 등 열거 업종은 300명 이상, 작성 사유 발생일부터 30일 이내 작성)"},
  {id:"edu12",tag:"🦺 산업안전 실기 · 단답",src:"기출 유형 · 단답카드 산업안전 sc1 (연도·회차 미확인)",vt:40,q:"사무직·판매직 외 근로자의 안전보건 정기교육 시간은 매반기 몇 시간 이상인지 쓰시오.\n매반기 ? 시간 이상",
   type:"num",ans:12,tol:0,unit:"시간",
   hints:["사무직·판매직은 매반기 6시간, 그 밖은 두 배예요"],
   sol:"매반기 12시간 이상. (사무직·판매직 매반기 6시간 이상, 관리감독자 연간 16시간 이상)"}
 ],
 source:"출처: 단답카드 전기 c4·c5 · 산업안전 sc1의 기출 유형 문제 (연도·회차는 카드에 없어 미표기). 해설은 새로 썼어요. Q-Net 출제기준 원문 대조는 아직 미완료예요."
},
{
 id:"2026-12-21-day4", day:4, date:"2026-12-21", title:"보호계전·변압기와 기계·전기안전", mins:15,
 goal:"ZCT 용도와 변압기 병렬운전·V결선, 프레스 안전거리·방호장치와 누전차단기 수치",
 video:{b64:"media/day4-video.mp4.b64.txt",posterB64:"media/day4-poster.jpg.b64.txt",label:"🎬 영상 풀이 보기 · 59초 (문제별 구간 점프)"},
 scene:"🛡️ 보호계전과 변압기를 점검하는 날이에요. 지락을 잡는 ZCT부터 확인하고, 프레스 안전거리와 누전차단기 수치까지 봐요.",
 qs:[
  {id:"zct",tag:"⚡ 전기기사 실기 · 단답",src:"기출 유형 · 단답카드 전기 c1 (연도·회차 미확인)",vt:7,q:"영상변류기(ZCT)의 용도를 쓰시오.",
   type:"text",need:2,keys:[["영상전류","지락전류"],["지락계전기"]],
   hints:["지락 사고 때 생기는 전류를 검출해요","검출한 신호는 어느 계전기로 보낼까요?"],
   sol:"지락 사고 시 영상전류(지락전류)를 검출하여 지락계전기를 동작시키는 신호로 사용해요."},
  {id:"trparallel",tag:"⚡ 전기기사 실기 · 단답",src:"기출 유형 · 단답카드 전기 c2 (연도·회차 미확인)",vt:14,q:"변압기를 병렬운전하기 위한 조건 4가지를 쓰시오. (쉼표로 구분)",
   type:"text",need:4,keys:[["극성"],["권수비","정격전압"],["임피던스"],["리액턴스"]],
   hints:["극성·전압·임피던스·비율, 네 방향으로 떠올려요"],
   sol:"극성이 같을 것 / 정격전압(권수비)이 같을 것 / %임피던스 강하가 같을 것 / 내부저항과 누설리액턴스의 비가 같을 것. (3상은 상회전 방향과 위상변위도 같을 것)"},
  {id:"vconn",tag:"⚡ 전기기사 실기 · 계산",src:"기출 유형 · 단답카드 전기 c2 (연도·회차 미확인)",vt:22,q:"Δ결선 출력이 300 kVA인 변압기 1대가 고장나 V결선으로 운전하고자 한다. V결선의 출력을 구하시오.\nV결선 출력 = Δ결선 출력 × 0.577 [kVA]\n= 300 × 0.577 = ? kVA",
   type:"num",ans:173.1,tol:0.5,unit:"kVA",
   hints:["출력비 57.7%를 곱해요","300 × 0.577"],
   sol:"173.1 kVA. V결선 출력비는 57.7%(√3/3), 이용률은 86.6%(√3/2)예요 — 두 숫자를 섞지 마세요."},
  {id:"pressdist",tag:"🦺 산업안전 실기 · 계산",src:"기출 유형 · 단답카드 산업안전 sc3 (연도·회차 미확인)",vt:29,q:"양수조작식 프레스에서 Tc=0.1초, Ts=0.2초일 때 안전거리를 구하시오.\nD = 1600 × (Tc + Ts) [mm]\n= 1600 × (0.1 + 0.2) = ? mm",
   type:"num",ans:480,tol:1,unit:"mm",
   hints:["괄호 먼저: 0.1 + 0.2 = 0.3","1600 × 0.3"],
   sol:"D = 480 mm. 1600은 손 접근속도 1.6 m/s를 mm로 바꾼 값이에요. 양수조작 버튼 간격은 300 mm 이상이에요."},
  {id:"pressguard",tag:"🦺 산업안전 실기 · 단답",src:"기출 유형 · 단답카드 산업안전 sc3 (연도·회차 미확인)",vt:37,q:"프레스 방호장치의 종류 4가지를 쓰시오. (쉼표로 구분)",
   type:"text",need:4,keys:[["광전자","감응"],["양수조작"],["가드"],["손쳐내기"],["수인"]],
   hints:["빛으로 감지, 두 손으로 조작, 가드로 막기부터 떠올려요"],
   sol:"광전자식(감응식) / 양수조작식 / 가드식(게이트가드식) / 손쳐내기식 / 수인식 중 4가지. 손쳐내기식·수인식은 슬라이드 행정 40 mm 이상, 분당 행정수 120 이하인 프레스에 써요."},
  {id:"elcb",tag:"🦺 산업안전 실기 · 단답",src:"기출 유형 · 단답카드 산업안전 sc4 (연도·회차 미확인)",vt:45,q:"고감도·고속형 누전차단기의 정격감도전류가 30 mA 이하일 때, 동작시간은 몇 초 이내인지 쓰시오.\n동작시간 ? 초 이내",
   type:"num",ans:0.03,tol:0.001,unit:"초",
   hints:["30 mA와 짝을 이루는 숫자는 0.03이에요"],
   sol:"0.03초 이내. 정격감도전류 30 mA 이하와 한 쌍으로 외워요."}
 ],
 source:"출처: 단답카드 전기 c1·c2 · 산업안전 sc3·sc4의 기출 유형 문제 (연도·회차는 카드에 없어 미표기). 해설은 새로 썼어요. Q-Net 출제기준 원문 대조는 아직 미완료예요."
},
{
 id:"2026-12-22-day5", day:5, date:"2026-12-22", title:"전동기·조명과 건설·화학안전", mins:15,
 goal:"동기속도·슬립·조도 계산 + 작업발판·안전난간 기준, 최소산소농도(MOC)",
 video:{b64:"media/day5-video.mp4.b64.txt",posterB64:"media/day5-poster.jpg.b64.txt",label:"🎬 영상 풀이 보기 · 51초 (문제별 구간 점프)"},
 scene:"🔧 전동기와 조명을 점검하는 날이에요. 4극 유도전동기의 동기속도부터 구하고, 건설 현장 발판·난간 기준과 화학설비 MOC를 확인해요.",
 qs:[
  {id:"ns",tag:"⚡ 전기기사 실기 · 계산",src:"기출 유형 · 단답카드 전기 c3 (연도·회차 미확인)",vt:6,q:"전원 주파수 60 Hz, 4극인 3상 유도전동기가 있다. 동기속도를 구하시오.\nNs = 120f ÷ P [rpm]\n= 120 × 60 ÷ 4 = ? rpm",
   type:"num",ans:1800,tol:1,unit:"rpm",
   hints:["120 × 60 = 7200","7200 ÷ 4"],
   sol:"Ns = 1800 rpm. 극수가 많을수록 동기속도는 느려져요. 2극이면 3600, 6극이면 1200 rpm이에요."},
  {id:"slip",tag:"⚡ 전기기사 실기 · 계산",src:"기출 유형 · 단답카드 전기 c3 (연도·회차 미확인)",vt:12,q:"위 전동기의 실제 회전속도가 1710 rpm일 때 슬립을 구하시오.\ns = (Ns − N) ÷ Ns\n= (1800 − 1710) ÷ 1800 = ?",
   type:"num",ans:0.05,tol:0.005,unit:"",
   hints:["분자부터: 1800 − 1710 = 90","90 ÷ 1800"],
   sol:"s = 0.05 (5 %). 회전자장은 동기속도, 회전자는 그보다 살짝 늦게 도는 차이가 슬립이에요."},
  {id:"lux",tag:"⚡ 전기기사 실기 · 계산",src:"기출 유형 · 단답카드 전기 c4 (연도·회차 미확인)",vt:19,q:"작업면 면적 30 m²에 광속 9000 lm의 빛이 고르게 도달한다. 평균 조도를 구하시오.\n조도 E = 광속 ÷ 면적 [lx]\n= 9000 ÷ 30 = ? lx",
   type:"num",ans:300,tol:1,unit:"lx",
   hints:["9000 ÷ 30은 900 ÷ 3과 같아요"],
   sol:"E = 300 lx. 단위 짝: 광속 lm, 광도 cd, 조도 lx, 휘도 cd/m²로 외워요."},
  {id:"scaffold",tag:"🦺 산업안전 실기 · 단답",src:"기출 유형 · 단답카드 산업안전 sc3 (연도·회차 미확인)",vt:24,q:"비계 작업발판의 설치 기준을 쓰시오. (폭·틈·고정, 쉼표로 구분)",
   type:"text",need:3,keys:[["40"],["3"],["지지물","고정"]],
   hints:["폭 40, 틈 3, 지지물은 둘 이상"],
   sol:"폭 40 cm 이상 / 발판재료 사이 틈 3 cm 이하 / 둘 이상의 지지물에 고정. 비계 높이 2 m 이상 작업장소에 설치해요."},
  {id:"rail",tag:"🦺 산업안전 실기 · 단답",src:"기출 유형 · 단답카드 산업안전 sc3 (연도·회차 미확인)",vt:31,q:"안전난간의 상부 난간대 높이와 발끝막이판 높이는 각각 몇 cm 이상인지 쓰시오. (쉼표로 구분)",
   type:"text",need:2,keys:[["90"],["10"]],
   hints:["상부는 90, 발끝막이는 10"],
   sol:"상부 난간대 90 cm 이상, 발끝막이판 10 cm 이상. 난간은 100 kg 이상 하중에 견뎌야 해요."},
  {id:"moc",tag:"🦺 산업안전 실기 · 계산",src:"기출 유형 · 단답카드 산업안전 sc4 (연도·회차 미확인)",vt:38,q:"메탄의 연소하한계가 5 vol%이고, 완전연소 시 산소 몰수/연료 몰수 비가 2이다. 최소산소농도(MOC)를 구하시오.\nMOC = 연소하한계 × (산소 몰수 ÷ 연료 몰수)\n= 5 × 2 = ? vol%",
   type:"num",ans:10,tol:0.2,unit:"vol%",
   hints:["5 × 2 그대로예요"],
   sol:"MOC = 10 vol%. 산소가 이 농도 미만이면 메탄이 있어도 연소하지 않아요."}
 ],
 source:"출처: 단답카드 전기 c3·c4 · 산업안전 sc3·sc4의 기출 유형 문제 (연도·회차는 카드에 없어 미표기). 해설은 새로 썼어요. Q-Net 출제기준 원문 대조는 아직 미완료예요."
}

];
/* ===== 아래는 엔진 — 매일 추가할 때 건드리지 않아도 돼요 ===== */
var KEY="dandab-worksheet-v1";
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}}
function save(s){try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function fmtDate(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function addDays(n){var d=new Date();d.setDate(d.getDate()+n);return fmtDate(d)}
function grade(q,val){
 if(val==null||String(val).trim()==="")return null;
 if(q.type==="num"){var n=parseFloat(String(val).replace(/,/g,""));if(isNaN(n))return false;return Math.abs(n-q.ans)<=(q.tol||0.01)}
 var t=String(val).replace(/\s/g,""),hit=0;
 q.keys.forEach(function(g){if(g.some(function(k){return t.indexOf(k.replace(/\s/g,""))>=0}))hit++});
 return hit>=(q.need||q.keys.length);
}
var css=".ws-day{border:1px solid var(--line);border-radius:14px;padding:14px;background:var(--bg);display:flex;flex-direction:column;gap:10px;margin-top:10px}"
+".ws-head{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:baseline}.ws-head b{font-size:19px}.ws-meta{font-size:13px;color:var(--muted)}"
+".ws-scene{font-size:16px;line-height:1.6;background:var(--sage-soft);border-radius:12px;padding:12px}"
+".ws-anim{border:1px solid var(--line);border-radius:12px;padding:12px;background:var(--surface)}"
+".ws-gauge{height:22px;border-radius:999px;background:var(--surface-2);overflow:hidden}.ws-gauge i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--c-elec,#d2a43a),var(--know));border-radius:999px;transition:width 1s ease}"
+".ws-video{display:flex;flex-direction:column;gap:8px}.ws-video video{width:100%;aspect-ratio:16/9;background:#000;border-radius:14px;display:none}.ws-video button{font-size:16px;padding:12px}"
+".ws-cap{font-size:15px;margin:8px 0 0;min-height:1.5em}.ws-bar{display:grid;grid-template-columns:64px 1fr 48px;gap:8px;align-items:center;font-size:13px;color:var(--muted);margin-top:6px}"
+".ws-bar i{display:block;height:12px;border-radius:999px;background:var(--surface-2);overflow:hidden}.ws-bar i b{display:block;height:100%;background:var(--c-safe,#4f8a3c);border-radius:999px;transition:width .9s ease}"
+".ws-q{border:1px solid var(--line);border-radius:14px;padding:14px;background:var(--surface);display:flex;flex-direction:column;gap:10px}"
+".ws-q .tag{font-size:13px;font-weight:700;color:var(--accent)}.ws-src{font-size:12px;color:var(--muted)}.ws-q .qt{font-size:18px;line-height:1.65;white-space:pre-line;word-break:keep-all}"
+".ws-q input{font-size:18px;padding:12px}.ws-row{display:flex;gap:8px;flex-wrap:wrap}.ws-row button{flex:1;min-height:48px}"
+".ws-fb{font-size:15px;line-height:1.6;border-radius:10px;padding:10px 12px;display:none}.ws-fb.ok{display:block;background:var(--sage-soft)}.ws-fb.bad{display:block;background:color-mix(in srgb,var(--dont) 12%,var(--surface))}"
+".ws-hint{font-size:14px;color:var(--muted);line-height:1.6;display:none}.ws-sol{font-size:15px;line-height:1.65}.ws-sol summary{cursor:pointer;font-weight:700;color:var(--accent);min-height:32px}"
+".ws-prog{font-size:14px;color:var(--muted);line-height:1.7}@media(min-width:900px){.ws-q .qt{font-size:20px}}";
function el(tag,cls,html){var e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e}
function renderAnim(day,box){
 if(!day.anim)return;
 var wrap=el("div","ws-anim"),gauge=el("div","ws-gauge","<i></i>"),cap=el("p","ws-cap","▶ 재생을 누르면 단계별로 보여줘요"),bars=el("div"),row=el("div","ws-row");
 var play=el("button","ghost","▶ 영상처럼 보기"),step=el("button","ghost","다음 단계");
 play.type=step.type="button";row.appendChild(play);row.appendChild(step);
 wrap.appendChild(gauge);wrap.appendChild(bars);wrap.appendChild(cap);wrap.appendChild(row);box.appendChild(wrap);
 var i=-1,timer=null,steps=day.anim.steps;
 function show(n){
  i=Math.max(0,Math.min(steps.length-1,n));var s=steps[i];
  gauge.firstChild.style.width=Math.round((s.v||0)*100)+"%";
  cap.textContent=(i+1)+"/"+steps.length+" · "+s.t+(s.v?" (역률 "+s.v+")":"");
  bars.innerHTML="";
  (s.bars||[]).forEach(function(b){var r=el("div","ws-bar","<span>"+esc(b[0])+"</span><i><b style='width:"+Math.round(b[1]/b[2]*100)+"%'></b></i><span>"+b[1]+"</span>");bars.appendChild(r)});
 }
 step.onclick=function(){clearInterval(timer);play.textContent="▶ 영상처럼 보기";show(i+1)};
 play.onclick=function(){
  if(timer){clearInterval(timer);timer=null;play.textContent="▶ 영상처럼 보기";return}
  play.textContent="⏸ 일시정지";show(0);
  timer=setInterval(function(){if(i>=steps.length-1){clearInterval(timer);timer=null;play.textContent="▶ 다시 보기"}else show(i+1)},2200);
 };
}
function b64ToBlobUrl(text,type){
 var clean=text.replace(/\s/g,""),bin=atob(clean),bytes=new Uint8Array(bin.length);
 for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
 return URL.createObjectURL(new Blob([bytes],{type:type}));
}
var videoCtl={};
function renderVideo(day,box){
 if(!day.video)return;
 var wrap=el("div","ws-video");
 var btn=el("button","primary",esc(day.video.label||"🎬 영상 강의 보기"));btn.type="button";
 var vid=document.createElement("video");
 vid.controls=true;vid.preload="metadata";vid.playsInline=true;
 vid.setAttribute("aria-label",day.title+" 영상 강의");
 wrap.appendChild(btn);wrap.appendChild(vid);box.appendChild(wrap);
 var seekTo=null;
 videoCtl[day.id]={seek:function(t){seekTo=t;if(vid.src){vid.currentTime=t;vid.style.display="block";btn.style.display="none";var pr=vid.play();if(pr&&pr.catch)pr.catch(function(){})}else btn.onclick();}};
 if(day.video.src){vid.src=day.video.src;vid.style.display="block";btn.style.display="none";return}
 var loading=false;
 btn.onclick=function(){
  if(loading)return;loading=true;btn.textContent="영상 불러오는 중…";
  var posterP=day.video.posterB64?fetch(day.video.posterB64).then(function(r){return r.text()}).then(function(t){vid.poster="data:image/jpeg;base64,"+t.replace(/\s/g,"")}).catch(function(){}):Promise.resolve();
  Promise.all([posterP,fetch(day.video.b64).then(function(r){if(!r.ok)throw new Error(r.status);return r.text()})])
   .then(function(res){vid.src=b64ToBlobUrl(res[1],"video/mp4");vid.style.display="block";btn.style.display="none";if(seekTo!=null){vid.addEventListener("loadedmetadata",function(){vid.currentTime=seekTo;seekTo=null},{once:true})}var pr=vid.play();if(pr&&pr.catch)pr.catch(function(){});})
   .catch(function(){loading=false;btn.textContent="영상을 못 불러왔어요 · 다시 눌러보세요"});
 };
}

function renderDay(day,box){
 var st=load(),rec=st[day.id]||{answers:{},correct:{},wrong:[],reviewDue:[]};
 var card=el("div","ws-day");
 card.appendChild(el("div","ws-head","<b>Day "+day.day+" · "+esc(day.title)+"</b><span class='ws-meta'>"+esc(day.date)+" · "+day.mins+"분</span>"));
 card.appendChild(el("p","help","오늘 목표: "+esc(day.goal)));
 card.appendChild(el("div","ws-scene",esc(day.scene)));
 renderVideo(day,card);
 renderAnim(day,card);
 var prog=el("p","ws-prog");card.appendChild(prog);
 function updateProg(){
  var done=Object.keys(rec.correct).length,ok=Object.values(rec.correct).filter(Boolean).length;
  prog.innerHTML="진도 "+done+" / "+day.qs.length+" · 맞힘 "+ok+(rec.doneAt?" · 완료 "+esc(rec.doneAt):"")
   +(rec.wrong.length?"<br>복습 예약: "+rec.wrong.map(function(w){return esc(w.qid)+" ("+w.due.join(" · ")+")"}).join(", "):"");
 }
 day.qs.forEach(function(q,qi){
  var qbox=el("div","ws-q");
  qbox.appendChild(el("span","tag",(qi+1)+". "+esc(q.tag)));
  if(q.src)qbox.appendChild(el("span","ws-src","출처: "+esc(q.src)));
  qbox.appendChild(el("div","qt",esc(q.q)));
  var input=document.createElement("input");input.type=q.type==="num"?"number":"text";
  if(q.type==="num"){input.step="any";input.inputMode="decimal";input.placeholder="숫자만 적어요"+(q.unit?" ("+q.unit+")":"")}
  else input.placeholder="말로 외운 뒤 적어보세요";
  input.value=rec.answers[q.id]||"";input.setAttribute("aria-label",q.tag+" 답");
  qbox.appendChild(input);
  var fb=el("div","ws-fb"),hint=el("p","ws-hint"),row=el("div","ws-row");
  var check=el("button","primary","답 확인"),hintBtn=el("button","ghost","막혔어요 · 힌트");
  check.type=hintBtn.type="button";row.appendChild(check);row.appendChild(hintBtn);
  if(day.video&&q.vt!=null){var vBtn=el("button","ghost","🎬 이 문제 영상 풀이");vBtn.type="button";
   vBtn.onclick=function(){var c=videoCtl[day.id];if(c)c.seek(q.vt);card.scrollIntoView({behavior:"smooth",block:"start"})};
   row.appendChild(vBtn)}
  qbox.appendChild(row);qbox.appendChild(hint);qbox.appendChild(fb);
  var sol=el("details","ws-sol","<summary>풀이 보기</summary><p>"+esc(q.sol)+"</p>");qbox.appendChild(sol);
  var hi=0;
  hintBtn.onclick=function(){hint.style.display="block";hint.textContent="힌트 "+Math.min(hi+1,q.hints.length)+"/"+q.hints.length+": "+q.hints[Math.min(hi,q.hints.length-1)];hi++};
  function doCheck(){
   var r=grade(q,input.value);
   if(r===null){fb.className="ws-fb bad";fb.textContent="답을 적거나, 모르면 “모름”이라고 적어도 돼요. 그게 복습으로 들어가요.";return}
   rec.answers[q.id]=input.value;rec.correct[q.id]=r;
   rec.wrong=rec.wrong.filter(function(w){return w.qid!==q.id});
   if(r){fb.className="ws-fb ok";fb.textContent="⭕ 맞았어요! "+q.sol}
   else{fb.className="ws-fb bad";fb.textContent="❌ 아쉬워요. 힌트 보고 한 번 더, 그래도 안 되면 풀이를 열어보세요. 내일·3일 뒤·7일 뒤 복습에 넣었어요.";
    rec.wrong.push({qid:q.id,due:[addDays(1),addDays(3),addDays(7)]})}
   if(Object.keys(rec.correct).length===day.qs.length&&!rec.doneAt)rec.doneAt=fmtDate(new Date());
   st[day.id]=rec;save(st);updateProg();
  }
  check.onclick=doCheck;
  input.addEventListener("keydown",function(e){if(e.key==="Enter")doCheck()});
  if(rec.correct[q.id]!==undefined){fb.className="ws-fb "+(rec.correct[q.id]?"ok":"bad");fb.textContent=rec.correct[q.id]?"⭕ 맞혔던 문제예요.":"❌ 복습 예정 문제예요. 다시 풀어보세요."}
  card.appendChild(qbox);
 });
 card.appendChild(el("p","help",esc(day.source||"")+" 틀린 것만 내일·3일 뒤·7일 뒤 다시 나와요."));
 updateProg();box.appendChild(card);
}
function init(){
 var home=document.getElementById("home");if(!home||document.getElementById("ws-fold"))return;
 var style=document.createElement("style");style.textContent=css;document.head.appendChild(style);
 var det=document.createElement("details");det.className="fold";det.id="ws-fold";
 det.style.setProperty("--fc","var(--c-safe)");det.setAttribute("aria-label","오늘의 학습지");
 var st=load(),doneDays=WORKSHEETS.filter(function(d){return st[d.id]&&st[d.id].doneAt}).length;
 det.innerHTML="<summary>📝 오늘의 학습지<span class='fsub'>전기기사 실기 + 산업안전 실기 · 매일 15분 · 완료 "+doneDays+"/"+WORKSHEETS.length+"일</span></summary>";
 var body=el("div","fbody");
 body.appendChild(el("p","help","2027 제1회 실기(4/18)까지 두 과목만 파요. 실제 실기 기출문제식으로 내요. 공식은 보여주니 숫자만 대입하고, 막히면 문제마다 영상 풀이 구간으로 바로 점프해요."));
 var list=el("div");body.appendChild(list);
 WORKSHEETS.slice().reverse().forEach(function(day){renderDay(day,list)});
 det.appendChild(body);
 var teach=home.querySelector('details[aria-label="teach 수업"]');
 if(teach)home.insertBefore(det,teach);else home.appendChild(det);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
