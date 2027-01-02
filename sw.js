const C="dandab-v109";
const ASSETS=["./","index.html","widget.html","game.html","integrations.js","clover-sync.js","machines/m.js","machines/obj.js","worksheets.js","teach-elec.js","restore/","restore/index.html","gichul/","gichul/index.html","manifest.webmanifest","icon-192.png","icon-512.png"];
self.addEventListener("install",e=>{
  e.waitUntil(caches.open(C).then(c=>Promise.allSettled(ASSETS.map(a=>c.add(a)))));
  self.skipWaiting();
});
self.addEventListener("activate",e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  if(/\/media\/[^/]+\.b64\.txt$/.test(new URL(e.request.url).pathname))return; // 영상 b64는 캐시에 쌓지 않음
  const isNav=e.request.mode==="navigate";
  const timeoutMs=isNav?4000:6000;
  const network=fetch(e.request).then(r=>{
    if(r&&(r.ok||r.type==="opaque")){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp)).catch(()=>{});}
    return r;
  });
  const fromCache=()=>caches.match(e.request,{ignoreSearch:true})
    .then(m=>m||(isNav?caches.match("index.html"):undefined));
  e.respondWith(new Promise(resolve=>{
    let done=false;
    const finish=v=>{if(!done&&v){done=true;resolve(v);}};
    // 느린 네트워크에서 무한 대기하지 않도록, 제한 시간이 지나면 캐시본을 먼저 보여준다.
    // 네트워크 요청은 계속 진행되어 캐시를 최신으로 갱신한다.
    const timer=setTimeout(()=>{fromCache().then(finish);},timeoutMs);
    network.then(r=>{clearTimeout(timer);finish(r);})
      .catch(()=>{clearTimeout(timer);fromCache().then(m=>finish(m||new Response("오프라인 상태예요. 인터넷 연결을 확인해 주세요.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}})));});
  }));
});
