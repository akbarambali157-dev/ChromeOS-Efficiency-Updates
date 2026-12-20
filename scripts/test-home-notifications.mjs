import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

const home=fs.readFileSync('new-tab-launcher/newtab.html','utf8');
const script=fs.readFileSync('new-tab-launcher/home-notifications.js','utf8');
const claude=fs.readFileSync('new-tab-launcher/claude-app.js','utf8');
const ws=fs.readFileSync('new-tab-launcher/claude-app-workspaces.js','utf8');

assert.match(home,/id="homeNotificationButton"/);
assert.match(home,/id="homeNotificationCount"/);
assert.ok(home.includes('<script src="claude-app-notifications.js"></script>'));
assert.ok(home.includes('<script src="home-notifications.js"></script>'));
assert.match(script,/CCNotifications.list/);
assert.match(script,/CCNotifications.subscribe/);
assert.match(script,/cc-notifications-change/);
assert.match(script,/home-notification-toast/);
assert.match(script,/chrome.storage.onChanged/);
assert.ok(script.includes('claude-app.html?view=notifications'));
assert.ok(claude.includes("initialWorkspace==='notifications'?'notifications':'project'"));
assert.ok(ws.includes("if(name==='notifications')openNotifications()"));

const button={handlers:{},attrs:{},title:'',addEventListener(name,fn){this.handlers[name]=fn;},setAttribute(name,value){this.attrs[name]=value;}};
const count={textContent:''};
const listeners={};
const changed=[];
const created=[];
const document={
 getElementById(id){return id==='homeNotificationButton'?button:id==='homeNotificationCount'?count:null;},
 addEventListener(name,fn){listeners[name]=fn;},
 hidden:false
};
const api={list:async()=>[{id:'1',read:false},{id:'2',read:false},{id:'3',read:true}],subscribe(fn){changed.push(fn);return()=>{};}};
const chrome={
 runtime:{getURL(path){return 'chrome-extension://unit/'+path;}},
 tabs:{create(options,cb){created.push(options);cb({id:1});}},
 storage:{onChanged:{addListener(fn){listeners.storage=fn;}}}
};
const sandbox={window:{CCNotifications:api,addEventListener(){}},document,chrome,console,Promise};
vm.runInNewContext(script,sandbox);
await new Promise(resolve=>setTimeout(resolve,0));
assert.equal(count.textContent,'2');
assert.match(button.attrs['aria-label'],/2 unread/);
button.handlers.click();
assert.equal(created.length,1);
assert.equal(created[0].url,'chrome-extension://unit/claude-app.html?view=notifications');
assert.equal(typeof listeners.visibilitychange,'function');
console.log('Home notification summary, unread count and navigation tests passed.');
