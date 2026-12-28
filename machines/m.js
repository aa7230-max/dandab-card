/* 🔧 기계 그림 보기 — 설명·문제에 기계 이름이 나오면 옆에 그림 버튼을 붙이고,
   누르면 큰 그림 + 번호별 부품 설명 + 네이버·구글 이미지 검색을 보여줘요.
   그림은 이 앱에서 직접 그린 단순화 SVG예요(실제 사진은 검색 버튼으로). */
(function(){
"use strict";
if(window.DDMach)return;
var cs=document.currentScript,BASE=(cs&&cs.src||"").replace(/[^\/]*$/,"");
function P(n,d){return{n:n,d:d}}
var M=[
{id:"forklift",name:"지게차",re:/지게차|포크\s?리프트/,img:"m-forklift.svg",
 note:"주요 방호장치: 헤드가드, 백레스트, 전조등·후미등, 좌석안전띠",
 parts:[P("헤드가드","떨어지는 화물에서 운전자를 지키는 지붕이에요. 강도는 최대하중의 2배(4톤을 넘으면 4톤)인 등분포정하중을 견디고, 상부틀 구멍의 폭·길이는 16cm 미만이에요."),
  P("백레스트","들어 올린 화물이 운전석 쪽으로 넘어와 떨어지지 않게 막는 받침이에요."),
  P("마스트","포크를 올리고 내리는 기둥이에요."),
  P("포크","팔레트나 화물을 떠받치는 갈퀴예요."),
  P("리프트 체인","포크를 들어 올리는 체인이에요. 작업 시작 전 점검 대상이에요."),
  P("카운터웨이트(평형추)","앞쪽 화물 무게와 균형을 맞춰 앞으로 넘어지지 않게 해요."),
  P("운전석·좌석안전띠","운전자 자리예요. 넘어질 때 튕겨 나가지 않게 좌석안전띠를 매요."),
  P("전조등·후미등","어두운 곳에서도 앞뒤를 볼 수 있게 갖추는 등이에요.")]},
{id:"tug",name:"구내운반차",re:/구내\s?운반차/,img:"m-tug.svg",
 note:"갖출 것: 제동장치, 경음기, 방향지시기, 전조등·후미등(작업장 조명이 충분하면 전조등·후미등은 예외). 그림은 견인형 예시예요.",
 parts:[P("운전석","운전자가 앉는 자리예요."),P("핸들","방향을 바꾸는 조향 장치예요."),
  P("적재함","화물을 싣는 짐칸이에요."),
  P("제동장치","달리다 멈추고, 멈춘 상태를 유지하는 브레이크예요."),
  P("경음기","주변 사람에게 알리는 경적이에요."),
  P("방향지시기","운전석이 차 실내에 있으면 좌우에 한 개씩 갖춰요."),
  P("전조등","앞을 비추는 등이에요."),P("후미등","뒤에서 차를 알아볼 수 있게 하는 등이에요."),
  P("연결장치","피견인차(뒤에 끄는 차)를 이을 때 쓰는 고리예요. 견인에 맞는 것을 써요.")]},
{id:"press",name:"프레스",re:/프레스/,img:"m-press.svg",
 note:"방호장치 종류: 광전자식, 양수조작식, 가드식, 손쳐내기식, 수인식",
 parts:[P("플라이휠","돌면서 에너지를 모아 두는 큰 바퀴예요."),
  P("클러치·브레이크","플라이휠 힘을 크랭크에 잇거나 끊고, 슬라이드를 세워요."),
  P("크랭크축","회전을 슬라이드의 위아래 운동으로 바꿔요."),
  P("슬라이드(램)","위아래로 움직이며 금형을 누르는 부분이에요."),
  P("상형(위 금형)","슬라이드에 붙은 위쪽 금형이에요."),
  P("하형(아래 금형)","볼스터에 고정한 아래쪽 금형이에요. 손이 들어가는 위험한 곳이에요."),
  P("볼스터","하형을 고정하는 받침판이에요."),
  P("광전자식 방호장치","빛줄기를 손이나 몸이 가리면 슬라이드가 멈춰요."),
  P("양수조작식 버튼","두 손으로 동시에 눌러야 작동해서 손이 금형 사이에 못 들어가요."),
  P("풋 페달","발로 작동시키는 페달이에요. 잘못 밟지 않게 U자형 덮개를 씌워요.")]},
{id:"crane",name:"크레인(천장크레인)",re:/천장\s?크레인|(?<!(타워|이동식)\s?)크레인|호이스트/,img:"m-crane.svg",
 note:"방호장치: 과부하방지장치, 권과방지장치, 비상정지장치, 제동장치 (훅에는 해지장치)",
 parts:[P("거더","레일 위를 가로지르는 큰 보예요."),P("새들(주행 장치)","거더 양 끝에서 바퀴로 주행 레일을 따라 움직여요."),
  P("트롤리(횡행 장치)","거더 위를 옆으로 오가며 권상장치를 싣고 다녀요."),
  P("권상장치(드럼)","와이어로프를 감아 화물을 올리고 내려요."),
  P("와이어로프","화물을 매다는 강철 줄이에요. 끊어진 소선, 지름 감소, 꼬임을 점검해요."),
  P("훅","화물을 거는 갈고리예요."),
  P("훅 해지장치","걸어 둔 와이어로프나 슬링이 훅에서 빠지지 않게 막아요."),
  P("권과방지장치","훅이 너무 감겨 올라가 부딪히기 전에 자동으로 멈춰요."),
  P("과부하방지장치","정격하중을 넘는 화물을 들면 동작을 멈춰요."),
  P("펜던트 스위치","운전 조작반이에요. 빨간 비상정지 버튼이 있어요."),
  P("주행 레일","크레인 전체가 앞뒤로 달리는 레일이에요.")]},
{id:"conveyor",name:"컨베이어",re:/컨베이어/,img:"m-conveyor.svg",
 note:"방호장치: 비상정지장치, 역전방지장치, 이탈방지장치, 덮개·울, 건널다리",
 parts:[P("벨트","화물을 실어 나르는 띠예요."),P("헤드 풀리(구동 풀리)","모터 힘으로 벨트를 돌리는 바퀴예요. 말려 들어가기 쉬운 곳이에요."),
  P("테일 풀리","반대쪽 끝에서 벨트를 받치는 바퀴예요."),P("아이들러(롤러)","벨트가 처지지 않게 받치는 작은 롤러예요."),
  P("구동 모터","벨트를 움직이는 전동기예요."),
  P("역전방지장치","경사 컨베이어가 멈출 때 화물 무게로 거꾸로 돌지 않게 막아요(라쳇식, 롤러식, 밴드식, 전기브레이크식)."),
  P("비상정지장치(풀코드 스위치)","줄을 당기면 바로 멈춰요."),
  P("덮개·울","풀리와 벨트가 맞물리는 곳에 손이 들어가지 않게 막아요.")]},
{id:"grinder",name:"연삭기(탁상용)",re:/연삭기|연삭\s?숫돌/,img:"m-grinder.svg",
 note:"작업 시작 전 1분 이상, 숫돌을 바꾼 뒤 3분 이상 시운전해요. 측면용 숫돌이 아니면 옆면을 쓰지 않아요.",
 parts:[P("숫돌","갈아 내는 돌이에요. 최고사용원주속도를 넘겨 돌리지 않아요."),
  P("덮개","숫돌이 깨져 튀는 것을 막아요. 탁상용은 노출 각도 125° 이내예요."),
  P("워크레스트(작업받침대)","공작물을 받치는 대예요. 숫돌과 틈을 3mm 이하로 맞춰요."),
  P("조정편","덮개 위쪽 끝의 조절판이에요. 숫돌과 틈을 10mm 이하로 맞춰요."),
  P("칩 비산방지판","튀는 불꽃·가루에서 눈을 지키는 투명판이에요."),
  P("전동기","숫돌을 돌리는 모터예요."),P("받침대","연삭기를 세워 두는 다리예요.")]},
{id:"injection",name:"사출성형기",re:/사출\s?성형기|사출기/,img:"m-injection.svg",
 note:"방호장치: 게이트가드식 또는 양수조작식(연동 구조). 뜨거운 가열 부위에는 화상 막는 덮개를 씌워요.",
 parts:[P("호퍼","플라스틱 원료 알갱이를 넣는 깔때기예요."),
  P("가열 실린더(히터)","원료를 녹이는 뜨거운 통이에요. 화상 위험이 있어 덮개를 씌워요."),
  P("스크류 구동부","스크류를 돌리고 밀어 녹은 원료를 보내요."),
  P("노즐","녹은 원료를 금형에 쏘아 넣는 끝부분이에요."),
  P("고정판","고정된 쪽 금형을 붙이는 판이에요."),P("금형","제품 모양을 만드는 틀이에요. 끼임 위험이 가장 큰 곳이에요."),
  P("가동판","움직이는 쪽 금형을 붙이고 앞뒤로 움직여요."),
  P("타이바","고정판과 가동판을 잇는 굵은 봉이에요."),
  P("형체 실린더","금형을 닫고 세게 조이는 실린더예요."),
  P("게이트가드(안전문)","문을 열면 기계가 멈추는 연동 구조의 방호문이에요."),
  P("비상정지 버튼","누르면 바로 멈추는 빨간 버튼이에요.")]},
{id:"rollmill",name:"롤러기",re:/롤러기|롤\s?밀/,img:"m-rollmill.svg",
 note:"급정지 거리: 앞 롤 표면속도 30m/min 미만이면 원둘레의 1/3 이내, 30m/min 이상이면 1/2.5 이내",
 parts:[P("앞 롤","작업자 쪽 롤이에요. 두 롤 사이(맞물림점)에 손이 말려 들어가요."),P("뒤 롤","안쪽 롤이에요."),
  P("손조작식 급정지 로프","손으로 당겨 멈춰요. 조작부는 바닥에서 1.8m 이내예요."),
  P("복부조작식 급정지 바","배로 밀어 멈춰요. 높이 0.8m 이상 1.1m 이내예요."),
  P("무릎조작식 급정지 바","무릎으로 밀어 멈춰요. 높이 0.6m 이내예요."),
  P("가드(울)","롤 맞물림점에 손이 닿지 않게 막아요."),P("전동기·감속기","롤을 돌리는 구동부예요.")]},
{id:"saw",name:"둥근톱기계(목재가공용)",re:/둥근\s?톱/,img:"m-saw.svg",
 note:"방호장치: 반발예방장치(분할날 등), 톱날접촉예방장치(덮개)",
 parts:[P("톱날","나무를 자르는 둥근 톱이에요."),
  P("톱날접촉예방장치(덮개)","톱날에 손이 닿지 않게 덮어요."),
  P("분할날","잘린 나무가 톱날을 물어 튀어 오르는 반발을 막아요. 톱 뒷날과 12mm 이내로 두고, 톱 뒷날의 2/3 이상을 덮어요."),
  P("테이블","나무를 올려 미는 작업대예요."),P("덮개 지지대","덮개를 매달아 받치는 팔이에요."),P("전동기","톱날을 돌리는 모터예요.")]},
{id:"boiler",name:"보일러",re:/보일러/,img:"m-boiler.svg",
 note:"방호장치: 압력방출장치, 압력제한스위치, 고저수위조절장치, 화염검출기",
 parts:[P("동체(드럼)","물을 데워 증기를 만드는 통이에요."),P("버너","연료를 태우는 장치예요."),
  P("화염검출기","불꽃이 꺼지면 감지해 연료를 끊어요."),
  P("압력방출장치(안전밸브)","압력이 최고사용압력을 넘기 전에 증기를 내보내요."),
  P("압력계","통 안의 압력을 보여줘요."),
  P("압력제한스위치","압력이 정해진 값을 넘으면 버너 연소를 멈춰요."),
  P("수면계","통 안의 물 높이를 보여주는 유리관이에요."),
  P("고저수위조절장치","물이 너무 적거나 많으면 경보를 울리고 급수·연소를 조절해요."),
  P("급수펌프","보일러에 물을 넣는 펌프예요."),P("연도(굴뚝)","연소 가스가 나가는 길이에요.")]},
{id:"robot",name:"산업용 로봇",re:/로봇/,img:"m-robot.svg",
 note:"운전 중 위험 방지: 높이 1.8m 이상 울타리(방책), 안전매트나 광전자식 감지기",
 parts:[P("매니퓰레이터(로봇 팔)","관절로 움직이는 팔이에요. 움직이는 범위 안이 위험 구역이에요."),
  P("엔드이펙터(그리퍼)","팔 끝에서 물건을 잡는 손이에요."),P("베이스","로봇을 바닥에 고정하는 받침이에요."),
  P("제어반","로봇을 움직이는 컨트롤러예요."),
  P("티치 펜던트","로봇에 동작을 가르치는(교시) 휴대 조작기예요. 비상정지 버튼이 있어요."),
  P("방책(울타리)","사람이 들어가지 못하게 둘러싼 울타리예요. 높이 1.8m 이상이에요."),
  P("출입문 연동장치","문을 열면 로봇이 멈추게 하는 장치예요."),
  P("비상정지 버튼","누르면 바로 멈춰요.")]},
{id:"lift",name:"리프트(건설용)",re:/(?<!포크\s?)리프트/,img:"m-lift.svg",
 note:"방호장치: 과부하방지장치, 권과방지장치, 비상정지장치, 제동장치. 조속기와 출입문 연동장치도 갖춰요.",
 parts:[P("마스트","운반구가 오르내리는 기둥(가이드)이에요."),P("운반구(케이지)","사람이나 화물을 싣는 칸이에요."),
  P("구동장치(랙·피니언)","톱니바퀴로 마스트의 톱니막대를 타고 오르내려요."),
  P("권과방지장치","운반구가 끝 높이를 넘어 올라가지 않게 멈춰요."),
  P("과부하방지장치","정격하중을 넘게 실으면 움직이지 않게 해요."),
  P("비상정지장치","누르면 바로 멈춰요."),
  P("출입문 연동장치","문이 열려 있으면 움직이지 않게 해요."),
  P("완충기","바닥에 부딪힐 때 충격을 줄이는 스프링이에요."),
  P("낙하방지장치(조속기)","속도가 너무 빨라지면 붙잡아 떨어지지 않게 해요."),
  P("방호울","아래쪽에 사람이 들어가지 못하게 두른 울타리예요.")]}
];
var CSS=".mc-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}"+
".mc-row .mc-lb{font-size:13px;font-weight:700;opacity:.75}"+
".mc-chip{display:inline-flex;align-items:center;gap:6px;border:2px solid var(--line,#d0d5db);background:var(--card,var(--surface,#fff));color:var(--ink,var(--text,#111));border-radius:12px;padding:4px 10px 4px 4px;font:inherit;font-size:14px;font-weight:700;min-height:44px;cursor:pointer}"+
".mc-chip img{width:56px;height:40px;object-fit:contain;background:#fff;border-radius:8px;border:1px solid #e3e6ea}"+
".mc-find{border:2px solid var(--line,#d0d5db);background:var(--soft,var(--card,#fff));color:var(--ink,var(--text,#111));border-radius:10px;padding:8px 12px;font:inherit;font-size:14px;font-weight:700;min-height:44px;cursor:pointer}"+
".mc-back{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:99999;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:16px}"+
".mc-box{background:var(--card,var(--surface,#fff));color:var(--ink,var(--text,#111));border-radius:16px;max-width:620px;width:100%;padding:16px;box-shadow:0 10px 40px rgba(0,0,0,.35)}"+
".mc-hd{display:flex;align-items:center;justify-content:space-between;gap:8px}.mc-hd h3{margin:0;font-size:20px}"+
".mc-x{border:0;background:none;font-size:24px;min-width:44px;min-height:44px;cursor:pointer;color:inherit}"+
".mc-big{display:block;width:100%;height:auto;background:#fff;border:1px solid #e3e6ea;border-radius:12px;margin:10px 0}"+
".mc-note{font-size:14px;line-height:1.5;background:rgba(242,201,76,.18);border-radius:10px;padding:8px 10px;margin:6px 0 10px}"+
".mc-parts{list-style:none;margin:0;padding:0}.mc-parts li{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-top:1px solid var(--line,#e3e6ea)}"+
".mc-n{flex:none;width:24px;height:24px;border-radius:50%;background:#d64545;color:#fff;font-size:13px;font-weight:800;display:flex;align-items:center;justify-content:center;margin-top:2px}"+
".mc-pt{flex:1;font-size:15px;line-height:1.55}.mc-pt b{display:block}"+
".mc-q{flex:none;font-size:13px;text-decoration:none;border:1px solid var(--line,#d0d5db);border-radius:8px;padding:6px 8px;color:inherit;min-height:36px;display:inline-flex;align-items:center}"+
".mc-sr{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.mc-sr a{flex:1;min-width:140px;text-align:center;text-decoration:none;font-weight:800;border-radius:10px;padding:10px 12px;min-height:44px;color:#fff}"+
".mc-sr .nv{background:#03c75a}.mc-sr .gg{background:#4285f4}"+
".mc-in{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:10px 12px;border:2px solid var(--line,#d0d5db);border-radius:10px;background:var(--card,#fff);color:inherit}"+
".mc-help{font-size:13px;opacity:.75;line-height:1.5;margin:6px 0 0}";
function css(){if(document.getElementById("mc-css"))return;var s=document.createElement("style");s.id="mc-css";s.textContent=CSS;document.head.appendChild(s)}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function nv(q){return"https://search.naver.com/search.naver?where=image&query="+encodeURIComponent(q)}
function gg(q){return"https://www.google.com/search?tbm=isch&q="+encodeURIComponent(q)}
function find(t){t=String(t||"");var out=[];M.forEach(function(m){var r=t.search(m.re);if(r>=0)out.push({m:m,i:r})});out.sort(function(a,b){return a.i-b.i});return out.map(function(x){return x.m})}
function stop(e){e.stopPropagation()}
function guard(el){["pointerdown","pointerup","mousedown","mouseup","touchstart","touchend","click"].forEach(function(t){el.addEventListener(t,stop)})}
function short(n){return n.replace(/\(.*\)/,"")}
function chip(m){var b=document.createElement("button");b.type="button";b.className="mc-chip";b.setAttribute("aria-label",m.name+" 그림과 부품 보기");
 b.innerHTML='<img src="'+BASE+m.img+'" alt="" loading="lazy">'+esc(short(m.name));guard(b);b.addEventListener("click",function(){open(m)});return b}
function row(list,label){css();list=(list||[]).slice(0,4);if(!list.length)return null;var d=document.createElement("div");d.className="mc-row";
 d.appendChild(Object.assign(document.createElement("span"),{className:"mc-lb",textContent:label||"🔧 그림으로 보기"}));list.forEach(function(m){d.appendChild(chip(m))});guard(d);return d}
var last=null;
function modal(inner,title){css();close();var bk=document.createElement("div");bk.className="mc-back";bk.setAttribute("role","dialog");bk.setAttribute("aria-modal","true");bk.setAttribute("aria-label",title);
 var bx=document.createElement("div");bx.className="mc-box";bx.innerHTML='<div class="mc-hd"><h3>'+esc(title)+'</h3><button type="button" class="mc-x" aria-label="닫기">✕</button></div>'+inner;bk.appendChild(bx);
 guard(bk);bk.addEventListener("click",function(e){if(e.target===bk)close()});bx.querySelector(".mc-x").addEventListener("click",close);
 document.body.appendChild(bk);last=bk;document.addEventListener("keydown",onKey);bx.querySelector(".mc-x").focus();return bx}
function onKey(e){if(e.key==="Escape")close()}
function close(){if(last){last.remove();last=null;document.removeEventListener("keydown",onKey)}}
function open(m){var q=short(m.name);
 var h='<img class="mc-big" src="'+BASE+m.img+'" alt="'+esc(m.name)+' 단순화 그림, 번호는 아래 부품 목록과 같아요">'+
  '<p class="mc-note">'+esc(m.note)+'</p>'+
  '<div class="mc-sr"><a class="nv" target="_blank" rel="noopener" href="'+nv(q)+'">네이버 이미지 ↗</a><a class="gg" target="_blank" rel="noopener" href="'+gg(q)+'">구글 이미지 ↗</a></div>'+
  '<ol class="mc-parts">'+m.parts.map(function(p,i){return'<li><span class="mc-n">'+(i+1)+'</span><span class="mc-pt"><b>'+esc(p.n)+'</b>'+esc(p.d)+'</span><a class="mc-q" target="_blank" rel="noopener" href="'+nv(q+" "+short(p.n))+'" aria-label="'+esc(p.n)+' 네이버 이미지 검색">🔎 사진</a></li>'}).join("")+'</ol>'+
  '<p class="mc-help">그림은 이해를 돕는 단순화 그림이에요. 실제 모습은 검색 사진으로 확인해 보세요.</p>';
 modal(h,m.name)}
var STOP=/^(다음|다음은|무엇|쓰시오|설명|설명하시오|관한|대한|경우|있는|하는|사항|각각|가지|이상|이하|아래|위의|그림|물음|답하시오|것을|것은|어떤|무엇인지|기준|따른|따라|의한|중|및|또는|등|시|때)$/;
function keyQuery(t){var w=String(t||"").replace(/\([^)]*\)|\[[^\]]*\]/g," ").replace(/[0-9.,:;?!·"'“”‘’\-~%]/g," ").split(/\s+/).filter(function(x){return x.length>=2&&!STOP.test(x)});return w.slice(0,4).join(" ")}
function openFind(text){var ms=find(text),q=ms.length?ms.slice(0,2).map(function(m){return short(m.name)}).join(" "):keyQuery(text);
 var h=(ms.length?'<p class="mc-help">이 문제에 나오는 기계예요. 눌러서 부품을 봐요.</p><div class="mc-row mc-hit"></div>':'<p class="mc-help">이 문제에서 앱에 그림이 있는 기계는 못 찾았어요. 검색어를 고쳐서 사진을 찾아보세요.</p>')+
  '<label class="mc-help" for="mc-qin">검색어 (고칠 수 있어요)</label><input id="mc-qin" class="mc-in" value="'+esc(q)+'">'+
  '<div class="mc-sr"><a class="nv" target="_blank" rel="noopener" href="'+nv(q)+'">네이버 이미지 ↗</a><a class="gg" target="_blank" rel="noopener" href="'+gg(q)+'">구글 이미지 ↗</a></div>';
 var bx=modal(h,"이 문제 그림으로 찾아보기"),hit=bx.querySelector(".mc-hit");if(hit)ms.slice(0,4).forEach(function(m){hit.appendChild(chip(m))});
 var inp=bx.querySelector("#mc-qin"),a=bx.querySelectorAll(".mc-sr a");inp.addEventListener("input",function(){a[0].href=nv(inp.value);a[1].href=gg(inp.value)})}
function findBtn(getText,label){css();var b=document.createElement("button");b.type="button";b.className="mc-find";b.textContent=label||"🖼 이 문제 그림으로 찾아보기";guard(b);
 b.addEventListener("click",function(){openFind(typeof getText==="function"?getText():getText)});return b}
/* 내용이 바뀌는 칸(구름이 설명 등)을 지켜보다가 기계가 나오면 버튼 줄을 붙여요 */
function bind(slot,getText,roots,opt){opt=opt||{};var key="",t=null,mo=new MutationObserver(function(){clearTimeout(t);t=setTimeout(run,300)});
 function run(){var s=typeof slot==="function"?slot():slot;if(!s)return;var ok=!opt.when||opt.when();var ms=ok?find(getText()):[];var k=ms.map(function(m){return m.id}).join(",");
  if(k===key&&s.isConnected&&(s.firstChild||!k))return;key=k;s.innerHTML="";var r=row(ms,opt.label);if(r)s.appendChild(r)}
 roots.forEach(function(r){if(r)mo.observe(r,{childList:true,subtree:true,characterData:true,attributes:!!opt.attrs,attributeFilter:opt.attrs})});run();return run}
/* 구름이 설명 칸과 카드 뒷면은 페이지에 있으면 자동으로 지켜봐요 */
function after(el,id){var s=document.getElementById(id);if(!s){s=document.createElement("div");s.id=id;el.parentNode.insertBefore(s,el.nextSibling)}return s}
function auto(){["ask-out","ask-pout","g-out"].forEach(function(id){var o=document.getElementById(id);if(o)bind(after(o,id+"-mc"),function(){return o.textContent},[o],{label:"🔧 설명에 나온 기계"})});
 var card=document.getElementById("card"),stage=card&&card.closest(".stage");
 if(card&&stage){var parts=["b-q","b-a","b-exp"].map(function(i){return document.getElementById(i)});
  bind(after(stage,"card-mc"),function(){return parts.map(function(e){return e?e.textContent:""}).join(" ")},[card],{attrs:["class"],when:function(){return card.classList.contains("flipped")}})}}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",auto);else auto();
window.DDMach={list:M,find:find,row:row,open:open,openFind:openFind,findBtn:findBtn,bind:bind,close:close};
})();
