/* Consent-bound bridge between the local Claude page and the paired companion tab. */
(function(g){
'use strict';
var lastMessageId='',lastFileId='',ready=false,pendingMessage=null,pendingFile=null;
function get(keys){return new Promise(function(resolve,reject){chrome.storage.local.get(keys,function(value){if(chrome.runtime.lastError)return reject(new Error(chrome.runtime.lastError.message));resolve(value||{});});});}
function set(values){return new Promise(function(resolve,reject){chrome.storage.local.set(values,function(){if(chrome.runtime.lastError)return reject(new Error(chrome.runtime.lastError.message));resolve();});});}
function settings(){return get(['ccCompanionSettings']).then(function(value){return value.ccCompanionSettings||{allowPhoneMessages:false,sendAssistantReplies:false};});}
function sendAssistant(text){
 var content=String(text||'').trim().slice(0,4000);if(!content)return Promise.resolve(false);
 return settings().then(function(config){if(!config.sendAssistantReplies)return false;var id='assistant-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,6);return set({ccCompanionOutbox:{id:id,text:content,createdAt:Date.now()}}).then(function(){return true;});});
}
function notify(title,detail,level,key){if(g.CCNotifications)g.CCNotifications.add({title:title,detail:detail,level:level||'info',source:'companion',dedupeKey:key||''}).catch(function(){});}
function emitMessage(message){
 if(!message||!message.id||message.id===lastMessageId)return Promise.resolve(false);
 if(!ready){pendingMessage=message;return Promise.resolve(false);}
 lastMessageId=message.id;
 return settings().then(function(config){
  if(config.allowPhoneMessages){g.dispatchEvent(new CustomEvent('cc-companion-message',{detail:{id:message.id,text:String(message.text||'').slice(0,4000),createdAt:message.createdAt||Date.now()}}));notify('Message received from your iPhone','A paired-phone message was handed to Claude because you enabled that permission.','info','phone-message:'+message.id);}
  else notify('Phone message received','A paired phone sent a message, but permission to start Claude requests is off. Open Phone Companion on the laptop to review permissions.','warning','phone-message-blocked:'+message.id);
  return set({ccCompanionLastInboxDelivered:String(message.id)}).then(function(){return new Promise(function(resolve){chrome.storage.local.remove('ccCompanionInbox',function(){resolve(true);});});});
 }).catch(function(e){notify('Phone message not handed to Claude','The companion permission could not be checked. No assistant request was started. '+String(e&&e.message||'').slice(0,180),'warning','phone-message-settings-error');return false;});
}
function emitFile(file){
 if(!file||!file.id||file.id===lastFileId)return Promise.resolve(false);
 if(!ready){pendingFile=file;return Promise.resolve(false);}
 lastFileId=file.id;
 g.dispatchEvent(new CustomEvent('cc-companion-file',{detail:file}));
 notify('File received from your iPhone','A file is ready for you to save or import into the current project.','info','phone-file:'+file.id);
 return set({ccCompanionLastFileDelivered:String(file.id)}).then(function(){return true;}).catch(function(){return false;});
}
function onStorage(changes,area){
 if(area!=='local')return;
 if(changes.ccCompanionInbox&&changes.ccCompanionInbox.newValue)emitMessage(changes.ccCompanionInbox.newValue);
 if(changes.ccCompanionIncomingFile&&changes.ccCompanionIncomingFile.newValue)emitFile(changes.ccCompanionIncomingFile.newValue);
}
if(chrome&&chrome.storage&&chrome.storage.onChanged)chrome.storage.onChanged.addListener(onStorage);
function activate(){
 ready=true;var message=pendingMessage,file=pendingFile;pendingMessage=null;pendingFile=null;
 return get(['ccCompanionInbox','ccCompanionIncomingFile','ccCompanionLastInboxDelivered','ccCompanionLastFileDelivered']).then(function(v){
  if(!message&&v.ccCompanionInbox&&v.ccCompanionInbox.id!==v.ccCompanionLastInboxDelivered)message=v.ccCompanionInbox;
  if(!file&&v.ccCompanionIncomingFile&&v.ccCompanionIncomingFile.id!==v.ccCompanionLastFileDelivered)file=v.ccCompanionIncomingFile;
  return Promise.all([message?emitMessage(message):false,file?emitFile(file):false]);
 }).catch(function(e){notify('Phone companion inbox unavailable','Pending phone messages or files could not be checked. '+String(e&&e.message||'').slice(0,180),'warning','phone-inbox-load-error');});
}
g.CCCompanionBridge=Object.freeze({sendAssistant:sendAssistant,getSettings:settings,activate:activate,test:Object.freeze({onStorage:onStorage,emitMessage:emitMessage,emitFile:emitFile})});
})(window);
