/* Persistent, local-only notification centre for the Claude workspace.
   No web push, remote delivery, or notification permission is used here. */
(function(g){
'use strict';
var KEY='ccNotifications',MAX=100,MAX_TITLE=160,MAX_DETAIL=1200,listeners=[];
function clean(value,max){return String(value==null?'':value).replace(/[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f]/g,' ').slice(0,max);}
function storageGet(){return new Promise(function(resolve,reject){try{chrome.storage.local.get([KEY],function(data){if(chrome.runtime.lastError){reject(new Error(chrome.runtime.lastError.message||'Notification storage is unavailable.'));return;}resolve(Array.isArray(data&&data[KEY])?data[KEY]:[]);});}catch(e){reject(e);}});}
function storageSet(items){return new Promise(function(resolve,reject){try{chrome.storage.local.set({[KEY]:items.slice(0,MAX)},function(){if(chrome.runtime.lastError){reject(new Error(chrome.runtime.lastError.message||'Notification could not be saved.'));return;}resolve(items.slice(0,MAX));});}catch(e){reject(e);}});}
function emit(items){listeners.slice().forEach(function(fn){try{fn(items.slice());}catch(ignore){}});try{g.dispatchEvent(new CustomEvent('cc-notifications-change',{detail:{unread:items.filter(function(x){return !x.read;}).length}}));}catch(ignore){}}
function list(){return storageGet().then(function(items){return items.filter(function(x){return x&&typeof x.id==='string';}).sort(function(a,b){return Number(b.createdAt)-Number(a.createdAt);}).slice(0,MAX);});}
function add(input){input=input&&typeof input==='object'?input:{};return list().then(function(items){
 var now=Date.now(),key=clean(input.dedupeKey,160);
 if(key){var prior=items.find(function(x){return x.dedupeKey===key&&now-Number(x.createdAt)<60000;});if(prior)return prior;}
 var item={id:'notice-'+now.toString(36)+'-'+Math.random().toString(36).slice(2,7),title:clean(input.title||'Workspace notice',MAX_TITLE),detail:clean(input.detail||'',MAX_DETAIL),level:['info','success','warning','error'].indexOf(input.level)>=0?input.level:'info',source:clean(input.source||'workspace',80),dedupeKey:key,createdAt:now,read:false};
 return storageSet([item].concat(items).slice(0,MAX)).then(function(saved){emit(saved);return item;});
 });}
function update(id,change){return list().then(function(items){var found=false,next=items.map(function(x){if(x.id!==id)return x;found=true;return Object.assign({},x,change);});if(!found)return items;return storageSet(next).then(function(saved){emit(saved);return saved;});});}
function markRead(id){return update(String(id),{read:true});}
function markAllRead(){return list().then(function(items){return storageSet(items.map(function(x){return Object.assign({},x,{read:true});})).then(function(saved){emit(saved);return saved;});});}
function dismiss(id){return list().then(function(items){var next=items.filter(function(x){return x.id!==String(id);});return storageSet(next).then(function(saved){emit(saved);return saved;});});}
function clearRead(){return list().then(function(items){var next=items.filter(function(x){return !x.read;});return storageSet(next).then(function(saved){emit(saved);return saved;});});}
function subscribe(fn){if(typeof fn!=='function')return function(){};listeners.push(fn);return function(){listeners=listeners.filter(function(x){return x!==fn;});};}
function shareWhatsApp(item){var body=[item&&item.title||'My Launcher update',item&&item.detail||''].filter(Boolean).join(' — ').slice(0,1000),url='https://wa.me/?text='+encodeURIComponent(body);return new Promise(function(resolve,reject){try{chrome.tabs.create({url:url},function(tab){if(chrome.runtime.lastError){reject(new Error('Could not open WhatsApp.'));return;}resolve(tab);});}catch(e){reject(e);}});}
g.CCNotifications=Object.freeze({list:list,add:add,markRead:markRead,markAllRead:markAllRead,dismiss:dismiss,clearRead:clearRead,subscribe:subscribe,shareWhatsApp:shareWhatsApp,test:Object.freeze({clean:clean,maxItems:MAX,maxTitle:MAX_TITLE,maxDetail:MAX_DETAIL})});
})(window);
