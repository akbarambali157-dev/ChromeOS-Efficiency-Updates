(function(){
'use strict';
var $=function(id){return document.getElementById(id);};
var defaults={radius:'soft',surface:'solid',depth:'soft',font:'system'};
var soundDefaults={enabled:false,ambient:true,keyboard:true,browser:true,profile:'auto',masterVolume:.7,ambientVolume:.18,keyVolume:.26,adaptive:true,pauseOnMedia:true,keyMode:'shared',keyPreset:'soft',pitchRange:2,keyMap:{},codingAmbientOnly:false};
var KEY_CODES=['KeyQ','KeyW','KeyE','KeyR','KeyT','KeyY','KeyU','KeyI','KeyO','KeyP','KeyA','KeyS','KeyD','KeyF','KeyG','KeyH','KeyJ','KeyK','KeyL','KeyZ','KeyX','KeyC','KeyV','KeyB','KeyN','KeyM','Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','Digit0','Enter','Space','Backspace'];
var KEY_LABELS={Enter:'Enter',Space:'Space',Backspace:'Backspace'};
KEY_CODES.forEach(function(k){if(!KEY_LABELS[k])KEY_LABELS[k]=k.replace(/^Key/,'').replace(/^Digit/,'');});
function paintKeyMap(map){var grid=$('keyMapGrid');grid.textContent='';KEY_CODES.forEach(function(code){var label=document.createElement('label');label.className='key-map-item';var name=document.createElement('span');name.textContent=KEY_LABELS[code];var select=document.createElement('select');select.dataset.keyCode=code;['soft','wood','click','bell','muted'].forEach(function(v){var o=document.createElement('option');o.value=v;o.textContent={soft:'Soft tap',wood:'Wood',click:'Click',bell:'Bell',muted:'Muted'}[v];select.appendChild(o);});select.value=map[code]||'soft';label.appendChild(name);label.appendChild(select);grid.appendChild(label);});grid.hidden=$('keySoundMode').value!=='mapped';}
function valid(value,allowed,fallback){return allowed.indexOf(value)>=0?value:fallback;}
function applyUi(p){
 p=p&&typeof p==='object'?p:{};
 var ui={
  radius:valid(p.radius,['sharp','soft','round'],'soft'),
  surface:valid(p.surface,['solid','glass'],'solid'),
  depth:valid(p.depth,['flat','soft','raised'],'soft'),
  font:valid(p.font,['system','rounded','mono'],'system')
 };
 var root=document.documentElement;
 root.setAttribute('data-ui-radius',ui.radius);
 root.setAttribute('data-ui-surface',ui.surface);
 root.setAttribute('data-ui-depth',ui.depth);
 root.setAttribute('data-ui-font',ui.font);
 $('uiRadiusSel').value=ui.radius;$('uiSurfaceSel').value=ui.surface;$('uiDepthSel').value=ui.depth;$('uiFontSel').value=ui.font;
 return ui;
}
function status(id,message,error){var el=$(id);if(!el)return;el.textContent=message||'';el.className='status'+(error?' err':'');}
function saveUi(){
 var ui={radius:$('uiRadiusSel').value,surface:$('uiSurfaceSel').value,depth:$('uiDepthSel').value,font:$('uiFontSel').value};
 applyUi(ui);
 chrome.storage.local.set({uiPreferences:ui}).then(function(){
  $('uiPresetSel').value='custom';status('uiStyleStatus','Global appearance saved across extension pages and mini-apps.');
 }).catch(function(){status('uiStyleStatus','Could not save global appearance.',true);});
}
function applyPreset(name){
 var map={
  gx:{radius:'round',surface:'glass',depth:'raised',font:'system'},
  focus:{radius:'sharp',surface:'solid',depth:'flat',font:'mono'},
  soft:{radius:'round',surface:'solid',depth:'soft',font:'rounded'}
 };
 if(name==='custom')return;
 var ui=map[name];if(!ui)return;
 applyUi(ui);
 chrome.storage.local.set({uiPreferences:ui}).then(function(){status('uiStyleStatus','Preset applied across My Launcher. You can still adjust each setting separately.');}).catch(function(){status('uiStyleStatus','Could not save that preset.',true);});
}
function readSound(raw){
 raw=raw&&typeof raw==='object'?raw:{};
 return {
  enabled:raw.enabled===true,ambient:raw.ambient!==false,keyboard:raw.keyboard!==false,browser:raw.browser!==false,
  profile:valid(raw.profile,['auto','overworld','terminal','calm','arcade'],'auto'),
  masterVolume:Math.max(0,Math.min(1,Number.isFinite(Number(raw.masterVolume))?Number(raw.masterVolume):.7)),
  ambientVolume:Math.max(0,Math.min(.45,Number.isFinite(Number(raw.ambientVolume))?Number(raw.ambientVolume):.18)),
  keyVolume:Math.max(0,Math.min(.5,Number.isFinite(Number(raw.keyVolume))?Number(raw.keyVolume):.26)),
  adaptive:raw.adaptive!==false,pauseOnMedia:raw.pauseOnMedia!==false,
  keyMode:valid(raw.keyMode,['shared','varied','mapped'],'shared'),keyPreset:valid(raw.keyPreset,['soft','wood','click','bell','muted'],'soft'),
  pitchRange:Number(raw.pitchRange)===1?1:2,keyMap:(function(){var map={},source=raw.keyMap&&typeof raw.keyMap==='object'?raw.keyMap:{};KEY_CODES.forEach(function(k){map[k]=valid(source[k],['soft','wood','click','bell','muted'],'soft');});return map;})(),codingAmbientOnly:raw.codingAmbientOnly===true
 };
}
function paintSound(s){
 $('soundEnabled').checked=s.enabled;$('soundAmbient').checked=s.ambient;$('soundKeyboard').checked=s.keyboard;$('soundBrowser').checked=s.browser;
 $('soundAdaptive').checked=s.adaptive;$('soundPauseMedia').checked=s.pauseOnMedia;$('soundProfile').value=s.profile;
 $('soundMasterVolume').value=String(s.masterVolume);$('soundAmbientVolume').value=String(s.ambientVolume);$('soundKeyVolume').value=String(s.keyVolume);
 $('soundMasterValue').textContent=Math.round(s.masterVolume*100)+'%';
 $('soundAmbientValue').textContent=Math.round(s.ambientVolume*100)+'%';
 $('soundKeyValue').textContent=Math.round(s.keyVolume*100)+'%';
 $('keySoundMode').value=s.keyMode;$('keySoundPreset').value=s.keyPreset;$('keyPitchRange').value=String(s.pitchRange);$('soundCodingOnly').checked=s.codingAmbientOnly;paintKeyMap(s.keyMap);
}
function gatherSound(){
 return readSound({
  enabled:$('soundEnabled').checked,ambient:$('soundAmbient').checked,keyboard:$('soundKeyboard').checked,browser:$('soundBrowser').checked,
  adaptive:$('soundAdaptive').checked,pauseOnMedia:$('soundPauseMedia').checked,profile:$('soundProfile').value,
  masterVolume:$('soundMasterVolume').value,ambientVolume:$('soundAmbientVolume').value,keyVolume:$('soundKeyVolume').value,
  keyMode:$('keySoundMode').value,keyPreset:$('keySoundPreset').value,pitchRange:$('keyPitchRange').value,codingAmbientOnly:$('soundCodingOnly').checked,
  keyMap:(function(){var map={};Array.prototype.forEach.call($('keyMapGrid').querySelectorAll('select[data-key-code]'),function(el){map[el.dataset.keyCode]=el.value;});return map;})()
 });
}
function saveSound(){
 var value=gatherSound();paintSound(value);
 if(window.LauncherSoundscape)window.LauncherSoundscape.configure(value);
 chrome.storage.local.set({launcherSoundscape:value}).then(function(){
  status('soundStatus',value.enabled?'Soundscape preferences saved. Audio starts after your next page interaction.':'Soundscape is off. Your preferences are saved.');
 }).catch(function(){status('soundStatus','Could not save soundscape preferences.',true);});
}
['uiRadiusSel','uiSurfaceSel','uiDepthSel','uiFontSel'].forEach(function(id){$(id).addEventListener('change',saveUi);});
$('uiPresetSel').addEventListener('change',function(){applyPreset($('uiPresetSel').value);});
['soundEnabled','soundAmbient','soundKeyboard','soundBrowser','soundAdaptive','soundPauseMedia','soundProfile','soundMasterVolume','soundAmbientVolume','soundKeyVolume','keySoundMode','keySoundPreset','keyPitchRange','soundCodingOnly'].forEach(function(id){
 $(id).addEventListener('change',saveSound);
 $(id).addEventListener('input',function(){if(id.indexOf('Volume')>=0){var s=gatherSound();paintSound(s);}});
});
$('keySoundMode').addEventListener('change',function(){saveSound();$('keyMapGrid').hidden=$('keySoundMode').value!=='mapped';});
$('keyMapGrid').addEventListener('change',saveSound);
$('soundPreviewKey').addEventListener('click',function(){
 var a=window.LauncherSoundscape;if(!a)return status('soundStatus','Audio preview is unavailable in this browser.',true);
 a.preview('type',null,$('soundProfile').value==='auto'?(a.isCodeHost()?'terminal':'overworld'):$('soundProfile').value);
 status('soundStatus','Playing a short original keyboard preview.');
});
$('soundPreviewAmbient').addEventListener('click',function(){
 var a=window.LauncherSoundscape;if(!a)return status('soundStatus','Audio preview is unavailable in this browser.',true);
 a.preview(null,'ambient',$('soundProfile').value==='auto'?(a.isCodeHost()?'terminal':'overworld'):$('soundProfile').value);
 status('soundStatus','Playing a short ambient preview.');
});
chrome.storage.local.get(['uiPreferences','launcherSoundscape'],function(d){
 applyUi(d.uiPreferences||defaults);
 var s=readSound(d.launcherSoundscape||soundDefaults);paintSound(s);
 if(window.LauncherSoundscape)window.LauncherSoundscape.configure(s);
});
chrome.storage.onChanged.addListener(function(changes,area){
 if(area!=='local')return;
 if(changes.uiPreferences)applyUi(changes.uiPreferences.newValue||defaults);
 if(changes.launcherSoundscape)paintSound(readSound(changes.launcherSoundscape.newValue||soundDefaults));
});
})();