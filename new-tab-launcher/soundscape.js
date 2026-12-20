(function(){
'use strict';
if(window.__launcherSoundscapeInstance)return;
window.__launcherSoundscapeInstance=true;
var noop=function(){},ctx=null,master=null,ambientBus=null,keyBus=null,filter=null,voices=[],active=false,mediaPaused=false,idleTimer=null,lastKeyAt=0,lastSearchAt=0;
var state={enabled:false,ambient:true,keyboard:true,browser:true,profile:'auto',masterVolume:.7,ambientVolume:.18,keyVolume:.26,adaptive:true,pauseOnMedia:true,keyMode:'shared',keyPreset:'soft',pitchRange:2,keyMap:{},codingAmbientOnly:false};
function clamp(n,min,max){n=Number(n);return Number.isFinite(n)?Math.max(min,Math.min(max,n)):min;}
function clean(raw){
  raw=raw&&typeof raw==='object'?raw:{};
  return{
    enabled:raw.enabled===true,ambient:raw.ambient!==false,keyboard:raw.keyboard!==false,browser:raw.browser!==false,
    profile:['auto','overworld','terminal','calm','arcade'].indexOf(raw.profile)>=0?raw.profile:'auto',
    masterVolume:clamp(raw.masterVolume===undefined?.7:raw.masterVolume,0,1),
    ambientVolume:clamp(raw.ambientVolume===undefined?.18:raw.ambientVolume,0,.45),
    keyVolume:clamp(raw.keyVolume===undefined?.26:raw.keyVolume,0,.5),
    adaptive:raw.adaptive!==false,pauseOnMedia:raw.pauseOnMedia!==false,
    keyMode:['shared','varied','mapped'].indexOf(raw.keyMode)>=0?raw.keyMode:'shared',
    keyPreset:['soft','wood','click','bell','muted'].indexOf(raw.keyPreset)>=0?raw.keyPreset:'soft',
    pitchRange:Number(raw.pitchRange)===1?1:2,
    keyMap:(function(){var map={},source=raw.keyMap&&typeof raw.keyMap==='object'?raw.keyMap:{};Object.keys(source).slice(0,40).forEach(function(k){if(/^(Key[A-Z]|Digit[0-9]|Enter|Space|Backspace|Tab|Comma|Period|Minus|Equal)$/.test(k)&&['soft','wood','click','bell','muted'].indexOf(source[k])>=0)map[k]=source[k];});return map;})(),
    codingAmbientOnly:raw.codingAmbientOnly===true
  };
}
function isCodeHost(){
  var h=String(location.hostname||'').toLowerCase(),body=document.body,appId='';
  try{appId=new URLSearchParams(location.search).get('id')||'';}catch(e){}
  var launcherCodePage=!!(body&&(body.classList.contains('cc')||body.getAttribute('data-app')==='github'))||['code-playground','json-studio'].indexOf(appId)>=0;
  return launcherCodePage||h==='github.dev'||/\.github\.dev$/.test(h)||h==='vscode.dev'||/\.vscode\.dev$/.test(h)||
    h==='github.com'||h==='gitlab.com'||/\.gitlab\.com$/.test(h)||h==='bitbucket.org'||/\.bitbucket.org$/.test(h)||
    h==='codespaces.new'||/\.codespaces\.new$/.test(h)||/(^|\.)githubpreview\.dev$/.test(h)||
    h==='gitpod.io'||/\.gitpod\.io$/.test(h)||h==='replit.com'||/\.replit\.com$/.test(h)||
    h==='stackblitz.com'||/\.stackblitz\.com$/.test(h);
}
function profile(){
  if(state.profile!=='auto')return state.profile;
  return isCodeHost()?'terminal':'overworld';
}
function focused(){return document.visibilityState!=='hidden'&&(!document.hasFocus||document.hasFocus());}
function ramp(param,value,duration){
  if(!ctx||!param)return;
  var now=ctx.currentTime;
  try{param.cancelScheduledValues(now);param.setTargetAtTime(Math.max(0,value),now,Math.max(.025,duration||.08));}catch(e){try{param.value=value;}catch(ignore){}}
}
function createContext(){
  if(ctx)return true;
  var C=window.AudioContext||window.webkitAudioContext;
  if(!C)return false;
  try{
    ctx=new C();
    master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
    ambientBus=ctx.createGain();ambientBus.gain.value=0;ambientBus.connect(master);
    keyBus=ctx.createGain();keyBus.gain.value=0;keyBus.connect(master);
    filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=700;filter.Q.value=.35;filter.connect(ambientBus);
    var p=profile(),notes=p==='terminal'?[73.42,110]:p==='arcade'?[164.81,246.94]:p==='calm'?[146.83,220]:[130.81,196];
    notes.forEach(function(freq,i){
      var o=ctx.createOscillator(),g=ctx.createGain();
      o.type=(p==='terminal'&&i===1)?'triangle':'sine';o.frequency.value=freq;
      g.gain.value=i===0?.22:.12;o.connect(g);g.connect(filter);o.start();voices.push(o);
    });
    if(p==='overworld'||p==='calm'||p==='terminal'){
      var lfo=ctx.createOscillator(),lg=ctx.createGain();lfo.frequency.value=p==='terminal'?.09:.055;lg.gain.value=p==='terminal'?42:120;lfo.connect(lg);lg.connect(filter.frequency);lfo.start();voices.push(lfo);
      /* A very quiet locally generated, filtered noise bed adds wind-like
         texture without shipping a recording or keeping a heavy media file. */
      var frames=Math.floor(ctx.sampleRate*.85),buffer=ctx.createBuffer(1,frames,ctx.sampleRate);
      var samples=buffer.getChannelData(0),smooth=0;
      for(var n=0;n<frames;n++){smooth=smooth*.965+(Math.random()*2-1)*.035;samples[n]=smooth;}
      var breeze=ctx.createBufferSource(),breezeFilter=ctx.createBiquadFilter(),breezeGain=ctx.createGain();
      breeze.buffer=buffer;breeze.loop=true;breezeFilter.type='lowpass';breezeFilter.frequency.value=p==='overworld'?620:p==='terminal'?280:420;
      breezeGain.gain.value=p==='overworld'?.075:p==='terminal'?.018:.045;
      breeze.connect(breezeFilter);breezeFilter.connect(breezeGain);breezeGain.connect(filter);breeze.start();voices.push(breeze);
    }
    return true;
  }catch(e){ctx=null;return false;}
}
function updateMix(activity){
  if(!ctx||!master)return;
  var activeFocus=focused();
  var codingContext=isCodeHost();
  var allowAmbient=state.enabled&&state.ambient&&activeFocus&&!(state.pauseOnMedia&&mediaPaused)&&(!state.codingAmbientOnly||codingContext);
  ramp(master.gain,state.enabled&&activeFocus?state.masterVolume:0,.12);
  var level=state.adaptive?clamp(activity===undefined?.58:activity,.22,1):1;
  ramp(ambientBus.gain,allowAmbient?state.ambientVolume*level:0,.9);
  ramp(keyBus.gain,state.enabled&&state.keyboard&&activeFocus?state.keyVolume:0,.04);
}
function wake(){
  if(!state.enabled||!focused())return false;
  if(!createContext())return false;
  if(ctx.state!=='running')ctx.resume().catch(noop);
  active=true;syncMedia();updateMix(.68);return true;
}
function activity(level){
  if(!state.enabled||!state.ambient)return;
  wake();updateMix(level);
  if(idleTimer)clearTimeout(idleTimer);
  idleTimer=setTimeout(function(){updateMix(.48);},4200);
}
function soundSpec(preset,kind){
  var specs={
   soft:{freq:640,wave:'sine',filter:1800,decay:.075},
   wood:{freq:390,wave:'triangle',filter:1050,decay:.095},
   click:{freq:1180,wave:'square',filter:2600,decay:.035},
   bell:{freq:880,wave:'sine',filter:3000,decay:.16},
   muted:{freq:245,wave:'triangle',filter:650,decay:.11}
  };
  var spec=specs[preset]||specs.soft;
  var ratio=kind==='enter'?.78:kind==='backspace'?1.16:kind==='space'?.92:1;
  return {freq:spec.freq*ratio,wave:spec.wave,filter:spec.filter,decay:spec.decay};
}
function tone(kind,preview,keyCode){
  if(!ctx||!keyBus)return;
  var p=profile(),preset=state.keyPreset,offset=0;
  if(keyCode&&state.keyMode==='mapped')preset=state.keyMap[keyCode]||preset;
  if(keyCode&&state.keyMode==='varied'){
    var hash=0;for(var i=0;i<keyCode.length;i++)hash=(hash*31+keyCode.charCodeAt(i))|0;
    var steps=state.pitchRange;
    offset=((Math.abs(hash)%((steps*2)+1))-steps);
  }
  var spec=soundSpec(preset,state.keyMode==='shared'?'type':kind),freq=spec.freq*Math.pow(2,offset/12);
  if(p==='terminal')freq*=.92;
  if(p==='arcade')freq*=1.12;
  var o=ctx.createOscillator(),g=ctx.createGain(),f=ctx.createBiquadFilter();
  o.type=spec.wave;f.type='lowpass';f.frequency.value=spec.filter;f.Q.value=.45;
  o.frequency.setValueAtTime(freq,ctx.currentTime);
  o.frequency.exponentialRampToValueAtTime(Math.max(70,freq*(kind==='enter'?.68:.82)),ctx.currentTime+spec.decay*.62);
  var peak=preview?.12:Math.max(.0001,state.keyVolume*(kind==='enter'?.34:.22));
  g.gain.setValueAtTime(peak,ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+spec.decay);
  o.connect(f);f.connect(g);g.connect(preview?master:keyBus);o.start();o.stop(ctx.currentTime+spec.decay+.01);
  if(p==='overworld'&&preset==='wood'){
    var tap=ctx.createOscillator(),tapGain=ctx.createGain();
    tap.type='sine';tap.frequency.setValueAtTime(freq*1.35,ctx.currentTime);
    tap.frequency.exponentialRampToValueAtTime(Math.max(100,freq*.9),ctx.currentTime+.035);
    tapGain.gain.setValueAtTime(preview?.025:Math.max(.0001,state.keyVolume*.09),ctx.currentTime);
    tapGain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.05);
    tap.connect(tapGain);tapGain.connect(preview?master:keyBus);tap.start();tap.stop(ctx.currentTime+.055);
  }
}
function playKey(kind,keyCode){
  if(!state.enabled||!state.keyboard||!wake())return;
  var now=Date.now();if(now-lastKeyAt<30)return;lastKeyAt=now;
  tone(kind,false,keyCode);activity(1);
}
function playSearch(){
  var now=Date.now();if(now-lastSearchAt<280)return;lastSearchAt=now;
  if(!state.enabled||!state.browser||!wake())return;
  var o=ctx.createOscillator(),g=ctx.createGain(),f=ctx.createBiquadFilter();
  o.type='sine';o.frequency.setValueAtTime(720,ctx.currentTime);o.frequency.exponentialRampToValueAtTime(940,ctx.currentTime+.075);
  f.type='lowpass';f.frequency.value=2200;g.gain.setValueAtTime(Math.max(.0001,state.keyVolume*.16),ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.12);o.connect(f);f.connect(g);g.connect(keyBus);o.start();o.stop(ctx.currentTime+.13);activity(.78);
}
function playBrowser(){
  if(!state.enabled||!state.browser||!wake())return;
  var o=ctx.createOscillator(),g=ctx.createGain();
  o.type='sine';o.frequency.setValueAtTime(920,ctx.currentTime);o.frequency.exponentialRampToValueAtTime(660,ctx.currentTime+.045);
  g.gain.setValueAtTime(Math.max(.0001,state.keyVolume*.12),ctx.currentTime);g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.055);
  o.connect(g);g.connect(keyBus);o.start();o.stop(ctx.currentTime+.06);activity(.82);
}
function syncMedia(){
  var list=document.querySelectorAll('audio,video'),playing=false;
  for(var i=0;i<list.length;i++){if(!list[i].paused&&!list[i].ended&&list[i].readyState>1){playing=true;break;}}
  mediaPaused=playing;updateMix(.42);
}
function onKey(e){
  if(!state.enabled||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
  var target=e.target;
  if(target&&target.tagName==='INPUT'&&String(target.type).toLowerCase()==='password')return;
  var kind=e.key==='Enter'?'enter':e.key==='Backspace'?'backspace':(e.key===' '||e.code==='Space')?'space':(typeof e.key==='string'&&e.key.length===1?'type':'');
  if(kind)playKey(kind,e.code||'');else activity(.68);
}
function onClick(e){
  activity(.82);
  if(!state.browser)return;
  var target=e.target&&e.target.closest?e.target.closest('button,a,[role="button"],input[type="button"],input[type="submit"],select'):null;
  if(e.target&&e.target.closest&&e.target.closest('input[type="search"],[role="search"] input')){playSearch();return;}
  if(target)playBrowser();
}
function onScroll(){activity(.52);}
function onMedia(){syncMedia();}
function syncFocus(){
  if(!ctx)return;
  if(!focused()){stop();return;}
  if(state.enabled){
    if(ctx.state!=='running')ctx.resume().then(function(){syncMedia();updateMix(.48);}).catch(noop);
    else{syncMedia();updateMix(.48);}
  }
}
function bind(){
  document.addEventListener('keydown',onKey,true);
  document.addEventListener('pointerdown',function(){activity(.9);},true);
  document.addEventListener('click',onClick,true);
  document.addEventListener('focusin',function(e){var t=e.target;if(t&&t.matches&&t.matches('input[type="search"],[role="search"] input'))playSearch();},true);
  window.addEventListener('scroll',onScroll,{passive:true});
  document.addEventListener('visibilitychange',syncFocus);
  window.addEventListener('focus',syncFocus);window.addEventListener('blur',syncFocus);
  document.addEventListener('play',onMedia,true);document.addEventListener('pause',onMedia,true);document.addEventListener('ended',onMedia,true);
  document.addEventListener('pointerdown',wake,{once:true,capture:true});
}
function stop(){
  active=false;if(idleTimer)clearTimeout(idleTimer);idleTimer=null;
  if(ctx){ramp(master&&master.gain,0,.08);ramp(ambientBus&&ambientBus.gain,0,.08);ramp(keyBus&&keyBus.gain,0,.04);ctx.suspend().catch(noop);}
}
function resetAudio(){
  voices.forEach(function(o){try{o.stop();}catch(e){}try{o.disconnect();}catch(e){}});
  voices=[];
  [filter,ambientBus,keyBus,master].forEach(function(n){try{if(n)n.disconnect();}catch(e){}});
  var old=ctx;ctx=null;master=null;ambientBus=null;keyBus=null;filter=null;
  if(old)old.close().catch(noop);
}
function configure(raw){
  var oldProfile=profile(),next=clean(raw);
  state=next;
  if(oldProfile!==profile()&&ctx)resetAudio();
  if(!state.enabled){stop();return;}
  if(ctx&&ctx.state==='running')updateMix(.48);
}
function preview(kind,which,previewProfile){
  var oldProfile=state.profile,temporary=typeof previewProfile==='string'&&['auto','overworld','terminal','calm','arcade'].indexOf(previewProfile)>=0&&previewProfile!==state.profile;
  if(temporary){stop();resetAudio();state.profile=previewProfile;}
  if(!createContext()){if(temporary)state.profile=oldProfile;return;}
  if(ctx.state!=='running')ctx.resume().catch(noop);
  ramp(master.gain,Math.max(.3,state.masterVolume),.03);
  if(which==='ambient'){
    var o=ctx.createOscillator(),g=ctx.createGain(),p=profile();
    o.type=p==='terminal'?'triangle':'sine';o.frequency.value=p==='terminal'?110:p==='arcade'?246.94:p==='calm'?164.81:196;
    g.gain.setValueAtTime(.0001,ctx.currentTime);g.gain.linearRampToValueAtTime(p==='terminal'?.028:.035,ctx.currentTime+.25);g.gain.setTargetAtTime(.0001,ctx.currentTime+.8,.3);o.connect(g);g.connect(master);o.start();o.stop(ctx.currentTime+1.8);
  }else tone(kind||'type',true);
  setTimeout(function(){
    if(temporary){stop();resetAudio();state.profile=oldProfile;if(state.enabled&&focused())wake();}
    else if(!state.enabled)stop();
  },which==='ambient'?1900:280);
}
function setConfig(raw){configure(raw);}
function load(){
  if(window.chrome&&chrome.storage&&chrome.storage.local){
    chrome.storage.local.get('launcherSoundscape',function(d){configure(d.launcherSoundscape);});
    chrome.storage.onChanged.addListener(function(changes,area){if(area==='local'&&changes.launcherSoundscape)configure(changes.launcherSoundscape.newValue);});
  }else if(window.parent!==window){
    window.addEventListener('message',function(event){
      if(event.source!==window.parent||!event.data||event.data.channel!=='my-launcher-miniapp'||event.data.type!=='theme')return;
      configure(event.data.payload&&event.data.payload.launcherSoundscape);
    });
  }
}
bind();load();
window.LauncherSoundscape={preview:preview,configure:setConfig,stop:stop,getState:function(){return clean(state);},isCodeHost:isCodeHost};
})();