import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync('new-tab-launcher/claude-app-notifications.js','utf8');
const state={},tabs=[];
const chrome={
  storage:{local:{
    get(keys,cb){const out={};for(const key of keys)out[key]=state[key];cb(out);},
    set(values,cb){Object.assign(state,values);cb();}
  }},
  runtime:{},
  tabs:{create(value,cb){tabs.push(value);cb({id:1});}}
};
const events=[];
const window={dispatchEvent(event){events.push(event);}};
const sandbox={window,chrome,Date,Math,Promise,Error,String,Number,Object,Array,RegExp,JSON,CustomEvent:function(type,detail){this.type=type;this.detail=detail.detail;}};
vm.runInNewContext(source,sandbox);
const api=window.CCNotifications;
assert.ok(api,'Notification module should expose the centre');
assert.equal(api.test.maxItems,100);
assert.equal(api.test.maxTitle,160);
assert.equal(api.test.maxDetail,1200);

let updates=0;const unsubscribe=api.subscribe(()=>updates++);
const first=await api.add({title:'Search unavailable',detail:'Retry attempts exhausted.',level:'warning',source:'research',dedupeKey:'parallel-429'});
assert.equal(first.read,false);
assert.equal(first.level,'warning');
const duplicate=await api.add({title:'Duplicate',detail:'Should dedupe.',level:'error',dedupeKey:'parallel-429'});
assert.equal(duplicate.id,first.id,'identical recent dedupe keys must not create notification spam');
assert.equal((await api.list()).length,1);
assert.ok(updates>=1);
await api.markRead(first.id);
assert.equal((await api.list())[0].read,true);
await api.add({title:'Provider disconnected',detail:'Reconnect the selected provider.',level:'error'});
assert.equal((await api.list()).length,2);
await api.clearRead();
assert.equal((await api.list()).length,1,'clear-read must preserve unread notices');
const current=(await api.list())[0];
await api.dismiss(current.id);
assert.equal((await api.list()).length,0);
await api.add({title:'Shareable',detail:'Review this message.'});
await api.shareWhatsApp((await api.list())[0]);
assert.equal(tabs.length,1);
const whatsappUrl=new URL(tabs[0].url);assert.equal(whatsappUrl.origin,'https://wa.me');assert.equal(whatsappUrl.pathname,'/');assert.match(whatsappUrl.searchParams.get('text'),/Shareable/);
assert.match(decodeURIComponent(tabs[0].url),/Shareable/);
assert.ok(events.some(x=>x.type==='cc-notifications-change'));
unsubscribe();
for(let i=0;i<105;i++)await api.add({title:'Notice '+i,detail:'bounded'});
assert.equal((await api.list()).length,100,'the notification record cap must be enforced');
const sample=(await api.list())[0];
assert.ok(sample.title.length<=160&&sample.detail.length<=1200);
console.log('Persistent notification lifecycle, dedupe, WhatsApp draft, and retention tests passed.');
