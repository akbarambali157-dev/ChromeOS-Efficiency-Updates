importScripts('tools.js','credential-vault.js','drive-backup-core.js','drive-backup-worker.js');
var DARK_IDS = ['dark-sites', 'dark-all', 'dark-main'];
function noop() {}

function hostOf(url) {
  try { var u = new URL(url); return /^https?:$/.test(u.protocol) ? u.hostname : ''; }
  catch (e) { return ''; }
}

/* ---------- Dark mode for websites (on by default) ---------- */
function getDark() {
  return chrome.storage.local.get(['darkMode', 'darkSkip']).then(function (d) {
    return {
      on: !(d.darkMode && d.darkMode.on === false),
      skip: (Array.isArray(d.darkSkip) ? d.darkSkip : []).filter(function (h) { return /^[a-z0-9.-]+$/i.test(h); })
    };
  });
}

/* Never inject into these. Cloudflare documents that extensions which inject CSS
   or JS into challenge pages cause unpassable Turnstile loops, and Codespaces
   breaks when its own dark styling is filtered. This is the only in-extension
   fix Cloudflare's docs actually support. */
var NEVER = [
  '*://challenges.cloudflare.com/*',
  '*://*.challenges.cloudflare.com/*',
  '*://github.dev/*',
  '*://*.githubpreview.dev/*',
  '*://github.com/codespaces*',
  '*://*.github.com/codespaces*'
];

function registerDark() {
  return getDark().then(function (c) {
    return chrome.scripting.getRegisteredContentScripts().then(function (all) {
      var ours = all.map(function (s) { return s.id; }).filter(function (id) { return DARK_IDS.indexOf(id) >= 0; });
      return ours.length ? chrome.scripting.unregisterContentScripts({ ids: ours }) : null;
    }).then(function () {
      if (!c.on) return;
      var excl = NEVER.concat(c.skip.map(function (h) { return '*://' + h + '/*'; }));
      var base = { matches: ['http://*/*', 'https://*/*'], runAt: 'document_start', allFrames: false, matchAboutBlank: false };
      var main = { id: 'dark-all', css: ['dark.css'], js: ['dark-detect.js'], matches: base.matches, runAt: base.runAt, allFrames: base.allFrames, matchAboutBlank: base.matchAboutBlank };
      main.excludeMatches = excl;
      /* Do not patch page.matchMedia(). Faking the operating-system colour
         preference is invasive and can break site theme controls and widgets. */
      return chrome.scripting.registerContentScripts([main]);
    });
  });
}

function syncTabs() {
  return Promise.all([getDark(), chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] })]).then(function (r) {
    var c = r[0];
    return Promise.all(r[1].map(function (t) {
      if (t.discarded) return null;
      var target = { tabId: t.id };
      var off = !c.on || c.skip.indexOf(hostOf(t.url)) >= 0;
      if (off) {
        return chrome.scripting.executeScript({
          target: target,
          func: function () {
            document.documentElement.setAttribute('data-dark-off', '1');
            document.documentElement.setAttribute('data-nodark', '1');
          }
        }).catch(noop);
      }
      return chrome.scripting.executeScript({ target: target, func: function () {
          /* Clear stale opt-out markers before the detector runs. This also
             handles tabs first visited while global dark mode was disabled. */
          document.documentElement.removeAttribute('data-dark-off');
          document.documentElement.removeAttribute('data-nodark');
        }
      }).then(function () { return chrome.scripting.insertCSS({ target: target, files: ['dark.css'] }); })
        .then(function () { return chrome.scripting.executeScript({ target: target, files: ['dark-detect.js'] }); })
        .catch(noop);
    }));
  });
}

function applyDark() { return registerDark().then(syncTabs).catch(noop); }

chrome.runtime.onInstalled.addListener(function () { applyDark(); touchBorn(); configureAutoSuspend(); applySoundscape(); configureMarketplaceUpdateChecks(); });
chrome.runtime.onStartup.addListener(function () { applyDark(); touchBorn(); configureAutoSuspend(); applySoundscape(); configureMarketplaceUpdateChecks(); });

/* ---------- Optional adaptive soundscape ---------- */
/* Site audio is registered only after the user enables it. The isolated
   content script reads no page text or typed characters; it reacts only to
   key categories, clicks, scroll activity, focus and media playback. */
