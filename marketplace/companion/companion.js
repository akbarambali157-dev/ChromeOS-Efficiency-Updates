(function(){
'use strict';
var API='/api/companion',SIGNAL=API+'/signal',state={sid:'',secret:'',pc:null,channel:null,timer:null,seen:Object.create(null),remoteReady:false,pendingIce:[],file:null,transferBusy:false};
var $=function(id){return document.getElementById(id);};
function status(text,error){$('pairStatus').textContent=text||'';$('pairStatus').className='status'+(error?' error':'');}
function connection(text,ok){$('connectionState').textContent=text;$('connectionState').classList.toggle('connected',!!ok);}
function appendMessage(role,text){
 var n=document.createElement('p');n.className='message '+role;n.textContent=String(text||'').slice(0,12000);$('chatMessages').appendChild(n);$('chatMessages').scrollTop=$('chatMessages').scrollHeight;
}
function pairFromUrl(){
 var hash=new URLSearchParams(location.hash.slice(1)),sid=hash.get('sid')||'',secret=hash.get('secret')||'';
 if(!/^[a-f0-9]{32}$/.test(sid)||!/^[A-Za-z0-9_-]{40,60}$/.test(secret))return null;
 return{sid:sid,secret:secret};
}
async function signal(type,payload){
 var response=await fetch(SIGNAL+'?sid='+encodeURIComponent(state.sid),{method:'POST',headers:{'Authorization':'Bearer '+state.secret,'Content-Type':'application/json'},body:JSON.stringify({sid:state.sid,from:'phone',type:type,payload:payload})});
 var body=await response.json().catch(function(){return{};});
 if(!response.ok||!body.ok)throw new Error(body.message||body.error||'Could not send the pairing signal ('+response.status+').');
 return body;
}
async function poll(){
 if(!state.sid||!state.secret)return;
 try{
  var response=await fetch(SIGNAL+'?sid='+encodeURIComponent(state.sid)+'&from=phone',{headers:{'Authorization':'Bearer '+state.secret},cache:'no-store'});
  var body=await response.json().catch(function(){return{};});
  if(response.status===404){if(state.pc&&state.pc.connectionState==='connected'){if(state.timer)clearInterval(state.timer);state.timer=null;status('The one-hour pairing link has expired, but this live connection remains open. Use a new link if you need to reconnect later.',true);return;}status('This pairing link expired before a connection was established. Create a new link from the laptop.',true);stop(true);return;}
  if(!response.ok||!body.ok)throw new Error(body.message||body.error||'Signal check failed.');
  (body.events||[]).forEach(async function(event){
   if(!event||state.seen[event.id]||event.from!=='desktop')return;state.seen[event.id]=true;
   try{
    if(event.type==='offer'){
     if(!state.pc)createPeer();
     if(state.pc.signalingState!=='stable')return;
     await state.pc.setRemoteDescription(event.payload);state.remoteReady=true;
     await flushIce();
     var answer=await state.pc.createAnswer();await state.pc.setLocalDescription(answer);
     await signal('answer',state.pc.localDescription.toJSON());
     status('Laptop offer received. Completing the secure connection…');
    }else if(event.type==='ice'){
     if(!state.pc)return;
     var candidate=new RTCIceCandidate(event.payload);
     if(state.remoteReady)await state.pc.addIceCandidate(candidate);else state.pendingIce.push(candidate);
    }
   }catch(e){status('Connection setup failed: '+e.message,true);}
  });
 }catch(e){status('Connection relay temporarily unavailable: '+e.message,true);}
}
async function flushIce(){
 if(!state.pc||!state.remoteReady)return;
 var list=state.pendingIce.splice(0);for(var i=0;i<list.length;i++)await state.pc.addIceCandidate(list[i]);
}
function waitForLocalIce(peer,limit){
 if(peer.iceGatheringState==='complete')return Promise.resolve();
 return new Promise(function(resolve,reject){
  var timer=setTimeout(function(){peer.removeEventListener('icegatheringstatechange',check);reject(new Error('Local connection information did not finish gathering.'))},limit||15000);
  function check(){if(peer.iceGatheringState==='complete'){clearTimeout(timer);peer.removeEventListener('icegatheringstatechange',check);resolve();}}
  peer.addEventListener('icegatheringstatechange',check);check();
 });
}
function offlineStatus(message,error){$('offlineStatus').textContent=message||'';$('offlineStatus').className='status'+(error?' error':'');}
async function createOfflineAnswer(){
 var raw=$('offlineOffer').value.trim();
 if(!raw)return offlineStatus('Paste the laptop offer first.',true);
 try{
  var offer=JSON.parse(raw);
  if(!offer||offer.type!=='offer'||typeof offer.sdp!=='string')throw new Error('The pasted text is not a valid WebRTC offer.');
  if(state.timer){clearInterval(state.timer);state.timer=null;}
  if(state.channel){try{state.channel.close();}catch(ignore){}}
  if(state.pc){try{state.pc.close();}catch(ignore){}}
  state.channel=null;state.pc=new RTCPeerConnection({iceServers:[]});state.file=null;state.remoteReady=false;state.pendingIce=[];
  state.pc.ondatachannel=function(event){attachChannel(event.channel);};
  state.pc.onconnectionstatechange=function(){
   var value=state.pc&&state.pc.connectionState||'closed';
   if(value==='connected'){connection('Offline connected',true);$('pairCard').hidden=true;$('chatCard').hidden=false;$('fileCard').hidden=false;offlineStatus('Direct offline LAN connection established.');}
   else if(value==='failed'){offlineStatus('Direct offline connection failed. Check both devices are on the same Wi‑Fi/hotspot and try creating a fresh offer.',true);}
  };
  await state.pc.setRemoteDescription(offer);state.remoteReady=true;await flushIce();
  var answer=await state.pc.createAnswer();await state.pc.setLocalDescription(answer);await waitForLocalIce(state.pc,15000);
  $('offlineAnswer').value=JSON.stringify(state.pc.localDescription.toJSON?state.pc.localDescription.toJSON():state.pc.localDescription);
  $('copyOfflineAnswer').disabled=false;offlineStatus('Answer ready. Copy it to the laptop and select Connect offline.');
 }catch(error){offlineStatus('Could not create offline answer: '+(error.message||error),true);}
}
function createPeer(){
 state.pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
 state.pc.onicecandidate=function(event){if(event.candidate)signal('ice',event.candidate.toJSON()).catch(function(e){status('Could not send network candidate: '+e.message,true);});};
 state.pc.onconnectionstatechange=function(){var s=state.pc&&state.pc.connectionState||'closed';if(s==='connected'){connection('Connected',true);$('pairCard').hidden=true;$('chatCard').hidden=false;$('fileCard').hidden=false;status('Secure phone-to-laptop connection established.');}else if(s==='failed'||s==='disconnected'||s==='closed'){connection(s==='failed'?'Connection failed':s,false);if(s==='failed')status('The network could not establish a direct connection. Create a fresh pairing link and try another network.',true);}};
 state.pc.ondatachannel=function(event){attachChannel(event.channel);};
}
function attachChannel(channel){
 state.channel=channel;channel.binaryType='arraybuffer';
 channel.onopen=function(){connection('Connected',true);$('pairCard').hidden=true;$('chatCard').hidden=false;$('fileCard').hidden=false;$('sendFileButton').disabled=!($('fileInput').files&&$('fileInput').files[0]);status('Connected to your laptop AI workspace.');appendMessage('system','You are connected. Messages go to the AI workspace open on your laptop.');};
 channel.onclose=function(){connection('Disconnected',false);$('sendFileButton').disabled=true;status('Data channel closed. Create a fresh pairing link to reconnect.',true);};
 channel.onerror=function(){status('The secure data channel reported an error.',true);};
 channel.onmessage=function(event){handleData(event.data);};
}
function handleData(data){
 if(data instanceof ArrayBuffer){receiveChunk(data);return;}
 var msg;try{msg=JSON.parse(String(data));}catch(ignore){status('An unreadable message was received.',true);return;}
 if(msg.kind==='assistant_reply'){appendMessage('assistant',msg.message||'');return;}
 if(msg.kind==='chat_ack'){status(msg.message||'Message accepted by laptop.');return;}
 if(msg.kind==='file_start'){
  if(state.file){status('A second file arrived before the first finished. The transfer was rejected.',true);state.file=null;return;}
  var meta=msg.file||{};if(!Number.isFinite(meta.size)||meta.size<0||meta.size>25*1024*1024){status('Incoming file exceeds the 25 MB limit.',true);return;}
  state.file={id:msg.id,chunks:[],size:meta.size,received:0,name:String(meta.name||'shared-file').slice(0,120),type:String(meta.type||'application/octet-stream').slice(0,100)};
  $('transferProgress').textContent='Receiving '+state.file.name+'…';return;
 }
 if(msg.kind==='file_end'){finishFile(msg.id);return;}
 if(msg.kind==='file_error'){status(msg.message||'The laptop rejected this file.',true);return;}
}
function receiveChunk(data){
 var f=state.file;if(!f)return;
 f.received+=data.byteLength;if(f.received>f.size||f.received>25*1024*1024){state.file=null;status('Incoming file exceeded its declared size. Transfer stopped.',true);return;}
 f.chunks.push(data);$('transferProgress').textContent='Receiving '+f.name+' · '+Math.round(100*f.received/Math.max(1,f.size))+'%';
}
function finishFile(id){
 var f=state.file;if(!f||f.id!==id)return;
 state.file=null;if(f.received!==f.size){status('File transfer incomplete. The received size did not match.',true);return;}
 var url=URL.createObjectURL(new Blob(f.chunks,{type:f.type})),item=document.createElement('div');item.className='received-item';
 var name=document.createElement('span');name.textContent=f.name+' · '+Math.ceil(f.size/1024)+' KB';
 var link=document.createElement('a');link.href=url;link.download=f.name;link.textContent='Save to Files';item.appendChild(name);item.appendChild(link);$('receivedFiles').prepend(item);
 $('transferProgress').textContent='Received '+f.name+'. Tap “Save to Files” to choose where it goes.';
}
function sendData(channel,data){return new Promise(function(resolve,reject){
 if(!channel||channel.readyState!=='open'){reject(new Error('The laptop connection is not open.'));return;}
 function attempt(){
  if(channel.readyState!=='open'){reject(new Error('The connection closed during transfer.'));return;}
  if(channel.bufferedAmount>512*1024){setTimeout(attempt,80);return;}
  try{channel.send(data);resolve();}catch(e){reject(e);}
 }
 attempt();
 });}
async function sendFile(){
 var file=$('fileInput').files&&$('fileInput').files[0];if(!file)return status('Choose a file first.',true);
 if(!state.channel||state.channel.readyState!=='open')return status('Connect to the laptop before sending a file.',true);
 if(file.size>25*1024*1024)return status('This file exceeds the 25 MB transfer limit.',true);
 if(state.transferBusy)return;
 state.transferBusy=true;$('sendFileButton').disabled=true;
 var id='phone-'+Date.now().toString(36);
 try{
  await sendData(state.channel,JSON.stringify({kind:'file_start',id:id,file:{name:file.name,type:file.type||'application/octet-stream',size:file.size}}));
  for(var offset=0;offset<file.size;offset+=16*1024){
   var chunk=await file.slice(offset,Math.min(file.size,offset+16*1024)).arrayBuffer();
   await sendData(state.channel,chunk);
   $('transferProgress').textContent='Sending '+file.name+' · '+Math.round(100*Math.min(file.size,offset+chunk.byteLength)/Math.max(1,file.size))+'%';
  }
  await sendData(state.channel,JSON.stringify({kind:'file_end',id:id}));
  $('transferProgress').textContent='Sent '+file.name+' to the laptop.';
 }catch(e){status('File transfer failed: '+e.message,true);try{await sendData(state.channel,JSON.stringify({kind:'file_error',message:e.message}));}catch(ignore){}}
 finally{state.transferBusy=false;$('sendFileButton').disabled=!state.channel||state.channel.readyState!=='open';}
}

function urlBase64ToUint8Array(value){
 var padding='='.repeat((4-value.length%4)%4),base=(value+padding).replace(/-/g,'+').replace(/_/g,'/'),raw=atob(base),output=new Uint8Array(raw.length);
 for(var i=0;i<raw.length;i++)output[i]=raw.charCodeAt(i);
 return output;
}
async function enablePush(){
 var button=$('enablePushButton'),statusNode=$('pushStatus');
 if(!state.sid||!state.secret){statusNode.textContent='Pair this phone with the laptop first.';return;}
 if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)){
  statusNode.textContent='This browser does not support web push notifications.';return;
 }
 var standalone=(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
 var ua=navigator.userAgent||'',ios=/iPhone|iPad|iPod/.test(ua);
 if(ios&&!standalone){
  statusNode.textContent='On iPhone, first use Safari → Share → Add to Home Screen, then open the installed companion and try again.';
  return;
 }
 button.disabled=true;statusNode.textContent='Checking push notification setup…';
 try{
  var configResponse=await fetch(API+'/push-config',{cache:'no-store'});
  var config=await configResponse.json().catch(function(){return{};});
  if(!configResponse.ok||!config.enabled||!config.publicKey)throw new Error(config.message||'Push notifications are not configured on this deployment yet.');
  var permission=Notification.permission;
  if(permission!=='granted')permission=await Notification.requestPermission();
  if(permission!=='granted')throw new Error('Notification permission was not granted.');
  var registration=await navigator.serviceWorker.ready;
  var subscription=await registration.pushManager.getSubscription();
  if(!subscription)subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlBase64ToUint8Array(config.publicKey)});
  var response=await fetch(API+'/push-subscription',{method:'POST',headers:{Authorization:'Bearer '+state.secret,'Content-Type':'application/json'},body:JSON.stringify({sid:state.sid,subscription:subscription.toJSON()})});
  var result=await response.json().catch(function(){return{};});
  if(!response.ok||!result.ok)throw new Error(result.message||result.error||'The phone subscription could not be saved.');
  statusNode.textContent='Phone notifications enabled. The laptop can now alert you when a task finishes.';
 }catch(error){statusNode.textContent=error.message||'Phone notifications could not be enabled.';}
 finally{button.disabled=false;}
}
function stop(clearSecret){
 if(state.timer)clearInterval(state.timer);state.timer=null;
 if(state.channel){try{state.channel.close();}catch(ignore){}}
 if(state.pc){try{state.pc.close();}catch(ignore){}}
 state.channel=null;state.pc=null;state.sid='';state.secret='';state.seen=Object.create(null);state.pendingIce=[];state.remoteReady=false;state.file=null;
 if(clearSecret){localStorage.removeItem('launcherCompanionPair');history.replaceState(null,'',location.pathname+location.search);}
 connection('Not paired',false);$('pairCard').hidden=false;$('chatCard').hidden=true;$('fileCard').hidden=true;$('sendFileButton').disabled=true;
}
async function connect(){
 var pair=pairFromUrl()||((state.sid&&state.secret)?{sid:state.sid,secret:state.secret}:null);if(!pair){status('This page needs a valid, unexpired pairing link from your laptop.',true);return;}
 if(!confirm('Pair this phone with the laptop that created this private link? Only continue if you control that laptop.'))return;
 state.sid=pair.sid;state.secret=pair.secret;localStorage.setItem('launcherCompanionPair',JSON.stringify(pair));
 if(state.timer)clearInterval(state.timer);
 createPeer();connection('Connecting…',false);status('Contacting the laptop…');
 state.pc.ondatachannel=function(event){attachChannel(event.channel);};
 state.timer=setInterval(poll,1400);await poll();
}
$('connectButton').addEventListener('click',function(){connect().catch(function(e){status('Could not connect: '+e.message,true);});});
$('chatForm').addEventListener('submit',function(e){
 e.preventDefault();var text=$('chatInput').value.trim();if(!text)return;
 if(!state.channel||state.channel.readyState!=='open')return status('The laptop is not connected.',true);
 sendData(state.channel,JSON.stringify({kind:'chat',message:text})).then(function(){appendMessage('user',text);$('chatInput').value='';status('Message sent. Waiting for the laptop AI…');}).catch(function(err){status('Could not send message: '+err.message,true);});
});
$('sendFileButton').addEventListener('click',sendFile);
$('enablePushButton').addEventListener('click',enablePush);
$('createOfflineAnswer').addEventListener('click',createOfflineAnswer);
$('copyOfflineAnswer').addEventListener('click',function(){
 var answer=$('offlineAnswer').value;if(!answer)return;
 navigator.clipboard.writeText(answer).then(function(){offlineStatus('Offline answer copied. Paste it into the laptop companion.');}).catch(function(){offlineStatus('Clipboard unavailable. Select and copy the answer text manually.',true);});
});

$('fileInput').addEventListener('change',function(){var f=$('fileInput').files&&$('fileInput').files[0];$('sendFileButton').disabled=!f||!state.channel||state.channel.readyState!=='open';if(f&&f.size>25*1024*1024)status('Selected file is larger than 25 MB.',true);});
$('disconnectButton').addEventListener('click',function(){stop(true);status('This phone was disconnected.');});
$('installHint').addEventListener('click',function(){$('installDialog').showModal();});
$('closeInstall').addEventListener('click',function(){$('installDialog').close();});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(function(){});
(function(){var saved=localStorage.getItem('launcherCompanionPair');if(saved&&!location.hash){try{var p=JSON.parse(saved);if(p.sid&&p.secret){state.sid=p.sid;state.secret=p.secret;status('Previous pairing found. Tap Connect to resume while the session is still valid.');}}catch(ignore){}}if(pairFromUrl())status('Private pairing link detected. Tap Connect when ready.');})();
})();
