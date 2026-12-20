(function(){
'use strict';
var button=document.getElementById('homeNotificationButton');
var count=document.getElementById('homeNotificationCount');
if(!button||!count||!window.CCNotifications)return;
var refreshing=false;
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
button.addEventListener('click',function(){
 var target=chrome.runtime.getURL('claude-app.html?view=notifications');
 chrome.tabs.create({url:target},function(){
  if(chrome.runtime.lastError){button.title='Could not open notifications: '+chrome.runtime.lastError.message;}
 });
});
window.CCNotifications.subscribe(render);
chrome.storage.onChanged.addListener(function(changes,area){if(area==='local'&&changes.ccNotifications)render();});
document.addEventListener('visibilitychange',function(){if(!document.hidden)render();});
render();
})();