var SOUND_ID = 'launcher-soundscape';
function getSoundscape() {
  return chrome.storage.local.get('launcherSoundscape').then(function (d) {
    var c=d.launcherSoundscape&&typeof d.launcherSoundscape==='object'?d.launcherSoundscape:{};
    return {enabled:c.enabled===true};
  }).catch(function(){return {enabled:false};});
}
function registerSoundscape() {
  return getSoundscape().then(function (cfg) {
    return chrome.scripting.getRegisteredContentScripts().then(function (all) {
      var ours=all.filter(function(s){return s.id===SOUND_ID;}).map(function(s){return s.id;});
      return ours.length?chrome.scripting.unregisterContentScripts({ids:ours}):null;
    }).then(function(){
      if(!cfg.enabled)return;
      return chrome.scripting.registerContentScripts([{
        id:SOUND_ID,
        js:['soundscape.js'],
        matches:['http://*/*','https://*/*'],
        excludeMatches:['*://challenges.cloudflare.com/*','*://*.challenges.cloudflare.com/*'],
        runAt:'document_idle',
        allFrames:false,
        persistAcrossSessions:true
      }]);
    });
  }).catch(noop);
}
function syncSoundscapeTabs() {
  return Promise.all([getSoundscape(),chrome.tabs.query({url:['http://*/*','https://*/*']})]).then(function(r){
    var enabled=r[0].enabled;
    return Promise.all(r[1].map(function(t){
      if(t.discarded||!t.id)return null;
      if(enabled)return chrome.scripting.executeScript({target:{tabId:t.id},files:['soundscape.js']}).catch(noop);
      return chrome.scripting.executeScript({target:{tabId:t.id},func:function(){
        if(window.LauncherSoundscape)window.LauncherSoundscape.configure({enabled:false});
      }}).catch(noop);
    }));
  }).catch(noop);
}
function applySoundscape(){return registerSoundscape().then(syncSoundscapeTabs).catch(noop);}
chrome.storage.onChanged.addListener(function(changes,area){
  if(area!=='local'||!changes.launcherSoundscape)return;
  var before=!!(changes.launcherSoundscape.oldValue&&changes.launcherSoundscape.oldValue.enabled);
  var after=!!(changes.launcherSoundscape.newValue&&changes.launcherSoundscape.newValue.enabled);
  if(before!==after)applySoundscape();
});


/* Validate and send a page-originated API request without duplicating
   credential, payload-size, and response-relay handling. */
