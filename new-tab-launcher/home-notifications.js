(function(){
'use strict';
var button=document.getElementById('homeNotificationButton');
var count=document.getElementById('homeNotificationCount');
var lastNoticeAt=Date.now(),toast=null,toastTimer=null;
if(!button||!count||!window.CCNotifications)return;
var refreshing=false;
function openCentre(){var target=chrome.runtime.getURL('claude-app.html?view=notifications');chrome.tabs.create({url:target},function(){if(chrome.runtime.lastError)button.title='Could not open notifications: '+chrome.runtime.lastError.message;});}
function showToast(item){if(!item||Number(item.createdAt)<=lastNoticeAt)return;lastNoticeAt=Number(item.createdAt);if(!toast){toast=document.createElement('div');toast.className='home-notification-toast';toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');document.body.appendChild(toast);toast.addEventListener('click',openCentre);}toast.textContent=String(item.title||'New workspace notification')+(item.detail?' · '+String(item.detail).slice(0,180):'');toast.hidden=false;if(toastTimer)clearTimeout(toastTimer);toastTimer=setTimeout(function(){if(toast)toast.hidden=true;},6500);}
function onNotificationChange(){window.CCNotifications.list().then(function(items){var newest=items.filter(function(x){return !x.read;}).sort(function(a,b){return Number(b.createdAt)-Number(a.createdAt);})[0];showToast(newest);render();}).catch(function(error){console.warn('Could not refresh launcher notifications:',error&&error.message||error);});}
function render(){
 if(refreshing)return;
 refreshing=true;
 window.CCNotifications.list().then(function(items){
  var unread=items.filter(function(item){return !item.read;}).length;
  count.textContent=unread>99?'99+':String(unread);
  button.setAttribute('aria-label',unread+' unread notifications. Open notifications.');
  button.title=unread+' unread notification'+(unread===1?'':'s');
 }).catch(function(error){
  count.textContent='!';
  button.setAttribute('aria-label','Notification storage unavailable. Open notification workspace.');
  console.warn('Home notification summary unavailable:',error&&error.message||error);
 }).then(function(){refreshing=false;});
}
button.addEventListener('click',openCentre);
window.CCNotifications.subscribe(render);
window.addEventListener('cc-notifications-change',onNotificationChange);
chrome.storage.onChanged.addListener(function(changes,area){if(area==='local'&&changes.ccNotifications)onNotificationChange();});
document.addEventListener('visibilitychange',function(){if(!document.hidden)render();});
render();
})();
