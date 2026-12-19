/* 전기기사 실기 · 기출 분석 수업 (teach 수업 확장)
   - 주제 선정: 단답카드 실기 기출(2023년 1회~2026년 3회, 12회 224문항)을 주제별로 세어 자주 나온 순서로 골랐어요.
   - 그림: 모두 KS 기호로 새로 그린 SVG (teach/svg, gichul/svg). 교재·복원 자료 그림은 옮기지 않았어요.
   - 퀴즈 결과는 teach 수업의 복습 일정(dandab-teach-v1)에 함께 쌓여요. */
(function(){
"use strict";
var KEY="dandab-teach-v1";
var L=[
{id:"pf",title:"역률 개선과 콘덴서 용량",freq:"최근 12회 중 12회 · 관련 37문항",
 why:"가장 자주 나와요. 콘덴서 용량을 구하는 계산이 거의 매회 나오고, 효과·부속기기 서술도 함께 나와요.",
 concept:["역률 cosθ = P ÷ S. 유도성 부하(전동기 등)는 늦은 무효전력 Q를 써서 역률이 낮아져요.","콘덴서는 앞선 무효전력을 만들어 Q를 상쇄해요. P는 그대로이고 Q와 S, 그리고 전류가 줄어요.","전류가 줄면 선로 손실(I²R)과 전압강하가 줄고, 같은 변압기로 부하를 더 걸 수 있어요."],
 figs:[{src:"teach/svg/pf-triangle.svg",cap:"전력 삼각형으로 보는 역률 개선",notes:["밑변 P(유효전력)는 개선 전후가 같아요.","세로 Q₁ 중에서 콘덴서 Qc만큼 빠지고 Q₂가 남아요.","빗변 S가 S₁에서 S₂로 줄고, 각 θ가 작아질수록 역률이 좋아져요."]}],
 formulas:[["Qc = P(tanθ₁ − tanθ₂)","가장 기본 식. tanθ = √(1 − cos²θ) ÷ cosθ"],["Qc = P(√(1−cos²θ₁)/cosθ₁ − √(1−cos²θ₂)/cosθ₂)","역률만 주어질 때 그대로 대입"],["부하가 여럿이면 ΣP, ΣQ 먼저","Q = P × tanθ를 부하마다 구해 더한 뒤 계산"],["손실 감소율 = 1 − (cosθ₁ ÷ cosθ₂)²","손실은 전류 제곱, 전류는 역률에 반비례"]],
 steps:["P와 처음 역률로 tanθ₁을 구해요.","목표 역률로 tanθ₂를 구해요.","P × (tanθ₁ − tanθ₂)를 계산해요.","단위는 kVA(=kVar)로 적어요. 표준용량을 고르라면 계산값보다 큰 값이에요."],
 memo:[["역률 개선 효과","전력손실 감소 · 전압강하 감소 · 설비용량 여유 증가 · 전기요금 절감"],["직렬리액터","제5고조파 억제. 이론상 콘덴서 용량의 4 %, 실제로는 여유를 둬 6 %"],["방전코일","콘덴서를 끊은 뒤 남은 전하를 방전해 감전·재투입 과전압을 막아요"],["과보상(진상)의 문제","모선 전압 상승 · 고조파 왜곡 확대 · 보호계전기 오동작"]],
 example:{ref:"2025년 3회 4번",q:"역률 0.8, 75 kW 부하에 역률 0.6, 55 kW 부하를 추가했다. 합성 역률을 95 %로 개선할 콘덴서 용량[kVA]은?",sol:"P = 75 + 55 = 130 kW\nQ = 75 × 0.6/0.8 + 55 × 0.8/0.6 = 129.58 kVar\nQc = 129.58 − 130 × √(1 − 0.95²)/0.95 = 86.85 kVA"},
 quiz:[{q:"300 kW, 역률 0.6 부하를 역률 0.8로 개선할 콘덴서 용량[kVA]은?",ans:175,tol:0.5,unit:"kVA",why:"300 × (0.8/0.6 − 0.6/0.8) = 300 × (1.333 − 0.75) = 175"},
       {q:"콘덴서에 직렬리액터를 다는 주된 이유는?",opts:["제5고조파 억제","잔류전하 방전","과전압 차단","역률 측정"],a:0,why:"직렬리액터는 제5고조파를 줄여요. 잔류전하 방전은 방전코일의 역할이에요."},
       {q:"직렬리액터 용량은 실제로 콘덴서 용량의 몇 %로 하나요?",ans:6,tol:0.01,unit:"%",why:"이론 4 %(5고조파 공진 조건)에 여유를 둬 6 %로 해요."},
       {q:"역률을 0.8에서 1.0으로 개선하면 선로 손실은 처음의 몇 %가 되나요?",ans:64,tol:0.5,unit:"%",why:"손실 ∝ 1/cos²θ → (0.8/1.0)² = 0.64 → 64 %"}]},

{id:"rx",title:"수전설비 결선도 읽기 · 계기용 변성기",freq:"결선도 12회 중 8회 · 변성기 12회 중 9회",
 why:"단선 결선도의 ①~⑧ 이름 쓰기, MOF 변류비·변성비 고르기, CT·PT 취급 주의가 번갈아 나와요.",
 concept:["22.9 kV-Y 수전은 '끊고(DS) → 지키고(LA·PF) → 재고(MOF) → 차단하고(CB) → 나눠 쓴다(COS·변압기)' 순서로 읽어요.","CT는 큰 전류를 5 A로, PT는 높은 전압을 110 V로 낮춰 계기·계전기에 보내요.","OCR이 과전류를 감지하면 트립코일(TC)이 CB를 끊어요."],
 figs:[{src:"gichul/svg/e26-3-18-q.svg",cap:"3상 4선식 22.9 kV 수전설비 단선 결선도 (2026년 3회 18번)",notes:["① 단로기(DS): 부하전류가 없을 때만 개폐해요.","② 피뢰기(LA): 이상전압을 대지로 흘려요.","③ MOF: 전력량계용 CT·PT를 한 함에 넣은 것이에요.","④ PT, ⑤ VS(전압계 전환), ⑥ AS(전류계 전환)","⑦ COS(컷아웃 스위치), ⑧ 아래 원에 줄 3개 → 단상 3선식"]}],
 formulas:[["MOF 변류비: I₁ = 수전용량 ÷ (√3 × 22.9) × 여유율","여유율 1.25~1.5 → 표준값(10·15·20·30·40·50…)에서 고름"],["MOF 변성비: 22,900 ÷ √3 = 13,221 V → 13,200/110 V","Y결선 PT는 상전압이 걸려요"],["CT 2차 전류 = 1차 전류 × 5 ÷ CT 1차 정격",""],["계통 최고전압: 공칭 22.9 kV ↔ 25.8 kV","계산이 아닌 규정값"]],
 steps:["수전용량[kVA] ÷ (√3 × 22.9 kV)로 1차 전류를 구해요.","문제의 여유율을 곱해요.","표준 1차 정격에서 '가장 가까운 값' 또는 '큰 값' 중 문제가 말한 쪽을 골라요.","답은 '20/5'처럼 1차/2차로 적어요."],
 memo:[["DS·CB 조작 순서","투입: DS → CB / 차단: CB → DS (DS는 부하전류를 끊지 못해요)"],["CT 2차 개방 금지","1차 전류가 모두 여자전류가 되어 2차에 고전압 → 절연 파괴. 교체 전 2차 단락"],["PT 2차 단락 금지","과전류로 소손 → 2차에 퓨즈"],["OCGR","지락 과전류 계전기. 영상전류로 지락을 감지"],["PF(전력퓨즈)","단락전류 차단. 재투입이 안 돼 교체해야 해요"]],
 example:{ref:"2025년 3회 9번",q:"22.9 kV-Y, 수전용량 750 kVA. MOF 변류비(여유 25 %, 가장 가까운 값)와 변성비는?",sol:"I = 750 ÷ (√3 × 22.9) × 1.25 = 23.64 A → 20/5\nE = 22.9 ÷ √3 = 13.22 kV → 13,200/110"},
 quiz:[{q:"통전 중 CT 2차 기기를 바꿀 때 가장 먼저 할 일은?",opts:["2차측 단락","2차측 개방","1차측 접지","PT 퓨즈 제거"],a:0,why:"2차를 열면 고전압이 생겨요. 먼저 단락해요."},
       {q:"수전설비를 정전할 때 먼저 여는 것은?",opts:["CB","DS","LA","PT"],a:0,why:"DS는 부하전류를 끊지 못해요. CB로 먼저 끊고 DS를 열어요."},
       {q:"22.9 kV-Y, 1,000 kVA 수전. MOF CT 1차 전류(여유 1.5배)를 계산하면 몇 A인가요?",ans:37.82,tol:0.05,unit:"A",why:"1,000 ÷ (√3 × 22.9) × 1.5 = 37.82 A → 표준 40/5"},
       {q:"22.9 kV 계통의 최고전압은 몇 kV인가요?",ans:25.8,tol:0.01,unit:"kV",why:"규정값 25.8 kV예요."}]},

{id:"tr",title:"변압기 결선 · 효율 · 병렬운전",freq:"결선 12회 중 8회 · 효율·손실 5회 · 병렬운전 3회",
 why:"△-Y 결선 완성, V결선 출력·이용률 계산, 최대효율 조건, 병렬운전 조건 쓰기가 단골이에요.",
 concept:["△-Y는 2차 중성점을 접지할 수 있어 22.9 kV 수전용 변압기에 많이 써요. 1·2차 위상차는 30°예요.","△-△에서 1대가 고장 나면 남은 2대로 V결선 운전을 해요.","철손은 부하와 상관없이 일정하고, 동손은 부하율의 제곱에 비례해요."],
 figs:[{src:"gichul/svg/e26-2-05-a4.svg",cap:"△-Y 결선 (2026년 2회 5번 답안)",notes:["위 1차: 코일 끝을 다음 코일 시작에 이어 고리(△)를 만들어요.","아래 2차: 같은 쪽 끝을 한 점에 묶어 중성점 N을 뽑아요(Y)."]},
      {src:"teach/svg/v-connection.svg",cap:"V결선: 단상 변압기 2대로 3상 공급",notes:["△에서 한 변이 빠진 모양이에요.","출력은 √3 × 1대 용량이라 2대 합의 86.6 %만 써요."]}],
 formulas:[["V결선 출력 P_V = √3 P₁",""],["이용률 = √3 P₁ ÷ 2P₁ = 0.866 (86.6 %)","2대 용량 대비"],["출력비 = √3 P₁ ÷ 3P₁ = 0.577 (57.7 %)","△(3대) 대비"],["효율 η = 출력 ÷ (출력 + 철손 + 동손)","동손 = m² × 전부하 동손"],["최대효율 조건: 철손 = 동손 → m = √(Pᵢ ÷ Pc)",""],["전압변동률 ε = p cosθ + q sinθ","p: %저항강하, q: %리액턴스강하"]],
 steps:["부하율 m과 역률로 출력 = m × 용량 × cosθ를 구해요.","동손은 m² × 전부하 동손, 철손은 그대로 더해요.","η = 출력 ÷ (출력 + 손실) × 100"],
 memo:[["병렬운전 조건(단상)","극성이 같을 것 · 권수비와 1·2차 정격전압이 같을 것 · %임피던스가 같을 것 · 저항과 리액턴스 비가 같을 것"],["3상 추가 조건","상회전 방향과 각변위가 같을 것"],["병렬운전 안 되는 조합","△-△와 △-Y, Y-Y와 △-Y (각변위 30° 차이)"],["△-△ 특징","제3고조파가 △ 안에서 순환해 파형이 좋아요. 1대 고장 시 V결선 가능"]],
 example:{ref:"기본 유형",q:"단상 100 kVA 변압기 2대를 V결선했을 때 3상 출력[kVA]은?",sol:"P_V = √3 × 100 = 173.2 kVA (이용률 86.6 %)"},
 quiz:[{q:"단상 50 kVA 변압기 2대로 V결선했다. 3상 출력[kVA]은?",ans:86.6,tol:0.1,unit:"kVA",why:"√3 × 50 = 86.6 kVA"},
       {q:"철손 1 kW, 전부하 동손 4 kW인 변압기가 최대효율이 되는 부하율[%]은?",ans:50,tol:0.1,unit:"%",why:"m = √(1/4) = 0.5 → 50 %"},
       {q:"병렬운전할 수 없는 조합은?",opts:["△-△와 △-Y","△-△와 Y-Y","△-Y와 △-Y","Y-△와 Y-△"],a:0,why:"△-△와 △-Y는 각변위가 30° 달라 순환전류가 흘러요."},
       {q:"V결선의 출력비(△ 3대 대비)는 몇 %인가요?",ans:57.7,tol:0.1,unit:"%",why:"√3/3 = 0.577"}]},

{id:"la",title:"피뢰기(LA)의 역할과 특성",freq:"최근 12회 중 6회",
 why:"피뢰기 구비조건·정격전압·제한전압 정의를 쓰는 서술형으로 나와요. 접지·피뢰는 2027 출제기준에 새로 강조됐어요.",
 concept:["피뢰기는 뇌서지·개폐서지 같은 이상전압이 오면 대지로 방전해, 기기에 걸리는 전압을 제한전압 이하로 눌러요.","서지가 지나간 뒤 계속 흐르려는 전류(속류)를 끊고 원래 상태로 돌아와요.","요즘은 갭이 없는 산화아연(ZnO) 피뢰기를 주로 써요."],
 figs:[{src:"teach/svg/la-install.svg",cap:"피뢰기 설치 위치와 동작 특성",notes:["① 피뢰기는 지킬 기기(변압기) 가까이에서 선로와 대지 사이에 달아요.","② 점선: 피뢰기가 없으면 서지가 그대로 기기에 걸려요.","굵은 선: 충격방전개시전압에서 방전을 시작하고, 기기에는 제한전압만 남아요."]}],
 formulas:[["피뢰기 접지저항 10 Ω 이하","KEC 341.14"],["22.9 kV-Y 정격전압: 변전소 21 kV · 배전선로 18 kV","교재 표와 대조하세요"],["공칭방전전류: 변전소 10 kA · 선로 5 kA · 배전 2.5 kA",""]],
 steps:["정의 문제는 '무엇이 · 어떤 값' 두 요소를 꼭 넣어요.","정격전압 = 속류를 차단할 수 있는 최고 교류전압(실효값)","제한전압 = 방전 중 피뢰기 양단에 남는 충격전압(파고값)"],
 memo:[["구비조건","충격방전개시전압이 낮을 것 · 제한전압이 낮을 것 · 상용주파 방전개시전압이 높을 것 · 속류 차단능력이 클 것 · 방전내량이 클 것"],["충격방전개시전압","피뢰기가 방전을 시작하는 충격파 전압의 최저값"],["설치 장소(KEC 341.13)","발·변전소 가공전선 인입구·인출구 · 배전용 변압기의 고압·특고압측 · 고압·특고압 가공전선로에서 공급받는 수용장소 인입구 · 가공전선로와 지중전선로가 접속되는 곳"],["서지흡수기(SA)","VCB 같은 진공 개폐기의 개폐서지에서 몰드변압기·전동기를 지켜요"]],
 example:{ref:"서술형 유형",q:"피뢰기의 정격전압과 제한전압을 설명하시오.",sol:"정격전압: 속류를 차단할 수 있는 최고의 상용주파 교류전압(실효값)\n제한전압: 방전 중 피뢰기 단자 사이에 남는 충격전압(파고값)"},
 quiz:[{q:"피뢰기 구비조건으로 틀린 것은?",opts:["상용주파 방전개시전압이 낮을 것","제한전압이 낮을 것","충격방전개시전압이 낮을 것","속류 차단능력이 클 것"],a:0,why:"상용주파 방전개시전압은 높아야 해요. 평소 전압에서 방전하면 안 되니까요."},
       {q:"피뢰기 접지저항은 몇 Ω 이하인가요?",ans:10,tol:0.01,unit:"Ω",why:"KEC 341.14: 10 Ω 이하"},
       {q:"방전 중 피뢰기 양단에 남는 충격전압을 무엇이라 하나요?",opts:["제한전압","정격전압","충격방전개시전압","공칭전압"],a:0,why:"제한전압이에요. 낮을수록 기기를 잘 지켜요."},
       {q:"22.9 kV-Y 배전선로용 피뢰기 정격전압은 몇 kV인가요?",ans:18,tol:0.01,unit:"kV",why:"배전선로 18 kV, 변전소 21 kV예요."}]}
];

function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function st(){var t;try{t=JSON.parse(localStorage.getItem(KEY))}catch(e){}if(!t||typeof t!=="object")t={};t.lessons=t.lessons||[];t.wrong=t.wrong||{};t.reviews=t.reviews||{};t.log=t.log||[];return t}
function rec(id,q,ok){var T=st(),now=Date.now();if(ok)delete T.wrong[id];else T.wrong[id]=(T.wrong[id]||0)+1;
 var p=T.reviews[id],iv=ok?Math.min(30,p?p.iv*2:1):1;T.reviews[id]={iv:iv,due:now+iv*864e5,q:q};
 T.log.push({at:now,id:id,ok:!!ok});if(T.log.length>300)T.log=T.log.slice(-300);try{localStorage.setItem(KEY,JSON.stringify(T))}catch(e){}}
function mix(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function num(v){return parseFloat(String(v).replace(/,/g,"").replace(/[^0-9.\-]/g,""))}
var CSS=".te-figs img{display:block;width:100%;max-width:640px;height:auto;background:#fff;border:1px solid var(--line);border-radius:10px;margin:4px 0}"
 +".te-list{margin:4px 0;padding-left:20px;line-height:1.7}.te-chips{display:flex;flex-wrap:wrap;gap:8px}.te-chips button{text-align:left;border:1px solid var(--line);background:var(--surface);border-radius:12px;padding:8px 12px}"
 +".te-chips small{display:block;color:var(--muted);font-size:12px}.te-f{font-family:inherit;font-weight:700}.te-pre{white-space:pre-line}";

function render(l){
 var h='<div class="teachq"><b>📘 '+esc(l.title)+'</b><span>'+esc(l.freq)+'</span><span>'+esc(l.why)+'</span></div>';
 h+='<div class="teachq"><b>1. 핵심 개념</b><ul class="te-list">'+l.concept.map(function(x){return '<li>'+esc(x)+'</li>'}).join("")+'</ul></div>';
 h+='<div class="teachq te-figs"><b>2. 그림으로 이해하기</b>'+l.figs.map(function(f){return '<span>'+esc(f.cap)+'</span><img src="'+esc(f.src)+'" alt="'+esc(f.cap)+'" loading="lazy"><ul class="te-list">'+f.notes.map(function(n){return '<li>'+esc(n)+'</li>'}).join("")+'</ul>'}).join("")+'</div>';
 h+='<div class="teachq"><b>3. 공식 · 계산법</b><ul class="te-list">'+l.formulas.map(function(f){return '<li><span class="te-f">'+esc(f[0])+'</span>'+(f[1]?' — '+esc(f[1]):"")+'</li>'}).join("")+'</ul>'
   +'<span><b>푸는 순서</b></span><ol class="te-list">'+l.steps.map(function(s){return '<li>'+esc(s)+'</li>'}).join("")+'</ol></div>';
 h+='<div class="teachq"><b>4. 꼭 외울 것</b><ul class="te-list">'+l.memo.map(function(m){return '<li><b>'+esc(m[0])+'</b>: '+esc(m[1])+'</li>'}).join("")+'</ul></div>';
 h+='<div class="teachq"><b>5. 기출 예제 · '+esc(l.example.ref)+'</b><span>'+esc(l.example.q)+'</span><details><summary>풀이 보기</summary><p class="te-pre">'+esc(l.example.sol)+'</p></details>'
   +'<a class="ghost" href="gichul/" style="font-weight:800">✍️ 실기 기출 풀이에서 더 풀기</a></div>';
 h+='<h3>6. 바로 채점 퀴즈</h3>'+l.quiz.map(function(q,i){
   var id="te-"+l.id+"-"+i;
   if(q.opts)return '<div class="teachq" data-te="'+i+'"><b>Q'+(i+1)+'. '+esc(q.q)+'</b><div class="opts">'+mix(q.opts.map(function(o,k){return k})).map(function(k){return '<button type="button" data-k="'+k+'">'+esc(q.opts[k])+'</button>'}).join("")+'</div><p class="msg" role="status"></p></div>';
   return '<div class="teachq" data-te="'+i+'"><b>Q'+(i+1)+'. '+esc(q.q)+'</b><div class="row"><input type="text" inputmode="decimal" placeholder="숫자만 ('+esc(q.unit||"")+')" style="flex:1" aria-label="답"><button type="button" class="ghost">채점</button></div><p class="msg" role="status"></p></div>';
 }).join("");
 h+='<p class="teachsrc">출처: 단답카드 실기 기출(2023년 1회~2026년 3회) 주제 분석 · KEC · Q-Net 전기기사 출제기준(2027~2029). 표의 수치는 시험 전 교재·법령과 대조하세요.</p>';
 return h;
}
function bind(l,out){
 out.querySelectorAll("[data-te]").forEach(function(box){
  var i=+box.getAttribute("data-te"),q=l.quiz[i],id="te-"+l.id+"-"+i,msg=box.querySelector(".msg");
  function done(ok,ans){rec(id,q.q,ok);msg.className="msg "+(ok?"ok":"err");msg.textContent=(ok?"✅ 정답이에요. ":"❌ 정답은 "+ans+"예요. 내일 복습에 넣었어요. ")+q.why}
  if(q.opts){box.querySelectorAll(".opts button").forEach(function(b){b.onclick=function(){
    var k=+b.getAttribute("data-k");box.querySelectorAll(".opts button").forEach(function(x){x.disabled=true;if(+x.getAttribute("data-k")===q.a)x.classList.add("ok")});
    if(k!==q.a)b.classList.add("bad");done(k===q.a,"「"+q.opts[q.a]+"」")}})}
  else{var inp=box.querySelector("input"),btn=box.querySelector("button");
    var go=function(){var v=num(inp.value);if(!isFinite(v)){msg.className="msg err";msg.textContent="숫자를 적어 주세요.";return}done(Math.abs(v-q.ans)<=(q.tol||0.01),q.ans+" "+(q.unit||""))};
    btn.onclick=go;inp.addEventListener("keydown",function(e){if(e.key==="Enter")go()})}
 });
}
function init(){
 var out=document.getElementById("teach-out");if(!out||document.getElementById("teach-elec"))return;
 var s=document.createElement("style");s.textContent=CSS;document.head.appendChild(s);
 var box=document.createElement("div");box.id="teach-elec";box.className="teachq";
 box.innerHTML='<b>📘 전기기사 실기 · 기출 분석 수업</b><span class="teachsrc">최근 12회(2023년 1회~2026년 3회) 실기 기출 224문항을 주제별로 세어, 자주 나온 주제부터 그림·공식·외울 것·퀴즈로 묶었어요.</span>'
  +'<div class="te-chips">'+L.map(function(l){return '<button type="button" data-l="'+l.id+'">'+esc(l.title)+'<small>'+esc(l.freq)+'</small></button>'}).join("")+'</div>';
 out.parentNode.insertBefore(box,out);
 box.querySelectorAll("[data-l]").forEach(function(b){b.onclick=function(){
  var l=L.filter(function(x){return x.id===b.getAttribute("data-l")})[0];if(!l)return;
  out.innerHTML=render(l);bind(l,out);out.scrollIntoView({behavior:"smooth",block:"start"});
  var T=st();T.lessons.unshift({at:Date.now(),subject:"elec",scope:l.title,goal:"기출 분석 수업",ids:[]});T.lessons=T.lessons.slice(0,30);try{localStorage.setItem(KEY,JSON.stringify(T))}catch(e){}
 }});
}
window.TEACH_ELEC=L;window.TEACH_ELEC_RENDER=render;
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
