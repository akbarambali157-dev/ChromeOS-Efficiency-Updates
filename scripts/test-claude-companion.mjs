import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const extension='new-tab-launcher/';
const publicRoot='marketplace/companion/';
const extensionScript=fs.readFileSync(extension+'companion.js','utf8');
const publicScript=fs.readFileSync('marketplace/companion.js','utf8');
const bridge=fs.readFileSync(extension+'claude-app-companion-bridge.js','utf8');
const extensionPage=fs.readFileSync(extension+'companion.html','utf8');
const phonePage=fs.readFileSync(publicRoot+'index.html','utf8');
const manifest=JSON.parse(fs.readFileSync('new-tab-launcher/manifest.json','utf8'));
const pwa=JSON.parse(fs.readFileSync(publicRoot+'manifest.webmanifest','utf8'));
const sw=fs.readFileSync(publicRoot+'companion-sw.js','utf8');

assert.equal(extensionScript,publicScript,'the laptop and phone must run the same transport implementation');
for(const marker of ['RTCPeerConnection','createDataChannel','iceServers','stun:stun.l.google.com','MAX_FILE=2*1024*1024','CHUNK=16384','file-start','file-end','ccCompanionInbox','ccCompanionIncomingFile','allowPhoneMessages','sendAssistantReplies'])assert.ok(extensionScript.includes(marker),'companion transport missing '+marker);
assert.match(extensionScript,/waitForIce/);
assert.match(extensionScript,/setRemoteDescription/);
assert.match(extensionScript,/createOffer/);
assert.match(extensionScript,/createAnswer/);
assert.match(extensionScript,/arrayBuffer/);
assert.match(extensionScript,/bufferedAmountLowThreshold/);
assert.doesNotMatch(extensionScript,/fetch\s*\(|XMLHttpRequest|new\s+WebSocket/,'file data must not be sent through a cloud relay');
assert.doesNotMatch(extensionScript,/chrome\.notifications/,'companion does not add background notification permission');
assert.match(extensionPage,/allowPhoneMessages/);
assert.match(extensionPage,/sendAssistantReplies/);
assert.match(phonePage,/id="answerOffer"/);
assert.match(phonePage,/maximum 2 MiB/);
assert.match(phonePage,/exchange the signal text privately/);
assert.match(pwa.start_url,/role=phone/);
assert.match(sw,/addAll\(ASSETS\)/);

assert.match(bridge,/config.allowPhoneMessages/);
assert.match(bridge,/config.sendAssistantReplies/);
assert.match(bridge,/cc-companion-message/);
assert.match(bridge,/cc-companion-file/);
assert.match(bridge,/function activate/,'pending inbound items should be delivered only after Claude initialization');
assert.match(bridge,/ccCompanionLastInboxDelivered/);
assert.match(bridge,/ccCompanionLastFileDelivered/);

const store={ccCompanionSettings:{allowPhoneMessages:false,sendAssistantReplies:false}};
const events=[];
const listeners=[];
const chrome={
 runtime:{},
 storage:{
  local:{
   get(keys,cb){const out={};keys.forEach(k=>{out[k]=store[k];});cb(out);},
   set(values,cb){Object.assign(store,values);cb();},
   remove(keys,cb){(Array.isArray(keys)?keys:[keys]).forEach(k=>delete store[k]);cb();}
  },
  onChanged:{addListener(fn){listeners.push(fn);}}
 }
};
const win={dispatchEvent(event){events.push(event);},CCNotifications:{add(){return Promise.resolve();}}};
const sandbox={window:win,chrome,Promise,Error,String,Date,Number,Object,Array,CustomEvent:function(type,init){this.type=type;this.detail=init.detail;}};
vm.runInNewContext(bridge,sandbox);
const api=win.CCCompanionBridge;
assert.ok(api);
store.ccCompanionInbox={id:'m1',text:'Do not start with permission off.',createdAt:Date.now()};
await api.test.emitMessage(store.ccCompanionInbox);
assert.equal(events.length,0,'phone messages must remain pending until the app activates');
await api.activate();
assert.equal(events.filter(x=>x.type==='cc-companion-message').length,0,'permission off must never start Claude');
assert.equal(store.ccCompanionLastInboxDelivered,'m1');
store.ccCompanionSettings={allowPhoneMessages:true,sendAssistantReplies:false};
await api.test.emitMessage({id:'m2',text:'Please check the project status.'});
assert.equal(events.filter(x=>x.type==='cc-companion-message').length,1,'an opted-in phone message should be delivered');
assert.equal(events.at(-1).detail.text,'Please check the project status.');
store.ccCompanionSettings={allowPhoneMessages:true,sendAssistantReplies:false};
assert.equal(await api.sendAssistant('Private response'),false,'assistant replies are off by default');
store.ccCompanionSettings={allowPhoneMessages:true,sendAssistantReplies:true};
assert.equal(await api.sendAssistant('Approved reply'),true);
assert.equal(store.ccCompanionOutbox.text,'Approved reply');
console.log('Companion P2P limits, local-only transport, opt-in bridge and startup recovery tests passed.');
