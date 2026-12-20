(function(){
'use strict';
var ALARM='launcherDriveBackupDaily';
function ensure(){chrome.storage.local.get('launcherDriveBackupEnabled',function(d){if(d.launcherDriveBackupEnabled===true)chrome.alarms.get(ALARM,function(a){if(!a)chrome.alarms.create(ALARM,{delayInMinutes:1440,periodInMinutes:1440});});});}
chrome.alarms.onAlarm.addListener(function(a){if(a&&a.name===ALARM&&self.LauncherDriveBackup)self.LauncherDriveBackup.run('scheduled').catch(function(){});});
chrome.runtime.onStartup.addListener(ensure);
chrome.runtime.onInstalled.addListener(function(details){if(details&&details.reason==='install')chrome.storage.local.set({launcherRecoveryCheckPending:true});ensure();});
})();
