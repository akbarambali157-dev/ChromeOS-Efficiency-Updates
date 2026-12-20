/* VS Code-inspired workbench chrome and command palette. */
(function(){
'use strict';
var $=function(id){return document.getElementById(id);},editor=$('editor'),gutter=$('editorLineNumbers'),palette=$('dlgCommand'),input=$('workbenchCommandInput'),list=$('workbenchCommandList'),activeIndex=0,items=[];
function text(el,value){if(el)el.textContent=value;}
function lineCount(){return Math.max(1,String(editor&&editor.value||'').split('\n').length);}
function updateGutter(){
 if(!editor||!gutter)return;
 var count=lineCount(),lines=[];
 for(var i=1;i<=count;i++)lines.push(String(i));
 gutter.textContent=lines.join('\n');gutter.scrollTop=editor.scrollTop;
}
function language(){
 var name=String($('tabName')&&$('tabName').textContent||'').toLowerCase(),ext=name.indexOf('.')>=0?name.split('.').pop():'';
 var map={js:'JavaScript',mjs:'JavaScript',cjs:'JavaScript',ts:'TypeScript',tsx:'TypeScript React',jsx:'JavaScript React',html:'HTML',css:'CSS',json:'JSON',md:'Markdown',py:'Python',sql:'SQL',yml:'YAML',yaml:'YAML',xml:'XML',csv:'CSV',txt:'Plain Text',sh:'Shell',rs:'Rust',go:'Go',java:'Java',c:'C',cpp:'C++'};
 return map[ext]||'Plain Text';
}
function updateCursor(){
 if(!editor)return;
 var pos=editor.selectionStart||0,before=editor.value.slice(0,pos).split('\n'),line=before.length,col=before[before.length-1].length+1;
 text($('workbenchStatusCursor'),'Ln '+line+', Col '+col);
}
function updateStatus(){
 text($('workbenchStatusFile'),$('tabName')&&$('tabName').textContent||'untitled');
 text($('workbenchStatusLanguage'),language());
 var select=$('projectSel'),project=select&&select.options[select.selectedIndex];
 text($('workbenchStatusProject'),project&&project.textContent||'Project');
 var files=window.CCApp&&window.CCApp.getWorkspaceFiles?window.CCApp.getWorkspaceFiles():[];
 text($('workbenchStatusFiles'),files.length+' files');
 updateGutter();updateCursor();
}
function command(label,detail,run,keys){
 return{label:label,detail:detail||'',run:run,keys:keys||''};
}
function commands(){
 function click(id){return function(){var el=$(id);if(el)el.click();};}
 function workspace(id){return function(){var el=$(id);if(el)el.click();};}
 return[
  command('Quick Open Files','Focus the project file finder',function(){var el=$('fileTreeSearch');if(el){el.focus();el.select();}} ,'Ctrl+P'),
  command('New File','Create a project file',click('newFile')),
  command('New Folder','Create a project folder',click('newFolder')),
  command('Run Project Preflight','Run lightweight static project checks',click('filePreflightRun')),
  command('Toggle File Preview','Preview the open file',click('filePreviewToggle')),
  command('Open Project Dashboard','Manage projects and tasks',workspace('paneProject')),
  command('Open Creation Lab','Draft, revise and export work',workspace('paneCreation')),
  command('Open Recreation Lab','Plan structured creative experiments',workspace('paneRecreation')),
  command('Open Phone Companion','Pair your phone and share files',workspace('paneDevices')),
  command('Open Connectors','Manage authorized service connections',workspace('paneConnectors')),
  command('Open GitHub Workspace','Browse repositories and pull requests',workspace('paneGitHub')),
  command('Open AI Team','Run a multi-agent review workflow',workspace('paneTeam')),
  command('Open Research Workspace','Search technical documentation',workspace('paneResearch')),
  command('Open Notifications','View saved activity alerts',function(){location.href='notifications.html';}),
  command('Open Settings','Provider and workspace settings',workspace('paneSet')),
  command('Toggle Chat Focus','Expand or restore AI chat',click('ccFocusMode')),
  command('Back to Launcher','Return to the home dashboard',function(){location.href='newtab.html';})
 ];
}
function render(){
 if(!list)return;list.textContent='';
 var q=String(input.value||'').trim().toLowerCase();
 items=commands().filter(function(c){return !q||(c.label+' '+c.detail+' '+c.keys).toLowerCase().indexOf(q)>=0;});
 if(activeIndex>=items.length)activeIndex=Math.max(0,items.length-1);
 if(!items.length){var empty=document.createElement('p');empty.className='command-empty';empty.textContent='No commands match your search.';list.appendChild(empty);return;}
 items.forEach(function(item,index){
  var button=document.createElement('button');button.type='button';button.className='command-item'+(index===activeIndex?' active':'');button.setAttribute('role','option');button.setAttribute('aria-selected',String(index===activeIndex));
  var copy=document.createElement('span');copy.className='command-item-copy';var title=document.createElement('strong');title.textContent=item.label;var detail=document.createElement('small');detail.textContent=item.detail;copy.appendChild(title);copy.appendChild(detail);
  var key=document.createElement('kbd');key.textContent=item.keys||'↵';button.appendChild(copy);button.appendChild(key);
  button.addEventListener('mouseenter',function(){activeIndex=index;Array.prototype.forEach.call(list.children,function(child,i){child.classList.toggle('active',i===index);child.setAttribute('aria-selected',String(i===index));});});
  button.addEventListener('click',function(){run(index);});
  list.appendChild(button);
 });
}
function run(index){
 var item=items[index];if(!item)return;
 if(palette&&palette.open)palette.close();
 try{item.run();}catch(e){var status=$('chatStatus');if(status){status.textContent='Command failed: '+(e.message||e);status.classList.add('err');}}
}
function openPalette(query){
 if(!palette||!input||!list)return;
 input.value=query||'';activeIndex=0;render();
 if(!palette.open)palette.showModal();
 input.focus();input.setSelectionRange(input.value.length,input.value.length);
}
function closePalette(){if(palette&&palette.open)palette.close();}
function onKey(e){
 var mod=e.ctrlKey||e.metaKey;
 if(mod&&e.shiftKey&&e.key.toLowerCase()==='p'){e.preventDefault();openPalette('');return;}
 if(mod&&!e.shiftKey&&e.key.toLowerCase()==='p'){e.preventDefault();var finder=$('fileTreeSearch');if(finder){finder.focus();finder.select();}return;}
 if(mod&&e.key.toLowerCase()==='s'){e.preventDefault();var dirty=$('dirty');if(dirty&&dirty.hidden===false)text($('chatStatus'),'Project file autosaves locally; the unsaved marker clears after persistence.');}
 if(e.key==='Escape'&&palette&&palette.open){closePalette();}
}
function move(delta){if(!items.length)return;activeIndex=(activeIndex+delta+items.length)%items.length;render();var active=list.querySelector('.command-item.active');if(active)active.scrollIntoView({block:'nearest'});}
if(editor){
 editor.addEventListener('input',updateGutter);editor.addEventListener('scroll',updateGutter);editor.addEventListener('click',updateCursor);editor.addEventListener('keyup',updateCursor);editor.addEventListener('select',updateCursor);
}
if(input){input.addEventListener('input',function(){activeIndex=0;render();});input.addEventListener('keydown',function(e){if(e.key==='ArrowDown'){e.preventDefault();move(1);}else if(e.key==='ArrowUp'){e.preventDefault();move(-1);}else if(e.key==='Enter'){e.preventDefault();run(activeIndex);}else if(e.key==='Escape'){e.preventDefault();closePalette();}});}
if($('workbenchCommandOpen'))$('workbenchCommandOpen').addEventListener('click',function(){openPalette('');});
if($('dlgCommand'))$('dlgCommand').addEventListener('click',function(e){if(e.target===palette)closePalette();});
document.addEventListener('keydown',onKey);
if($('projectSel'))$('projectSel').addEventListener('change',updateStatus);
var tab=$('tabName');if(tab&&window.MutationObserver)new MutationObserver(updateStatus).observe(tab,{childList:true,subtree:true,characterData:true});
var fileList=$('fileList');if(fileList&&window.MutationObserver)new MutationObserver(updateStatus).observe(fileList,{childList:true,subtree:true});
window.addEventListener('resize',updateStatus);
updateStatus();
setTimeout(updateStatus,250);
setTimeout(updateStatus,1000);
})();
