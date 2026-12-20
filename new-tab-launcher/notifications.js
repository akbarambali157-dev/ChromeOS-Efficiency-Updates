(function(){
'use strict';
var $=function(id){return document.getElementById(id);},items=[],busy=false;
function status(message,error){$('notificationStatus').textContent=message||'';$('notificationStatus').className='notification-status'+(error?' err':'');}
function load(){
 return new Promise(function(resolve,reject){
  chrome.storage.local.get('launcherNotifications',function(saved){
   if(chrome.runtime.lastError){reject(new Error('Could not load notification history.'));return;}
   items=Array.isArray(saved.launcherNotifications)?saved.launcherNotifications:[];
   render();resolve(items);
  });
 });
}
function save(next){
 return new Promise(function(resolve,reject){
  chrome.storage.local.set({launcherNotifications:next},function(){
   if(chrome.runtime.lastError){reject(new Error('Could not save notification changes.'));return;}
   items=next;render();resolve();
  });
 });
}
function render(){
 var root=$('notificationList'),filter=$('notificationFilter').value;root.textContent='';
 var shown=items.filter(function(n){
  if(filter==='unread')return !n.read;
  if(filter==='error')return n.level==='error'||n.level==='warning';
  if(filter==='workspace')return n.category==='workspace';
  if(filter==='device')return n.category==='device';
  if(filter==='marketplace')return n.category==='marketplace';
  return true;
 });
 var unread=items.filter(function(n){return !n.read;}).length;
 $('notificationCount').textContent=items.length+' saved · '+unread+' unread';
 if(!shown.length){var p=document.createElement('p');p.className='notification-empty';p.textContent=items.length?'No notifications match this filter.':'No notifications yet. Workspace activity will appear here.';root.appendChild(p);return;}
 shown.forEach(function(n){
  var card=document.createElement('article');card.className='notification-card '+(n.read?'read':'unread')+' '+(n.level||'info');
  var rail=document.createElement('span');rail.className='notification-marker';rail.setAttribute('aria-hidden','true');
  var body=document.createElement('div');body.className='notification-body';
  var top=document.createElement('div');top.className='notification-top';
  var title=document.createElement('h2');title.textContent=String(n.title||'Launcher update');
  var time=document.createElement('time');time.dateTime=new Date(Number(n.createdAt)||Date.now()).toISOString();time.textContent=new Date(Number(n.createdAt)||Date.now()).toLocaleString();
  top.appendChild(title);top.appendChild(time);
  var message=document.createElement('p');message.textContent=String(n.message||'');
  var meta=document.createElement('div');meta.className='notification-meta';meta.textContent=(n.category||'general')+' · '+(n.source||'Launcher')+' · '+(n.level||'info');
  body.appendChild(top);body.appendChild(message);body.appendChild(meta);
  var actions=document.createElement('div');actions.className='notification-card-actions';
  var read=document.createElement('button');read.type='button';read.className='ghost';read.textContent=n.read?'Mark unread':'Mark read';
  read.addEventListener('click',function(){mutate(n.id,{read:!n.read});});
  var remove=document.createElement('button');remove.type='button';remove.className='ghost';remove.textContent='Dismiss';
  remove.addEventListener('click',function(){mutate(n.id,null,true);});
  actions.appendChild(read);actions.appendChild(remove);card.appendChild(rail);card.appendChild(body);card.appendChild(actions);root.appendChild(card);
 });
}
function mutate(id,patch,remove){
 if(busy)return;busy=true;
 var next=items.map(function(n){if(n.id!==id)return n;if(remove)return null;return Object.assign({},n,patch||{});}).filter(Boolean);
 save(next).then(function(){status(remove?'Notification dismissed.':'Notification updated.');}).catch(function(e){status(e.message,true);}).then(function(){busy=false;});
}
function updateNativeButton(){
 var button=$('enableDesktopNotifications');if(!button)return;
 chrome.permissions.contains({permissions:['notifications']},function(granted){
  if(chrome.runtime.lastError){button.textContent='Desktop alerts unavailable';button.disabled=true;return;}
  button.textContent=granted?'Desktop alerts enabled':'Enable desktop alerts';
  button.setAttribute('aria-pressed',String(!!granted));
 });
}
$('enableDesktopNotifications').addEventListener('click',function(){
 var button=$('enableDesktopNotifications');button.disabled=true;
 chrome.permissions.request({permissions:['notifications']},function(granted){
  if(chrome.runtime.lastError){status('Could not request desktop alert permission: '+chrome.runtime.lastError.message,true);button.disabled=false;updateNativeButton();return;}
  if(!granted)status('Desktop alerts were not enabled. In-app notification history remains available.');
  else status('Desktop alerts enabled. Your saved notification history is unchanged.');
  button.disabled=false;updateNativeButton();
 });
});
updateNativeButton();
$('notificationFilter').addEventListener('change',render);
$('markAllRead').addEventListener('click',function(){
 if(busy)return;busy=true;save(items.map(function(n){return Object.assign({},n,{read:true});})).then(function(){status('All notifications marked as read.');}).catch(function(e){status(e.message,true);}).then(function(){busy=false;});
});
$('clearNotifications').addEventListener('click',function(){
 if(busy||!items.length)return;if(!confirm('Clear all saved notification history on this device? This cannot be undone.'))return;
 busy=true;save([]).then(function(){status('Notification history cleared.');}).catch(function(e){status(e.message,true);}).then(function(){busy=false;});
});
if(chrome.storage&&chrome.storage.onChanged)chrome.storage.onChanged.addListener(function(changes,area){if(area==='local'&&changes.launcherNotifications){items=Array.isArray(changes.launcherNotifications.newValue)?changes.launcherNotifications.newValue:[];render();}});
load().catch(function(e){status(e.message,true);});
})();
