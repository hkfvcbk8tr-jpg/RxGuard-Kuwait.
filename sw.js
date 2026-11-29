/* Cache only public static files. No prescription, report, query or patient data. */
const CACHE="rxguard-static-2026-11-29-pwa1";
const FILES=["/","/app-shell.js","/manifest.webmanifest","/icons/icon-192.png","/icons/icon-512.png","/icons/maskable-512.png","/icons/apple-touch-icon.png","/clinical/rxnorm-matcher.js","/clinical/evidence-matcher.js","/clinical/official-references.js","/clinical/rxnorm-index.json","/clinical/evidence-index.json","/reporting/reporting-client.js"];
const allowed=new Set(FILES);
self.addEventListener("install",e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);await c.addAll(FILES.map(x=>new Request(x,{cache:"reload"})));})()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith("rxguard-static-")&&k!==CACHE)await caches.delete(k);await self.clients.claim();})()));
self.addEventListener("fetch",e=>{
 const q=e.request,u=new URL(q.url);
 if(q.method!=="GET"||u.origin!==self.location.origin||u.search||!allowed.has(u.pathname))return;
 e.respondWith((async()=>{
  try{const r=await fetch(q,{cache:"no-store"});if(r.ok||r.status<500)return r;}catch{}
  const c=await caches.open(CACHE),r=await c.match(u.pathname);
  if(!r)return new Response("Offline resource unavailable",{status:503});
  if(e.clientId){const client=await self.clients.get(e.clientId);client?.postMessage({type:"RX_CACHED_CONTENT"});}
  if(q.mode==="navigate"){const html=(await r.text()).replace("<html lang=\"en\">","<html lang=\"en\" data-rx-offline=\"true\">");return new Response(html,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}});}
  return r;
 })());
});