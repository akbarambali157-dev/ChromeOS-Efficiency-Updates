(function(){
'use strict';
var $=function(id){return document.getElementById(id);};
var params=new URLSearchParams(location.search),role=params.get('role')==='phone'?'phone':'laptop';
var isExtension=!!(window.chrome&&chrome.storage&&chrome.storage.local),pc=null,channel=null,incoming=null,connected=false;
var MAX_FILE=2*1024*1024,CHUNK=16384,LOW_WATER=65536;
function status(message,error){var el=$('connectStatus');if(el){el.textContent=message||'';el.className='companion-status'+(error?' error':'');}}
function addMessage(who,text){var list=$('messageList');if(!list)return;var article=document.createElement('article');article.className='companion-message '+(who==='You'?'mine':'theirs');var head=document.createElement('strong');head.textContent=who;var body=document.createElement('p');body.textContent=String(text||'').slice(0,4000);article.appendChild(head);article.appendChild(body);list.appendChild(article);list.scrollTop=list.scrollHeight;}
function storageGet(keys){return new Promise(function(resolve,reject){if(!isExtension)return resolve({});chrome.storage.local.get(keys,function(v){if(chrome.runtime.lastError)return reject(new Error(chrome.runtime.lastError.message));resolve(v||{});});});}
function storageSet(values){return new Promise(function(resolve,reject){if(!isExtension)return resolve();chrome.storage.local.set(values,function(){if(chrome.runtime.lastError)return reject(new Error(chrome.runtime.lastError.message));resolve();});});}
function closePeer(){connected=false;if(channel){try{channel.close();}catch(ignore){}channel=null;}if(pc){try{pc.close();}catch(ignore){}pc=null;}renderConnection();}
function renderConnection(){var on=!!(channel&&channel.readyState==='open');connected=on;['messageInput','sendMessage','filePicker'].forEach(function(id){var el=$(id);if(el)el.disabled=!on;});var send=$('sendFile');if(send)send.disabled=!on;var pill=$('connectionState');if(pill){pill.textContent=on?'Connected directly':'Not connected';pill.className='companion-state'+(on?' connected':'');}}
function waitForIce(peer){return new Promise(function(resolve){if(peer.iceGatheringState==='complete')return resolve();var ended=false;function finish(){if(ended)return;ended=true;peer.removeEventListener('icegatheringstatechange',check);resolve();}function check(){if(peer.iceGatheringState==='complete')finish();}peer.addEventListener('icegatheringstatechange',check);setTimeout(finish,16000);});}
function newPeer(makeChannel){
 closePeer();
 pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
 pc.onconnectionstatechange=function(){if(pc){status('Connection: '+pc.connectionState);if(pc.connectionState==='failed'||pc.connectionState==='closed')renderConnection();}};
 pc.oniceconnectionstatechange=function(){if(pc&&pc.iceConnectionState==='failed')status('Network path could not be established. Try both devices on the same Wi-Fi or reconnect.',true);};
 if(makeChannel){channel=pc.createDataChannel('my-launcher-companion',{ordered:true});bindChannel(channel);}else pc.ondatachannel=function(e){channel=e.channel;bindChannel(channel);};
 return pc;
}
function bindChannel(dc){
 dc.binaryType='arraybuffer';dc.bufferedAmountLowThreshold=LOW_WATER;
 dc.onopen=function(){connected=true;renderConnection();status('Secure peer-to-peer connection established. No cloud file relay is used.');if(isExtension)storageGet(['ccCompanionOutbox','ccCompanionSettings','ccCompanionLastOutboxSent']).then(function(v){sendOutbox(v.ccCompanionOutbox,v.ccCompanionSettings||{},v.ccCompanionLastOutboxSent);}).catch(function(e){status('Could not check pending phone replies: '+e.message,true);});};
 dc.onclose=function(){renderConnection();status('Companion disconnected.');};
 dc.onerror=function(){status('Companion data channel reported an error.',true);};
 dc.onmessage=function(event){handlePacket(event.data);};
}
function signalValue(){try{return JSON.stringify(pc.localDescription);}catch(e){return '';}}
function displaySignal(){var out=$('signalOutput');if(out){out.value=signalValue();out.focus();out.select();}status('Signal ready. Copy this text to the other device using a private channel.');}
function parseSignal(){var value=$('signalInput').value.trim();if(!value)throw new Error('Paste the signal text from the other device first.');var parsed=JSON.parse(value);if(!parsed||!['offer','answer'].includes(parsed.type)||typeof parsed.sdp!=='string'||parsed.sdp.length>40000)throw new Error('That pairing signal is not valid. Create a fresh signal and try again.');return parsed;}
async function makeOffer(){
 try{if(role!=='laptop')throw new Error('Create the offer on the laptop page.');var peer=newPeer(true);var offer=await peer.createOffer();await peer.setLocalDescription(offer);status('Gathering connection details…');await waitForIce(peer);displaySignal();}
 catch(e){status(e.message||'Could not create a pairing offer.',true);}
}
async function answerOffer(){
 try{if(role!=='phone')throw new Error('Open this page on the iPhone to answer the offer.');var offer=parseSignal();if(offer.type!=='offer')throw new Error('The phone needs the laptop offer, not an answer.');var peer=newPeer(false);await peer.setRemoteDescription(offer);var answer=await peer.createAnswer();await peer.setLocalDescription(answer);status('Gathering connection details…');await waitForIce(peer);displaySignal();}
 catch(e){status(e.message||'Could not answer the pairing offer.',true);}
}
async function applyAnswer(){
 try{if(role!=='laptop')throw new Error('Apply the answer on the laptop page.');if(!pc)throw new Error('Create a fresh laptop offer first.');var answer=parseSignal();if(answer.type!=='answer')throw new Error('Paste the answer created on the iPhone.');await pc.setRemoteDescription(answer);status('Answer accepted. Connecting…');}
 catch(e){status(e.message||'Could not apply the pairing answer.',true);}
}
function sendPacket(packet){if(!channel||channel.readyState!=='open')throw new Error('Pair the devices before sending.');channel.send(JSON.stringify(packet));}
function sendOutbox(value,settings,lastId){if(!isExtension||!value||!settings||settings.sendAssistantReplies!==true||!channel||channel.readyState!=='open'||!value.id||value.id===lastId)return Promise.resolve(false);try{sendPacket({kind:'assistant-reply',id:String(value.id),text:String(value.text||'').slice(0,4000)});}catch(e){return Promise.reject(e);}return storageSet({ccCompanionLastOutboxSent:String(value.id)}).then(function(){status('Assistant reply delivered to the paired phone.');return true;});}
function blobToBase64(blob){return new Promise(function(resolve,reject){var reader=new FileReader();reader.onload=function(){var data=String(reader.result||''),comma=data.indexOf(',');resolve(comma>=0?data.slice(comma+1):'');};reader.onerror=function(){reject(new Error('Could not prepare the received file.'));};reader.readAsDataURL(blob);});}
async function waitForBuffer(){if(!channel||channel.bufferedAmount<LOW_WATER)return;await new Promise(function(resolve){var done=false;function finish(){if(done)return;done=true;channel.removeEventListener('bufferedamountlow',finish);resolve();}channel.addEventListener('bufferedamountlow',finish);setTimeout(finish,3000);});}
async function sendFile(){
 var input=$('filePicker'),file=input&&input.files&&input.files[0];if(!file)return;
 if(file.size>MAX_FILE){status('File is larger than the 2 MiB companion limit. Choose a smaller file or split it.',true);return;}
 var button=$('sendFile');if(button)button.disabled=true;
 try{
  var id='file-'+Date.now().toString(36),buffer=await file.arrayBuffer();
  sendPacket({kind:'file-start',id:id,name:String(file.name||'shared-file').slice(0,160),type:String(file.type||'application/octet-stream').slice(0,120),size:file.size});
  for(var offset=0;offset<buffer.byteLength;offset+=CHUNK){await waitForBuffer();if(!channel||channel.readyState!=='open')throw new Error('The peer disconnected during file transfer.');channel.send(buffer.slice(offset,Math.min(offset+CHUNK,buffer.byteLength)));status('Sending '+file.name+' · '+Math.min(100,Math.round((offset+CHUNK)/Math.max(1,buffer.byteLength)*100))+'%');}
  sendPacket({kind:'file-end',id:id});status('File sent: '+file.name);
 }catch(e){status(e.message||'File transfer failed.',true);}finally{if(input)input.value='';if(button)button.disabled=!connected;}
}
function handleChat(packet){var text=String(packet.text||'').slice(0,4000);if(!text.trim())return;addMessage(packet.from==='phone'?'iPhone':'Laptop',text);if(isExtension&&packet.from==='phone'){storageSet({ccCompanionInbox:{id:String(packet.id||Date.now()),text:text,createdAt:Date.now()}}).then(function(){status('Phone message delivered to the laptop workspace.');}).catch(function(e){status('Message could not be handed to Claude: '+e.message,true);});}}
function downloadBlob(blob,name){var url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=String(name||'shared-file').replace(/[\\/\\\\]/g,'_').slice(0,160);document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},30000);}
async function finishIncoming(){
 var current=incoming;if(!current)return;incoming=null;
 var blob=new Blob(current.parts,{type:current.type||'application/octet-stream'});
 if(isExtension){
  try{var base64=await blobToBase64(blob);await storageSet({ccCompanionIncomingFile:{id:current.id,name:current.name,type:current.type,size:current.size,base64:base64,createdAt:Date.now()}});status('Phone shared '+current.name+'. Review the import prompt in Claude.');}
  catch(e){status('Could not hand the received file to the workspace: '+e.message,true);}
 }else{downloadBlob(blob,current.name);status('File received. Check Downloads or the iOS share sheet.');}
}
function handlePacket(data){
 if(data instanceof ArrayBuffer||data instanceof Blob){if(!incoming)return;var part=data instanceof Blob?data.size:data.byteLength;incoming.parts.push(data);incoming.received+=part;status('Receiving '+incoming.name+' · '+Math.min(100,Math.round(incoming.received/Math.max(1,incoming.size)*100))+'%');if(incoming.received>=incoming.size)finishIncoming();return;}
 if(typeof data!=='string')return;
 var packet;try{packet=JSON.parse(data);}catch(ignore){return;}
 if(packet.kind==='chat'){handleChat(packet);return;}
 if(packet.kind==='file-start'){var size=Number(packet.size)||0;if(size<0||size>MAX_FILE){status('The incoming file exceeds the 2 MiB limit.',true);incoming=null;return;}incoming={id:String(packet.id||''),name:String(packet.name||'shared-file').slice(0,160),type:String(packet.type||'application/octet-stream').slice(0,120),size:size,parts:[],received:0};status('Receiving '+incoming.name+'…');if(size===0)finishIncoming();return;}
 if(packet.kind==='file-end'&&incoming&&packet.id===incoming.id&&incoming.received>=incoming.size)finishIncoming();
 if(packet.kind==='assistant-reply') {addMessage('Claude on laptop',String(packet.text||'').slice(0,4000));}
}
function sendChat(){var input=$('messageInput'),text=String(input&&input.value||'').trim();if(!text)return;try{sendPacket({kind:'chat',id:'msg-'+Date.now(),from:role==='phone'?'phone':'laptop',text:text.slice(0,4000)});addMessage('You',text);input.value='';}catch(e){status(e.message,true);}}
function copySignal(){var output=$('signalOutput');if(!output||!output.value)return;var text=output.value;if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).then(function(){status('Pairing signal copied. Share it privately.');}).catch(function(){output.focus();output.select();status('Select and copy the signal text manually.');});else{output.focus();output.select();status('Select and copy the signal text manually.');}}
function readSettings(){return storageGet(['ccCompanionSettings']).then(function(v){var settings=v.ccCompanionSettings||{allowPhoneMessages:false,sendAssistantReplies:false};$('allowPhoneMessages').checked=!!settings.allowPhoneMessages;$('sendAssistantReplies').checked=!!settings.sendAssistantReplies;});}
function saveSettings(){if(!isExtension)return;var settings={allowPhoneMessages:!!$('allowPhoneMessages').checked,sendAssistantReplies:!!$('sendAssistantReplies').checked};storageSet({ccCompanionSettings:settings}).then(function(){status('Laptop companion permissions saved.');}).catch(function(e){status('Could not save companion permissions: '+e.message,true);});}
function wire(){
 document.body.classList.toggle('is-extension',isExtension);
 $('makeOffer').hidden=role!=='laptop';$('answerOffer').hidden=role!=='phone';$('applyAnswer').hidden=role!=='laptop';
 $('roleDescription').textContent=role==='laptop'?'Laptop: create an offer, copy it to your iPhone, then paste the iPhone answer below.':'iPhone: paste the laptop offer below, create an answer, then send it back to the laptop.';
 $('makeOffer').addEventListener('click',makeOffer);$('answerOffer').addEventListener('click',answerOffer);$('applyAnswer').addEventListener('click',applyAnswer);$('copySignal').addEventListener('click',copySignal);$('sendMessage').addEventListener('click',sendChat);$('sendFile').addEventListener('click',sendFile);
 $('messageInput').addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendChat();}});
 $('disconnect').addEventListener('click',function(){closePeer();status('Disconnected. Create a new offer to pair again.');});
 if(isExtension){['allowPhoneMessages','sendAssistantReplies'].forEach(function(id){$(id).addEventListener('change',saveSettings);});readSettings().catch(function(e){status(e.message,true);});
  chrome.storage.onChanged.addListener(function(changes,area){if(area!=='local')return;if(changes.ccCompanionOutbox&&changes.ccCompanionOutbox.newValue){storageGet(['ccCompanionSettings','ccCompanionLastOutboxSent']).then(function(v){return sendOutbox(changes.ccCompanionOutbox.newValue,v.ccCompanionSettings||{},v.ccCompanionLastOutboxSent);}).catch(function(e){status('Assistant reply could not reach the phone: '+e.message,true);});}
   if(changes.ccCompanionSettings&&changes.ccCompanionSettings.newValue)readSettings();
  });
 }else{if('serviceWorker' in navigator)navigator.serviceWorker.register('./companion-sw.js').catch(function(){status('Offline install support could not be registered. Pairing still works while online.',true);});}
 renderConnection();
}
wire();
})();
