/* PRYNCE BIBLE custom worker.
 * Wix reserves /sw.js for its own worker, so this file uses a project-specific name.
 * Precache the complete child-friendly app shell; keep full Bible downloads in IndexedDB.
 */
const SHELL_CACHE="prynce-bible-shell-v13";
const API_CACHE="prynce-bible-api-v1";
const SHELL=[
 "./","./index.html","./styles.css","./app.js",
 "./edition-catalog.js","./faith-workspace.js","./rooted-inspired.js",
 "./study-tools.js","./inspiration.js","./global-editions.js",
 "./easy-mode.css","./easy-mode.js","./home-experience.css","./home-experience.js",
 "./manifest.json","./assets/prynce-bible.svg"
];
self.addEventListener("install",event=>event.waitUntil(
 caches.open(SHELL_CACHE).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting())
));
self.addEventListener("activate",event=>event.waitUntil(
 caches.keys().then(keys=>Promise.all(
  keys.filter(key=>key.startsWith("prynce-bible-shell-")&&key!==SHELL_CACHE).map(key=>caches.delete(key))
 )).then(()=>self.clients.claim())
));
self.addEventListener("fetch",event=>{
 const request=event.request;
 if(request.method!=="GET")return;
 const url=new URL(request.url);
 // Small public catalogue/book/chapter responses are cache-first for low-data use.
 // Full /complete.json translation downloads remain in IndexedDB, not Cache Storage.
 if(url.origin==="https://bible.helloao.org"&&url.pathname.startsWith("/api/")&&url.pathname.endsWith(".json")&&!url.pathname.includes("/complete")){
  event.respondWith((async()=>{
   const cache=await caches.open(API_CACHE);
   const cached=await cache.match(request);
   const catalogue=url.pathname.endsWith("/available_translations.json");
   if(cached&&!catalogue)return cached;
   try{
    const fresh=await fetch(request);
    if(fresh?.ok)await cache.put(request,fresh.clone());
    return fresh;
   }catch(error){if(cached)return cached;throw error;}
  })());
  return;
 }
 if(url.origin!==self.location.origin)return;
 if(request.mode==="navigate"){
  event.respondWith((async()=>{
   const cache=await caches.open(SHELL_CACHE);
   try{
    const fresh=await fetch(request);
    if(fresh?.ok)await cache.put("./index.html",fresh.clone());
    return fresh;
   }catch{return (await cache.match("./index.html"))||(await cache.match("./"));}
  })());
  return;
 }
 event.respondWith((async()=>{
  const cache=await caches.open(SHELL_CACHE);
  const cached=await cache.match(request);
  const asset=request.destination==="script"||request.destination==="style"||url.pathname.endsWith(".js")||url.pathname.endsWith(".css");
  if(asset){
   try{
    const fresh=await fetch(request);
    if(fresh?.ok&&fresh.type==="basic")await cache.put(request,fresh.clone());
    return fresh;
   }catch{if(cached)return cached;throw new Error("Offline app asset unavailable: "+url.pathname);}
  }
  if(cached)return cached;
  const response=await fetch(request);
  if(response?.ok&&response.type==="basic")await cache.put(request,response.clone());
  return response;
 })());
});
