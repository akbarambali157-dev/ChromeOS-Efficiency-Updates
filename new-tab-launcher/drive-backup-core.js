(function(g){
'use strict';
var ALARM='launcherDriveBackupDaily',FOLDER='My Launcher Backups',KEEP=7;
var KEYS=['layoutPrefs','accessibilityPrefs','customPalette','wallpaperCollections','activeWallpaperCollection','wallpaperRotation','wallpaperRotationIndex','wallpaperRotationLast','wallpaperPhotoCurrent','shortcuts','workspaces','activeWorkspace','note','tasks','sessions','ccSessions','darkMode','darkSkip','autoSuspend','theme','themeMode','weather','wallMode','motion','assistant','ccFiles','ccLogs','launcherMarketplaceInstalled','launcherMarketplaceFavourites','launcherMarketplaceProfile','uiPreferences','launcherSoundscape','launcherThemePacks','activeThemePack','launcherNowPlayingEnabled'];
var te=new TextEncoder();
function localGet(k){return new Promise(function(r,j){chrome.storage.local.get(k,function(v){if(chrome.runtime.lastError)j(new Error('Could not read backup settings.'));else r(v||{});});});}
function localSet(v){return new Promise(function(r,j){chrome.storage.local.set(v,function(){if(chrome.runtime.lastError)j(new Error('Could not save backup state.'));else r();});});}
function sessionGet(k){return new Promise(function(r,j){chrome.storage.session.get(k,function(v){if(chrome.runtime.lastError)j(new Error('Temporary Drive recovery session unavailable.'));else r(v||{});});});}
function sessionSet(v){return new Promise(function(r,j){chrome.storage.session.set(v,function(){if(chrome.runtime.lastError)j(new Error('Could not save temporary Drive authorization.'));else r();});});}
function sessionRemove(k){return new Promise(function(r,j){chrome.storage.session.remove(k,function(){if(chrome.runtime.lastError)j(new Error('Could not clear temporary Drive authorization.'));else r();});});}
function b64url(bytes){var a=new Uint8Array(bytes),s='';for(var i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function random(n){var b=new Uint8Array(n);crypto.getRandomValues(b);return b64url(b);}
function form(url,obj){var p=new URLSearchParams();Object.keys(obj).forEach(function(k){if(obj[k]!=null&&obj[k]!=='')p.set(k,obj[k]);});return fetch(url,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:p.toString()}).then(async function(r){var t=await r.text(),d={};try{d=JSON.parse(t);}catch(e){}if(!r.ok)throw new Error(d.error_description||d.error||'Google authorization request failed (HTTP '+r.status+').');return d;});}
async function request(url,token,opts){opts=opts||{};var headers=Object.assign({Authorization:'Bearer '+token},opts.headers||{});var r=await fetch(url,{method:opts.method||'GET',headers:headers,body:opts.body});var text=await r.text(),data={};try{data=text?JSON.parse(text):{};}catch(e){data=text;}if(!r.ok)throw new Error(data&&data.error&&data.error.message||'Google Drive returned HTTP '+r.status+'.');return data;}
function urlWith(url,p){var u=new URL(url);Object.keys(p).forEach(function(k){u.searchParams.set(k,p[k]);});return u.toString();}
function messageState(state,detail,extra){return localSet({launcherDriveBackupState:Object.assign({status:state,detail:String(detail||'').slice(0,400),updatedAt:Date.now()},extra||{})});}
function cleanData(raw){var out={};KEYS.forEach(function(k){if(Object.prototype.hasOwnProperty.call(raw,k))out[k]=raw[k];});if(Array.isArray(out.wallpaperCollections)){out.wallpaperCollections=out.wallpaperCollections.map(function(c){return Object.assign({},c,{wallpapers:(c.wallpapers||[]).filter(function(id){return typeof id==='string'&&id.indexOf('photo:')!==0;})});}).filter(function(c){return c.wallpapers.length;});}out.wallpaperPhotoCurrent='';if(raw.wallpaperPhotoCurrent&&out.wallMode==='custom'){out.wallMode='aurora';out.wallpaper='';}if(out.wallpaperRotationLast&&String(out.wallpaperRotationLast).indexOf('photo:')===0)out.wallpaperRotationLast='';delete out.launcherThemeMusic;return out;}
async function connect(clientId){
 clientId=String(clientId||'').trim();if(!/^[A-Za-z0-9._-]+\.apps\.googleusercontent\.com$/.test(clientId))throw new Error('Enter a valid Chrome Extension OAuth client ID.');
 if(!chrome.identity||!chrome.identity.launchWebAuthFlow)throw new Error('Chrome identity authorization is unavailable.');
 var redirect=chrome.identity.getRedirectURL('my-launcher-drive-backup'),state=random(24),verifier=random(48),hash=await crypto.subtle.digest('SHA-256',te.encode(verifier)),challenge=b64url(hash);
 var auth=new URL('https://accounts.google.com/o/oauth2/v2/auth');
 auth.searchParams.set('client_id',clientId);auth.searchParams.set('redirect_uri',redirect);auth.searchParams.set('response_type','code');
 auth.searchParams.set('scope','https://www.googleapis.com/auth/drive.file');auth.searchParams.set('state',state);auth.searchParams.set('code_challenge',challenge);auth.searchParams.set('code_challenge_method','S256');auth.searchParams.set('access_type','offline');auth.searchParams.set('prompt','consent');
 var redirected=await new Promise(function(resolve,reject){chrome.identity.launchWebAuthFlow({url:auth.toString(),interactive:true},function(u){if(chrome.runtime.lastError)reject(new Error(chrome.runtime.lastError.message||'Google sign-in was cancelled.'));else resolve(u);});});
 if(!redirected)throw new Error('Google sign-in was cancelled.');
 var back=new URL(redirected),code=back.searchParams.get('code'),error=back.searchParams.get('error');if(error)throw new Error('Google authorization failed: '+error);if(back.searchParams.get('state')!==state||!code)throw new Error('Google authorization state check failed.');
 var token=await form('https://oauth2.googleapis.com/token',{client_id:clientId,grant_type:'authorization_code',code:code,redirect_uri:redirect,code_verifier:verifier});
 if(!token.access_token)throw new Error('Google did not return an access token.');
 var prior={};try{prior=await g.LauncherVault.get(['launcherDriveBackupToken']);}catch(e){}
 var saved={clientId:clientId,accessToken:token.access_token,expiresAt:Date.now()+(Number(token.expires_in)||3600)*1000,refreshToken:token.refresh_token||prior.launcherDriveBackupToken&&prior.launcherDriveBackupToken.refreshToken||''};
 var vault=await g.LauncherVault.status();
 if(vault.enabled&&vault.unlocked)await g.LauncherVault.set({launcherDriveBackupToken:saved});
 else await sessionSet({launcherDriveBackupRecoveryToken:saved});
 await localSet({launcherDriveBackupClientId:clientId});
 return{connected:true,refreshable:!!saved.refreshToken,recoveryOnly:!(vault.enabled&&vault.unlocked)};
}
async function accessToken(){
 var v=await g.LauncherVault.status(),token=null;
 if(v.enabled&&v.unlocked){var x=await g.LauncherVault.get(['launcherDriveBackupToken']);token=x.launcherDriveBackupToken||null;}
 if(!token){var temp=await sessionGet('launcherDriveBackupRecoveryToken');token=temp.launcherDriveBackupRecoveryToken||null;}
 if(!token||!token.accessToken)throw new Error('Connect Google Drive from Home → Settings → Backup first.');
 if(token.expiresAt>Date.now()+60000)return token.accessToken;
 if(!token.refreshToken)throw new Error('The Google access token expired and no refresh token was returned. Reconnect Drive.');
 var cfg=await localGet('launcherDriveBackupClientId');
 var fresh=await form('https://oauth2.googleapis.com/token',{client_id:cfg.launcherDriveBackupClientId||token.clientId,grant_type:'refresh_token',refresh_token:token.refreshToken});
 if(!fresh.access_token)throw new Error('Google could not refresh the Drive connection. Reconnect Drive.');
 token.accessToken=fresh.access_token;token.expiresAt=Date.now()+(Number(fresh.expires_in)||3600)*1000;
 if(v.enabled&&v.unlocked)await g.LauncherVault.set({launcherDriveBackupToken:token});else await sessionSet({launcherDriveBackupRecoveryToken:token});
 return token.accessToken;
}
async function folderId(token){
 var cfg=await localGet('launcherDriveBackupFolderId');if(cfg.launcherDriveBackupFolderId)return cfg.launcherDriveBackupFolderId;
 var q="name='"+FOLDER+"' and mimeType='application/vnd.google-apps.folder' and trashed=false";
 var result=await request(urlWith('https://www.googleapis.com/drive/v3/files',{q:q,spaces:'drive',pageSize:'25',fields:'files(id,name,mimeType)'}),token);
 var folder=(result.files||[]).find(function(f){return f.name===FOLDER&&f.mimeType==='application/vnd.google-apps.folder';});
 if(!folder)folder=await request('https://www.googleapis.com/drive/v3/files?fields=id,name,mimeType',token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:FOLDER,mimeType:'application/vnd.google-apps.folder'})});
 if(!folder||!folder.id)throw new Error('Could not create the My Launcher Backups folder.');
 await localSet({launcherDriveBackupFolderId:folder.id});return folder.id;
}
async function backupFiles(token,folder){var q="'"+folder+"' in parents and trashed=false";var r=await request(urlWith('https://www.googleapis.com/drive/v3/files',{q:q,spaces:'drive',orderBy:'createdTime desc',pageSize:'100',fields:'files(id,name,mimeType,createdTime,size)'}),token);return(r.files||[]).filter(function(f){return f.name&&f.name.indexOf('my-launcher-backup-')===0&&f.mimeType==='application/json';});}
async function snapshot(){var data=cleanData(await localGet(KEYS)),vault=await g.LauncherVault.getEnvelope();if(!vault)throw new Error('Create the credential vault before creating encrypted backups.');var config=await localGet('launcherDriveBackupClientId');return{app:'my-launcher',version:1,createdAt:Date.now(),driveClientId:config.launcherDriveBackupClientId||'',data:data,credentialVault:vault};}
async function upload(token,folder,contents){
 var boundary='----MyLauncher'+random(12),name='my-launcher-backup-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';
 var meta={name:name,mimeType:'application/json',parents:[folder]},body='--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(meta)+'\r\n';
 body+='--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+contents+'\r\n--'+boundary+'--';
 return request('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size,createdTime',token,{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body:body});
}
async function verify(token,id,expected){var r=await fetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id)+'?alt=media',{headers:{Authorization:'Bearer '+token}});if(!r.ok)throw new Error('Could not read the uploaded backup for verification.');var text=await r.text();if(text!==expected)throw new Error('The uploaded backup did not match the local encrypted snapshot.');var meta=await request('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id)+'?fields=id,name,mimeType,size',token);if(meta.id!==id||meta.mimeType!=='application/json')throw new Error('Drive did not confirm backup metadata.');return meta;}
async function run(trigger){
 trigger=trigger||'manual';
 try{
  var cfg=await localGet(['launcherDriveBackupEnabled','launcherDriveBackupClientId']);if(trigger==='scheduled'&&cfg.launcherDriveBackupEnabled!==true)return{skipped:true};
  var state=await g.LauncherVault.status();if(!state.enabled||!state.unlocked)throw new Error('Backup skipped: unlock the credential vault while Chrome is running to allow encryption.');
  var token=await accessToken(),folder=await folderId(token),payload=await snapshot(),encrypted=await g.LauncherVault.encryptBackup(payload),contents=JSON.stringify(encrypted),created=await upload(token,folder,contents);
  if(!created||!created.id)throw new Error('Google Drive did not confirm the backup upload.');await verify(token,created.id,contents);
  var files=await backupFiles(token,folder),removed=0;for(var i=KEEP;i<files.length;i++){try{await request('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(files[i].id),token,{method:'DELETE'});removed++;}catch(e){break;}}
  var extra={lastSuccessAt:Date.now(),fileName:created.name,fileId:created.id,verified:true,retained:Math.min(files.length,KEEP),olderBackupsRemoved:removed};
  await localSet({launcherDriveBackupState:Object.assign({status:'success',detail:'Encrypted backup uploaded and downloaded again for verification.',updatedAt:Date.now()},extra)});
  return{ok:true,verified:true,name:created.name,retained:extra.retained};
 }catch(e){await localSet({launcherDriveBackupState:{status:'error',detail:String(e.message||'Drive backup failed.').slice(0,400),updatedAt:Date.now(),lastFailureAt:Date.now()}});throw e;}
}
async function enableDaily(on){
 if(on){var v=await g.LauncherVault.status();if(!v.enabled||!v.unlocked)throw new Error('Create and unlock the credential vault before enabling daily backups.');var t=await g.LauncherVault.get(['launcherDriveBackupToken']);if(!t.launcherDriveBackupToken){var recovery=(await sessionGet('launcherDriveBackupRecoveryToken')).launcherDriveBackupRecoveryToken;if(recovery){await g.LauncherVault.set({launcherDriveBackupToken:recovery});await sessionRemove('launcherDriveBackupRecoveryToken');t={launcherDriveBackupToken:recovery};}}var cfg=await localGet('launcherDriveBackupClientId');if(!cfg.launcherDriveBackupClientId||!t.launcherDriveBackupToken)throw new Error('Connect Google Drive first.');await localSet({launcherDriveBackupEnabled:true});chrome.alarms.create(ALARM,{delayInMinutes:1440,periodInMinutes:1440});return{enabled:true};}
 await localSet({launcherDriveBackupEnabled:false});chrome.alarms.clear(ALARM,function(){void chrome.runtime.lastError;});return{enabled:false};
}
async function latest(passphrase){
 var token=await accessToken(),f=await localGet('launcherDriveBackupFolderId'),folder=f.launcherDriveBackupFolderId||await folderId(token),files=await backupFiles(token,folder);if(!files.length)return{found:false};
 var r=await fetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(files[0].id)+'?alt=media',{headers:{Authorization:'Bearer '+token}});if(!r.ok)throw new Error('Could not download the latest encrypted backup.');
 var encrypted=JSON.parse(await r.text()),payload=await g.LauncherVault.decryptBackupWithPassphrase(encrypted,passphrase);
 if(!payload||payload.app!=='my-launcher'||payload.version!==1||!payload.credentialVault||!payload.data)throw new Error('The Drive backup is incomplete or unsupported.');
 await g.LauncherVault.validateEnvelope(payload.credentialVault,passphrase);return{found:true,name:files[0].name,payload:payload};
}
async function applyPayload(payload,passphrase){
 var cleaned=window.LauncherBackup&&window.LauncherBackup.clean?window.LauncherBackup.clean(payload.data):null;if(!cleaned)throw new Error('Settings validation is not available. Reload the launcher and try again.');
 await g.LauncherVault.restoreEnvelope(payload.credentialVault,passphrase);
 var temp=(await sessionGet('launcherDriveBackupRecoveryToken')).launcherDriveBackupRecoveryToken;if(temp)await g.LauncherVault.set({launcherDriveBackupToken:temp});
 await sessionRemove('launcherDriveBackupRecoveryToken');await localSet(cleaned);
 await localSet({launcherDriveBackupClientId:payload.driveClientId||'',launcherDriveBackupEnabled:false,launcherRecoveryCheckPending:false});
 chrome.alarms.clear(ALARM,function(){void chrome.runtime.lastError;});return{restored:true};
}
async function restoreLatest(passphrase){var v=await latest(passphrase);if(!v.found)return v;await applyPayload(v.payload,passphrase);return{restored:true,name:v.name};}
async function exportEncryptedFile(){var payload=await snapshot(),encrypted=await g.LauncherVault.encryptBackup(payload),blob=new Blob([JSON.stringify(encrypted,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='my-launcher-encrypted-backup-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},2000);return{downloaded:true};}
async function restoreFile(file,passphrase){if(!file||file.size>20*1024*1024)throw new Error('Backup file is missing or exceeds 20 MB.');var encrypted=JSON.parse(await file.text()),payload=await g.LauncherVault.decryptBackupWithPassphrase(encrypted,passphrase);if(!payload||payload.app!=='my-launcher'||payload.version!==1||!payload.credentialVault||!payload.data)throw new Error('Encrypted backup contents are incomplete.');await g.LauncherVault.validateEnvelope(payload.credentialVault,passphrase);await applyPayload(payload,passphrase);return{restored:true};}
async function status(){var d=await localGet(['launcherDriveBackupEnabled','launcherDriveBackupClientId','launcherDriveBackupState','launcherRecoveryCheckPending']),v={};try{v=await g.LauncherVault.get(['launcherDriveBackupToken']);}catch(e){}var temp=await sessionGet('launcherDriveBackupRecoveryToken'),tok=v.launcherDriveBackupToken||temp.launcherDriveBackupRecoveryToken;return{enabled:d.launcherDriveBackupEnabled===true,clientId:d.launcherDriveBackupClientId||'',state:d.launcherDriveBackupState||null,needsRecoveryCheck:d.launcherRecoveryCheckPending===true,connected:!!(tok&&tok.accessToken),refreshable:!!(tok&&tok.refreshToken),recoveryOnly:!v.launcherDriveBackupToken&&!!temp.launcherDriveBackupRecoveryToken};}
g.LauncherDriveBackup={connect:connect,run:run,enableDaily:enableDaily,latest:latest,restoreLatest:restoreLatest,exportEncryptedFile:exportEncryptedFile,restoreFile:restoreFile,status:status};
})(typeof self!=='undefined'?self:window);
