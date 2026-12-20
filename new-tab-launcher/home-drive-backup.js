(function(){
'use strict';
var $=function(id){return document.getElementById(id);},client=$('driveBackupClientId'),opt=$('driveBackupOptIn'),pass=$('driveBackupPassphrase'),file=$('driveBackupFile'),status=$('driveBackupStatus');
if(!client||!opt||!window.LauncherDriveBackup)return;
function say(t,error){status.textContent=t||'';status.className='status'+(error?' err':'');}
function localGet(k){return new Promise(function(resolve){chrome.storage.local.get(k,resolve);});}
function localSet(v){return new Promise(function(resolve,reject){chrome.storage.local.set(v,function(){if(chrome.runtime.lastError)reject(new Error('Could not save Drive backup settings.'));else resolve();});});}
async function refresh(){
 var s=await window.LauncherDriveBackup.status();opt.checked=s.enabled;
 if(!client.value)client.value=s.clientId||'';
 if(s.needsRecoveryCheck)say('This is a fresh installation. Connect the same Google Drive OAuth app to check for an earlier encrypted backup; no previous installation is assumed.');
 else if(s.state&&s.state.status==='success')say('Last verified backup: '+(s.state.fileName||'Drive snapshot')+' · '+new Date(s.state.lastSuccessAt||s.state.updatedAt).toLocaleString()+' · '+(s.refreshable?'automatic refresh available':'Google may ask you to reconnect after the access token expires.'));
 else if(s.state&&s.state.detail)say(s.state.detail,s.state.status==='error');
 else if(s.connected)say('Google Drive connected. Daily backups are '+(s.enabled?'enabled':'not enabled yet')+'.');
 else say('Drive backup is not connected. Create the credential vault first, then connect a Chrome Extension OAuth client.');
}
$('driveBackupConnect').addEventListener('click',async function(){
 try{var id=client.value.trim();if(!id)throw new Error('Enter the Chrome Extension OAuth client ID.');await localSet({launcherDriveBackupClientId:id});say('Opening Google authorization…');var r=await window.LauncherDriveBackup.connect(id);say(r.recoveryOnly?'Google connected temporarily. Restore an earlier encrypted backup to recover the vault.':'Google Drive connected with access limited to app-created files. '+(r.refreshable?'Automatic refresh is available.':'Google did not issue a refresh token; reconnect may be needed after expiry.'));refresh();}catch(e){say(e.message||'Could not connect Google Drive.',true);}
});
$('driveBackupNow').addEventListener('click',async function(){try{say('Creating and verifying encrypted backup…');var r=await window.LauncherDriveBackup.run('manual');say('Backup uploaded and verified: '+r.name+'. Older verified snapshots retained: '+r.retained+'.');refresh();}catch(e){say(e.message||'Could not create Drive backup.',true);}});
opt.addEventListener('change',async function(){try{await window.LauncherDriveBackup.enableDaily(opt.checked);say(opt.checked?'Daily encrypted backups enabled.':'Daily encrypted backups paused.');refresh();}catch(e){opt.checked=false;say(e.message||'Could not update the backup schedule.',true);}});
$('driveBackupExport').addEventListener('click',async function(){try{await window.LauncherDriveBackup.exportEncryptedFile();say('Encrypted backup downloaded. Keep the vault passphrase separately from this file.');}catch(e){say(e.message||'Could not export encrypted backup.',true);}});
$('driveBackupImport').addEventListener('click',async function(){try{var f=file.files&&file.files[0],p=pass.value;if(!f)throw new Error('Choose an encrypted backup file first.');if(!p)throw new Error('Enter the vault passphrase used when the backup was created.');if(!window.confirm('Restore this encrypted backup? It replaces the current settings and credential vault.'))return;say('Verifying and restoring encrypted backup…');await window.LauncherDriveBackup.restoreFile(f,p);file.value='';pass.value='';say('Encrypted backup restored. Reloading the launcher…');setTimeout(function(){location.reload();},500);}catch(e){say(e.message||'Could not restore encrypted backup.',true);}});
$('driveBackupRestore').addEventListener('click',async function(){try{var p=pass.value;if(!p)throw new Error('Enter the vault passphrase used when the encrypted backup was created.');say('Checking Google Drive for the latest verified backup…');var check=await window.LauncherDriveBackup.latest(p);if(!check.found){say('No My Launcher backup was found in this connected Google account. This does not prove that no previous installation existed.');await localSet({launcherRecoveryCheckPending:false});return;}if(!window.confirm('Restore '+check.name+'? This replaces your current settings and encrypted credentials.'))return;say('Restoring verified Drive backup…');await window.LauncherDriveBackup.restoreLatest(p);pass.value='';say('Drive backup restored. Reloading the launcher…');setTimeout(function(){location.reload();},500);}catch(e){say(e.message||'Could not restore Drive backup.',true);}});
refresh().catch(function(e){say(e.message,true);});
})();
