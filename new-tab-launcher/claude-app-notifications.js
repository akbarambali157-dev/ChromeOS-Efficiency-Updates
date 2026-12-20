/* Shared notification client for Claude and extension pages. */
(function(g){
'use strict';
function add(payload){
 payload=payload&&typeof payload==='object'?payload:{};
 var message={type:'launcherNotificationAdd',notification:{
  title:String(payload.title||'Launcher update').replace(/\s+/g,' ').trim().slice(0,100),
  message:String(payload.message||'').replace(/\s+/g,' ').trim().slice(0,500),
  category:String(payload.category||'general').slice(0,32),
  level:['info','success','warning','error'].indexOf(payload.level)>=0?payload.level:'info',
  source:String(payload.source||'Claude workspace').slice(0,60)
 }};
 if(!message.notification.message)return Promise.reject(new Error('Notification message is empty.'));
 return new Promise(function(resolve,reject){
  if(!g.chrome||!chrome.runtime||!chrome.runtime.sendMessage)return reject(new Error('Extension notification service is unavailable.'));
  chrome.runtime.sendMessage(message,function(result){
   var err=chrome.runtime.lastError;
   if(err)return reject(new Error('Notification service unavailable: '+err.message));
   if(!result||result.ok!==true)return reject(new Error(result&&result.message||'Notification could not be saved.'));
   resolve(result);
   if(!payload.skipWhatsApp&&g.CCConnectors&&typeof g.CCConnectors.alertForNotification==='function')g.CCConnectors.alertForNotification(payload).catch(function(error){add({title:'WhatsApp alert was not sent',message:error&&error.message||'The optional WhatsApp alert could not be delivered.',category:'whatsapp',level:'error',skipWhatsApp:true,source:'Connector hub'}).catch(function(){});});
  });
 });
}
g.CCNotifications=Object.freeze({add:add});
})(window);
