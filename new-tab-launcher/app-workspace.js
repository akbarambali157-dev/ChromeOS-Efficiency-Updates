(function(){
'use strict';
var $=function(id){return document.getElementById(id);},params=new URLSearchParams(location.search),id=params.get('id');
var frame=$('miniFrame'),notice=$('workspaceNotice'),app=null,nonce='',db=null,ready=false,closing=false,pendingDestination='apps.html',themeOptions={uiPreferences:{},launcherSoundscape:{}};
function say(message,error){notice.textContent=message||'';notice.className='workspace-notice'+(error?' error':'');}
function validId(v){return typeof v==='string'&&/^[a-z][a-z0-9-]{1,39}$/.test(v);}
function openDb(){return new Promise(function(resolve,reject){var req=indexedDB.open('my-launcher-miniapps',1);req.onupgradeneeded=function(){var d=req.result;if(!d.objectStoreNames.contains('apps'))d.createObjectStore('apps',{keyPath:'appId'});};req.onsuccess=function(){db=req.result;resolve(db);};req.onerror=function(){reject(req.error||Error('App data storage unavailable.'));};});}
function readData(){return new Promise(function(resolve,reject){var tx=db.transaction('apps','readonly'),req=tx.objectStore('apps').get(id);req.onsuccess=function(){resolve(req.result&&req.result.value&&typeof req.result.value==='object'?req.result.value:{});};req.onerror=function(){reject(req.error);};});}
function writeData(value,limit){var json;try{json=JSON.stringify(value);}catch(e){return Promise.reject(Error('App data must be serialisable.'));}if(new Blob([json]).size>limit)return Promise.reject(Error('App data exceeds this app’s '+Math.round(limit/1024)+' KB limit.'));return new Promise(function(resolve,reject){var tx=db.transaction('apps','readwrite');tx.objectStore('apps').put({appId:id,value:value,updatedAt:Date.now()});tx.oncomplete=function(){resolve();};tx.onerror=function(){reject(tx.error||Error('Could not save app data.'));};tx.onabort=function(){reject(tx.error||Error('App data save was cancelled.'));};});}
function channelRgb(value,fallback){
 var text=String(value||''),hex=text.charAt(0)==='#'?text.slice(1):text;
 if(/^[0-9a-f]{6}$/i.test(hex)){
  return [parseInt(hex.slice(0,2),16),parseInt(hex.slice(2,4),16),parseInt(hex.slice(4,6),16)].join(',');
 }
 var open=text.indexOf('('),close=text.indexOf(')');
 if(open>=0&&close>open){
  var parts=text.slice(open+1,close).split(',');
  if(parts.length>=3){
   var values=parts.slice(0,3).map(function(part){return Math.round(parseFloat(part)||0);});
   return values.join(',');
  }
 }
 return fallback||'';
}
function theme(){
 var s=getComputedStyle(document.documentElement);
 var bg=s.getPropertyValue('--bg').trim()||'#10151c';
 var panel=s.getPropertyValue('--panel').trim()||'#19222d';
 var panelHi=s.getPropertyValue('--panel-hi').trim()||'#26384a';
 var accent=s.getPropertyValue('--accent').trim()||'#83d6bd';
 var accent2=s.getPropertyValue('--accent2').trim()||'#5aa9ff';
 var backgroundRgb=s.getPropertyValue('--bg-rgb').trim()||channelRgb(bg,'16,21,28');
 var panelRgb=s.getPropertyValue('--panel-rgb').trim()||channelRgb(panel,'25,34,45');
 var panelHiRgb=s.getPropertyValue('--panel-hi-rgb').trim()||channelRgb(panelHi,'38,52,68');
 var accentRgb=s.getPropertyValue('--accent-rgb').trim()||channelRgb(accent,'131,214,189');
 var accent2Rgb=s.getPropertyValue('--accent2-rgb').trim()||channelRgb(accent2,'90,169,255');
 var channels=backgroundRgb.split(',').map(function(value){return Number(value)||0;});
 var light=channels.length>=3?((channels[0]*299+channels[1]*587+channels[2]*114)/1000>145):false;
 return {
  background:bg,backgroundRgb:backgroundRgb,
  panel:panel,panelRgb:panelRgb,panelHi:panelHi,panelHiRgb:panelHiRgb,
  accent:accent,accentRgb:accentRgb,accent2Rgb:accent2Rgb,
  text:s.getPropertyValue('--text').trim()||'#e8eef5',
  muted:s.getPropertyValue('--muted').trim()||'#a8b6c5',
  colorScheme:light?'light':'dark',
  textSize:document.documentElement.getAttribute('data-text-size')||'normal',
  density:document.documentElement.getAttribute('data-density')||'comfortable',
  highContrast:document.documentElement.getAttribute('data-contrast')==='high',
  reducedMotion:document.documentElement.getAttribute('data-motion')==='off',
  uiPreferences:themeOptions.uiPreferences||{},
  launcherSoundscape:themeOptions.launcherSoundscape||{enabled:false}
 };
}
function send(type,payload){if(!frame.contentWindow)return;frame.contentWindow.postMessage({channel:'my-launcher-miniapp',nonce:nonce,appId:id,type:type,payload:payload||{}},'*');}
function receive(event){if(event.source!==frame.contentWindow)return;var m=event.data;if(!m||m.channel!=='my-launcher-miniapp'||m.nonce!==nonce||m.appId!==id||typeof m.type!=='string')return;
if(m.type==='app.ready'){ready=true;send('theme',theme());readData().then(function(value){send('storage.result',{value:value});}).catch(function(e){say(e.message,true);send('storage.result',{value:{}});});say('Running locally · network access is limited to the app’s declared needs.');return;}
if(m.type==='research.search'){var q=m.payload&&typeof m.payload.query==='string'?m.payload.query.trim().slice(0,180):'';if(!q){send('research.results',{error:'Enter a search term.'});return;}fetch('https://api.openalex.org/works?search='+encodeURIComponent(q)+'&filter=is_oa:true&per-page=8&select=id,doi,title,publication_year,open_access').then(function(r){if(!r.ok)throw Error('OpenAlex request failed.');return r.json();}).then(function(d){var rows=(d.results||[]).slice(0,8).map(function(w){return{title:String(w.title||'Untitled').slice(0,300),year:w.publication_year||null,url:(w.open_access&&w.open_access.oa_url)||w.id};});send('research.results',{items:rows});}).catch(function(){send('research.results',{error:'Search failed. Check your internet connection.'});});return;}
if(m.type==='storage.get'){readData().then(function(value){send('storage.result',{value:value});}).catch(function(e){say(e.message,true);send('storage.result',{value:{}});});return;}
if(m.type==='storage.set'){var value=m.payload&&m.payload.value;if(!value||typeof value!=='object'||Array.isArray(value)){say('Rejected invalid app data.',true);return;}writeData(value,app.dataLimit||65536).then(function(){say('Saved on this device.');if(m.payload.flush)send('app.flushed',{});}).catch(function(e){closing=false;say(e.message,true);});return;}
if(m.type==='app.flushed'){if(pendingDestination==='apps.html'&&window.parent!==window){window.parent.postMessage({channel:'my-launcher-miniapp-shell',action:'close'},location.origin);return;}location.href=pendingDestination;return;}
if(m.type==='launcher.notes.get'){chrome.storage.local.get('note').then(function(d){send('launcher.notes.result',{text:typeof d.note==='string'?d.note.slice(0,20000):''});}).catch(function(){send('launcher.notes.result',{error:'Could not read launcher note.'});});return;}
if(m.type==='launcher.notes.set'){var note=m.payload&&typeof m.payload.text==='string'?m.payload.text:'';if(note.length>20000){send('launcher.notes.saved',{ok:false,error:'Launcher note is limited to 20,000 characters.'});return;}chrome.storage.local.set({note:note}).then(function(){send('launcher.notes.saved',{ok:true});}).catch(function(){send('launcher.notes.saved',{ok:false,error:'Could not save launcher note.'});});return;}
if(m.type==='launcher.tasks.add'){var payload=m.payload||{},title=typeof payload.title==='string'?payload.title.trim().slice(0,160):'',due=typeof payload.due==='string'?payload.due:'';var dateOk=!due||(/^\d{4}-\d{2}-\d{2}$/.test(due)&&!isNaN(new Date(due+'T00:00:00Z').getTime())&&new Date(due+'T00:00:00Z').toISOString().slice(0,10)===due);if(!title||!dateOk){send('launcher.tasks.added',{ok:false,error:'Task title or due date is invalid.'});return;}chrome.storage.local.get('tasks').then(function(d){var tasks=Array.isArray(d.tasks)?d.tasks.filter(function(t){return t&&typeof t.title==='string'&&t.title.trim()&&t.title.length<=160;}).slice(0,100):[];if(tasks.length>=100){send('launcher.tasks.added',{ok:false,error:'Launcher task limit reached.'});return;}tasks.push({id:String(Date.now())+'-'+String(Math.floor(Math.random()*100000)),title:title,due:due,done:false,created:Date.now()});return chrome.storage.local.set({tasks:tasks}).then(function(){send('launcher.tasks.added',{ok:true});});}).catch(function(){send('launcher.tasks.added',{ok:false,error:'Could not add launcher task.'});});return;}

if(m.type==='app.close'){location.href='apps.html';return;}
}
function init(){
if(!validId(id)){say('Invalid app ID.',true);return;}
Promise.all([fetch('miniapps/registry.json').then(function(r){if(!r.ok)throw Error('Local app registry unavailable.');return r.json();}),chrome.storage.local.get('launcherMarketplaceInstalled'),openDb(),chrome.storage.local.get(['uiPreferences','launcherSoundscape'])]).then(function(values){
var registry=values[0],installed=values[1].launcherMarketplaceInstalled||{};themeOptions=values[3]||themeOptions;
if(!registry||registry.schemaVersion!==1||!Array.isArray(registry.apps))throw Error('Unsupported local app registry.');
app=registry.apps.filter(function(x){return x&&x.id===id;})[0];
if(!app)throw Error('This app is not included in the installed launcher version.');
var record=installed[id];
if(!record||record.runtime!=='bundled'||record.version!==app.version)throw Error('Install this app from the marketplace before opening it.');
$('workspaceIcon').textContent=app.icon||'□';$('workspaceName').textContent=app.name;$('workspaceMeta').textContent='Version '+app.version+' · '+app.ramMb+' MB estimated active RAM · local app';
nonce=Array.from(crypto.getRandomValues(new Uint8Array(24))).map(function(x){return x.toString(16).padStart(2,'0');}).join('');
frame.src='app-frame.html?id='+encodeURIComponent(id)+'&nonce='+encodeURIComponent(nonce);
}).catch(function(e){say(e.message,true);$('workspaceName').textContent='App unavailable';});
}
frame.addEventListener('load',function(){if(ready)send('theme',theme());});
window.addEventListener('message',receive);
chrome.storage.onChanged.addListener(function(changes,area){if(area==='local'&&ready&&(changes.theme||changes.themeMode||changes.customPalette||changes.accessibilityPrefs||changes.uiPreferences||changes.launcherSoundscape||changes.motion)){if(changes.uiPreferences)themeOptions.uiPreferences=changes.uiPreferences.newValue||{};if(changes.launcherSoundscape)themeOptions.launcherSoundscape=changes.launcherSoundscape.newValue||{enabled:false};send('theme',theme());}});
$('minimiseApp').addEventListener('click',function(){var shell=document.querySelector('.mini-frame-shell'),hidden=shell.hidden;shell.hidden=!hidden;$('minimiseApp').textContent=hidden?'Minimise':'Restore';if(!hidden)send('app.suspend',{});say(hidden?'App restored.':'App minimised. Its workspace remains open.');});
$('maximizeApp').addEventListener('click',function(){var shell=document.querySelector('.mini-frame-shell'),expanded=shell.classList.toggle('expanded');$('maximizeApp').textContent=expanded?'Restore size':'Maximise';});
function requestNavigation(url){if(!ready){if(url==='apps.html'&&window.parent!==window){window.parent.postMessage({channel:'my-launcher-miniapp-shell',action:'close'},location.origin);return;}location.href=url;return;}if(closing)return;closing=true;pendingDestination=url;say('Saving app data before leaving…');send('app.flush',{});}
$('closeApp').addEventListener('click',function(){requestNavigation('apps.html');});
document.addEventListener('click',function(event){var link=event.target.closest('a.mini-back, .nav a');if(!link||!ready)return;event.preventDefault();requestNavigation(link.href);});
window.addEventListener('pagehide',function(){if(db)db.close();});
init();
})();