'use strict';
var CACHE='launcher-companion-v1';
var CORE=['./','./index.html','./companion.css','./companion.js','./manifest.webmanifest','./icon.svg'];
self.addEventListener('install',function(event){event.waitUntil(caches.open(CACHE).then(function(cache){return cache.addAll(CORE);}));self.skipWaiting();});
self.addEventListener('activate',function(event){event.waitUntil(caches.keys().then(function(keys){return Promise.all(keys.filter(function(k){return k!==CACHE;}).map(function(k){return caches.delete(k);}));}).then(function(){return self.clients.claim();}));});
self.addEventListener('fetch',function(event){
 var request=event.request;if(request.method!=='GET')return;
 var url=new URL(request.url);if(url.origin!==self.location.origin)return;
 if(url.pathname.indexOf('/api/')>=0)return;
 event.respondWith(fetch(request).then(function(response){if(response.ok){var copy=response.clone();caches.open(CACHE).then(function(cache){cache.put(request,copy);});}return response;}).catch(function(){return caches.match(request).then(function(cached){return cached||new Response('Offline. Reconnect to use the phone companion.',{status:503,headers:{'Content-Type':'text/plain'}});});})); 
});