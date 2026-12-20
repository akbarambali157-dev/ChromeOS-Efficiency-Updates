/* Desktop-side phone companion: short-lived signalling + peer-to-peer encrypted data channel. */
(function(g){
'use strict';
var API='https://chromeos-efficiency-marketplace.vercel.app/api/companion',MAX_FILE=25*1024*1024;
var app=null,ui=null,initialized=false,session={sid:'',secret:'',expiresAt:0},pc=null,channel=null,pollTimer=null,seen=Object.create(null),pendingIce=[],remoteReady=false,incoming=null,busy=false;
function $(id){return document.getElementById(id);}
function status(text,error){if(!ui)return;ui.status.textContent=text||'';ui.status.className='status'+(error?' err':'');}
function appendTransfer(name,size,url){
 var row=document.createElement('div');row.className='workspace-card';var title=document.createElement('strong');title.textContent=name+' · '+Math.ceil(size/1024)+' KB';
 var link=document.createElement('a');link.href=url;link.download=name;link.textContent='Download to this laptop';link.style.display='inline-block';link.style.marginLeft='12px';link.style.color='var(--cc-accent,#8bbde2)';
 row.appendChild(title);row.appendChild(link);ui.transfers.prepend(row);
}
async function api(path,options){
 var response=await fetch(API+path,options||{}),data=await response.json().catch(function(){return{};});
 if(!response.ok||!data.ok)throw new Error(data.message||data.error||'Phone companion request failed ('+response.status+').');
 return data;
}
function sendSignal(type,payload){
 return api('/signal?sid='+encodeURIComponent(session.sid),{method:'POST',headers:{'Authorization':'Bearer '+session.secret,'Content-Type':'application/json'},body:JSON.stringify({sid:session.sid,from:'desktop',type:type,payload:payload})});
}
function createPeer(){
 closePeer();
 pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
 channel=pc.createDataChannel('launcher',{ordered:true});attachChannel(channel);
 pc.onicecandidate=function(event){if(event.candidate)sendSignal('ice',event.candidate.toJSON()).catch(function(e){status('Could not relay a network candidate: '+e.message,true);});};
 pc.onconnectionstatechange=function(){
  var s=pc&&pc.connectionState||'closed';
  if(s==='connected'){status('Phone connected. Chat and file transfer are available.');ui.disconnect.disabled=false;ui.fileSend.disabled=false;if(g.CCNotifications)g.CCNotifications.add({title:'Phone companion connected',message:'Your laptop workspace is connected to the phone.',category:'device',level:'success',source:'Phone companion'}).catch(function(){});}
  else if(s==='failed'){status('Direct connection failed. Your network may block WebRTC. Pair again or try another network.',true);ui.fileSend.disabled=true;}
  else if(s==='disconnected'||s==='closed'){ui.fileSend.disabled=true;}
 };
}
function attachChannel(value){
 channel=value;channel.binaryType='arraybuffer';
 channel.onopen=function(){status('Secure data channel open.');ui.fileSend.disabled=false;ui.disconnect.disabled=false;};
 channel.onclose=function(){status('Phone data channel closed.',true);ui.fileSend.disabled=true;};
 channel.onerror=function(){status('Phone data channel reported an error.',true);};
 channel.onmessage=function(event){handleMessage(event.data);};
}
async function flushIce(){
 if(!pc||!remoteReady)return;var list=pendingIce.splice(0);
 for(var i=0;i<list.length;i++)await pc.addIceCandidate(list[i]);
}
async function poll(){
 if(!session.sid||!session.secret)return;
 try{
  var data=await api('/signal?sid='+encodeURIComponent(session.sid)+'&from=desktop',{headers:{'Authorization':'Bearer '+session.secret},cache:'no-store'});
  (data.events||[]).forEach(async function(event){
   if(!event||seen[event.id]||event.from!=='phone')return;seen[event.id]=true;
   try{
    if(event.type==='answer'){
     if(!pc)return;
     if(pc.signalingState==='have-local-offer'){await pc.setRemoteDescription(event.payload);remoteReady=true;await flushIce();status('Phone answer received. Opening secure connection…');}
    }else if(event.type==='ice'){
     if(!pc)return;var candidate=new RTCIceCandidate(event.payload);
     if(remoteReady)await pc.addIceCandidate(candidate);else pendingIce.push(candidate);
    }
   }catch(e){status('Phone signalling error: '+e.message,true);}
  });
 }catch(e){status('Phone relay unavailable: '+e.message,true);}
}
function stopPolling(){if(pollTimer)clearInterval(pollTimer);pollTimer=null;}
function closePeer(){if(channel){try{channel.close();}catch(ignore){}}if(pc){try{pc.close();}catch(ignore){}}channel=null;pc=null;incoming=null;pendingIce=[];remoteReady=false;}
function reset(){
 stopPolling();closePeer();session={sid:'',secret:'',expiresAt:0};seen=Object.create(null);
 if(ui){ui.link.value='';ui.expiry.textContent='';ui.copy.disabled=true;ui.disconnect.disabled=true;ui.fileSend.disabled=true;}
}
function waitForIceComplete(peer,limit){
 if(peer.iceGatheringState==='complete')return Promise.resolve();
 return new Promise(function(resolve,reject){
  var timer=setTimeout(function(){peer.removeEventListener('icegatheringstatechange',check);reject(new Error('Local ICE gathering timed out. Keep both devices on the same network and try again.'));},limit||15000);
  function check(){if(peer.iceGatheringState==='complete'){clearTimeout(timer);peer.removeEventListener('icegatheringstatechange',check);resolve();}}
  peer.addEventListener('icegatheringstatechange',check);check();
 });
}
function offlineStatus(text,error){if(!ui)return;ui.offlineStatus.textContent=text||'';ui.offlineStatus.className='status'+(error?' err':'');}
async function createOfflineOffer(){
 if(busy)return;busy=true;ui.offlineCreate.disabled=true;offlineStatus('Creating an offline offer. No network relay is used…');
 try{
  stopPolling();closePeer();
  pc=new RTCPeerConnection({iceServers:[]});
  channel=pc.createDataChannel('launcher',{ordered:true});attachChannel(channel);
  pc.onconnectionstatechange=function(){
   var state=pc&&pc.connectionState||'closed';
   if(state==='connected'){status('Offline LAN connection established.');offlineStatus('Connected directly over the local network.');ui.disconnect.disabled=false;ui.fileSend.disabled=false;}
   else if(state==='failed'){offlineStatus('Offline connection failed. Check that both devices are on the same Wi‑Fi/hotspot.',true);ui.fileSend.disabled=true;}
  };
  var offer=await pc.createOffer();await pc.setLocalDescription(offer);await waitForIceComplete(pc,15000);
  ui.offlineOffer.value=JSON.stringify(pc.localDescription.toJSON?pc.localDescription.toJSON():pc.localDescription);
  ui.offlineCopy.disabled=false;ui.offlineApply.disabled=true;offlineStatus('Offer ready. Copy it to the phone, create an answer there, then paste the answer below.');
 }catch(error){offlineStatus('Could not create offline offer: '+(error.message||error),true);}
 finally{busy=false;ui.offlineCreate.disabled=false;}
}
async function applyOfflineAnswer(){
 if(!pc||pc.signalingState!=='have-local-offer')return offlineStatus('Create an offline offer first.',true);
 try{
  var answer=JSON.parse(ui.offlineAnswer.value);
  if(!answer||answer.type!=='answer'||typeof answer.sdp!=='string')throw new Error('The pasted text is not a valid WebRTC answer.');
  await pc.setRemoteDescription(answer);remoteReady=true;await flushIce();
  offlineStatus('Answer accepted. Establishing the direct data connection…');
 }catch(error){offlineStatus('Could not apply offline answer: '+(error.message||error),true);}
}
function sendData(data){return new Promise(function(resolve,reject){
 if(!channel||channel.readyState!=='open'){reject(new Error('The phone is not connected.'));return;}
 function attempt(){if(!channel||channel.readyState!=='open'){reject(new Error('Phone connection closed.'));return;}if(channel.bufferedAmount>512*1024){setTimeout(attempt,80);return;}try{channel.send(data);resolve();}catch(e){reject(e);}}
 attempt();
 });}
function handleMessage(data){
 if(data instanceof ArrayBuffer){receiveChunk(data);return;}
 var msg;try{msg=JSON.parse(String(data));}catch(ignore){status('Received an invalid phone message.',true);return;}
 if(msg.kind==='chat'){
  if(!app||!app.handleCompanionMessage){sendData(JSON.stringify({kind:'chat_ack',message:'Claude workspace is not available.'})).catch(function(){});return;}
  app.handleCompanionMessage(msg.message).then(function(result){if(!result||!result.queued)sendData(JSON.stringify({kind:'chat_ack',message:'Instruction accepted by Claude on the laptop.'})).catch(function(){});}).catch(function(e){sendData(JSON.stringify({kind:'chat_ack',message:e.message||'Could not submit the phone message.'})).catch(function(){});});
 }else if(msg.kind==='file_start'){
  if(incoming){sendData(JSON.stringify({kind:'file_error',message:'Another file is still being received.'})).catch(function(){});return;}
  var f=msg.file||{};if(!Number.isFinite(f.size)||f.size<0||f.size>MAX_FILE){sendData(JSON.stringify({kind:'file_error',message:'File exceeds the 25 MB transfer limit.'})).catch(function(){});return;}
  incoming={id:msg.id,name:String(f.name||'shared-file').slice(0,120),type:String(f.type||'application/octet-stream').slice(0,100),size:f.size,received:0,chunks:[]};status('Receiving '+incoming.name+'…');
 }else if(msg.kind==='file_end'){
  if(!incoming||incoming.id!==msg.id)return;
  var item=incoming;incoming=null;
  if(item.received!==item.size){status('File transfer incomplete; expected size did not match.',true);return;}
  var url=URL.createObjectURL(new Blob(item.chunks,{type:item.type}));appendTransfer(item.name,item.size,url);status('Received '+item.name+'. Choose Download to save it locally.');
  if(g.CCNotifications)g.CCNotifications.add({title:'File received from phone',message:item.name+' is ready to download on the laptop.',category:'device',level:'success',source:'Phone companion'}).catch(function(){});
 }else if(msg.kind==='file_error'){incoming=null;status(msg.message||'The phone rejected this transfer.',true);}
}
function receiveChunk(data){
 if(!incoming)return;incoming.received+=data.byteLength;
 if(incoming.received>incoming.size||incoming.received>MAX_FILE){incoming=null;status('Incoming file exceeded its declared size. Transfer stopped.',true);return;}
 incoming.chunks.push(data);status('Receiving '+incoming.name+' · '+Math.round(100*incoming.received/Math.max(1,incoming.size))+'%');
}
async function createPair(){
 if(busy)return;busy=true;ui.create.disabled=true;status('Creating a private one-hour pairing session…');
 try{
  var created=await api('/session',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
  session={sid:created.sid,secret:created.desktopSecret,expiresAt:created.expiresAt};seen=Object.create(null);
  ui.link.value=created.pairUrl;ui.copy.disabled=false;ui.expiry.textContent='Expires '+new Date(created.expiresAt).toLocaleTimeString();
  createPeer();var offer=await pc.createOffer();await pc.setLocalDescription(offer);
  await sendSignal('offer',pc.localDescription.toJSON());
  stopPolling();pollTimer=setInterval(poll,1400);
  status('Pairing link ready. Open it on your phone and tap Connect. The laptop will connect automatically when the phone accepts.');
  if(g.CCNotifications)g.CCNotifications.add({title:'Phone pairing link created',message:'The private pairing link expires in one hour. Share it only with your own phone.',category:'device',source:'Phone companion'}).catch(function(){});
 }catch(e){reset();status('Could not create pairing session: '+e.message,true);}
 finally{busy=false;ui.create.disabled=false;}
}
async function sendFile(){
 var file=ui.file.files&&ui.file.files[0];if(!file)return status('Choose a file first.',true);
 if(file.size>MAX_FILE)return status('Files are limited to 25 MB.',true);
 if(!channel||channel.readyState!=='open')return status('Connect the phone before transferring a file.',true);
 if(busy)return;busy=true;ui.fileSend.disabled=true;
 var id='desktop-'+Date.now().toString(36);
 try{
  await sendData(JSON.stringify({kind:'file_start',id:id,file:{name:file.name,type:file.type||'application/octet-stream',size:file.size}}));
  for(var offset=0;offset<file.size;offset+=16*1024){
   var chunk=await file.slice(offset,Math.min(file.size,offset+16*1024)).arrayBuffer();await sendData(chunk);
   status('Sending '+file.name+' to phone · '+Math.round(100*Math.min(file.size,offset+chunk.byteLength)/Math.max(1,file.size))+'%');
  }
  await sendData(JSON.stringify({kind:'file_end',id:id}));status('Sent '+file.name+' to the phone.');
 }catch(e){status('File transfer failed: '+e.message,true);sendData(JSON.stringify({kind:'file_error',message:e.message})).catch(function(){});}
 finally{busy=false;ui.fileSend.disabled=!channel||channel.readyState!=='open';}
}
function bind(){
 ui={create:$('deviceCreatePair'),disconnect:$('deviceDisconnect'),status:$('deviceStatus'),link:$('devicePairLink'),copy:$('deviceCopyPair'),expiry:$('deviceExpiry'),file:$('deviceFileInput'),fileSend:$('deviceSendFile'),transfers:$('deviceTransferList'),offlineCreate:$('deviceCreateOffline'),offlineCopy:$('deviceCopyOfflineOffer'),offlineOffer:$('deviceOfflineOffer'),offlineAnswer:$('deviceOfflineAnswer'),offlineApply:$('deviceApplyOfflineAnswer'),offlineStatus:$('deviceOfflineStatus')};
 if(!ui.create||ui.create.dataset.bound)return;
 ui.create.dataset.bound='1';ui.create.addEventListener('click',createPair);ui.disconnect.addEventListener('click',function(){reset();status('Phone disconnected.');});
 ui.copy.addEventListener('click',function(){if(!ui.link.value)return;navigator.clipboard&&navigator.clipboard.writeText(ui.link.value).then(function(){status('Private pairing link copied.');}).catch(function(){status('Could not access the clipboard; copy the link from the field.',true);});});
 ui.fileSend.addEventListener('click',sendFile);
 ui.offlineCreate.addEventListener('click',createOfflineOffer);
 ui.offlineCopy.addEventListener('click',function(){if(!ui.offlineOffer.value)return;navigator.clipboard.writeText(ui.offlineOffer.value).then(function(){offlineStatus('Offline offer copied. Paste it into the phone companion.');}).catch(function(){offlineStatus('Clipboard unavailable. Select and copy the offer text manually.',true);});});
 ui.offlineApply.addEventListener('click',applyOfflineAnswer);
 ui.offlineAnswer.addEventListener('input',function(){ui.offlineApply.disabled=!ui.offlineAnswer.value.trim();});
ui.file.addEventListener('change',function(){var f=ui.file.files&&ui.file.files[0];ui.fileSend.disabled=!f||!channel||channel.readyState!=='open';if(f&&f.size>MAX_FILE)status('Selected file exceeds 25 MB.',true);});
}
function open(appInstance){
 app=appInstance||app;bind();
 return new Promise(function(resolve){
  if(!g.chrome||!chrome.storage||!chrome.storage.local)return resolve({available:true,relay:API});
  chrome.storage.local.get('launcherOAuthConfig',function(saved){
   var config=saved&&saved.launcherOAuthConfig||{},candidate=String(config.companionApiBase||'').trim();
   if(candidate){
    try{var parsed=new URL(candidate);if(parsed.protocol==='https:'||parsed.hostname==='localhost')API=parsed.origin+'/api/companion';}
    catch(ignore){}
   }
   resolve({available:true,relay:API});
  });
 });
}
function suspend(){}
function notifyPhone(title,message){
 if(!session.sid||!session.secret)return Promise.resolve({sent:false,reason:'not_paired'});
 return api('/push-send',{method:'POST',headers:{Authorization:'Bearer '+session.secret,'Content-Type':'application/json'},body:JSON.stringify({sid:session.sid,title:String(title||'Claude task finished'),message:String(message||'Your laptop AI workspace has finished a task.')})});
}
function send(payload){
 if(!channel||channel.readyState!=='open')return false;
 try{channel.send(JSON.stringify(payload));return true;}catch(e){status('Could not send an update to the phone: '+e.message,true);return false;}
}
g.CCDeviceBridge=Object.freeze({open:open,suspend:suspend,send:send,notifyPhone:notifyPhone,test:Object.freeze({maxFileBytes:MAX_FILE,signalTypes:['offer','answer','ice']})});
})(window);
