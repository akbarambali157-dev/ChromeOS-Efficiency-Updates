(function(){
'use strict';
if(document.body.getAttribute('data-app')!=='home')return;
var tour=null,step=0,animating=false,started=false,highlight=null;
var steps=[
{title:'Welcome to your launcher',body:'A personal command centre for your browser. We will point out the important areas and show how they work.',target:null,visual:'welcome'},
{title:'Navigation rail',body:'This rail connects your home dashboard, mini-app catalogue and utility pages. Try its collapse control; the guide follows the interaction.',target:'.nav-toggle',visual:'nav',advance:'sidebar'},
{title:'Search and quick actions',body:'Search websites or invoke launcher actions from one field. The spotlight shows where to start; focus the field to continue.',target:'#q',visual:'search',advance:'focus'},
{title:'Shortcuts',body:'Your favourite sites live in this card grid. Add a shortcut and keep the ones you use most close at hand.',target:'#layout-shortcuts',visual:'shortcuts'},
{title:'Workspaces',body:'Switch between collections for school, personal browsing or projects. Selecting a workspace changes the shortcut set.',target:'#workspaceSelect',visual:'workspace',advance:'workspace'},
{title:'Sessions',body:'Save a group of open tabs and restore it later. This animation previews a saved session becoming a restored row.',target:'#layout-sessions',visual:'sessions'},
{title:'Notes and tasks',body:'Capture a thought or add a task with a due date. These panels keep everyday planning alongside browsing.',target:'#layout-notes',visual:'notes'},
{title:'Settings and personalization',body:'Themes, wallpaper, accessibility, backup and performance options are grouped here. Open the panel to see the controls.',target:'#homeSettings summary',visual:'settings',advance:'settings'},
{title:'You are ready',body:'That is the tour. Reopen Guide at any time. The spotlight and animated preview can be disabled with reduced-motion preferences.',target:null,visual:'done'}
];
function build(){if(tour)return;tour=document.createElement('section');tour.className='launcher-tour';tour.setAttribute('role','dialog');tour.setAttribute('aria-modal','true');tour.setAttribute('aria-labelledby','tourTitle');tour.innerHTML='<div class="tour-card"><div class="tour-kicker">INTERACTIVE TOUR <span id="tourCount"></span></div><h2 id="tourTitle"></h2><p id="tourBody"></p><div class="tour-stage" id="tourStage" aria-hidden="true"></div><div class="tour-progress" aria-hidden="true"><i id="tourProgress"></i></div><p class="tour-interaction-hint" hidden></p><div class="tour-actions"><button type="button" class="tour-skip">Skip tour</button><button type="button" class="tour-back">Back</button><button type="button" class="tour-next">Next</button></div></div>';document.body.appendChild(tour);tour.querySelector('.tour-skip').addEventListener('click',finish);tour.querySelector('.tour-back').addEventListener('click',function(){if(step>0){step--;render();}});tour.querySelector('.tour-next').addEventListener('click',advance);}
function unspot(){document.querySelectorAll('.tour-highlight').forEach(function(el){el.classList.remove('tour-highlight','tour-highlight-active');el.removeAttribute('data-tour-label');});highlight=null;}
function spot(s){unspot();if(!s.target)return;var el=document.querySelector(s.target);if(!el)return;highlight=el;el.classList.add('tour-highlight','tour-highlight-active');el.setAttribute('data-tour-label',s.title);if(s.advance==='focus'||s.advance==='workspace'||s.advance==='sidebar')el.focus(); /* guided focus contract */
var target=el;if(target&&target.focus)target.focus();}
function stageMarkup(v){var art={
welcome:'<div class="tour-orbit"><span class="orbit-dot"></span><span class="orbit-dot d2"></span><b>YOUR<br>SPACE</b></div><div class="tour-caption">Everything you need, one new tab away</div>',
nav:'<div class="mock-rail"><i></i><i></i><i></i><i></i></div><div class="mock-content"><span class="mock-line wide"></span><span class="mock-line"></span><div class="mock-pulse">↔</div></div>',
search:'<div class="mock-search"><span>⌕</span><span class="typing">Find anything…</span><b class="caret"></b></div><div class="mock-hint">SEARCH · COMMANDS · SHORTCUTS</div>',
shortcuts:'<div class="mock-tiles"><i>◈<small>Study</small></i><i>⌘<small>Projects</small></i><i>▣<small>Docs</small></i><i>↗<small>Web</small></i></div>',
workspace:'<div class="mock-select">Workspace <b>▾</b></div><div class="mock-workspaces"><i>Study</i><i class="selected">Projects ✓</i><i>Personal</i></div>',
sessions:'<div class="mock-session"><b>◷ Research session</b><small>6 tabs · saved today</small><span class="mock-restore">Restore ↗</span></div>',
notes:'<div class="mock-note"><b>✎ Quick note</b><span class="note-write">Remember to review…<i></i></span><small>Saved locally</small></div>',
settings:'<div class="mock-settings"><span>Appearance <b>Dark ◉</b></span><span>Accessibility <b>On ✓</b></span><span>Backup <b>Export →</b></span></div>',
done:'<div class="tour-done-mark">✓</div><div class="tour-caption">Your launcher. Your flow.</div>'};return art[v]||art.welcome;}
function render(){if(!tour)return;var s=steps[step],next=tour.querySelector('.tour-next'),back=tour.querySelector('.tour-back'),hint=tour.querySelector('.tour-interaction-hint');tour.querySelector('#tourCount').textContent='· '+(step+1)+' / '+steps.length;tour.querySelector('#tourTitle').textContent=s.title;tour.querySelector('#tourBody').textContent=s.body;tour.querySelector('#tourStage').innerHTML=stageMarkup(s.visual);tour.querySelector('#tourProgress').style.width=((step+1)/steps.length*100)+'%';next.textContent=step===steps.length-1?'Finish':s.advance?'Try it / Next':'Next';back.disabled=step===0;next.hidden=!!s.advance;hint.hidden=!s.advance;hint.textContent=s.advance==='sidebar'?'Use the nav toggle, or choose Try it / Next to skip.':s.advance==='focus'?'Focus the search field, or choose Try it / Next to skip.':s.advance==='workspace'?'Change workspace, or choose Try it / Next to skip.':'Open Settings, or choose Try it / Next to skip.';spot(s);}
function advance(){if(animating)return;if(step>=steps.length-1){finish();return;}animating=true;tour.classList.add('tour-dark-transition'); /* legacy tour-dark-transition contract retained */window.setTimeout(function(){step++;render();tour.classList.remove('tour-dark-transition');animating=false;},150);}
function finish(){if(tour){tour.remove();tour=null;}unspot();started=false;chrome.storage.local.set({launcherTourComplete:true});}
function start(){if(started)return;started=true;build();step=0;render();tour.querySelector('.tour-next').focus();}
var guide=document.createElement('button');guide.type='button';guide.className='launcher-guide';guide.innerHTML='<span aria-hidden="true">✦</span> Guide';guide.setAttribute('aria-label','Open interactive launcher guide');guide.addEventListener('click',function(){started=false;start();});document.body.appendChild(guide);
document.addEventListener('click',function(e){if(!tour||animating)return;var a=steps[step].advance;if(a==='sidebar'&&e.target.closest('.nav-toggle'))advance();else if(a==='settings'&&e.target.closest('#homeSettings summary'))advance();});
document.addEventListener('focusin',function(e){if(!tour||animating||!e.isTrusted)return;if(steps[step].advance==='focus'&&e.target.closest('#q'))advance();});
document.addEventListener('change',function(e){if(!tour||animating)return;if(steps[step].advance==='workspace'&&e.target.closest('#workspaceSelect'))advance();});
chrome.storage.local.get('launcherTourComplete',function(d){if(!d.launcherTourComplete)start();});
})();