(function(){
'use strict';
var $=function(id){return document.getElementById(id);};
var db=null,tracks=[],currentId='',currentUrl='',shuffle=false,repeat=false,nowTimer=null;
var audio=$('audioEngine'),themes=[
 {id:'slate',name:'Slate'},{id:'blockworld',name:'Overworld'},{id:'aurora',name:'Aurora'},{id:'sunset',name:'Sunset'},
 {id:'ocean',name:'Ocean'},{id:'neon',name:'Neon'},{id:'midnight',name:'Midnight'},{id:'forest',name:'Forest'},
 {id:'plum',name:'Plum'},{id:'ember',name:'Ember'},{id:'void',name:'Void'},{id:'dayblue',name:'Day Blue'},
 {id:'daygold',name:'Day Gold'},{id:'dayamber',name:'Day Amber'},{id:'dayviolet',name:'Day Violet'}
];
function status(message,error){$('jukeboxStatus').textContent=message||'';$('jukeboxStatus').style.color=error?'var(--danger)':'var(--muted)';}
function openDb(){return new Promise(function(resolve,reject){var r=indexedDB.open('launcher-jukebox',1);r.onupgradeneeded=function(){if(!r.result.objectStoreNames.contains('tracks'))r.result.createObjectStore('tracks',{keyPath:'id'});};r.onsuccess=function(){db=r.result;resolve(db);};r.onerror=function(){reject(r.error||Error('Music library could not be opened.'));};});}
function allTracks(){return new Promise(function(resolve,reject){var tx=db.transaction('tracks','readonly'),r=tx.objectStore('tracks').getAll();r.onsuccess=function(){resolve(Array.isArray(r.result)?r.result:[]);};r.onerror=function(){reject(r.error||Error('Could not read your tracks.'));};});}
function putTrack(t){return new Promise(function(resolve,reject){var tx=db.transaction('tracks','readwrite');tx.objectStore('tracks').put(t);tx.oncomplete=resolve;tx.onerror=function(){reject(tx.error||Error('Could not save track.'));};});}
function deleteTrack(id){return new Promise(function(resolve,reject){var tx=db.transaction('tracks','readwrite');tx.objectStore('tracks').delete(id);tx.oncomplete=resolve;tx.onerror=function(){reject(tx.error||Error('Could not remove track.'));};});}
function safeName(name){return String(name||'').replace(/[\\/:*?"<>|]/g,'').replace(/\.[^.]+$/,'').trim().slice(0,100)||'Untitled track';}
function parseNames(file){var name=safeName(file.name),parts=name.split(' - ');return parts.length>1?{title:parts.slice(1).join(' - '),artist:parts[0]}:{title:name,artist:'Unknown artist'};}
function fmt(n){if(!Number.isFinite(n)||n<0)return '0:00';var s=Math.floor(n);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
function current(){return tracks.find(function(t){return t.id===currentId;})||null;}
function cleanUrl(){if(currentUrl){URL.revokeObjectURL(currentUrl);currentUrl='';}}
function paintTrack(){var t=current();$('currentTitle').textContent=t?t.title:'Nothing playing';$('currentArtist').textContent=t?t.artist:'Add a few tracks to your library.';$('playerState').textContent=audio.paused?'READY WHEN YOU ARE':'NOW PLAYING';$('togglePlay').textContent=audio.paused?'▶':'Ⅱ';$('jukeboxPlayer')&&$('jukeboxPlayer').classList.toggle('is-playing',!audio.paused);renderList();}
function renderList(){
 var list=$('trackList');list.textContent='';
 if(!tracks.length){var empty=document.createElement('div');empty.className='ui-empty';empty.textContent='Your playlist is empty. Add music from your device to get started.';list.appendChild(empty);return;}
 tracks.forEach(function(t){
  var row=document.createElement('div');row.className='track-row'+(t.id===currentId?' active':'');
  var play=document.createElement('button');play.type='button';play.className='track-play';play.textContent=t.id===currentId&&!audio.paused?'Ⅱ':'▶';play.setAttribute('aria-label','Play '+t.title);play.addEventListener('click',function(){playTrack(t.id);});
  var details=document.createElement('div');details.className='track-details';
  var title=document.createElement('strong');title.textContent=t.title;
  var artist=document.createElement('small');artist.textContent=t.artist+' · '+fmt(t.duration||0);
  details.appendChild(title);details.appendChild(artist);
  var actions=document.createElement('div');actions.className='track-actions';
  var rename=document.createElement('button');rename.type='button';rename.textContent='Edit';rename.setAttribute('aria-label','Edit '+t.title);
  rename.addEventListener('click',function(){
   if(row.querySelector('.track-edit-form'))return;
   var form=document.createElement('form');form.className='track-edit-form';
   var titleInput=document.createElement('input');titleInput.type='text';titleInput.maxLength=100;titleInput.value=t.title;titleInput.setAttribute('aria-label','Track title');
   var artistInput=document.createElement('input');artistInput.type='text';artistInput.maxLength=100;artistInput.value=t.artist;artistInput.setAttribute('aria-label','Artist');
   var save=document.createElement('button');save.type='submit';save.className='ui-button ui-button-primary';save.textContent='Save';
   var cancel=document.createElement('button');cancel.type='button';cancel.className='ui-button';cancel.textContent='Cancel';cancel.addEventListener('click',function(){form.remove();});
   form.addEventListener('submit',function(event){event.preventDefault();t.title=titleInput.value.trim().slice(0,100)||t.title;t.artist=artistInput.value.trim().slice(0,100)||'Unknown artist';putTrack(t).then(function(){status('Track details updated.');refresh();}).catch(function(){status('Could not update track details.',true);});});
   form.appendChild(titleInput);form.appendChild(artistInput);form.appendChild(save);form.appendChild(cancel);row.appendChild(form);titleInput.focus();
  });
  var remove=document.createElement('button');remove.type='button';remove.textContent='Remove';remove.setAttribute('aria-label','Remove '+t.title);
  remove.addEventListener('click',function(){
   if(remove.dataset.armed!=='true'){remove.dataset.armed='true';remove.textContent='Confirm';remove.setAttribute('aria-label','Confirm removal of '+t.title);window.setTimeout(function(){remove.dataset.armed='false';remove.textContent='Remove';remove.setAttribute('aria-label','Remove '+t.title);},3000);return;}
   if(t.id===currentId)stopTrack();deleteTrack(t.id).then(function(){status('Track removed from your local library.');refresh();}).catch(function(){status('Could not remove that track.',true);});
  });
  actions.appendChild(rename);actions.appendChild(remove);row.appendChild(play);row.appendChild(details);row.appendChild(actions);list.appendChild(row);
 });
}
function refresh(){return allTracks().then(function(items){tracks=items.sort(function(a,b){return (a.addedAt||0)-(b.addedAt||0);});renderList();fillThemeSelectors();});}
function fillThemeSelectors(){var target=$('themeTarget'),track=$('themeTrack');target.textContent='';themes.forEach(function(t){var o=document.createElement('option');o.value=t.id;o.textContent=t.name;target.appendChild(o);});track.textContent='';tracks.forEach(function(t){var o=document.createElement('option');o.value=t.id;o.textContent=t.title+' — '+t.artist;track.appendChild(o);});}
function announce(ended){var t=current();if(!t)return;var payload={active:!ended,ended:!!ended,title:t.title,artist:t.artist,duration:Number(audio.duration)||Number(t.duration)||0,currentTime:Number(audio.currentTime)||0,eventId:Date.now(),theme:$('themeTarget').value||'',updatedAt:Date.now()};chrome.storage.local.set({launcherNowPlaying:payload});}
function broadcast(){if(!current())return;announce(false);}
function playTrack(id){var t=tracks.find(function(x){return x.id===id;});if(!t)return;cleanUrl();currentId=id;currentUrl=URL.createObjectURL(t.blob);audio.src=currentUrl;audio.load();audio.play().then(function(){paintTrack();broadcast();status('Playing '+t.title+'.');}).catch(function(){status('Chrome could not play this file. Try another audio format.',true);});}
function stopTrack(){audio.pause();audio.removeAttribute('src');audio.load();cleanUrl();currentId='';paintTrack();chrome.storage.local.set({launcherNowPlaying:{active:false,ended:false,eventId:Date.now(),updatedAt:Date.now()}});}
function nextTrack(direction){if(!tracks.length)return;var i=tracks.findIndex(function(t){return t.id===currentId;});var n;if(shuffle&&tracks.length>1){var choices=tracks.filter(function(t){return t.id!==currentId;});n=tracks.indexOf(choices[Math.floor(Math.random()*choices.length)]);}else n=(i+direction+tracks.length)%tracks.length;playTrack(tracks[n].id);}
function updateTime(){var duration=Number(audio.duration)||0,position=Number(audio.currentTime)||0;$('currentTime').textContent=fmt(position);$('totalTime').textContent=fmt(duration);$('seek').value=duration?String(Math.round(position/duration*1000)):'0';}
$('musicFiles').addEventListener('change',function(e){var files=Array.prototype.slice.call(e.target.files||[]);e.target.value='';var valid=files.filter(function(f){return /^audio\//i.test(f.type)||/\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|webm)$/i.test(f.name);});if(!valid.length){status('Choose one or more audio files.',true);return;}var rejected=files.length-valid.length;var chain=Promise.resolve();valid.forEach(function(file){chain=chain.then(function(){if(file.size>250*1024*1024){rejected++;return;}var names=parseNames(file),t={id:'track-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),title:names.title,artist:names.artist,blob:file,duration:0,addedAt:Date.now()};return putTrack(t);});});chain.then(function(){refresh().then(function(){status(valid.length-rejected+' track'+(valid.length-rejected===1?'':'s')+' added to your local Jukebox.'+(rejected?' '+rejected+' file(s) skipped.':''));});}).catch(function(){status('Some tracks could not be saved. Check available device storage.',true);});});
$('togglePlay').addEventListener('click',function(){if(!current()){if(tracks[0])playTrack(tracks[0].id);return;}if(audio.paused)audio.play().then(function(){paintTrack();broadcast();}).catch(function(){status('Playback is blocked. Press Play again.',true);});else audio.pause();paintTrack();});
$('previousTrack').addEventListener('click',function(){if(audio.currentTime>3){audio.currentTime=0;return;}nextTrack(-1);});
$('nextTrack').addEventListener('click',function(){nextTrack(1);});
$('shuffleToggle').addEventListener('click',function(){shuffle=!shuffle;$('shuffleToggle').setAttribute('aria-pressed',String(shuffle));});
$('repeatToggle').addEventListener('click',function(){repeat=!repeat;$('repeatToggle').setAttribute('aria-pressed',String(repeat));$('repeatToggle').textContent='Repeat: '+(repeat?'On':'Off');});
$('seek').addEventListener('input',function(){if(Number(audio.duration)>0)audio.currentTime=Number(audio.duration)*(Number(this.value)/1000);});
$('playerVolume').addEventListener('input',function(){audio.volume=Number(this.value);});
audio.volume=.7;audio.addEventListener('loadedmetadata',function(){updateTime();var t=current();if(t&&audio.duration){t.duration=audio.duration;putTrack(t).catch(function(){});}broadcast();});
audio.addEventListener('timeupdate',function(){updateTime();if(!nowTimer||Date.now()-nowTimer>900){nowTimer=Date.now();broadcast();}});
audio.addEventListener('play',function(){paintTrack();broadcast();});
audio.addEventListener('pause',function(){paintTrack();if(current())chrome.storage.local.set({launcherNowPlaying:{active:false,ended:false,title:current().title,artist:current().artist,duration:audio.duration||0,currentTime:audio.currentTime||0,eventId:Date.now(),updatedAt:Date.now()}});});
audio.addEventListener('ended',function(){announce(true);paintTrack();if(repeat){audio.currentTime=0;audio.play().catch(function(){});}else if(tracks.length>1){setTimeout(function(){if(audio.ended)nextTrack(1);},1800);}});
$('overlayEnabled').addEventListener('change',function(){chrome.storage.local.set({launcherNowPlayingEnabled:$('overlayEnabled').checked});});
$('assignThemeTrack').addEventListener('click',function(){var map={};chrome.storage.local.get('launcherThemeMusic').then(function(d){map=d.launcherThemeMusic||{};map[$('themeTarget').value]=$('themeTrack').value;return chrome.storage.local.set({launcherThemeMusic:map});}).then(function(){status('Assigned this track to '+$('themeTarget').selectedOptions[0].textContent+'.');}).catch(function(){status('Could not save theme soundtrack.',true);});});
$('playThemeTrack').addEventListener('click',function(){chrome.storage.local.get('launcherThemeMusic').then(function(d){var map=d.launcherThemeMusic||{},id=map[$('themeTarget').value];if(!id){status('No track is assigned to this theme yet.',true);return;}playTrack(id);});});
chrome.storage.local.get(['launcherNowPlayingEnabled','theme'],function(d){$('overlayEnabled').checked=d.launcherNowPlayingEnabled!==false;if(d.theme&&themes.some(function(t){return t.id===d.theme;}))$('themeTarget').value=d.theme;});
openDb().then(refresh).then(function(){audio.volume=.7;}).catch(function(){status('The local music library could not be opened in this browser.',true);});
})();