/* User-initiated OAuth connectors and opt-in WhatsApp Business alerts. */
(function(g){
'use strict';
var root=null,app=null,ui=null,config={},tokens={},busy=false;
var $=function(id){return document.getElementById(id);};
function node(tag,text,cls){var n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
function status(text,error){if(ui&&ui.status){ui.status.textContent=text||'';ui.status.className='status'+(error?' err':'');}}
var SECRET_KEYS=['launcherOAuthTokens','launcherWhatsAppTriggerSecret','ghToken'];
function get(keys){var secrets=keys.filter(function(k){return SECRET_KEYS.indexOf(k)>=0;}),plain=keys.filter(function(k){return SECRET_KEYS.indexOf(k)<0;});return new Promise(function(resolve,reject){chrome.storage.local.get(plain,function(d){if(chrome.runtime.lastError){reject(new Error('Could not read connector settings.'));return;}var pending=secrets.length?window.LauncherVault.get(secrets):Promise.resolve({});pending.then(function(v){resolve(Object.assign({},d||{},v||{}));}).catch(reject);});});}
function set(values){var secret={},plain={};Object.keys(values||{}).forEach(function(k){if(SECRET_KEYS.indexOf(k)>=0)secret[k]=values[k];else plain[k]=values[k];});var jobs=[];if(Object.keys(plain).length)jobs.push(new Promise(function(resolve,reject){chrome.storage.local.set(plain,function(){if(chrome.runtime.lastError)reject(new Error('Could not save connector settings.'));else resolve();});}));if(Object.keys(secret).length)jobs.push(window.LauncherVault.set(secret));return Promise.all(jobs).then(function(){return true;});}
function randomBytes(n){var bytes=new Uint8Array(n);crypto.getRandomValues(bytes);return bytes;}
function b64url(buffer){var bytes=new Uint8Array(buffer),s='';for(var i=0;i<bytes.length;i++)s+=String.fromCharCode(bytes[i]);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
async function pkce(){var verifier=b64url(randomBytes(48)),digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier));return{verifier:verifier,challenge:b64url(digest)};}
function randomState(){return b64url(randomBytes(24));}
function apiBase(){
 return String(config.companionApiBase||'https://chromeos-efficiency-marketplace-qv62x9cmc.vercel.app').replace(/\/+$/,'');
}
async function getWhatsAppInbox(options){
 options=options||{};
 var saved=await get(['launcherWhatsAppTriggerSecret']),secret=String(saved.launcherWhatsAppTriggerSecret||'');
 if(!secret)throw new Error('WhatsApp deployment trigger token is not configured.');
 var response=await fetch(apiBase()+'/api/companion/whatsapp-inbox?limit='+encodeURIComponent(Math.min(50,Math.max(1,Number(options.limit)||25))),{headers:{Authorization:'Bearer '+secret},cache:'no-store'});
 var body=await response.json().catch(function(){return{};});
 if(!response.ok||!body.ok)throw new Error(body.message||body.error||'WhatsApp inbox could not be read.');
 return Array.isArray(body.messages)?body.messages:[];
}
async function sendWhatsAppMessage(to,message){
 var saved=await get(['launcherWhatsAppTriggerSecret','launcherWhatsAppOptIn']);
 if(!saved.launcherWhatsAppOptIn)throw new Error('Confirm the configured WhatsApp recipient opt-in first.');
 var secret=String(saved.launcherWhatsAppTriggerSecret||'');if(!secret)throw new Error('WhatsApp deployment trigger token is not configured.');
 var response=await fetch(apiBase()+'/api/companion/whatsapp',{method:'POST',headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},body:JSON.stringify({to:String(to||'').replace(/^\+/,'').slice(0,20),message:String(message||'').replace(/\s+/g,' ').slice(0,300)})});
 var body=await response.json().catch(function(){return{};});
 if(!response.ok||!body.ok)throw new Error(body.message||body.error||'WhatsApp reply was not accepted.');
 return body;
}
async function refreshWhatsAppInbox(){
 if(!ui||!ui.waInboxList)return;
 ui.waInboxList.textContent='Loading inbox…';
 try{
  var messages=await getWhatsAppInbox({limit:30});ui.waInboxList.textContent='';
  if(!messages.length){ui.waInboxList.textContent='No recent inbound messages. Configure the Meta webhook to receive new messages.';return messages;}
  messages.forEach(function(message){
   var card=node('article',undefined,'wa-inbox-message');
   var header=node('div',undefined,'wa-inbox-head');
   var sender=node('strong','+'+String(message.from||'unknown'));var when=node('time',message.timestamp?new Date(Number(message.timestamp)*1000).toLocaleString():new Date(message.receivedAt||Date.now()).toLocaleString());
   header.appendChild(sender);header.appendChild(when);card.appendChild(header);
   if(message.name)card.appendChild(node('small',message.name,'wa-inbox-name'));
   card.appendChild(node('p',String(message.text||'').slice(0,1000),'wa-inbox-text'));
   var reply=button('Reply to this number',function(){ui.waReplyTo.value=String(message.from||'');ui.waReplyText.focus();status('Compose a reply. Sending requires a second confirmation.');});
   card.appendChild(reply);ui.waInboxList.appendChild(card);
  });
  return messages;
 }catch(error){ui.waInboxList.textContent='Inbox unavailable: '+error.message;throw error;}
}
function redirectUri(){if(!chrome.identity||!chrome.identity.getRedirectURL)throw new Error('Chrome identity OAuth is unavailable in this runtime.');return chrome.identity.getRedirectURL('connector');}
function formRequest(url,params){return fetch(url,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','Accept':'application/json'},body:new URLSearchParams(params)}).then(function(r){return r.json().catch(function(){return{};}).then(function(d){if(!r.ok||d.error)throw new Error(d.error_description||d.error||'Token exchange failed ('+r.status+').');return d;});});}
function oauthFlow(provider,clientId){
 if(!clientId||clientId.length>300) return Promise.reject(new Error('Enter the OAuth client ID first.'));
 if(!chrome.identity||!chrome.identity.launchWebAuthFlow)return Promise.reject(new Error('Chrome identity flow is unavailable. Reload the extension in Chrome.'));
 var specs={
  google:{auth:'https://accounts.google.com/o/oauth2/v2/auth',token:'https://oauth2.googleapis.com/token',scopes:['openid','email','profile','https://www.googleapis.com/auth/drive.metadata.readonly','https://www.googleapis.com/auth/youtube.readonly']},
  x:{auth:'https://twitter.com/i/oauth2/authorize',token:'https://api.x.com/2/oauth2/token',scopes:['users.read','tweet.read','offline.access']}
 };
 var spec=specs[provider];if(!spec)return Promise.reject(new Error('Unknown OAuth connector.'));
 var redirect=redirectUri(),state=randomState();
 return pkce().then(function(pk){
  var url=new URL(spec.auth);url.searchParams.set('response_type','code');url.searchParams.set('client_id',clientId);url.searchParams.set('redirect_uri',redirect);url.searchParams.set('scope',spec.scopes.join(' '));url.searchParams.set('state',state);url.searchParams.set('code_challenge',pk.challenge);url.searchParams.set('code_challenge_method','S256');
  if(provider==='google'){url.searchParams.set('access_type','online');url.searchParams.set('include_granted_scopes','true');}
  return new Promise(function(resolve,reject){chrome.identity.launchWebAuthFlow({url:url.toString(),interactive:true},function(redirected){var err=chrome.runtime.lastError;if(err){reject(new Error(err.message||'OAuth window failed.'));return;}resolve(redirected);});}).then(function(redirected){
   if(!redirected)throw new Error('Authorization was cancelled.');
   var returned=new URL(redirected),returnedState=returned.searchParams.get('state'),code=returned.searchParams.get('code'),error=returned.searchParams.get('error');
   if(error)throw new Error('Provider authorization failed: '+error);
   if(returnedState!==state||!code)throw new Error('OAuth state validation failed or the provider returned no code.');
   return formRequest(spec.token,{client_id:clientId,grant_type:'authorization_code',code:code,redirect_uri:redirect,code_verifier:pk.verifier}).then(function(token){
    if(!token.access_token)throw new Error('Provider returned no access token.');
    return{accessToken:token.access_token,tokenType:token.token_type||'Bearer',scope:token.scope||spec.scopes.join(' '),expiresAt:Date.now()+(Number(token.expires_in)||3600)*1000,clientId:clientId,redirectUri:redirect};
   });
  });
 });
}
async function saveToken(provider,token){
 tokens[provider]=token;await set({launcherOAuthTokens:tokens});renderState();return token;
}
async function apiGet(url,token){
 var response=await fetch(url,{headers:{Authorization:'Bearer '+token.accessToken,Accept:'application/json'},cache:'no-store'}),data=await response.json().catch(function(){return{};});
 if(!response.ok)throw new Error((data&&data.error&&data.error.message)||data.detail||'Connector request failed ('+response.status+').');
 return data;
}
async function testGoogle(resource){
 var token=tokens.google;if(!token||token.expiresAt<Date.now()+30000)throw new Error('Google connection is missing or expired. Reconnect Google.');
 if(resource==='drive'){var d=await apiGet('https://www.googleapis.com/drive/v3/about?fields=user(displayName,emailAddress)',token);return 'Google Drive connected as '+String(d.user&&d.user.displayName||d.user&&d.user.emailAddress||'Google user')+'.';}
 var y=await apiGet('https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true',token);var item=y.items&&y.items[0];return item?'YouTube connected: '+String(item.snippet&&item.snippet.title||'channel')+'.':'Google token valid; no YouTube channel was returned.';
}
async function testX(){
 var token=tokens.x;if(!token||token.expiresAt<Date.now()+30000)throw new Error('X connection is missing or expired. Reconnect X.');
 var d=await apiGet('https://api.x.com/2/users/me?user.fields=name,username',token);return 'X connected as '+String(d.data&&d.data.name||d.data&&d.data.username||'account')+'.';
}
async function testGithub(){
 var saved=await get(['ghToken']);var token=String(saved.ghToken||'');
 if(!token)return 'No GitHub token is saved. Open the GitHub workspace and connect your account there.';
 var response=await fetch('https://api.github.com/user',{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}});
 var d=await response.json().catch(function(){return{};});if(!response.ok)throw new Error('GitHub token check failed ('+response.status+').');
 return 'GitHub connected as '+String(d.login||'account')+'.';
}
function card(title,description){var c=node('article',undefined,'connector-card');c.appendChild(node('h3',title));c.appendChild(node('p',description));return c;}
function button(label,handler,cls){var b=node('button',label,cls||'ghost');b.type='button';b.addEventListener('click',function(){Promise.resolve().then(handler).catch(function(e){status(label+' failed: '+(e.message||e),true);});});return b;}
function renderState(){
 if(!ui)return;
 function summary(id,token){var el=$(id);if(!el)return;el.textContent=token?(token.expiresAt>Date.now()?'Connected · expires '+new Date(token.expiresAt).toLocaleTimeString():'Expired · reconnect required'):'Not connected';}
 summary('connGoogleState',tokens.google);summary('connXState',tokens.x);
 get(['ghToken','launcherWhatsAppAlertsEnabled','launcherWhatsAppTriggerSecret','launcherWhatsAppOptIn','launcherOAuthConfig']).then(function(d){
  if(!ui)return;ui.ghState.textContent=d.ghToken?'Uses existing GitHub workspace token':'Not connected in this workspace';
  ui.waEnabled.checked=d.launcherWhatsAppAlertsEnabled===true;ui.waOptIn.checked=d.launcherWhatsAppOptIn===true;ui.waSecret.value=d.launcherWhatsAppTriggerSecret||'';
  config=d.launcherOAuthConfig||{};ui.googleClient.value=config.googleClientId||'';ui.xClient.value=config.xClientId||'';if(ui.apiBase)ui.apiBase.value=config.companionApiBase||'https://chromeos-efficiency-marketplace-qv62x9cmc.vercel.app';
 }).catch(function(e){status('Could not load connector state: '+e.message,true);});
}
function build(){
 root.textContent='';var shell=node('div',undefined,'connectors-shell'),head=node('header',undefined,'connectors-head');
 head.appendChild(node('p','ACCOUNT CONNECTIONS','connector-eyebrow'));head.appendChild(node('h2','Connect the services you use'));head.appendChild(node('p','Authorize each service explicitly. Permissions are read-only in this first connector set. Tokens stay in extension-local storage and are not sent to AI prompts.'));
 ui={};var redirect=node('div',undefined,'connector-redirect'),redirectLabel=node('label','Chrome OAuth redirect URL');ui.redirect=node('input');ui.redirect.readOnly=true;try{ui.redirect.value=redirectUri();}catch(e){ui.redirect.value='Unavailable in this extension context: '+e.message;}redirectLabel.appendChild(ui.redirect);redirect.appendChild(redirectLabel);redirect.appendChild(button('Copy redirect URL',function(){return navigator.clipboard.writeText(ui.redirect.value).then(function(){status('Redirect URL copied.');});}));shell.appendChild(head);shell.appendChild(redirect);
 var grid=node('div',undefined,'connector-grid');
 var github=card('GitHub','Uses the token already saved in the GitHub workspace. The connector can verify your identity and read repository metadata through the existing GitHub connection.');ui.ghState=node('p','Checking…','connector-state');github.appendChild(ui.ghState);github.appendChild(button('Test GitHub connection',async function(){var result=await testGithub();status(result);}));github.appendChild(button('Open GitHub workspace',function(){if(g.CCWorkspaces)g.CCWorkspaces.setWorkspace('github');status('Open the GitHub workspace to configure its connection.');}));grid.appendChild(github);
 var google=card('Google Drive + YouTube','One user-approved Google OAuth connection. It requests basic identity, Drive metadata and YouTube read access; it does not upload, edit or delete content.');var form=node('label','Google OAuth client ID');ui.googleClient=node('input');ui.googleClient.maxLength=300;ui.googleClient.placeholder='Client ID from your Google Cloud OAuth app';form.appendChild(ui.googleClient);google.appendChild(form);var gs=node('p','Not connected','connector-state');gs.id='connGoogleState';google.appendChild(gs);google.appendChild(button('Connect Google',async function(){config.googleClientId=ui.googleClient.value.trim();await set({launcherOAuthConfig:config});var t=await oauthFlow('google',config.googleClientId);await saveToken('google',t);status('Google OAuth completed. Testing Drive and YouTube…');var a=await testGoogle('drive'),b=await testGoogle('youtube');status(a+' '+b);},'primary'));google.appendChild(button('Test Drive metadata',async function(){status(await testGoogle('drive'));}));google.appendChild(button('Test YouTube account',async function(){status(await testGoogle('youtube'));}));google.appendChild(button('Remove Google token from this extension',async function(){await disconnect('google');status('Google access token removed from this extension. Provider-side app access may still need to be revoked in Google account settings.');}));grid.appendChild(google);
 var x=card('X (read-only)','Connect an X developer OAuth app to inspect the authorized profile. Posting, reading private messages and follow actions are not enabled.');var xf=node('label','X OAuth 2.0 client ID');ui.xClient=node('input');ui.xClient.maxLength=300;ui.xClient.placeholder='Client ID from your X developer app';xf.appendChild(ui.xClient);x.appendChild(xf);var xs=node('p','Not connected','connector-state');xs.id='connXState';x.appendChild(xs);x.appendChild(button('Connect X',async function(){config.xClientId=ui.xClient.value.trim();await set({launcherOAuthConfig:config});var t=await oauthFlow('x',config.xClientId);await saveToken('x',t);status(await testX());},'primary'));x.appendChild(button('Test X profile',async function(){status(await testX());}));x.appendChild(button('Remove X token from this extension',async function(){await disconnect('x');status('X access token removed from this extension. Provider-side app access may still need to be revoked in X settings.');}));grid.appendChild(x);
 var meta=card('Instagram / Meta','Official access requires a Meta developer app, correct Instagram account type, permissions and possible app review. This workspace does not scrape logged-in websites or reuse browser cookies.');meta.appendChild(node('p','Not configured · setup and permission review required','connector-state'));var link=node('a','Read Meta Instagram API setup','connector-link');link.href='https://developers.facebook.com/docs/instagram-platform/';link.target='_blank';link.rel='noopener noreferrer';meta.appendChild(link);grid.appendChild(meta);
 var wa=card('WhatsApp Business alerts','Send short workspace alerts to the one recipient configured on the deployment, using an approved WhatsApp Business template. This is not personal WhatsApp Web automation.');ui.waState=node('p','Server connection not checked','connector-state');wa.appendChild(ui.waState);
 var secretLabel=node('label','Private deployment trigger token');ui.waSecret=node('input');ui.waSecret.type='password';ui.waSecret.autocomplete='off';ui.waSecret.maxLength=200;ui.waSecret.placeholder='Provided by the deployment owner after server setup';secretLabel.appendChild(ui.waSecret);wa.appendChild(secretLabel);
 var opt=node('label',undefined,'connector-check');ui.waOptIn=node('input');ui.waOptIn.type='checkbox';opt.appendChild(ui.waOptIn);opt.appendChild(document.createTextNode('I have opted in to receive WhatsApp alerts at the recipient configured by the deployment owner.'));wa.appendChild(opt);
 var enabled=node('label',undefined,'connector-check');ui.waEnabled=node('input');ui.waEnabled.type='checkbox';enabled.appendChild(ui.waEnabled);enabled.appendChild(document.createTextNode('Send selected workspace completion and critical-error alerts to WhatsApp.'));wa.appendChild(enabled);
 wa.appendChild(button('Save WhatsApp alert settings',async function(){await set({launcherWhatsAppTriggerSecret:ui.waSecret.value.trim(),launcherWhatsAppOptIn:ui.waOptIn.checked,launcherWhatsAppAlertsEnabled:ui.waEnabled.checked});status('WhatsApp alert preferences saved on this device. Server configuration is still required.');},'primary'));
 wa.appendChild(button('Send test alert',async function(){await set({launcherWhatsAppTriggerSecret:ui.waSecret.value.trim(),launcherWhatsAppOptIn:ui.waOptIn.checked});if(!ui.waOptIn.checked)throw new Error('Confirm your opt-in before sending a test alert.');var result=await g.CCConnectors.sendWhatsAppAlert('My Launcher connector test: WhatsApp Business alerts are configured.');ui.waState.textContent=result?'Server accepted a WhatsApp template message.':'Not accepted';status('WhatsApp Business accepted the test message request.');}));

 var baseLabel=node('label','Marketplace API base URL');ui.apiBase=node('input');ui.apiBase.maxLength=240;ui.apiBase.placeholder='https://your-marketplace-project.vercel.app';ui.apiBase.value=config.companionApiBase||'https://chromeos-efficiency-marketplace-qv62x9cmc.vercel.app';baseLabel.appendChild(ui.apiBase);wa.appendChild(baseLabel);
 wa.appendChild(button('Save Marketplace API URL',async function(){var value=ui.apiBase.value.trim().replace(/\/+$/,'');if(!/^https:\/\/[a-z0-9.-]+(?::[0-9]+)?$/i.test(value))throw new Error('Enter an HTTPS deployment origin only.');config.companionApiBase=value;await set({launcherOAuthConfig:config});status('Marketplace API base URL saved for connector requests.');}));
 ui.waInboxList=node('div',undefined,'wa-inbox-list');wa.appendChild(ui.waInboxList);
 wa.appendChild(button('Refresh WhatsApp inbox',async function(){var messages=await refreshWhatsAppInbox();status('Loaded '+messages.length+' recent WhatsApp messages.');}));
 var replyForm=node('div',undefined,'wa-reply-form');ui.waReplyTo=node('input');ui.waReplyTo.placeholder='Allowlisted phone number from inbox';ui.waReplyTo.maxLength=20;ui.waReplyTo.inputMode='numeric';ui.waReplyText=node('textarea');ui.waReplyText.rows=3;ui.waReplyText.maxLength=300;ui.waReplyText.placeholder='Write a WhatsApp reply…';
 replyForm.appendChild(ui.waReplyTo);replyForm.appendChild(ui.waReplyText);
 replyForm.appendChild(button('Send WhatsApp reply',async function(){
  var to=ui.waReplyTo.value.trim().replace(/^\+/,'').replace(/\s/g,''),message=ui.waReplyText.value.trim();
  if(!/^[0-9]{8,20}$/.test(to)||!message)throw new Error('Select a sender from the inbox and write a message.');
  if(!confirm('Send this WhatsApp message to +'+to+'?\\n\\n'+message))return;
  var result=await sendWhatsAppMessage(to,message);
  ui.waReplyText.value='';status('WhatsApp accepted the reply using '+result.deliveryMode+' delivery.');
 }));
 wa.appendChild(replyForm);

 wa.appendChild(node('p','The recipient number, sender phone number ID, Meta access token and approved template are configured only on the server. This control cannot choose or change the recipient.','connector-note'));grid.appendChild(wa);
 shell.appendChild(grid);ui.status=node('div','','status');ui.status.setAttribute('role','status');ui.status.setAttribute('aria-live','polite');shell.appendChild(ui.status);
 var footer=node('p','OAuth applications must be registered with the exact redirect URI shown above. Connection prompts start only after you tap Connect. Access tokens remain local to this extension profile; disconnecting removes the local token.','connector-footer');shell.appendChild(footer);root.appendChild(shell);
}
async function open(appInstance){
 app=appInstance||app;root=document.getElementById('connectorsRoot');if(!root)return Promise.reject(new Error('Connector hub panel is missing.'));
 if(!ui)build();
 var saved=await get(['launcherOAuthTokens']);tokens=saved.launcherOAuthTokens||{};
 renderState();status('Connector status loaded.');return{available:true};
}
async function disconnect(provider){
 delete tokens[provider];await set({launcherOAuthTokens:tokens});renderState();
}
async function execute(name,args,agentApp){
 args=args||{};if(name==='connector_drive_search'){
  var token=tokens.google;if(!token||token.expiresAt<Date.now())throw new Error('Google Drive is not connected or token has expired.');
  var q=String(args.query||'').trim().slice(0,160);if(!q)throw new Error('Search query required.');
  var escaped=q.replace(/\\/g,'\\\\').replace(/'/g,"\\'");
  var url='https://www.googleapis.com/drive/v3/files?q='+encodeURIComponent("name contains '"+escaped+"' and trashed=false")+'&pageSize=20&orderBy=modifiedTime desc&fields=files(id,name,mimeType,modifiedTime,webViewLink)';
  return apiGet(url,token);
 }
 if(name==='connector_youtube_search'){
  var yt=tokens.google;if(!yt||yt.expiresAt<Date.now())throw new Error('Google YouTube connection is not available.');
  var term=String(args.query||'').trim().slice(0,100);if(!term)throw new Error('Search query required.');
  var searchUrl='https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=10&q='+encodeURIComponent(term);
  return apiGet(searchUrl,yt);
 }
 if(name==='connector_whatsapp_inbox')return getWhatsAppInbox({limit:args.limit||25});
 if(name==='connector_whatsapp_reply'){
  if(!agentApp||typeof agentApp.askWorkspaceQuestion!=='function')throw new Error('User confirmation is unavailable; no WhatsApp message was sent.');
  var to=String(args.to||'').replace(/^\+/,'').slice(0,20),message=String(args.message||'').trim().slice(0,300);
  if(!/^[0-9]{8,20}$/.test(to)||!message)throw new Error('Valid phone number and message text required.');
  var choice=await agentApp.askWorkspaceQuestion({question:'Send this exact WhatsApp message to +'+to+'?\\n\\n'+message,options:['Send this message','Cancel'],recommendedIndex:1});
  if(!choice||choice.selectedIndex!==0)return{sent:false,cancelled:true};
  return sendWhatsAppMessage(to,message);
 }
 if(name==='connector_x_profile'){
  var xt=tokens.x;if(!xt||xt.expiresAt<Date.now())throw new Error('X is not connected or token expired.');
  var username=String(args.username||'').replace(/^@/,'').slice(0,50);if(!/^[A-Za-z0-9_]{1,50}$/.test(username))throw new Error('Valid X username required.');
  return apiGet('https://api.x.com/2/users/by/username/'+encodeURIComponent(username)+'?user.fields=name,username,description,public_metrics',xt);
 }
 throw new Error('Unknown connector tool: '+name);
}
async function sendWhatsAppAlert(message){return sendWhatsAppMessage('',message);}
function alertForNotification(payload){
 return get(['launcherWhatsAppAlertsEnabled','launcherWhatsAppOptIn']).then(function(saved){
  if(!saved.launcherWhatsAppAlertsEnabled||!saved.launcherWhatsAppOptIn)return false;
  var level=payload&&payload.level||'info';if(['success','error','warning'].indexOf(level)<0)return false;if(['workspace','device','marketplace'].indexOf(payload&&payload.category)<0)return false;
  var summary=String(payload.title||'Workspace update')+': '+String(payload.message||'').slice(0,180);
  return sendWhatsAppAlert(summary).then(function(){return true;});
 });
}
function getDefinitions(){
 return[
  {name:'connector_drive_search',description:'Search file metadata in the user-authorized Google Drive account. Read-only; returns file names, IDs, types, modified times and web links, not file content.',parameters:{type:'object',properties:{query:{type:'string'}},required:['query'],additionalProperties:false}},
  {name:'connector_youtube_search',description:'Search public YouTube videos using the user-authorized Google account token. Read-only; returns video IDs, titles, descriptions and channel metadata.',parameters:{type:'object',properties:{query:{type:'string'}},required:['query'],additionalProperties:false}},
  {name:'connector_x_profile',description:'Read a public X profile by username using the user-authorized X account. Does not post, message or follow.',parameters:{type:'object',properties:{username:{type:'string'}},required:['username'],additionalProperties:false}},
  {name:'connector_whatsapp_inbox',description:'Read recent inbound WhatsApp Business messages from the configured sender. This is a private server-side inbox.',parameters:{type:'object',properties:{limit:{type:'integer',minimum:1,maximum:50}},additionalProperties:false}},
  {name:'connector_whatsapp_reply',description:'Draft a reply to an inbound WhatsApp Business sender. Always asks the user to confirm the exact recipient and message before sending. Server allowlist and WhatsApp time-window/template rules still apply.',parameters:{type:'object',properties:{to:{type:'string'},message:{type:'string'}},required:['to','message'],additionalProperties:false}}
 ];
}
g.CCConnectors=Object.freeze({open:open,disconnect:disconnect,execute:execute,definitions:getDefinitions(),sendWhatsAppAlert:sendWhatsAppAlert,sendWhatsAppMessage:sendWhatsAppMessage,getWhatsAppInbox:getWhatsAppInbox,refreshWhatsAppInbox:refreshWhatsAppInbox,alertForNotification:alertForNotification,test:Object.freeze({providers:['github','google-drive','youtube','x','whatsapp-business'],scopes:{google:['drive.metadata.readonly','youtube.readonly'],x:['users.read','tweet.read']}})});
})(window);
