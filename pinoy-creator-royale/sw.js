// No site-wide scope. A version installs only when the entire arcade is ready.
const VERSION='0.13.1', prefix='bardagulan-arcade-', cacheName=prefix+VERSION;
const root=new URL('./',self.location.href);
const files=['index.html','combat.js','icon-192.png','icon-512.png','manifest.webmanifest','quiapo.webp','plaza.webp','kooltos.webp','studio.webp','adventure.webp','stars.webp','guests.webp','glb-viewer.js','kong-tko.glb','faces-a.webp','faces-b.webp','kong-poses.webp'];
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function read(url,timeout){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),timeout);
 try{
  const res=await fetch(url,{signal:ctrl.signal,cache:'no-store',redirect:'error'});
  if(!res.ok||res.type!=='basic')throw Error('Unavailable');
  const bytes=await res.arrayBuffer();
  if(!bytes.byteLength)throw Error('Incomplete');
  if(url.endsWith('index.html')&&!new TextDecoder().decode(bytes).includes('data-build="'+VERSION+'"'))throw Error('Mismatched release');
  if(url.endsWith('combat.js')&&!new TextDecoder().decode(bytes).includes('engine '+VERSION))throw Error('Mismatched engine');
  if(url.endsWith('kong-tko.glb')&&bytes.byteLength!==2010516)throw Error('Mismatched fighter rig');
  if(url.endsWith('glb-viewer.js')&&!new TextDecoder().decode(bytes).includes('viral_'))throw Error('Mismatched animation viewer');
  return new Response(bytes,{headers:{'Content-Type':res.headers.get('Content-Type')||'application/octet-stream'}})
 }finally{clearTimeout(timer)}
}
async function retry(url){
 for(let n=0;n<3;n++){
  try{return await read(url,6000)}catch(err){
   if(n===2)throw err;
   await sleep(250*2**n+Math.random()*160)
  }
 }
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const batch=await Promise.all(files.map(name=>retry(new URL(name,root).href)));
 const cache=await caches.open(cacheName);
 await Promise.all(batch.map((res,i)=>cache.put(new URL(files[i],root).href,res)));
 // Rounds are self-contained once loaded. Make this version available at the
 // next navigation even if other tabs are still playing the previous build.
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);
 await self.clients.claim()
})()));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==root.origin||!url.pathname.startsWith(root.pathname))return;
 const file=url.pathname.slice(root.pathname.length)||'index.html';
 if(!files.includes(file))return;
 const absolute=new URL(file,root).href;
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  const item=await cache.match(absolute);
  if(item)return item;
  try{const replacement=await retry(absolute);await cache.put(absolute,replacement.clone());return replacement}
  catch{return new Response('Reconnect to restore missing game data.',{status:503})}
 })())
});
