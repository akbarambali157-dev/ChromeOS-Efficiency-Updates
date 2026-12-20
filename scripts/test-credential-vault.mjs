import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';

const store={local:{aiKey:'legacy-assistant-key',ccKey:'legacy-workspace-key',ghToken:'legacy-github-token'},session:{}};
function area(name){
 return {
  get(keys,cb){const src=store[name],out={};if(keys==null)Object.assign(out,src);else (Array.isArray(keys)?keys:[keys]).forEach(k=>{if(Object.prototype.hasOwnProperty.call(src,k))out[k]=src[k];});queueMicrotask(()=>cb(out));},
  set(values,cb){Object.assign(store[name],values);queueMicrotask(()=>cb&&cb());},
  remove(keys,cb){(Array.isArray(keys)?keys:[keys]).forEach(k=>delete store[name][k]);queueMicrotask(()=>cb&&cb());}
 };
}
const context={
 self:{},chrome:{storage:{local:area('local'),session:area('session')},runtime:{lastError:null}},
 crypto:webcrypto,TextEncoder,TextDecoder,Uint8Array,Number,Date,JSON,Object,Array,Promise,Error,String,Math,
 btoa:s=>Buffer.from(s,'binary').toString('base64'),atob:s=>Buffer.from(s,'base64').toString('binary')
};
context.self=context;
vm.runInNewContext(fs.readFileSync('new-tab-launcher/credential-vault.js','utf8'),context);
const vault=context.LauncherVault;
const enabled=await vault.enable('a sufficiently long test passphrase');
assert.equal(enabled.migrated,3);
assert.equal(store.local.aiKey,undefined,'legacy plaintext must be removed only after verified encryption');
assert.equal(store.local.ccKey,undefined);
assert.ok(store.local.launcherCredentialVault.ciphertext);
assert.doesNotMatch(JSON.stringify(store.local.launcherCredentialVault),/legacy-assistant-key|legacy-workspace-key/);
assert.equal((await vault.get(['aiKey','ccKey','ghToken'])).aiKey,'legacy-assistant-key');
await vault.set({pcKey:'new-search-key'});
assert.equal((await vault.get(['pcKey'])).pcKey,'new-search-key');
const backup=await vault.encryptBackup({app:'my-launcher',v:2,data:{note:'private note'}});
const restored=await vault.decryptBackupWithPassphrase(backup,'a sufficiently long test passphrase');
assert.equal(restored.data.note,'private note');
await vault.lock();
await assert.rejects(()=>vault.get(['aiKey']),/Vault is locked/);
await assert.rejects(()=>vault.unlock('incorrect passphrase'),/decrypt|operation|authenticate/i);
await vault.unlock('a sufficiently long test passphrase');
assert.equal((await vault.get(['aiKey'])).aiKey,'legacy-assistant-key');
await vault.remove(['aiKey']);
assert.equal((await vault.get(['aiKey'])).aiKey,undefined);
const tampered={...backup,ciphertext:backup.ciphertext.slice(0,-4)+'AAAA'};
await assert.rejects(()=>vault.decryptBackupWithPassphrase(tampered,'a sufficiently long test passphrase'));
console.log('Credential vault migration, session unlock/lock, key CRUD, encrypted backup and tamper rejection tests passed.');
