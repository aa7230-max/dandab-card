const C="dandab-v38";
const ASSETS=["./","index.html","widget.html","game.html","manifest.webmanifest","icon-192.png","icon-512.png"];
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
    const timer=setTimeout(()=>{fromCache().then(finish);},timeoutMs);
    network.then(r=>{clearTimeout(timer);finish(r);})
      .catch(()=>{clearTimeout(timer);fromCache().then(m=>finish(m||new Response("오프라인 상태예요. 인터넷 연결을 확인해 주세요.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}})));});
  }));
});
