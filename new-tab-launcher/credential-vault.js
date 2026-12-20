(function(g){
'use strict';
var VAULT_KEY='launcherCredentialVault';
var SESSION_KEY='launcherVaultSession';
var VERSION=1;
var ITERATIONS=250000;
var IDLE_MS=30*60*1000;
var AAD='my-launcher-credential-vault-v1';
var BACKUP_AAD='my-launcher-encrypted-backup-v1';
var LEGACY_KEYS=[
 'aiKey','ccKey','pcKey','ccOpenAIKey','ccAnthropicKey','ghToken',
 'launcherOAuthTokens','launcherWhatsAppTriggerSecret','sbKey','sbPAT','ccSupabaseKey','ccSupabasePAT','launcherDriveBackupToken','launcherDriveBackupClientSecret'
];
var allowed=Object.create(null);
LEGACY_KEYS.forEach(function(k){allowed[k]=true;});
var encoder=new TextEncoder(),decoder=new TextDecoder();

function api(area,method,arg){
 return new Promise(function(resolve,reject){
  try{
   area[method](arg,function(result){
    var err=g.chrome&&g.chrome.runtime&&g.chrome.runtime.lastError;
    if(err){reject(new Error('Credential storage is unavailable.'));return;}
    resolve(result);
   });
  }catch(e){reject(new Error('Credential storage is unavailable.'));}
 });
}
function localGet(keys){return api(g.chrome.storage.local,'get',keys);}
function localSet(values){return api(g.chrome.storage.local,'set',values);}
function localRemove(keys){return api(g.chrome.storage.local,'remove',keys);}
function sessionGet(keys){return api(g.chrome.storage.session,'get',keys);}
function sessionSet(values){return api(g.chrome.storage.session,'set',values);}
function sessionRemove(keys){return api(g.chrome.storage.session,'remove',keys);}
function bytesToB64(bytes){
 var out='',arr=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);
 for(var i=0;i<arr.length;i++)out+=String.fromCharCode(arr[i]);
 return g.btoa(out);
}
function b64ToBytes(value){
 var raw=g.atob(String(value||'')),out=new Uint8Array(raw.length);
 for(var i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i);
 return out;
}
function randomBytes(size){var out=new Uint8Array(size);g.crypto.getRandomValues(out);return out;}
function passphraseBytes(passphrase){
 if(typeof passphrase!=='string'||passphrase.length<12||passphrase.length>512)throw new Error('Use a vault passphrase between 12 and 512 characters.');
 return encoder.encode(passphrase);
}
async function derive(passphrase,salt,iterations){
 var material=await g.crypto.subtle.importKey('raw',passphraseBytes(passphrase),'PBKDF2',false,['deriveBits']);
 var bits=await g.crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:salt,iterations:iterations},material,256);
 return new Uint8Array(bits);
}
async function importAes(raw){
 return g.crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['encrypt','decrypt']);
}
async function encryptJson(key,object,aad){
 var iv=randomBytes(12),plain=encoder.encode(JSON.stringify(object));
 var encrypted=await g.crypto.subtle.encrypt({name:'AES-GCM',iv:iv,additionalData:encoder.encode(aad)},key,plain);
 return {iv:bytesToB64(iv),ciphertext:bytesToB64(new Uint8Array(encrypted))};
}
async function decryptJson(key,iv,ciphertext,aad){
 var decrypted=await g.crypto.subtle.decrypt({name:'AES-GCM',iv:b64ToBytes(iv),additionalData:encoder.encode(aad)},key,b64ToBytes(ciphertext));
 var parsed=JSON.parse(decoder.decode(decrypted));
 if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw new Error('Encrypted data has an invalid structure.');
 return parsed;
}
function validMap(value){
 if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('The credential vault contains invalid data.');
 var out={};
 Object.keys(value).forEach(function(k){
  if(!allowed[k])return;
  var v=value[k];
  if(v==null||v==='')return;
  var size;
  try{size=encoder.encode(JSON.stringify(v)).length;}catch(e){throw new Error('A saved credential could not be validated.');}
  if(size>262144)throw new Error('A saved credential is larger than the supported limit.');
  out[k]=v;
 });
 return out;
}
async function makeVault(raw,salt,iterations,records){
 var key=await importAes(raw),encrypted=await encryptJson(key,validMap(records),AAD);
 return {version:VERSION,kdf:'PBKDF2-SHA-256',iterations:iterations,salt:bytesToB64(salt),iv:encrypted.iv,ciphertext:encrypted.ciphertext,count:Object.keys(records||{}).filter(function(k){return allowed[k]&&records[k]!=null&&records[k]!=='';}).length,updatedAt:Date.now()};
}
async function openVault(envelope,raw){
 if(!envelope||envelope.version!==VERSION||envelope.kdf!=='PBKDF2-SHA-256'||!Number.isInteger(envelope.iterations)||envelope.iterations<100000||envelope.iterations>1000000)throw new Error('This credential-vault version is not supported.');
 var key=await importAes(raw);
 return validMap(await decryptJson(key,envelope.iv,envelope.ciphertext,AAD));
}
async function currentSession(){
 var saved=await sessionGet(SESSION_KEY),session=saved&&saved[SESSION_KEY];
 if(!session||typeof session.key!=='string'||!Number.isFinite(+session.lastUsed)||Date.now()-session.lastUsed>IDLE_MS){
  if(session)await sessionRemove(SESSION_KEY);
  return null;
 }
 return session;
}
async function requireRawKey(){
 var session=await currentSession();
 if(!session)throw new Error('Vault is locked. Unlock it once from Home → Settings → Security to use saved credentials in your other workspaces.');
 session.lastUsed=Date.now();
 await sessionSet({[SESSION_KEY]:session});
 return b64ToBytes(session.key);
}
async function cacheRawKey(raw){
 await sessionSet({[SESSION_KEY]:{key:bytesToB64(raw),lastUsed:Date.now(),version:VERSION}});
}
async function decryptCurrent(){
 var raw=await requireRawKey(),saved=await localGet(VAULT_KEY),envelope=saved&&saved[VAULT_KEY];
 if(!envelope)throw new Error('The encrypted credential vault is missing.');
 return {raw:raw,envelope:envelope,records:await openVault(envelope,raw)};
}
async function writeRecords(raw,envelope,records){
 var updated=await makeVault(raw,b64ToBytes(envelope.salt),envelope.iterations,records);
 await localSet({[VAULT_KEY]:updated});
 return updated;
}
async function enable(passphrase){
 passphraseBytes(passphrase);
 var saved=await localGet(VAULT_KEY),existing=saved&&saved[VAULT_KEY];
 if(existing){
  await unlock(passphrase);
  var session=await requireRawKey(),map=await openVault(existing,session);
  await localRemove(LEGACY_KEYS);
  return {enabled:true,migrated:Object.keys(map).length,alreadyEnabled:true};
 }
 var old=await localGet(LEGACY_KEYS),records={};
 LEGACY_KEYS.forEach(function(k){if(old[k]!=null&&old[k]!=='')records[k]=old[k];});
 var salt=randomBytes(16),raw=await derive(passphrase,salt,ITERATIONS);
 var envelope=await makeVault(raw,salt,ITERATIONS,records);
 var verified=await openVault(envelope,raw);
 if(JSON.stringify(verified)!==JSON.stringify(validMap(records)))throw new Error('Credential encryption verification failed; existing credentials were kept.');
 await localSet({[VAULT_KEY]:envelope});
 var readBack=await localGet(VAULT_KEY);
 await openVault(readBack[VAULT_KEY],raw);
 await localRemove(LEGACY_KEYS);
 await cacheRawKey(raw);
 return {enabled:true,migrated:Object.keys(records).length,alreadyEnabled:false};
}
async function unlock(passphrase){
 var saved=await localGet(VAULT_KEY),envelope=saved&&saved[VAULT_KEY];
 if(!envelope)throw new Error('Create the encrypted credential vault first.');
 var raw=await derive(passphrase,b64ToBytes(envelope.salt),envelope.iterations);
 await openVault(envelope,raw);
 await cacheRawKey(raw);
 // A previous interrupted migration can leave legacy values behind. Remove them
 // only after the encrypted envelope has been opened successfully.
 await localRemove(LEGACY_KEYS);
 return {unlocked:true,count:Number(envelope.count)||0};
}
async function getMany(keys){
 var list=Array.isArray(keys)?keys:[keys],saved=await localGet(VAULT_KEY),envelope=saved&&saved[VAULT_KEY];
 if(!envelope){
  var old=await localGet(list.filter(function(k){return allowed[k];})),fallback={};
  list.forEach(function(k){if(allowed[k])fallback[k]=old[k];});
  return fallback;
 }
 var secrets=await decryptCurrent(),out={};
 list.forEach(function(k){if(allowed[k])out[k]=secrets.records[k];});
 return out;
}
async function setMany(values){
 values=values||{};var keys=Object.keys(values);
 keys.forEach(function(k){if(!allowed[k])throw new Error('That credential name is not supported by the vault.');});
 var saved=await localGet(VAULT_KEY),envelope=saved&&saved[VAULT_KEY];
 if(!envelope){await localSet(values);return {saved:keys.length,encrypted:false};}
 var state=await decryptCurrent();
 keys.forEach(function(k){if(values[k]==null||values[k]==='')delete state.records[k];else state.records[k]=values[k];});
 var next=await writeRecords(state.raw,state.envelope,state.records);
 return {saved:keys.length,encrypted:true,count:next.count};
}
async function removeMany(keys){
 var list=Array.isArray(keys)?keys:[keys];
 list.forEach(function(k){if(!allowed[k])throw new Error('That credential name is not supported by the vault.');});
 var saved=await localGet(VAULT_KEY),envelope=saved&&saved[VAULT_KEY];
 if(!envelope){await localRemove(list);return;}
 var state=await decryptCurrent();
 list.forEach(function(k){delete state.records[k];});
 await writeRecords(state.raw,state.envelope,state.records);
}
async function status(){
 var saved=await localGet([VAULT_KEY].concat(LEGACY_KEYS)),envelope=saved[VAULT_KEY],session=await currentSession();
 var legacy=LEGACY_KEYS.filter(function(k){return saved[k]!=null&&saved[k]!=='';}).length;
 return {enabled:!!envelope,unlocked:!!session,credentialCount:envelope?(Number(envelope.count)||0):legacy,legacyCount:legacy,lastUnlockedAt:session?session.lastUsed:null,idleMinutes:session?Math.max(0,Math.ceil((IDLE_MS-(Date.now()-session.lastUsed))/60000)):0};
}
async function lock(){await sessionRemove(SESSION_KEY);return {locked:true};}
async function getEnvelope(){
 var saved=await localGet(VAULT_KEY);
 return saved&&saved[VAULT_KEY]||null;
}
async function encryptBackup(payload){
 var state=await decryptCurrent(),key=await importAes(state.raw),encrypted=await encryptJson(key,payload,BACKUP_AAD);
 return {format:'my-launcher-encrypted-backup',version:1,kdf:'PBKDF2-SHA-256',iterations:state.envelope.iterations,salt:state.envelope.salt,iv:encrypted.iv,ciphertext:encrypted.ciphertext,createdAt:Date.now()};
}
async function decryptBackupWithPassphrase(backup,passphrase){
 if(!backup||backup.format!=='my-launcher-encrypted-backup'||backup.version!==1||backup.kdf!=='PBKDF2-SHA-256'||!Number.isInteger(backup.iterations)||backup.iterations<100000||backup.iterations>1000000)throw new Error('This is not a supported encrypted My Launcher backup.');
 var raw=await derive(passphrase,b64ToBytes(backup.salt),backup.iterations),key=await importAes(raw);
 return decryptJson(key,backup.iv,backup.ciphertext,BACKUP_AAD);
}
async function validateEnvelope(envelope,passphrase){
 if(!envelope||envelope.version!==VERSION)throw new Error('The backup vault format is not compatible.');
 var raw=await derive(passphrase,b64ToBytes(envelope.salt),envelope.iterations);
 var records=await openVault(envelope,raw);
 return {raw:raw,count:Object.keys(records).length};
}
async function restoreEnvelope(envelope,passphrase){
 var checked=await validateEnvelope(envelope,passphrase);
 await localSet({[VAULT_KEY]:envelope});
 await localRemove(LEGACY_KEYS);
 await cacheRawKey(checked.raw);
 return {restored:true,count:checked.count};
}

g.LauncherVault={
 version:VERSION,legacyKeys:LEGACY_KEYS.slice(),idleMinutes:IDLE_MS/60000,
 enable:enable,unlock:unlock,lock:lock,status:status,
 get:getMany,set:setMany,remove:removeMany,
 getEnvelope:getEnvelope,encryptBackup:encryptBackup,
 decryptBackupWithPassphrase:decryptBackupWithPassphrase,validateEnvelope:validateEnvelope,
 restoreEnvelope:restoreEnvelope
};
})(typeof self!=='undefined'?self:window);
