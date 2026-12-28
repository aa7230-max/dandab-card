/* 이의 제기 칸 — 문제마다 작게 붙는 메모 칸.
   - 검토 메모(REV): 출처를 찾아 확인한 결과. 고친 문제와 확인이 더 필요한 문제를 적어 둠.
   - 내 메모: 틀린 곳이나 고친 정답을 직접 적어 둠. 이 기기(localStorage)와 구름 연결(dandabObj:<id>)에 저장. */
(function(){
if(window.DDObj)return;
var LK="dandab-obj-v1",SK="dandab-obj-seen",GK="dandab-grum-v1";
var REV={
 "safe-pil-2022-2-07":{s:"fixed",t:"③ 답을 '2시간 이상'에서 '1시간 이상'으로 고쳤어요. 작업내용 변경 시 교육은 일용근로자·1주일 이하 기간제근로자가 1시간 이상, 그 밖의 근로자가 2시간 이상이에요.",src:"산업안전보건법 시행규칙 별표 4"},
 "safe-pil-2017-1-05":{s:"check",t:"문제는 안전계수도 묻는데 풀이에는 와이어로프 사용금지 기준만 있어요. 예전 기준은 달기 와이어로프·달기강선 10 이상, 달기체인·달기훅 5 이상, 달기강대와 달비계 하부·상부 지점은 강재 2.5 이상·목재 5 이상이었어요. 이 조항이 개정됐다는 자료가 있어서 지금 조문은 법제처에서 한 번 더 확인해 주세요.",src:"산업안전보건기준에 관한 규칙 제55조(옛 조문)"}
};
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
function all(){try{return JSON.parse(ls(LK)||"{}")||{}}catch(e){return{}}}
function put(id,o){var m=all();if(o)m[id]=o;else delete m[id];ls(LK,JSON.stringify(m))}
function gcfg(){try{var c=JSON.parse(ls(GK)||ls(GK+"-bak")||"null");return c&&c.u&&c.t?c:null}catch(e){return null}}
function gcall(p,o){var c=gcfg();o=o||{};return fetch(c.u+p,{method:o.method||"GET",headers:{"content-type":"application/json",authorization:"Bearer "+c.t},body:o.body?JSON.stringify(o.body):undefined}).then(function(r){if(!r.ok)throw r.status;return r.json()})}
function push(id,o){if(!gcfg())return Promise.resolve(false);return gcall("/v1/sync",{method:"PUT",body:{items:[{k:"dandabObj:"+id,v:o||{del:1,u:Date.now()},updated:Date.now()}]}}).then(function(){return true},function(){return false})}
var pulled=null;
function pull(){if(pulled)return pulled;if(!gcfg())return pulled=Promise.resolve(false);
 pulled=(async function(){var since=+(ls(SK)||0),g=0,m=all(),ch=false;
  while(g++<40){var r=await gcall("/v1/sync?since="+since),it=r.items||[];
   it.forEach(function(x){if(!x.k||x.k.indexOf("dandabObj:")!==0||!x.v)return;var id=x.k.slice(10),v=x.v,cur=m[id];
    if(!cur||(v.u||0)>(cur.u||0)){if(v.del)delete m[id];else m[id]=v;ch=true}});
   var last=it.length?it[it.length-1].updated:since;if(it.length<500||last===since){since=Math.max(since,last);break}since=last}
  ls(SK,String(since));if(ch){ls(LK,JSON.stringify(m));refresh()}return true})().catch(function(){return false});
 return pulled}
var boxes=[];
function refresh(){boxes=boxes.filter(function(b){return document.contains(b.el)});boxes.forEach(function(b){b.paint()})}
function css(){if(document.getElementById("ob-css"))return;var s=document.createElement("style");s.id="ob-css";s.textContent=
 ".ob{margin:8px 0 4px;border:1px dashed var(--line,#ccd);border-radius:10px;background:transparent;padding:0 10px;font-size:13px}"+
 ".ob>summary{cursor:pointer;list-style:none;min-height:34px;display:flex;align-items:center;gap:6px;color:var(--mut,#667);font-weight:700}"+
 ".ob>summary::-webkit-details-marker{display:none}"+
 ".ob .obt{font-weight:800;border-radius:999px;padding:1px 8px;font-size:12px}"+
 ".ob .obt.fixed{background:#e7f6ec;color:#16794a}.ob .obt.check{background:#fff4dc;color:#9a6200}.ob .obt.mine{background:#e8efff;color:#2c55c9}"+
 ".ob .obr{margin:2px 0 8px;line-height:1.55;color:var(--ink,#222)}.ob .obr small{display:block;color:var(--mut,#667);margin-top:2px}"+
 ".ob textarea{width:100%;box-sizing:border-box;min-height:64px;font:inherit;font-size:14px;padding:8px;border:1px solid var(--line,#ccd);border-radius:8px;background:var(--card,#fff);color:var(--ink,#222)}"+
 ".ob .obb{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:6px 0 10px}"+
 ".ob .obb button,.ob .obb a{border:1px solid var(--line,#ccd);background:var(--soft,#f4f5f8);color:var(--ink,#222);border-radius:8px;padding:5px 10px;font:inherit;font-size:13px;font-weight:700;text-decoration:none;min-height:34px;display:inline-flex;align-items:center}"+
 ".ob .obs{color:var(--mut,#667);font-size:12px}";document.head.appendChild(s)}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
/* box(id, {q: 문제 글}) — <details class="ob"> 하나를 돌려줌 */
function box(id,opt){css();opt=opt||{};var d=document.createElement("details");d.className="ob";
 var sm=document.createElement("summary");d.appendChild(sm);var built=false;
 ["pointerdown","click","keydown"].forEach(function(t){d.addEventListener(t,function(e){e.stopPropagation()})});
 function paint(){var r=REV[id],m=all()[id];
  sm.innerHTML="⚑ 이의 제기"+(r?" <span class='obt "+r.s+"'>"+(r.s==="fixed"?"고친 문제":"확인 필요")+"</span>":"")+(m&&m.t?" <span class='obt mine'>내 메모</span>":"");
  if(built){var ta=d.querySelector("textarea");if(ta&&document.activeElement!==ta)ta.value=m&&m.t||""}}
 function build(){if(built)return;built=true;var r=REV[id],m=all()[id];
  if(r){var p=document.createElement("p");p.className="obr";p.innerHTML="<b>검토</b> "+esc(r.t)+(r.src?"<small>근거: "+esc(r.src)+"</small>":"");d.appendChild(p)}
  var ta=document.createElement("textarea");ta.placeholder="문제나 정답이 틀렸으면 여기에 적어 두세요. 고친 정답도 좋아요. 이 기기와 구름에 저장돼요.";ta.value=m&&m.t||"";ta.setAttribute("aria-label","이의 제기 메모");d.appendChild(ta);
  var bb=document.createElement("div");bb.className="obb";var sv=document.createElement("button"),cl=document.createElement("button"),st=document.createElement("span");sv.type=cl.type="button";sv.textContent="저장";cl.textContent="지우기";st.className="obs";
  var q=String(opt.q||"").replace(/\[동영상\][\s\S]*/,"").replace(/\s+/g," ").slice(0,60),a=document.createElement("a");a.href="https://www.google.com/search?q="+encodeURIComponent(q+" 법령 근거");a.target="_blank";a.rel="noopener";a.textContent="🔎 근거 찾기";
  bb.appendChild(sv);bb.appendChild(cl);bb.appendChild(a);bb.appendChild(st);d.appendChild(bb);
  sv.onclick=function(){var t=ta.value.trim();var o=t?{t:t,u:Date.now()}:null;put(id,o);paint();st.textContent="저장했어요";push(id,o).then(function(ok){st.textContent=ok?"저장했어요 · 구름에도 올렸어요":"이 기기에 저장했어요"})};
  cl.onclick=function(){ta.value="";put(id,null);paint();st.textContent="지웠어요";push(id,null)}}
 d.addEventListener("toggle",function(){if(d.open){build();pull()}});
 paint();boxes.push({el:d,paint:paint});return d}
window.DDObj={box:box,REV:REV,mine:function(id){var m=all()[id];return m&&m.t||""},pull:pull};
})();
