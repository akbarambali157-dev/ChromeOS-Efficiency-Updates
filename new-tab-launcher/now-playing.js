(function(){
'use strict';
if(window.__launcherNowPlayingBound)return;window.__launcherNowPlayingBound=true;
var host=null,shadow=null,hideTimer=null,lastEvent='',enabled=true;
var themeColors={
 slate:['#14232c','#7fd1b9','#eaf1f5'],blockworld:['#14271e','#8bcf62','#f1f7e9'],aurora:['#091020','#7cf2c9','#edf4ff'],
 sunset:['#1c0f21','#ff9a76','#fff0f1'],ocean:['#061620','#4fd1ff','#e8f7ff'],neon:['#0d0b1a','#ff5cee','#f5edff'],
 midnight:['#0f1424','#9db4ff','#eff2ff'],forest:['#0f1f17','#9fdc8f','#eff8ed'],plum:['#1c1423','#e3a6f0','#fff0f8'],
 ember:['#211812','#f0b36b','#fff5e8'],void:['#080a0d','#e6edf5','#f1f4f7'],dayblue:['#edf4fb','#2f7fe0','#17283b'],
 daygold:['#fdf6e6','#c98a12','#392d19'],dayamber:['#fdf0e4','#d2691e','#392319'],dayviolet:['#f2eefb','#7b5cd6','#2c2340']
};
function palette(theme,accent){var p=themeColors[theme]||themeColors.slate;return {bg:p[0],accent:/^#[0-9a-f]{6}$/i.test(accent||'')?accent:p[1],text:p[2]};}
function ensure(){
 if(host&&host.isConnected)return;
 host=document.createElement('div');host.id='launcher-now-playing-host';
 shadow=host.attachShadow({mode:'closed'});
 var style=document.createElement('style');style.textContent=`
 :host{all:initial;position:fixed;left:18px;bottom:18px;z-index:2147483647;color:var(--np-text);font:13px/1.35 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;pointer-events:none}
 .card{display:grid;grid-template-columns:52px minmax(0,1fr);gap:12px;align-items:center;width:min(350px,calc(100vw - 36px));padding:12px 14px;border:1px solid #ffffff35;border-radius:var(--np-radius,18px);background:var(--np-bg);color:var(--np-text);box-shadow:0 16px 42px #0005;opacity:0;transform:translate3d(-18px,12px,0) scale(.98);transition:opacity .42s ease,transform .58s cubic-bezier(.2,.72,.2,1)}
 .card.show{opacity:1;transform:translate3d(0,0,0) scale(1)}
 .disc{width:50px;height:50px;border-radius:50%;position:relative;background:repeating-radial-gradient(circle,#242933 0 3px,#59606a 4px 5px,#222832 6px 8px);box-shadow:0 5px 14px #0007;animation:discRoll 5.5s linear infinite}
 .disc:before{content:"";position:absolute;inset:15px;border-radius:50%;background:linear-gradient(135deg,var(--np-accent),#263141);border:2px solid #ffffff50}
 .disc:after{content:"";position:absolute;width:6px;height:6px;left:22px;top:22px;border-radius:50%;background:#0d1218}
 .copy{min-width:0}.eyebrow{font-size:9px;letter-spacing:.17em;text-transform:uppercase;color:var(--np-accent);font-weight:800;margin-bottom:4px}
 .title{font-size:13px;font-weight:750;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 .artist{font-size:11px;opacity:.72;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
 .meta{font-size:10px;opacity:.62;margin-top:6px;font-variant-numeric:tabular-nums}
 @keyframes discRoll{to{transform:rotate(360deg)}}
 @media(prefers-reduced-motion:reduce){.disc{animation:none}.card{transition:none;transform:none}}
 `;
 var card=document.createElement('div');card.className='card';card.setAttribute('role','status');card.setAttribute('aria-live','polite');card.setAttribute('aria-atomic','true');card.innerHTML='<div class="disc" aria-hidden="true"></div><div class="copy"><div class="eyebrow" id="eyebrow">NOW PLAYING</div><div class="title" id="title"></div><div class="artist" id="artist"></div><div class="meta" id="meta"></div></div>';
 shadow.appendChild(style);shadow.appendChild(card);document.documentElement.appendChild(host);
}
function show(data,theme,accent,ui){
 if(!enabled||!data||(!data.active&&!data.ended))return;
 ensure();var p=palette(theme,accent);host.style.setProperty('--np-bg',p.bg);host.style.setProperty('--np-accent',p.accent);host.style.setProperty('--np-text',p.text);
 host.style.setProperty('--np-radius',ui&&ui.radius==='sharp'?'10px':ui&&ui.radius==='round'?'24px':'18px');
 var card=shadow.querySelector('.card');
 shadow.getElementById('eyebrow').textContent=data.ended?'JUST FINISHED':'NOW PLAYING';
 shadow.getElementById('title').textContent=data.title||'Your music';
 shadow.getElementById('artist').textContent=data.artist||'Unknown artist';
 var duration=Number(data.duration)||0,minutes=Math.floor(duration/60),seconds=String(Math.floor(duration%60)).padStart(2,'0');
 shadow.getElementById('meta').textContent=(data.ended?'Completed · ':'Track length · ')+minutes+':'+seconds;
 card.classList.remove('show');void card.offsetWidth;requestAnimationFrame(function(){card.classList.add('show');});
 if(hideTimer)clearTimeout(hideTimer);hideTimer=setTimeout(function(){card.classList.remove('show');},data.ended?8500:7200);
}
function read(){
 chrome.storage.local.get(['launcherNowPlaying','launcherNowPlayingEnabled','theme','customPalette','uiPreferences'],function(d){
  enabled=d.launcherNowPlayingEnabled!==false;
  var item=d.launcherNowPlaying;
  if(!enabled||!item)return;
  var key=String(item.eventId||'');
  if(key&&key===lastEvent)return;
  if(key)lastEvent=key;
  show(item,d.theme,(d.customPalette||{}).accent,d.uiPreferences||{});
 });
}
function nativeTrack(media,ended){
 var sessionMeta=null;
 try{sessionMeta=navigator.mediaSession&&navigator.mediaSession.metadata?navigator.mediaSession.metadata:null;}catch(e){}
 var title=sessionMeta&&sessionMeta.title?sessionMeta.title:'';
 var artist=sessionMeta&&sessionMeta.artist?sessionMeta.artist:'';
 if(!title){var og=document.querySelector('meta[property="og:title"],meta[name="title"]');title=og&&og.content||document.title||'Media playback';}
 if(!artist){var meta=document.querySelector('meta[property="music:musician"],meta[name="author"]');artist=meta&&meta.content||location.hostname.replace(/^www[.]/,'');}
 var duration=Number(media&&media.duration);
 if(!Number.isFinite(duration)||duration<0)duration=0;
 var data={active:!ended,ended:!!ended,title:String(title).slice(0,180),artist:String(artist).slice(0,120),duration:duration,eventId:'native-'+Date.now()};
 try{chrome.storage.local.get(['theme','customPalette','uiPreferences'],function(d){show(data,d.theme,(d.customPalette||{}).accent,d.uiPreferences||{});});}catch(e){show(data,'slate','','');}
}
var boundMedia=typeof WeakSet==='function'?new WeakSet():null;
function bindMedia(media){
 if(!media||boundMedia&&boundMedia.has(media))return;
 if(boundMedia)boundMedia.add(media);
 media.addEventListener('play',function(){nativeTrack(media,false);});
 media.addEventListener('ended',function(){nativeTrack(media,true);});
}
function scanMedia(){
 try{document.querySelectorAll('audio,video').forEach(bindMedia);}catch(e){}
}
scanMedia();
try{new MutationObserver(scanMedia).observe(document.documentElement,{subtree:true,childList:true});}catch(e){}
window.addEventListener('load',scanMedia);
if(window.chrome&&chrome.storage&&chrome.storage.local){
 read();chrome.storage.onChanged.addListener(function(changes,area){
  if(area!=='local')return;
  if(changes.launcherNowPlaying||changes.launcherNowPlayingEnabled||changes.theme||changes.customPalette||changes.uiPreferences){
   if(changes.launcherNowPlayingEnabled&&changes.launcherNowPlayingEnabled.newValue===false){enabled=false;if(host)host.remove();host=null;shadow=null;return;}
   if(changes.theme||changes.customPalette||changes.uiPreferences){if(host&&host.isConnected){chrome.storage.local.get(['theme','customPalette','uiPreferences','launcherNowPlaying'],function(d){var v=d.launcherNowPlaying;if(v)show(v,d.theme,(d.customPalette||{}).accent,d.uiPreferences||{});});}}
   else read();
  }
 });
}
})();