function relayFetch(endpoint, options, label) {
  var controller = new AbortController(), timer = setTimeout(function(){controller.abort();}, 90000);
  options.signal = controller.signal;
  return fetch(endpoint, options).finally(function(){clearTimeout(timer);});
}
function relayRequest(msg, sendResponse, endpoint, authHeader, maxLength, label) {
  if (typeof msg.key !== 'string' || !msg.key.trim() || msg.key.length > 4096 ||
      !msg.body || typeof msg.body !== 'object' || Array.isArray(msg.body)) {
    sendResponse({ status: 400, text: 'Invalid ' + label.toLowerCase() + ' request.' });
    return true;
  }
  var payload;
  try { payload = JSON.stringify(msg.body); } catch (e) {
    sendResponse({ status: 400, text: 'Invalid ' + label.toLowerCase() + ' request.' });
    return true;
  }
  if (typeof payload !== 'string') {
    sendResponse({ status: 400, text: 'Invalid ' + label.toLowerCase() + ' request.' });
    return true;
  }
  if (payload.length > maxLength) {
    sendResponse({ status: 413, text: label + ' request is too large.' });
    return true;
  }
  var headers = { 'Content-Type': 'application/json' };
  headers[authHeader] = authHeader === 'Authorization' ? 'Bearer ' + msg.key : msg.key;
  relayFetch(endpoint, { method: 'POST', headers: headers, body: payload }, label)
    .then(function (r) {
      return r.text().then(function (t) { sendResponse({ status: r.status, text: t, contentType: r.headers.get('content-type') || '', requestId: r.headers.get('x-request-id') || r.headers.get('request-id') || '' }); });
    })
    .catch(function (e) {
      sendResponse({ status: 0, code: e && e.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK_ERROR', text: e && e.name === 'AbortError' ? 'Request timed out after 90 seconds.' : 'Network error: '+String((e && e.message) || e) });
    });
  return true;
}


/* Direct provider relays use fixed endpoints; page code cannot choose arbitrary
   URLs. Keys are relayed only for the request and never persisted by the worker. */
function relayOpenAI(msg, sendResponse) {
  if (typeof msg.key !== 'string' || !msg.key.trim() || msg.key.length > 4096 || !msg.body || typeof msg.body !== 'object' || Array.isArray(msg.body)) {
    sendResponse({ status: 400, text: 'Invalid OpenAI request.' }); return true;
  }
  var payload;
  try {
    var requestBody={model:String(msg.body.model||'').slice(0,120),input:Array.isArray(msg.body.messages)?msg.body.messages:[],max_output_tokens:Math.min(16384,Math.max(1,Number(msg.body.max_tokens)||2048))};
    if(msg.body.reasoning&&typeof msg.body.reasoning==='object'){
      var effort=String(msg.body.reasoning.effort||'');
      var mode=String(msg.body.reasoning.mode||'standard');
      if(['none','low','medium','high','xhigh','max'].indexOf(effort)>=0){
        requestBody.reasoning={effort:effort};
        if(['standard','pro'].indexOf(mode)>=0)requestBody.reasoning.mode=mode;
      }
    }
    payload=JSON.stringify(requestBody);
  } catch (e) { sendResponse({ status: 400, text: 'Invalid OpenAI request.' }); return true; }
  if (payload.length > 200000) { sendResponse({ status: 413, text: 'OpenAI request is too large.' }); return true; }
  relayFetch('https://api.openai.com/v1/responses', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + msg.key }, body: payload }, 'OpenAI')
    .then(function (r) {
      return r.text().then(function (t) {
        var requestId=r.headers.get('x-request-id')||r.headers.get('request-id')||'';
        if (!r.ok) { sendResponse({ status: r.status, text: t, requestId:requestId }); return; }
        try {
          var d=JSON.parse(t);
          if(d&&d.error){sendResponse({status:r.status,text:t,requestId:requestId});return;}
          var output=d.output_text||'';
          if(!output&&Array.isArray(d.output)){
            output=d.output.map(function(item){
              var blocks=Array.isArray(item.content)?item.content:[];
              return blocks.filter(function(part){return part&&(['output_text','text','refusal'].indexOf(part.type)>=0)&&typeof part.text==='string';})
                .map(function(part){return part.type==='refusal'?(part.refusal||''):part.text;}).filter(Boolean).join('\n');
            }).filter(Boolean).join('\n');
          }
          var inc=d.status==='incomplete'&&d.incomplete_details;
          var finish=inc?(inc.reason==='max_output_tokens'?'length':'incomplete'):(d.status==='completed'?'stop':'');
          sendResponse({status:r.status,requestId:requestId,text:JSON.stringify({id:d.id,request_id:requestId,model:d.model,usage:d.usage,status:d.status,incomplete_details:d.incomplete_details,output_types:Array.isArray(d.output)?d.output.map(function(x){return x.type||'unknown';}):[],choices:[{finish_reason:finish,message:{role:'assistant',content:output}}]})});
        } catch (e) { sendResponse({ status: r.status, text: t, requestId:requestId }); }
      });
    })
    .catch(function (e) { sendResponse({ status: 0, code: e && e.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK_ERROR', text: e && e.name === 'AbortError' ? 'Request timed out after 90 seconds.' : 'Network error: '+String((e && e.message) || e) }); });
  return true;
}
function relayAnthropic(msg, sendResponse, useBrewkeg) {
  if (typeof msg.key !== 'string' || !msg.key.trim() || msg.key.length > 4096 || !msg.body || typeof msg.body !== 'object' || Array.isArray(msg.body)) {
    sendResponse({ status: 400, text: 'Invalid Anthropic request.' }); return true;
  }
  var body = msg.body, payload;
  try {
    var messages = Array.isArray(body.messages) ? body.messages.filter(function (m) { return m && (m.role === 'user' || m.role === 'assistant'); }) : [];
    var requestBody={model:String(body.model||'').slice(0,120),max_tokens:Math.min(8192,Math.max(1,Number(body.max_tokens)||2048)),system:String(body.system||'').slice(0,20000),messages:messages};
    if(body.output_config&&typeof body.output_config==='object'&&['low','medium','high','xhigh','max'].indexOf(String(body.output_config.effort||''))>=0)requestBody.output_config={effort:String(body.output_config.effort)};
    payload=JSON.stringify(requestBody);
  } catch (e) { sendResponse({ status: 400, text: 'Invalid Anthropic request.' }); return true; }
  if (payload.length > 200000) { sendResponse({ status: 413, text: 'Anthropic request is too large.' }); return true; }
  var endpoint=useBrewkeg?'https://brewkeg.dev/v1/messages':'https://api.anthropic.com/v1/messages';
  var authHeaders={'Content-Type':'application/json','anthropic-version':'2023-06-01'};if(useBrewkeg)authHeaders.Authorization='Bearer '+msg.key;else{authHeaders['x-api-key']=msg.key;authHeaders['anthropic-dangerous-direct-browser-access']='true';}
  relayFetch(endpoint, { method: 'POST', headers: authHeaders, body: payload }, useBrewkeg?'Brewkeg Anthropic':'Anthropic')
    .then(function (r) {
      return r.text().then(function (t) {
        var requestId=r.headers.get('request-id')||r.headers.get('x-request-id')||'';
        if (!r.ok) { sendResponse({ status: r.status, text: t, requestId:requestId }); return; }
        try {
          var d=JSON.parse(t);
          if(d&&d.error){sendResponse({status:r.status,text:t,requestId:requestId});return;}
          var blocks=Array.isArray(d.content)?d.content:[];
          var text=blocks.filter(function(x){return x&&x.type==='text'&&typeof x.text==='string';}).map(function(x){return x.text;}).join('\n');if(!text&&typeof d.refusal==='string')text=d.refusal;
          var finish=d.stop_reason==='max_tokens'?'length':(d.stop_reason==='end_turn'||d.stop_reason==='stop_sequence'?'stop':(d.stop_reason||''));
          sendResponse({status:r.status,requestId:requestId,text:JSON.stringify({id:d.id,request_id:requestId,model:d.model,usage:d.usage,stop_reason:d.stop_reason,content_types:blocks.map(function(x){return x.type||'unknown';}),choices:[{finish_reason:finish,message:{role:'assistant',content:text}}]})});
        } catch (e) { sendResponse({ status: r.status, text: t, requestId:requestId }); }
      });
    })
    .catch(function (e) { sendResponse({ status: 0, code: e && e.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK_ERROR', text: e && e.name === 'AbortError' ? 'Request timed out after 90 seconds.' : 'Network error: '+String((e && e.message) || e) }); });
  return true;
}
/* Supabase Management API relay. The browser can call only project listing,
   project detail, and the official read-only SQL endpoint. No arbitrary URL,
   write endpoint, service-role key, or project mutation is relayed. */
function relaySupabaseManagement(msg, sendResponse) {
  if (typeof msg.key !== 'string' || !msg.key.trim() || msg.key.length > 4096 || !msg.body || typeof msg.body !== 'object' || Array.isArray(msg.body)) {
    sendResponse({ status: 400, text: 'Invalid Supabase Management API request.' }); return true;
  }
  var rawPath=String(msg.body.path||''),method=String(msg.body.method||'GET').toUpperCase(),body=msg.body.payload||null;
  var parts=rawPath.split('?'),path=parts[0],params=new URLSearchParams(parts[1]||'');
  var project=/^\/v1\/projects\/([a-z]{20})$/.exec(path);
  var query=/^\/v1\/projects\/([a-z]{20})\/database\/query\/read-only$/.exec(path);
  var functions=/^\/v1\/projects\/([a-z]{20})\/functions$/.exec(path);
  var logs=/^\/v1\/projects\/([a-z]{20})\/analytics\/endpoints\/logs$/.exec(path);
  var allowed=(path==='/v1/projects'&&method==='GET')||(project&&method==='GET')||(query&&method==='POST')||(functions&&method==='GET')||(logs&&method==='GET');
  if(!allowed){sendResponse({status:403,text:'This Supabase operation is not enabled in the workspace.'});return true;}
  var payload=null;
  if(query){
    var sql=body&&typeof body.query==='string'?body.query.trim():'';
    if(!sql||sql.length>8000||/[;](?=\s*\S)/.test(sql)||!/^(select|with|values|table|show|explain)\b/i.test(sql)||/\b(insert|update|delete|drop|alter|create|truncate|grant|revoke|copy|call|do|execute|vacuum|set)\b/i.test(sql)||/\b(pg_terminate_backend|dblink|set_config|lo_import|lo_export|nextval|currval)\s*\(/i.test(sql)){
      sendResponse({status:400,text:'Query rejected by the conservative read-only filter. Use a single SELECT/CTE/VALUES/TABLE/SHOW/EXPLAIN query without mutating statements or side-effecting functions.'});return true;
    }
    payload=JSON.stringify({query:sql});
  }
  if(logs){
    var sql=params.get('sql')||"SELECT timestamp, event_message, metadata FROM logs WHERE source = 'function_logs' ORDER BY timestamp DESC LIMIT 50";
    var begin=params.get('iso_timestamp_start'),finish=params.get('iso_timestamp_end');
    var startTime=Date.parse(begin),endTime=Date.parse(finish);
    if(sql.length>4000||!begin||!finish||!Number.isFinite(startTime)||!Number.isFinite(endTime)||startTime>=endTime||endTime-startTime>86400000){
      sendResponse({status:400,text:'Logs query requires a valid SQL string and an explicit time range no longer than 24 hours.'});return true;
    }
  }
  fetch('https://api.supabase.com'+rawPath,{method:method,headers:{'Authorization':'Bearer '+msg.key,'Accept':'application/json','Content-Type':'application/json'},body:payload})
    .then(function(r){return r.text().then(function(t){sendResponse({status:r.status,text:t});});})
    .catch(function(e){sendResponse({status:0,text:String((e&&e.message)||e)});});
  return true;
}
function saveLauncherNotification(raw,sendResponse){
  raw=raw&&typeof raw==='object'?raw:{};
  var title=String(raw.title||'Launcher update').replace(/\s+/g,' ').trim().slice(0,100);
  var message=String(raw.message||'').replace(/\s+/g,' ').trim().slice(0,500);
  if(!message){sendResponse({ok:false,message:'Notification message is empty.'});return;}
  var category=/^[a-z0-9_-]{1,32}$/i.test(String(raw.category||''))?String(raw.category):'general';
  var level=['info','success','warning','error'].indexOf(raw.level)>=0?raw.level:'info';
  var record={id:'launcher-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),title:title||'Launcher update',message:message,category:category,level:level,source:String(raw.source||'Launcher').slice(0,60),createdAt:Date.now(),read:false};
  chrome.storage.local.get('launcherNotifications',function(saved){
    if(chrome.runtime.lastError){sendResponse({ok:false,message:'Could not read notification history.'});return;}
    var items=Array.isArray(saved.launcherNotifications)?saved.launcherNotifications:[];
    items.unshift(record);items=items.slice(0,150);
    chrome.storage.local.set({launcherNotifications:items},function(){
      if(chrome.runtime.lastError){sendResponse({ok:false,message:'Notification was not saved to history.'});return;}
      chrome.permissions.contains({permissions:['notifications']},function(granted){
        if(chrome.runtime.lastError||!granted){sendResponse({ok:true,persisted:true,displayed:false,permissionRequired:true,notificationId:record.id});return;}
        chrome.notifications.create(record.id,{type:'basic',iconUrl:'icons/app-128.png',title:record.title,message:record.message,priority:level==='error'||level==='warning'?2:0},function(){
          var displayed=!chrome.runtime.lastError;
          sendResponse({ok:true,persisted:true,displayed:displayed,notificationId:record.id});
        });
      });
    });
  });
  return true;
}
if (chrome.notifications && chrome.notifications.onClicked) chrome.notifications.onClicked.addListener(function(id){
  chrome.tabs.create({url:chrome.runtime.getURL('notifications.html#'+encodeURIComponent(id))}).catch(noop);
});
chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
  if (!msg || !sender || sender.id !== chrome.runtime.id) return;
  if (msg.type === 'atlasDiagnosticsPing') { sendResponse({ ok: true, serviceWorker: 'alive' }); return; }
  if (msg.type === 'launcherNotificationAdd') return saveLauncherNotification(msg.notification, sendResponse);
  if (msg.type === 'darkSync') { applyDark(); return; }
  if (msg.type === 'reregister') { applyDark(); configureAutoSuspend(); return; }
  if (msg.type === 'autoSuspendConfigChanged') { configureAutoSuspend(); return; }
  /* Lazy tab suggestions for the command bar. The page asks only when the
     search box is focused, so idle new tabs never scan every open tab. */
  if (msg.type === 'getTabs') {
    chrome.tabs.query({}).then(function (t) {
      sendResponse(t.map(function (x) {
        return { id: x.id, title: x.title, url: x.url, active: x.active, pinned: x.pinned };
      }));
    }).catch(function () { sendResponse([]); });
    return true;
  }
  /* Chat and search use the same validated relay path. Endpoint-specific
     headers and payload limits remain explicit at each call site. */
  if (msg.type === 'chat') {
    return relayRequest(msg, sendResponse, 'https://brewkeg.dev/v1/chat/completions',
      'Authorization', 200000, 'Chat');
  }
  if (msg.type === 'supabase.management') return relaySupabaseManagement(msg, sendResponse);
  if (msg.type === 'provider.openai') return relayOpenAI(msg, sendResponse);
  if (msg.type === 'provider.anthropic') return relayAnthropic(msg, sendResponse, false);
  if (msg.type === 'provider.brewkegAnthropic') return relayAnthropic(msg, sendResponse, true);
  if (msg.type === 'search') {
    return relayRequest(msg, sendResponse, 'https://api.parallel.ai/v1/search',
      'x-api-key', 100000, 'Search');
  }
});

applySoundscape();

/* ---------- Shortcuts ---------- */
/* Alt+Shift+D flips dark mode for the site in the active tab and remembers the
   choice per host, which is what the home page has always advertised. */
function toggleDarkHere() {
  return chrome.tabs.query({ active: true, currentWindow: true }).then(function (tabs) {
    var t = tabs[0];
    if (!t || !t.id) return;
    var h = hostOf(t.url);
    if (!h) return;
    return chrome.storage.local.get('darkSkip').then(function (d) {
      var skip = Array.isArray(d.darkSkip) ? d.darkSkip : [];
      var i = skip.indexOf(h);
      if (i >= 0) skip.splice(i, 1); else skip.push(h);
      return chrome.storage.local.set({ darkSkip: skip }).then(applyDark);
    });
  }).catch(noop);
}

chrome.commands.onCommand.addListener(function (cmd) {
  if (cmd === 'close-dupes') closeDupes();
  else if (cmd === 'free-memory') freeMemory();
  else if (cmd === 'toggle-dark') toggleDarkHere();
});

/* ---------- Tab age tracking (for the Memory page) ---------- */
function touchBorn() {
  return Promise.all([chrome.tabs.query({}), chrome.storage.session.get('born')]).then(function (r) {
    var b = r[1].born || {}, n = {}, now = Date.now();
    r[0].forEach(function (t) { n[t.id] = b[t.id] || now; });
    return chrome.storage.session.set({ born: n });
  }).catch(noop);
}
chrome.tabs.onCreated.addListener(function (t) {
  chrome.storage.session.get(['born', 'seen']).then(function (r) {
    var now = Date.now(), b = r.born || {}, s = r.seen || {};
    b[t.id] = now;
    if (t.active) s[t.id] = now;
    return chrome.storage.session.set({ born: b, seen: s });
  }).catch(noop);
});
chrome.tabs.onRemoved.addListener(function (id) {
  chrome.storage.session.get(['born', 'seen']).then(function (r) {
    var b = r.born || {}, s = r.seen || {};
    delete b[id]; delete s[id];
    return chrome.storage.session.set({ born: b, seen: s });
  }).catch(noop);
});

/* ---------- Auto-suspend idle tabs ---------- */
var CHECK = 'autosuspend-check';

/* The alarm exists only while the user has enabled auto-suspend. A disabled
   feature should cost no periodic tab queries or storage reads. */
function configureAutoSuspend() {
  return chrome.storage.local.get('autoSuspend').then(function (d) {
    var cfg = d.autoSuspend;
    if (!cfg || cfg.on !== true) return chrome.alarms.clear(CHECK);
    return chrome.alarms.get(CHECK).then(function (alarm) {
      if (!alarm) return chrome.alarms.create(CHECK, { delayInMinutes: 1, periodInMinutes: 1 });
    });
  }).catch(noop);
}

chrome.alarms.onAlarm.addListener(function (a) {
  if (a.name === CHECK) sweep();
});

/* Keep the last-activated timestamp for each tab. The timestamp is refreshed
   when a tab becomes active, so its idle age starts when the user leaves it. */
chrome.tabs.onActivated.addListener(function (info) {
  chrome.storage.session.get('seen').then(function (r) {
    var seen = r.seen || {};
    seen[info.tabId] = Date.now();
    return chrome.storage.session.set({ seen: seen });
  }).catch(noop);
});

function sweep() {
  return chrome.storage.local.get('autoSuspend').then(function (d) {
    var cfg = d.autoSuspend;
    if (!cfg || cfg.on !== true) return;
    var minutes = Number(cfg.minutes);
    if ([10, 20, 30, 60].indexOf(minutes) < 0) minutes = 20;
    var limit = minutes * 60000, now = Date.now();
    return Promise.all([
      chrome.tabs.query({ active: false, audible: false, pinned: false, discarded: false }),
      chrome.storage.session.get('seen')
    ]).then(function (r) {
      var seen = r[1].seen || {}, next = Object.assign({}, seen);
      r[0].forEach(function (t) {
        var ts = seen[t.id] || now;
        next[t.id] = ts;
        if (!neverSuspend(t.url || t.pendingUrl || '') && now - ts > limit) {
          chrome.tabs.discard(t.id).catch(noop);
        }
      });
      return chrome.storage.session.set({ seen: next });
    });
  }).catch(noop);
}

/* Re-check whenever the service worker wakes, including after a browser restart. */
configureAutoSuspend();


/* ---------- Vercel-hosted mini-app catalogue updates ---------- */
/* The catalogue contains metadata only. Executable mini-app code remains
   bundled in this extension and is never downloaded or evaluated remotely. */
var MARKETPLACE_CATALOGUE_URL = 'https://chromeos-efficiency-marketplace.vercel.app/catalogue/index.json';
var MARKETPLACE_UPDATE_ALARM = 'launcher-marketplace-updates';
var MARKETPLACE_CHECK_INTERVAL_MINUTES = 360;
var marketplaceCheckPromise = null;
var MARKETPLACE_APP_PREFIX = 'https://chromeos-efficiency-marketplace.vercel.app/apps/';
var MARKETPLACE_CATEGORIES = ['research','productivity','developer','documents','learning','system','creative','personal','media'];

function marketplaceVersionParts(value) {
  if (typeof value !== 'string' || !/^\d+\.\d+\.\d+$/.test(value)) return null;
  return value.split('.').map(function (part) { return Number(part); });
}
function compareMarketplaceVersions(a, b) {
  var left = marketplaceVersionParts(a), right = marketplaceVersionParts(b);
  if (!left || !right) return 0;
  for (var i = 0; i < 3; i++) {
    if (left[i] > right[i]) return 1;
    if (left[i] < right[i]) return -1;
  }
  return 0;
}
function safeMarketplaceApp(app) {
  return !!(app && typeof app.id === 'string' && /^[a-z][a-z0-9-]{1,39}$/.test(app.id) &&
    typeof app.name === 'string' && app.name.length > 0 && app.name.length <= 70 &&
    typeof app.description === 'string' && app.description.length <= 240 &&
    MARKETPLACE_CATEGORIES.indexOf(app.category) >= 0 &&
    marketplaceVersionParts(app.version) &&
    app.url === MARKETPLACE_APP_PREFIX + 'v' + app.version + '/app.html?id=' + app.id &&
    Number.isFinite(app.ramMb) && app.ramMb > 0 && app.ramMb <= 512 &&
    Number.isFinite(app.packageKb) && app.packageKb >= 0 && app.packageKb <= 1024 &&
    Number.isFinite(app.recordKb) && app.recordKb >= 0 && app.recordKb <= 10 &&
    Number.isFinite(app.cpuIdle) && app.cpuIdle >= 0 && app.cpuIdle <= 100 &&
    Number.isFinite(app.cpuBurst) && app.cpuBurst >= 0 && app.cpuBurst <= 100 &&
    typeof app.tier === 'string' && app.tier.length <= 24 &&
    typeof app.data === 'string' && app.data.length <= 300 &&
    Array.isArray(app.network) && app.network.length <= 10 &&
    app.network.every(function (item) { return typeof item === 'string' && item.length <= 100; }) &&
    Array.isArray(app.permissions) && app.permissions.length <= 10 &&
    app.permissions.every(function (item) { return typeof item === 'string' && item.length <= 100; }) &&
    (app.status === 'live' || app.status === 'planned'));
}
function setMarketplaceBadge(state) {
  var count = state && state.available ? Math.max(1, Number(state.changeCount) || 1) : 0;
  try {
    chrome.action.setBadgeBackgroundColor({ color: '#617fc2' });
    chrome.action.setBadgeText({ text: count ? (count > 9 ? '9+' : String(count)) : '' });
  } catch (e) {}
}
function catalogueChanges(previous, current) {
  var oldById = {};
  (Array.isArray(previous) ? previous : []).forEach(function (app) {
    if (app && typeof app.id === 'string') oldById[app.id] = app;
  });
  var newApps = [], updatedApps = [];
  current.forEach(function (app) {
    var old = oldById[app.id];
    if (!old) {
      if (app.status !== 'planned') newApps.push({ id: app.id, name: app.name, version: app.version });
      return;
    }
    if (old.status === 'planned' && app.status !== 'planned') {
      newApps.push({ id: app.id, name: app.name, version: app.version });
      return;
    }
    if (compareMarketplaceVersions(app.version, old.version) > 0) {
      updatedApps.push({ id: app.id, name: app.name, fromVersion: old.version, version: app.version });
    }
  });
  return { newApps: newApps.slice(0, 20), updatedApps: updatedApps.slice(0, 20), newAppCount: newApps.length, updatedAppCount: updatedApps.length };
}
function makeMarketplaceSummary(version, changes, catalogueChanged) {
  var parts = [];
  if (changes.newAppCount) parts.push(changes.newAppCount + ' new mini-app' + (changes.newAppCount === 1 ? '' : 's'));
  if (changes.updatedAppCount) parts.push(changes.updatedAppCount + ' mini-app version' + (changes.updatedAppCount === 1 ? '' : 's') + ' updated');
  if (!parts.length && catalogueChanged) parts.push('catalogue ' + version + ' refreshed');
  return parts.length ? parts.join(' · ') : 'You are up to date with catalogue ' + version + '.';
}
function checkMarketplaceUpdates(force) {
  if (marketplaceCheckPromise) return marketplaceCheckPromise;
  marketplaceCheckPromise = chrome.storage.local.get([
    'launcherMarketplaceCatalogue',
    'launcherMarketplaceCatalogueVersion',
    'launcherMarketplaceCatalogueChecked',
    'launcherMarketplaceUpdateState',
    'launcherMarketplaceDismissedNotice'
  ]).then(function (saved) {
    var checkedAt = Number(saved.launcherMarketplaceCatalogueChecked) || 0;
    if (!force && saved.launcherMarketplaceUpdateState && Date.now() - checkedAt < 30 * 60 * 1000) {
      setMarketplaceBadge(saved.launcherMarketplaceUpdateState);
      return { ok: true, cached: true, state: saved.launcherMarketplaceUpdateState,
        apps: Array.isArray(saved.launcherMarketplaceCatalogue) ? saved.launcherMarketplaceCatalogue : [] };
    }
    return fetch(MARKETPLACE_CATALOGUE_URL, {
      method: 'GET',
      cache: 'no-store',
      credentials: 'omit',
      headers: { Accept: 'application/json' }
    }).then(function (response) {
      if (!response.ok) throw new Error('Catalogue response unavailable.');
      var finalUrl = new URL(response.url || MARKETPLACE_CATALOGUE_URL);
      var expectedUrl = new URL(MARKETPLACE_CATALOGUE_URL);
      if (finalUrl.origin !== expectedUrl.origin || finalUrl.pathname !== expectedUrl.pathname) {
        throw new Error('Catalogue redirect target was not accepted.');
      }
      return response.text();
    }).then(function (raw) {
      if (raw.length > 65536) throw new Error('Catalogue exceeds the accepted size limit.');
      var catalogue = JSON.parse(raw);
      if (!catalogue || catalogue.schemaVersion !== 1 || !marketplaceVersionParts(catalogue.catalogueVersion) ||
          !Array.isArray(catalogue.apps) || catalogue.apps.length > 100 ||
          !catalogue.publisher || catalogue.publisher.repository !== 'https://github.com/akbarambali157-dev/ChromeOS-Efficiency-Updates') {
        throw new Error('Catalogue schema or publisher was not accepted.');
      }
      var appsSeen = Object.create(null);
      var apps = catalogue.apps.filter(function (app) {
        if (!safeMarketplaceApp(app) || appsSeen[app.id]) return false;
        appsSeen[app.id] = true;
        return true;
      });
      if (!apps.length) throw new Error('No valid catalogue entries.');
      var previous = Array.isArray(saved.launcherMarketplaceCatalogue) ? saved.launcherMarketplaceCatalogue : [];
      var previousVersion = typeof saved.launcherMarketplaceCatalogueVersion === 'string'
        ? saved.launcherMarketplaceCatalogueVersion : '';
      if (previousVersion && compareMarketplaceVersions(catalogue.catalogueVersion, previousVersion) < 0) {
        throw new Error('A catalogue older than the saved version was rejected.');
      }
      var baselineKnown = !!previousVersion || previous.length > 0;
      var catalogueChanged = !!previousVersion && previousVersion !== catalogue.catalogueVersion;
      var changes = catalogueChanges(previous, apps);
      var changed = baselineKnown && (catalogueChanged || changes.newAppCount > 0 || changes.updatedAppCount > 0);
      var signature = changes.newApps.map(function (app) { return 'new:' + app.id + '@' + app.version; })
        .concat(changes.updatedApps.map(function (app) { return 'version:' + app.id + '@' + app.version; }))
        .sort().join(',');
      if (!signature && catalogueChanged) signature = 'catalogue:' + previousVersion + '->' + catalogue.catalogueVersion;
      var noticeKey = previousVersion + '->' + catalogue.catalogueVersion + ':' + (signature || 'unchanged');
      var priorState = saved.launcherMarketplaceUpdateState || {};
      var dismissedKey = saved.launcherMarketplaceDismissedNotice || '';
      var preservePending = !changed && priorState.hasChanges === true &&
        priorState.available === true && priorState.noticeKey !== dismissedKey;
      if (preservePending) {
        changes = {
          newApps: Array.isArray(priorState.newApps) ? priorState.newApps : [],
          updatedApps: Array.isArray(priorState.updatedApps) ? priorState.updatedApps : [],
          newAppCount: Number(priorState.newAppCount) || 0,
          updatedAppCount: Number(priorState.updatedAppCount) || 0
        };
        noticeKey = priorState.noticeKey;
        changed = true;
      }
      var catalogueOnly = changed && !changes.newAppCount && !changes.updatedAppCount;
      var changeCount = changes.newAppCount + changes.updatedAppCount + (catalogueOnly ? 1 : 0);
      var state = {
        hasChanges: !!changed,
        available: !!changed && noticeKey !== dismissedKey,
        catalogueVersion: catalogue.catalogueVersion,
        previousCatalogueVersion: preservePending ? priorState.previousCatalogueVersion : previousVersion,
        checkedAt: Date.now(),
        noticeKey: changed ? noticeKey : '',
        changeCount: changeCount,
        newAppCount: changes.newAppCount,
        updatedAppCount: changes.updatedAppCount,
        newApps: changes.newApps,
        updatedApps: changes.updatedApps,
        summary: preservePending && priorState.summary ? priorState.summary : makeMarketplaceSummary(catalogue.catalogueVersion, changes, catalogueOnly)
      };
      return chrome.storage.local.set({
        launcherMarketplaceCatalogue: apps,
        launcherMarketplaceCatalogueVersion: catalogue.catalogueVersion,
        launcherMarketplaceCatalogueChecked: state.checkedAt,
        launcherMarketplaceUpdateState: state,
        launcherMarketplaceCatalogueSource: 'vercel'
      }).then(function () {
        setMarketplaceBadge(state);
        return { ok: true, cached: false, state: state, apps: apps };
      });
    });
  }).catch(function () {
    return chrome.storage.local.get(['launcherMarketplaceCatalogue', 'launcherMarketplaceUpdateState']).then(function (saved) {
      setMarketplaceBadge(saved.launcherMarketplaceUpdateState);
      return { ok: false, message: 'The Vercel catalogue could not be reached. Your saved catalogue is unchanged.',
        state: saved.launcherMarketplaceUpdateState || null,
        apps: Array.isArray(saved.launcherMarketplaceCatalogue) ? saved.launcherMarketplaceCatalogue : [] };
    });
  }).finally(function () { marketplaceCheckPromise = null; });
  return marketplaceCheckPromise;
}
function dismissMarketplaceUpdateNotice() {
  return chrome.storage.local.get('launcherMarketplaceUpdateState').then(function (saved) {
    var state = saved.launcherMarketplaceUpdateState || {};
    if (!state.noticeKey) return state;
    state = Object.assign({}, state, { available: false });
    return chrome.storage.local.set({
      launcherMarketplaceDismissedNotice: state.noticeKey,
      launcherMarketplaceUpdateState: state
    }).then(function () { setMarketplaceBadge(state); return state; });
  });
}
function configureMarketplaceUpdateChecks() {
  try {
    chrome.alarms.get(MARKETPLACE_UPDATE_ALARM, function (alarm) {
      if (!alarm) chrome.alarms.create(MARKETPLACE_UPDATE_ALARM, {
        delayInMinutes: 5, periodInMinutes: MARKETPLACE_CHECK_INTERVAL_MINUTES
      });
    });
  } catch (e) {}
  checkMarketplaceUpdates(false).catch(noop);
}
chrome.alarms.onAlarm.addListener(function (alarm) {
  if (alarm && alarm.name === MARKETPLACE_UPDATE_ALARM) checkMarketplaceUpdates(false).catch(noop);
});
chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
  if (!message || typeof message.type !== 'string') return false;
  if (message.type === 'marketplaceUpdatesCheck') {
    checkMarketplaceUpdates(message.force === true).then(sendResponse).catch(function () {
      sendResponse({ ok: false, message: 'Could not check the Vercel catalogue.' });
    });
    return true;
  }
  if (message.type === 'marketplaceUpdatesDismiss') {
    dismissMarketplaceUpdateNotice().then(function (state) {
      sendResponse({ ok: true, state: state });
    }).catch(function () { sendResponse({ ok: false }); });
    return true;
  }
  if (message.type === 'marketplaceUpdatesGet') {
    chrome.storage.local.get(['launcherMarketplaceUpdateState', 'launcherMarketplaceDismissedNotice']).then(function (saved) {
      sendResponse({ ok: true, state: saved.launcherMarketplaceUpdateState || null,
        dismissedNotice: saved.launcherMarketplaceDismissedNotice || '' });
    }).catch(function () { sendResponse({ ok: false }); });
    return true;
  }
  return false;
});
