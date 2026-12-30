'use strict';
// Scoped to /manila-run/ only. Never clear other applications' caches.
const CACHE='manila-run-pasada-shell-v0.18';
const PREFIX='manila-run-pasada-shell-';
const root=new URL(self.registration.scope);
const shell=new URL('index.html',root).href;
const assets=['index.html','manifest.webmanifest','icons/pasada-192.png','icons/pasada-512.png','icons/pasada-maskable-512.png'].map(p=>new URL(p,root).href);
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
   const cache=await caches.open(CACHE);
   await cache.addAll(assets.map(url=>new Request(url,{cache:'reload'})));
   await self.skipWaiting();
 })());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
   for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
   await self.clients.claim();
 })());
});
function gameNavigation(request,url){
 return request.mode==='navigate'&&(url.pathname===root.pathname||url.pathname===new URL(shell).pathname);
}
async function networkShell(request){
 const cache=await caches.open(CACHE).catch(()=>null);
 try{
   const response=await fetch(request);
   // A successful navigation is the new complete self-contained game. Cache under a stable URL
   // so offline starts work even when the player follows a versioned GitHub Pages link.
   if(response.ok&&response.type!=='opaque'){if(cache)await cache.put(shell,response.clone()).catch(()=>{});return response;}
   const stored=cache?await cache.match(shell):null;return stored||response;
 }catch(error){
   const stored=cache?await cache.match(shell):null;
   if(stored)return stored;
   throw error;
 }
}
async function cachedAsset(request){
 const cache=await caches.open(CACHE).catch(()=>null),saved=cache?await cache.match(request):null;
 if(saved)return saved;
 const response=await fetch(request);
 if(cache&&response.ok&&response.type!=='opaque')await cache.put(request,response.clone()).catch(()=>{});
 return response;
}
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==root.origin||!url.pathname.startsWith(root.pathname))return;
 if(gameNavigation(request,url)){event.respondWith(networkShell(request));return;}
 if(assets.includes(url.href))event.respondWith(cachedAsset(request));
});
