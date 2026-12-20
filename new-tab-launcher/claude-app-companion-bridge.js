/* Consent-bound bridge between the local Claude page and the paired companion tab. */
(function(g){
'use strict';
var lastMessageId='',lastFileId='';
function get(keys){return new Promise(function(resolve,reject){chrome.storage.local.get(keys,function(value){if(chrome.runtime.lastError)return reject(new Error(chrome.runtime.lastError.message));resolve(value||{});});});}
function set(values){return new Promise(function(resolve,reject){chrome.storage.local.set(values,function(){if(chrome.runtime.lastError)return reject(new Error(chrome.runtime.lastError.message));resolve();});});}
function settings(){return get(['ccCompanionSettings']).then(function(value){return value.ccCompanionSettings||{allowPhoneMessages:false,sendAssistantReplies:false};});}
function sendAssistant(text){
 var content=String(text||'').trim().slice(0,4000);if(!content)return Promise.resolve(false);
 return settings().then(function(config){if(!config.sendAssistantReplies)return false;var id='assistant-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,6);return set({ccCompanionOutbox:{id:id,text:content,createdAt:Date.now()}}).then(function(){return true;});});
}
function notify(title,detail,level,key){if(g.CCNotifications)g.CCNotifications.add({title:title,detail:detail,level:level||'info',source:'companion',dedupeKey:key||''}).catch(function(){});}
function onStorage(changes,area){
 if(area!=='local')return;
 if(changes.ccCompanionInbox&&changes.ccCompanionInbox.newValue){
  var message=changes.ccCompanionInbox.newValue;if(message.id&&message.id!==lastMessageId){lastMessageId=message.id;settings().then(function(config){if(config.allowPhoneMessages){g.dispatchEvent(new CustomEvent('cc-companion-message',{detail:{id:message.id,text:String(message.text||'').slice(0,4000),createdAt:message.createdAt||Date.now()}}));notify('Message received from your iPhone','A paired-phone message was handed to Claude because you enabled that permission.','info','phone-message:'+message.id);}else notify('Phone message received','A paired phone sent a message, but permission to start Claude requests is off. Open Phone Companion on the laptop to review permissions.','warning','phone-message-blocked:'+message.id);}).catch(function(){notify('Phone message not handed to Claude','The companion permission could not be checked. No assistant request was started.','warning','phone-message-settings-error');});}
 }
 if(changes.ccCompanionIncomingFile&&changes.ccCompanionIncomingFile.newValue){
  var file=changes.ccCompanionIncomingFile.newValue;if(file.id&&file.id!==lastFileId){lastFileId=file.id;g.dispatchEvent(new CustomEvent('cc-companion-file',{detail:file}));notify('File received from your iPhone','A file is ready for you to save or import into the current project.','info','phone-file:'+file.id);}
 }
}
if(chrome&&chrome.storage&&chrome.storage.onChanged)chrome.storage.onChanged.addListener(onStorage);
g.CCCompanionBridge=Object.freeze({sendAssistant:sendAssistant,getSettings:settings,test:Object.freeze({onStorage:onStorage})});
})(window);
