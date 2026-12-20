(function(){
'use strict';
var $=function(id){return document.getElementById(id);};
var toggle=$('homeFocusToggle'),panel=$('homeFocusPanel'),status=$('homeFocusStatus');
if(!toggle||!panel||!document.body)return;
var timer=null,state={enabled:false,endAt:0,remainingMs:0,paused:false};
function save(){chrome.storage.local.set({launcherFocusMode:state.enabled,launcherFocusTimer:{endAt:state.endAt,remainingMs:state.remainingMs,paused:state.paused}},function(){if(chrome.runtime.lastError)show('Could not save Focus Mode state.',true);});}
function show(message,error){if(status){status.textContent=message||'';status.className='status'+(error?' err':'');}}
function fmt(ms){var s=Math.max(0,Math.ceil(ms/1000)),m=Math.floor(s/60),r=s%60;return String(m).padStart(2,'0')+':'+String(r).padStart(2,'0');}
function syncTimer(){
 if(state.endAt&&timer===null)timer=setInterval(tick,1000);else if(!state.endAt&&timer!==null){clearInterval(timer);timer=null;}
 var output=$('homeFocusCountdown'),pause=$('homeFocusPause'),start=$('homeFocusStart');
 if(!output)return;
 var left=state.paused?state.remainingMs:(state.endAt?Math.max(0,state.endAt-Date.now()):0);
 output.textContent=state.endAt||state.paused?fmt(left):'No timer running';
 if(pause){pause.disabled=!state.endAt&&!state.paused;pause.textContent=state.paused?'Resume':'Pause';}
 if(start)start.textContent=state.endAt||state.paused?'Restart timer':'Start timer';
 if(state.endAt&&left<=0){
  state.endAt=0;state.remainingMs=0;state.paused=false;save();show('Focus session complete. Take a short break or start another session.');
 }
}
function render(){
 document.body.classList.toggle('launcher-home-focus',state.enabled);
 toggle.setAttribute('aria-pressed',state.enabled?'true':'false');
 toggle.textContent=state.enabled?'Exit focus':'Focus mode';
 toggle.setAttribute('aria-label',state.enabled?'Exit Focus Mode':'Enter Focus Mode');
 panel.hidden=!state.enabled;
 syncTimer();
}
function setMode(enabled){state.enabled=!!enabled;save();render();if(state.enabled)show('Focus Mode is on. Tasks and notes stay available; Escape exits.');else show('Focus Mode is off.');}
function duration(){
 var choice=$('homeFocusDuration'),custom=$('homeFocusCustom');
 var n=choice&&choice.value==='custom'?Number(custom&&custom.value):Number(choice&&choice.value);
 if(!Number.isFinite(n))n=25;
 return Math.max(5,Math.min(180,Math.round(n)))*60000;
}
function tick(){syncTimer();}
toggle.addEventListener('click',function(){setMode(!state.enabled);});
$('homeFocusStart').addEventListener('click',function(){var d=duration();state.endAt=Date.now()+d;state.remainingMs=d;state.paused=false;save();syncTimer();show('Focus timer started for '+Math.round(d/60000)+' minutes.');});
$('homeFocusPause').addEventListener('click',function(){
 if(state.endAt){state.remainingMs=Math.max(0,state.endAt-Date.now());state.endAt=0;state.paused=true;save();show('Timer paused.');}
 else if(state.paused){state.endAt=Date.now()+state.remainingMs;state.paused=false;save();show('Timer resumed.');}
 syncTimer();
});
$('homeFocusStop').addEventListener('click',function(){state.endAt=0;state.remainingMs=0;state.paused=false;save();syncTimer();show('Focus timer stopped.');});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&state.enabled){e.preventDefault();setMode(false);toggle.focus();}});
document.addEventListener('visibilitychange',function(){if(!document.hidden)tick();});
chrome.storage.local.get(['launcherFocusMode','launcherFocusTimer'],function(d){
 state.enabled=d.launcherFocusMode===true;
 var t=d.launcherFocusTimer||{};
 state.endAt=Number(t.endAt)||0;state.remainingMs=Number(t.remainingMs)||0;state.paused=t.paused===true;
 if(state.endAt&&state.endAt<=Date.now()){state.endAt=0;state.remainingMs=0;state.paused=false;chrome.storage.local.set({launcherFocusTimer:state});}
 render();
});
// A timer runs only while a timed focus session is active; its deadline is stored as an absolute timestamp.
})();
