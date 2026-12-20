/* Creation Lab — a local-first workbench for drafting and versioning text/code assets. */
(function(g){
'use strict';
var app=null,root=null,active=false,dbPromise=null,currentId='',currentVersion='',currentCreatedAt=Date.now(),busy=false,ui=null;
var TYPES=['document','story','article','research brief','website plan','code','lesson','presentation outline','creative brief','email'];
function el(tag,text,cls){var n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
function clean(value,max){return String(value||'').trim().slice(0,max);}
function slug(value){return clean(value,80).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||'untitled';}
function openDb(){
 if(dbPromise)return dbPromise;
 dbPromise=new Promise(function(resolve,reject){
  if(!g.indexedDB){reject(new Error('This browser does not support local draft storage.'));dbPromise=null;return;}
  var request=g.indexedDB.open('launcher-creation-lab',1);
  request.onupgradeneeded=function(){var db=request.result;if(!db.objectStoreNames.contains('drafts'))db.createObjectStore('drafts',{keyPath:'id'});if(!db.objectStoreNames.contains('versions'))db.createObjectStore('versions',{keyPath:'id'});};
  request.onsuccess=function(){resolve(request.result);};
  request.onerror=function(){dbPromise=null;reject(new Error('Could not open the local Creation Lab database: '+(request.error&&request.error.message||'unknown error')));};
  request.onblocked=function(){dbPromise=null;reject(new Error('Another tab is updating Creation Lab storage. Close the older workspace tab and retry.'));};
 });
 return dbPromise;
}
function requestValue(req){return new Promise(function(resolve,reject){req.onsuccess=function(){resolve(req.result);};req.onerror=function(){reject(req.error||new Error('Local database request failed.'));};});}
function allDrafts(){return openDb().then(function(db){return requestValue(db.transaction('drafts','readonly').objectStore('drafts').getAll());});}
function versionsFor(id){return openDb().then(function(db){return requestValue(db.transaction('versions','readonly').objectStore('versions').getAll());}).then(function(all){return all.filter(function(v){return v.draftId===id;}).sort(function(a,b){return b.createdAt-a.createdAt;});});}
function saveRecord(record){
 return openDb().then(function(db){return new Promise(function(resolve,reject){
  var tx=db.transaction(['drafts','versions'],'readwrite'),stamp=Date.now(),copy=Object.assign({},record,{updatedAt:stamp});
  tx.objectStore('drafts').put(copy);
  tx.objectStore('versions').put({id:copy.id+':'+stamp,draftId:copy.id,createdAt:stamp,title:copy.title,type:copy.type,content:copy.content});
  tx.oncomplete=function(){
   currentId=copy.id;currentVersion=String(stamp);
   versionsFor(copy.id).then(function(list){return openDb().then(function(db2){return new Promise(function(done,fail){var prune=db2.transaction('versions','readwrite'),store=prune.objectStore('versions');list.slice(30).forEach(function(x){store.delete(x.id);});prune.oncomplete=done;prune.onerror=function(){fail(prune.error||new Error('Could not trim old draft history.'));};});});}).then(function(){resolve(copy);}).catch(reject);
  };
  tx.onerror=function(){reject(tx.error||new Error('Could not save the draft.'));};
  tx.onabort=function(){reject(tx.error||new Error('Draft save was cancelled.'));};
 });});
}
function getDraft(id){return openDb().then(function(db){return requestValue(db.transaction('drafts','readonly').objectStore('drafts').get(id));});}
function removeDraft(id){return openDb().then(function(db){return new Promise(function(resolve,reject){var tx=db.transaction(['drafts','versions'],'readwrite'),drafts=tx.objectStore('drafts'),versions=tx.objectStore('versions'),request=versions.getAll();drafts.delete(id);request.onsuccess=function(){(request.result||[]).forEach(function(v){if(v.draftId===id)versions.delete(v.id);});};request.onerror=function(){try{tx.abort();}catch(ignore){};};tx.oncomplete=resolve;tx.onerror=function(){reject(tx.error||new Error('Could not delete the saved draft.'));};tx.onabort=function(){reject(tx.error||request.error||new Error('Draft deletion was rolled back.'));};});});}
function setStatus(message,isError){if(!ui||!ui.status)return;ui.status.textContent=message||'';ui.status.className='status'+(isError?' err':'');}
function setBusy(value){busy=!!value;if(!ui)return;ui.generate.disabled=busy;ui.save.disabled=busy;ui.stage.disabled=busy;ui.exportButton.disabled=busy;ui.newButton.disabled=busy;}
function currentRecord(){
 return {id:currentId||('creation-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7)),title:clean(ui.title.value,120)||'Untitled creation',type:ui.type.value,brief:ui.brief.value.slice(0,12000),content:ui.output.value.slice(0,80000),targetPath:clean(ui.path.value,500)||('creations/'+slug(ui.title.value)+'.md'),createdAt:currentCreatedAt||Date.now(),updatedAt:Date.now()};
}
function renderSaved(selected){
 return allDrafts().then(function(items){
  if(!active||!ui)return;items.sort(function(a,b){return b.updatedAt-a.updatedAt;});ui.saved.textContent='';
  var empty=el('option','Saved drafts ('+items.length+')');empty.value='';ui.saved.appendChild(empty);
  items.forEach(function(item){var option=el('option',(item.title||'Untitled')+' · '+new Date(item.updatedAt).toLocaleDateString());option.value=item.id;ui.saved.appendChild(option);});
  if(selected)ui.saved.value=selected;
 }).catch(function(e){setStatus('Could not load saved drafts: '+e.message,true);throw e;});
}
function renderVersions(){
 if(!currentId){ui.versions.textContent='';var o=el('option','Save a draft to create history');o.value='';ui.versions.appendChild(o);return;}
 versionsFor(currentId).then(function(items){
  if(!active)return;ui.versions.textContent='';var first=el('option','Version history · '+items.length);first.value='';ui.versions.appendChild(first);
  items.slice(0,30).forEach(function(v){var o=el('option',new Date(v.createdAt).toLocaleString()+' · '+(v.content.length.toLocaleString()+' chars'));o.value=v.id;ui.versions.appendChild(o);});
 }).catch(function(e){setStatus('Could not load version history: '+e.message,true);});
}
function build(){
 root.textContent='';var shell=el('div',undefined,'creation-shell');
 var head=el('header',undefined,'creation-head');head.appendChild(el('span','CREATION LAB','creation-eyebrow'));head.appendChild(el('h2','Create, refine and keep your work'));head.appendChild(el('p','A local-first drafting studio for documents, stories, briefs, lessons, web plans and code. Every save creates a recoverable version on this device.'));
 var bar=el('div',undefined,'creation-toolbar');ui.saved=document.createElement('select');ui.saved.setAttribute('aria-label','Saved drafts');ui.versions=document.createElement('select');ui.versions.setAttribute('aria-label','Draft versions');bar.appendChild(ui.saved);bar.appendChild(ui.versions);
 var fields=el('div',undefined,'creation-fields'),titleLabel=el('label','Title');ui.title=document.createElement('input');ui.title.maxLength=120;ui.title.placeholder='Give this creation a name';titleLabel.appendChild(ui.title);
 var typeLabel=el('label','Creation type');ui.type=document.createElement('select');TYPES.forEach(function(t){var o=el('option',t);o.value=t;ui.type.appendChild(o);});typeLabel.appendChild(ui.type);fields.appendChild(titleLabel);fields.appendChild(typeLabel);
 var briefLabel=el('label','What are you trying to create?');ui.brief=document.createElement('textarea');ui.brief.rows=5;ui.brief.maxLength=12000;ui.brief.placeholder='Describe the goal, audience, constraints, required structure and what a good result looks like.';briefLabel.appendChild(ui.brief);
 var contextRow=el('label',undefined,'creation-context');ui.include=document.createElement('input');ui.include.type='checkbox';ui.include.checked=false;contextRow.appendChild(ui.include);contextRow.appendChild(document.createTextNode('Include currently attached project-file context in this AI request (off by default).'));
 var actions=el('div',undefined,'workspace-actions');ui.generate=el('button','Generate draft','primary');ui.generate.type='button';ui.save=el('button','Save version','ghost');ui.save.type='button';ui.newButton=el('button','New draft','ghost');ui.newButton.type='button';ui.exportButton=el('button','Export file','ghost');ui.exportButton.type='button';ui.deleteButton=el('button','Delete draft','ghost');ui.deleteButton.type='button';actions.appendChild(ui.generate);actions.appendChild(ui.save);actions.appendChild(ui.newButton);actions.appendChild(ui.exportButton);actions.appendChild(ui.deleteButton);
 var outputLabel=el('label','Draft editor');ui.output=document.createElement('textarea');ui.output.rows=20;ui.output.spellcheck=true;ui.output.className='creation-output';ui.output.placeholder='Your generated draft appears here. You can edit it directly before saving or exporting.';outputLabel.appendChild(ui.output);
 var pathLabel=el('label','Project file path (used only when staging a reviewed file)');ui.path=document.createElement('input');ui.path.maxLength=500;ui.path.value='creations/untitled.md';pathLabel.appendChild(ui.path);
 var stageActions=el('div',undefined,'workspace-actions');ui.stage=el('button','Stage in project for review','primary');ui.stage.type='button';stageActions.appendChild(ui.stage);ui.status=el('span','Ready.','status');stageActions.appendChild(ui.status);
 ui.review=el('section',undefined,'creation-review');ui.review.hidden=true;
 shell.appendChild(head);shell.appendChild(bar);shell.appendChild(fields);shell.appendChild(briefLabel);shell.appendChild(contextRow);shell.appendChild(actions);shell.appendChild(outputLabel);shell.appendChild(pathLabel);shell.appendChild(stageActions);shell.appendChild(ui.review);root.appendChild(shell);
 ui.generate.addEventListener('click',generate);ui.save.addEventListener('click',save);ui.newButton.addEventListener('click',newDraft);ui.exportButton.addEventListener('click',exportDraft);ui.deleteButton.addEventListener('click',deleteDraft);ui.stage.addEventListener('click',stageDraft);
 ui.saved.addEventListener('change',function(){if(ui.saved.value)loadDraft(ui.saved.value);});
 ui.versions.addEventListener('change',restoreVersion);
 ui.title.addEventListener('input',function(){if(ui.path.value==='creations/untitled.md'||!ui.path.value.trim())ui.path.value='creations/'+slug(ui.title.value)+'.md';});
}
function save(){
 if(busy)return;var record=currentRecord();if(!record.content.trim())return setStatus('There is no draft content to save.',true);
 setBusy(true);setStatus('Saving a version locally…');
 saveRecord(record).then(function(saved){setStatus('Saved locally. Previous versions are available in the history selector.');renderSaved(saved.id);renderVersions();}).catch(function(e){setStatus('Save failed: '+e.message,true);}).then(function(){setBusy(false);});
}
function generate(){
 if(busy)return;if(!app||typeof app.generateCreationDraft!=='function')return setStatus('The AI creation service is not available. Check the provider settings and reload.',true);
 var title=clean(ui.title.value,120),brief=ui.brief.value.trim();if(!brief)return setStatus('Describe what you want to create first.',true);
 if(ui.include.checked&&!g.confirm('This sends the currently attached project context (within the workspace context limit) to your selected AI provider. Continue?'))return;
 setBusy(true);setStatus('Generating with your selected AI provider…');
 app.generateCreationDraft({title:title,type:ui.type.value,brief:brief,includeProjectContext:ui.include.checked}).then(function(result){
  if(!active)return;var text=String(result||'').trim();if(!text)throw new Error('The provider returned an empty response. No draft was saved.');
  ui.output.value=text;var record=currentRecord();return saveRecord(record).then(function(saved){setStatus('Draft generated and saved locally as a new version.');renderSaved(saved.id);renderVersions();});
 }).catch(function(e){setStatus('Generation failed: '+(e.message||e),true);}).then(function(){setBusy(false);});
}
function loadDraft(id){
 return getDraft(id).then(function(record){if(!record)throw new Error('The saved draft could not be found.');currentId=record.id;currentCreatedAt=record.createdAt||Date.now();ui.title.value=record.title||'';ui.type.value=TYPES.indexOf(record.type)>=0?record.type:'document';ui.brief.value=record.brief||'';ui.output.value=record.content||'';ui.path.value=record.targetPath||('creations/'+slug(record.title)+'.md');ui.review.hidden=true;ui.deleteButton.disabled=false;setStatus('Loaded saved draft.');renderVersions();return record;}).catch(function(e){setStatus('Could not load draft: '+e.message,true);throw e;});
}
function restoreVersion(){
 var id=ui.versions.value;if(!id)return;openDb().then(function(db){return requestValue(db.transaction('versions','readonly').objectStore('versions').get(id));}).then(function(v){if(!v)throw new Error('This version is no longer available.');ui.title.value=v.title;ui.type.value=TYPES.indexOf(v.type)>=0?v.type:'document';ui.output.value=v.content;setStatus('Restored a previous version in the editor. Save to create a new latest version.');}).catch(function(e){setStatus('Could not restore version: '+e.message,true);});
}
function newDraft(){if(busy)return;currentId='';currentVersion='';ui.title.value='';ui.type.value='document';ui.brief.value='';ui.output.value='';ui.path.value='creations/untitled.md';ui.saved.value='';ui.review.hidden=true;currentCreatedAt=Date.now();ui.deleteButton.disabled=true;renderVersions();setStatus('New unsaved draft.');}
function exportDraft(){
 var text=ui.output.value;if(!text.trim())return setStatus('There is no draft to export.',true);
 var ext=ui.type.value==='code'?'txt':'md',name=slug(ui.title.value)+'.'+ext,blob=new Blob([text],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=el('a','Download '+name);a.href=url;a.download=name;a.hidden=true;root.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},30000);setStatus('Export started: '+name);
}
function stageDraft(){
 var path=clean(ui.path.value,500),text=ui.output.value;if(!text.trim())return setStatus('There is no draft to stage.',true);
 if(!g.CCProjectTools||!app)return setStatus('Project review tools are unavailable. Reload the workspace.',true);
 ui.stage.disabled=true;setStatus('Preparing a project-file review proposal…');
 g.CCProjectTools.execute(app,'workspace_propose_file',{path:path,content:text}).then(function(raw){
  var data=JSON.parse(raw),proposal=g.CCProjectTools.getProposal(data.proposalId);if(!proposal)throw new Error('The proposal could not be loaded for review.');
  ui.review.textContent='';var h=el('h3','Review '+proposal.path);var before=el('pre',proposal.before===null?'(new file)':proposal.before);var after=el('pre',proposal.after);var row=el('div',undefined,'workspace-actions'),apply=el('button','Apply reviewed file','primary'),reject=el('button','Reject','ghost'),note=el('span','No file has been written yet.','status');
  apply.type='button';reject.type='button';apply.addEventListener('click',function(){apply.disabled=true;reject.disabled=true;note.textContent='Saving…';g.CCProjectTools.applyProposal(data.proposalId).then(function(){note.textContent='File saved to the active project.';apply.hidden=true;reject.hidden=true;}).catch(function(e){note.textContent=e.message||'Save failed.';note.className='status err';apply.disabled=false;reject.disabled=false;});});
  reject.addEventListener('click',function(){g.CCProjectTools.rejectProposal(data.proposalId);note.textContent='Proposal rejected. No file changed.';apply.hidden=true;reject.hidden=true;});
  ui.review.appendChild(h);ui.review.appendChild(el('strong','Current version'));ui.review.appendChild(before);ui.review.appendChild(el('strong','Proposed version'));ui.review.appendChild(after);row.appendChild(apply);row.appendChild(reject);row.appendChild(note);ui.review.appendChild(row);ui.review.hidden=false;setStatus('Review the complete file before applying it.');
 }).catch(function(e){setStatus('Could not prepare project proposal: '+e.message,true);}).then(function(){ui.stage.disabled=false;});
}
function importDraft(payload){
 payload=payload||{};if(!ui)build();currentId='';currentCreatedAt=Date.now();ui.title.value=clean(payload.title,120)||'Recreation Lab experiment';ui.type.value=TYPES.indexOf(payload.type)>=0?payload.type:'creative brief';ui.brief.value=clean(payload.brief,12000);ui.output.value=String(payload.content||'').slice(0,80000);ui.path.value='creations/'+slug(ui.title.value)+'.md';currentId='';setStatus('Imported from Recreation Lab. Save this as a new Creation Lab draft.');
 return Promise.resolve();
}
function open(appInstance){
 app=appInstance||app;root=document.getElementById('creationLabRoot');if(!root)return Promise.reject(new Error('Creation Lab panel is missing.'));
 active=true;if(!ui)build();setStatus('Loading local drafts…');
 return renderSaved(currentId).then(function(){if(currentId)return loadDraft(currentId);ui.deleteButton.disabled=true;setStatus('Your drafts are stored locally on this device.');}).catch(function(e){setStatus('Creation Lab could not load its local drafts: '+e.message,true);throw e;});
}
function deleteDraft(){if(!currentId||!g.confirm('Delete this saved Creation Lab draft and its local versions?'))return;var id=currentId;removeDraft(id).then(function(){currentId='';currentCreatedAt=Date.now();newDraft();renderSaved('');setStatus('Draft and its version history were deleted from this device.');}).catch(function(e){setStatus('Could not delete draft: '+e.message,true);});}
function suspend(){active=false;}
g.CCCreationLab=Object.freeze({open:open,suspend:suspend,importDraft:importDraft,test:Object.freeze({types:TYPES.slice(),slug:slug,maxDraftChars:80000,maxBriefChars:12000})});
})(window);
