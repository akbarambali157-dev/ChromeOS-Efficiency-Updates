(function(){
'use strict';
var $=function(id){return document.getElementById(id);};
var packs=[
 {id:'overworld',name:'Overworld',subtitle:'Block-built world',mark:'▦',description:'A Minecraft-inspired voxel palette with an original blockscape, grassy colours and optional soft block-tap audio.',theme:'blockworld',wallpaper:'blockworld',sound:'overworld',a:'#8bcf62',b:'#70b9e6',c:'#563b2a',ui:{radius:'sharp',surface:'solid',depth:'soft',font:'rounded'}},
 {id:'terminal',name:'Terminal Afterdark',subtitle:'Focused coding desk',mark:'>{',description:'Deep midnight surfaces, crisp edges, a subtle grid and a lower-register focus ambience for GitHub Codespaces and coding sessions.',theme:'midnight',wallpaper:'grid',sound:'terminal',a:'#101629',b:'#7ea3ff',c:'#35d3bb',ui:{radius:'sharp',surface:'solid',depth:'flat',font:'mono'}},
 {id:'ocean',name:'Ocean Drift',subtitle:'Quiet blue workspace',mark:'≈',description:'Cool blue surfaces and slow waves with a gentle, low-key ambient sound profile.',theme:'ocean',wallpaper:'waves',sound:'calm',a:'#062235',b:'#52d4ed',c:'#9ed8f0',ui:{radius:'round',surface:'glass',depth:'soft',font:'system'}},
 {id:'arcade',name:'Arcade Pulse',subtitle:'Electric neon studio',mark:'✳',description:'Violet and cyan accents, a clean grid wallpaper and an optional original synth-click profile.',theme:'neon',wallpaper:'grid',sound:'arcade',a:'#17102e',b:'#ff5cee',c:'#4df0ff',ui:{radius:'round',surface:'glass',depth:'raised',font:'system'}},
 {id:'paper',name:'Quiet Paper',subtitle:'Warm reading desk',mark:'✧',description:'A calm light palette with warm paper texture and restrained, rounded controls.',theme:'daygold',wallpaper:'paper',sound:'calm',a:'#fdf6e6',b:'#d6a34b',c:'#8c6b3f',ui:{radius:'soft',surface:'solid',depth:'flat',font:'rounded'}}
];
var installed=[];
function node(tag,cls,txt){var n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
function read(){return chrome.storage.local.get('launcherThemePacks').then(function(d){installed=Array.isArray(d.launcherThemePacks)?d.launcherThemePacks.filter(function(id){return packs.some(function(p){return p.id===id;});}):[];render();});}
function save(){return chrome.storage.local.set({launcherThemePacks:installed});}
function setStatus(message){$('themeStoreStatus').textContent=message||'';}
function render(){
 var grid=$('themePackGrid');grid.textContent='';
 packs.forEach(function(pack){
  var card=node('article','theme-pack'),preview=node('div','theme-pack-preview'),mark=node('span','theme-preview-mark',pack.mark);
  preview.style.setProperty('--theme-a',pack.a);preview.style.setProperty('--theme-b',pack.b);preview.appendChild(mark);card.appendChild(preview);
  var body=node('div','theme-pack-body'),top=node('div','theme-pack-top'),title=node('div'),h=node('h3','',pack.name),sub=node('small','',pack.subtitle),status=node('span','theme-pack-status',installed.indexOf(pack.id)>=0?'Installed':'Ready to install');
  title.appendChild(h);title.appendChild(sub);top.appendChild(title);top.appendChild(status);body.appendChild(top);
  body.appendChild(node('p','',pack.description));
  var sw=node('div','theme-pack-swatches');[pack.a,pack.b,pack.c].forEach(function(color){var chip=node('i');chip.style.setProperty('--swatch',color);sw.appendChild(chip);});body.appendChild(sw);
  var actions=node('div','theme-pack-actions');
  var install=node('button','',installed.indexOf(pack.id)>=0?'Installed':'Install');
  install.type='button';install.disabled=installed.indexOf(pack.id)>=0;install.addEventListener('click',function(){installed.push(pack.id);save().then(function(){render();setStatus(pack.name+' added to your theme collection.');}).catch(function(){installed=installed.filter(function(id){return id!==pack.id;});setStatus('Could not save this theme pack.');});});actions.appendChild(install);
  var apply=node('button','primary','Apply theme');apply.type='button';apply.addEventListener('click',function(){applyPack(pack);});actions.appendChild(apply);
  var previewSound=node('button','','Preview sound');previewSound.type='button';previewSound.addEventListener('click',function(){var audio=window.LauncherSoundscape;if(!audio)return setStatus('Sound preview is unavailable on this page.');var old=audio.getState();audio.configure(Object.assign({},old,{profile:pack.sound,enabled:true}));audio.preview('type');setTimeout(function(){audio.configure(old);},320);setStatus('Playing a short original '+pack.sound+' sound preview.');});actions.appendChild(previewSound);
  if(installed.indexOf(pack.id)>=0){var remove=node('button','','Remove');remove.type='button';remove.addEventListener('click',function(){installed=installed.filter(function(id){return id!==pack.id;});save().then(function(){render();setStatus(pack.name+' removed from your installed theme collection. Your current appearance is unchanged.');}).catch(function(){setStatus('Could not remove this theme pack.');});});actions.appendChild(remove);}
  body.appendChild(actions);card.appendChild(body);grid.appendChild(card);
 });
 $('themePackCount').textContent=installed.length+' installed';
}
function applyPack(pack){
 var base={enabled:false,ambient:true,keyboard:true,browser:false,profile:pack.sound,masterVolume:.7,ambientVolume:.18,keyVolume:.26,adaptive:true,pauseOnMedia:true};
 chrome.storage.local.get('launcherSoundscape').then(function(d){
  var audio=Object.assign({},base,d.launcherSoundscape||{},{profile:pack.sound});
  return chrome.storage.local.set({theme:pack.theme,themeMode:'fixed',wallMode:pack.wallpaper,uiPreferences:pack.ui,activeThemePack:pack.id,launcherSoundscape:audio});
 }).then(function(){
  try{localStorage.setItem('theme',pack.theme);localStorage.setItem('themeMode','fixed');localStorage.setItem('wallMode',pack.wallpaper);}catch(e){}
  document.documentElement.setAttribute('data-theme',pack.theme);
  document.documentElement.setAttribute('data-ui-radius',pack.ui.radius);
  document.documentElement.setAttribute('data-ui-surface',pack.ui.surface);
  document.documentElement.setAttribute('data-ui-depth',pack.ui.depth);
  document.documentElement.setAttribute('data-ui-font',pack.ui.font);
  if(window.setWall)window.setWall(pack.wallpaper);
  setStatus(pack.name+' applied across My Launcher. Audio remains under your control in Settings → Soundscape.');
 }).catch(function(){setStatus('Could not apply this theme. Your previous appearance remains saved.');});
}
function setView(view){
 var apps=(view==='apps');
 ['.store-controls','.store-summary','#appGrid','#appPanel'].forEach(function(selector){var el=document.querySelector(selector);if(el)el.hidden=!apps;});
 $('themeStoreView').hidden=apps;
 $('appsTab').classList.toggle('active',apps);$('themesTab').classList.toggle('active',!apps);
 $('appsTab').setAttribute('aria-selected',String(apps));$('themesTab').setAttribute('aria-selected',String(!apps));
 if(!apps&&gridNeedsRead())read();
}
function gridNeedsRead(){return !$('themePackGrid').children.length;}
$('appsTab').addEventListener('click',function(){setView('apps');});
$('themesTab').addEventListener('click',function(){setView('themes');});
chrome.storage.onChanged.addListener(function(changes,area){if(area==='local'&&changes.launcherThemePacks){installed=Array.isArray(changes.launcherThemePacks.newValue)?changes.launcherThemePacks.newValue:[];render();}});
read().catch(function(){setStatus('Could not load locally installed themes.');});
})();