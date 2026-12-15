const CACHE_NAME='gorilla-mall-offline-v2';
const AFRAME_URL='https://aframe.io/releases/1.7.1/aframe.min.js';

self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE_NAME);
  await cache.addAll(['./','./index.html','./manifest.json']);
  // A-Frame is the only required external runtime. Cache its opaque CDN response too.
  try{
   const request=new Request(AFRAME_URL,{mode:'no-cors'});
   const response=await fetch(request);
   if(response && (response.ok || response.type==='opaque')) await cache.put(request,response);
  }catch(error){console.warn('A-Frame could not be cached during install',error);}
  await self.skipWaiting();
 })());
});

self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const names=await caches.keys();
  await Promise.all(names.filter(name=>name!==CACHE_NAME).map(name=>caches.delete(name)));
  await self.clients.claim();
 })());
});

self.addEventListener('fetch',event=>{
 const request=event.request;
 const url=new URL(request.url);
 if(request.method!=='GET')return;
 if(url.origin===self.location.origin || url.href===AFRAME_URL){
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE_NAME);
   const cached=await cache.match(request);
   if(cached)return cached;
   try{
    const response=await fetch(request);
    if(response && (response.ok || response.type==='opaque'))cache.put(request,response.clone());
    return response;
   }catch(error){
    if(cached)return cached;
    throw error;
   }
  })());
 }
});
