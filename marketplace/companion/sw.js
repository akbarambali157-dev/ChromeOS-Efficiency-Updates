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
self.addEventListener('push',function(event){
 var data={title:'Claude task finished',body:'Your laptop AI workspace has finished a task.',url:'/companion/'};
 try{if(event.data){var parsed=event.data.json();data=Object.assign(data,parsed||{});}}catch(ignore){}
 event.waitUntil(self.registration.showNotification(String(data.title||'Claude task finished'),{
  body:String(data.body||'Your laptop AI workspace has finished a task.'),
  icon:'./icon.svg',badge:'./icon.svg',tag:'launcher-agent-complete',renotify:false,
  data:{url:String(data.url||'/companion/')}
 }));
});
self.addEventListener('notificationclick',function(event){
 event.notification.close();
 var target=new URL(event.notification.data&&event.notification.data.url||'/companion/',self.location.origin).href;
 event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(function(list){
  for(var i=0;i<list.length;i++){if(list[i].url.indexOf(self.location.origin)===0){list[i].focus();return list[i].navigate(target);}}
  return clients.openWindow(target);
 }));
});
