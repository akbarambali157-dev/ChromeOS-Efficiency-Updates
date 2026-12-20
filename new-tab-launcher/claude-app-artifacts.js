/* Local, versioned artifact workspace. Previews are inert text; no HTML/code is executed. */
(function(g){
'use strict';
var root=null,ui=null,app=null,active=false,artifacts=[],selectedId='',dirty=false,loadPromise=null;
var MAX_CONTENT=50000,MAX_VERSIONS=5;
function node(tag,value,cls){var n=document.createElement(tag);if(value!==undefined&&value!==null)n.textContent=value;if(cls)n.className=cls;return n;}
function btn(label,cls){var b=node('button',label,cls||'ghost');b.type='button';return b;}
function setStatus(message,bad){if(ui&&ui.status){ui.status.textContent=message||'';ui.status.className='artifact-status'+(bad?' error':'');}}
function setDirty(){dirty=true;if(ui)ui.dirty.textContent='Unsaved changes';}
function setSaved(){dirty=false;if(ui)ui.dirty.textContent='Saved locally';}
function ensureLibrary(){
 if(g.CCCreativeLibrary&&g.CCCreativeLibrary.listArtifacts)return Promise.resolve(g.CCCreativeLibrary);
 if(loadPromise)return loadPromise;
 loadPromise=new Promise(function(resolve,reject){var script=document.createElement('script');script.src='claude-app-creative-library.js';script.onload=function(){if(g.CCCreativeLibrary&&g.CCCreativeLibrary.listArtifacts)resolve(g.CCCreativeLibrary);else reject(new Error('Creative Library did not expose artifact storage.'));};script.onerror=function(){reject(new Error('Could not load local artifact storage.'));};document.body.appendChild(script);}).then(function(api){loadPromise=null;return api;},function(e){loadPromise=null;throw e;});
 return loadPromise;
}
function inferType(value){var text=String(value||'').trim();if(/^\s*```/.test(text))return'code';if(/^\s*<(!doctype|html|svg|\?xml)/i.test(text))return'html';if(/^\s*[\[{]/.test(text)){try{JSON.parse(text);return'data';}catch(ignore){}}if(/^\s{0,3}#{1,6}\s/m.test(text)||/^\s*[-*]\s/m.test(text))return'markdown';return'text';}
function suggestedTitle(content){var first=String(content||'').split(/\r?\n/).map(function(x){return x.replace(/^#+\s*/,'').trim();}).filter(Boolean)[0]||'Saved assistant response';return first.slice(0,100);}
function record(){var old=artifacts.filter(function(x){return x.id===selectedId;})[0];return{id:old?old.id:undefined,title:ui.title.value.trim(),type:ui.type.value,content:ui.content.value,sourceConversationId:old&&old.sourceConversationId||'',createdAt:old&&old.createdAt,versions:old&&old.versions||[],versionLabel:old?'Edited revision':'Initial version'};}
function renderList(){
 var keep=selectedId;ui.list.textContent='';
 var blank=node('option','Select an artifact');blank.value='';ui.list.appendChild(blank);
 artifacts.forEach(function(item){var option=node('option',item.title+' · '+(item.versionCount||item.versions&&item.versions.length||1)+' version(s)');option.value=item.id;ui.list.appendChild(option);});
 ui.list.value=artifacts.some(function(x){return x.id===keep;})?keep:'';
 ui.delete.disabled=!ui.list.value;renderVersionList();
}
function renderVersionList(){
 ui.versions.textContent='';var item=artifacts.filter(function(x){return x.id===selectedId;})[0];
 var versions=item&&Array.isArray(item.versions)?item.versions:[];
 if(!versions.length){var empty=node('option','No saved versions');empty.value='';ui.versions.appendChild(empty);ui.restore.disabled=true;return;}
 versions.slice().reverse().forEach(function(v){var stamp=new Date(Number(v.createdAt)||Date.now()).toLocaleString();var option=node('option',(v.label||'Version')+' · '+stamp);option.value=v.id;ui.versions.appendChild(option);});
 ui.versions.value=versions[versions.length-1].id;ui.restore.disabled=false;
}
function renderPreview(){ui.preview.textContent=ui.content.value||'Nothing to preview yet.';ui.preview.setAttribute('data-type',ui.type.value);}
function clearForm(){
 selectedId='';ui.title.value='';ui.type.value='text';ui.content.value='';ui.source.textContent='Not linked to a conversation';ui.list.value='';renderVersionList();ui.delete.disabled=true;renderPreview();setSaved();setStatus('New local artifact ready.');
}
function loadItem(id){
 if(dirty&&!g.confirm('Discard unsaved artifact changes?')){ui.list.value=selectedId;return;}
 var item=artifacts.filter(function(x){return x.id===id;})[0];if(!item){clearForm();return;}
 selectedId=item.id;ui.title.value=item.title||'';ui.type.value=item.type||'text';ui.content.value=item.content||'';
 ui.source.textContent=item.sourceConversationId?'Source conversation: '+item.sourceConversationId:'No source conversation linked';
 renderList();ui.list.value=selectedId;ui.delete.disabled=false;renderPreview();setSaved();setStatus('Artifact loaded. '+(item.versions||[]).length+' saved version(s).');
}
function refresh(){
 setStatus('Loading local artifacts…');
 return ensureLibrary().then(function(api){return api.listArtifacts();}).then(function(items){artifacts=items||[];renderList();setStatus(artifacts.length+' artifact(s) saved on this device.');return artifacts;});
}
function save(){
 var value=record();if(!value.title)return setStatus('Enter a title before saving.',true);
 if(value.content.length>MAX_CONTENT)return setStatus('Artifact exceeds the 50,000 character limit.',true);
 ui.save.disabled=true;setStatus('Saving a new local artifact revision…');
 ensureLibrary().then(function(api){return api.saveArtifact(value);}).then(function(saved){selectedId=saved.id;return refresh();}).then(function(){ui.list.value=selectedId;renderList();setSaved();setStatus('Saved locally as version '+((artifacts.find(function(x){return x.id===selectedId;})||{}).versionCount||1)+'.');if(g.CCNotifications)g.CCNotifications.add({title:'Artifact saved',detail:'Your artifact and revision history were saved on this device.',level:'success',source:'artifacts',dedupeKey:'artifact-save:'+selectedId});}).catch(function(e){setStatus('Could not save artifact: '+(e.message||e),true);if(g.CCNotifications)g.CCNotifications.add({title:'Artifact save failed',detail:'Your unsaved text remains in the editor. '+String(e.message||'').slice(0,160),level:'error',source:'artifacts'});}).then(function(){ui.save.disabled=false;});
}
function restoreVersion(){
 var item=artifacts.filter(function(x){return x.id===selectedId;})[0],version=item&&(item.versions||[]).filter(function(v){return v.id===ui.versions.value;})[0];
 if(!version)return setStatus('Choose a saved version to restore.',true);
 if(dirty&&!g.confirm('Replace the current unsaved editor text with this saved version?'))return;
 ui.content.value=version.content||'';ui.type.value=item.type||'text';renderPreview();setDirty();setStatus('Loaded '+(version.label||'saved version')+' into the editor. Save to preserve it as a new revision.');
}
function remove(){
 var item=artifacts.filter(function(x){return x.id===selectedId;})[0];if(!item)return;
 if(!g.confirm('Delete "'+item.title+'" and its saved version history from this device?'))return;
 ensureLibrary().then(function(api){return api.deleteArtifact(item.id);}).then(function(){artifacts=artifacts.filter(function(x){return x.id!==item.id;});clearForm();renderList();setStatus('Artifact and its revisions deleted locally.');}).catch(function(e){setStatus('Could not delete artifact: '+e.message,true);});
}
function exportFile(){
 var value=record();if(!value.title)return setStatus('Give the artifact a title before exporting.',true);
 var text='# '+value.title+'\n\nType: '+value.type+'\nSource conversation: '+(value.sourceConversationId||'Not linked')+'\n\n'+value.content;
 var blob=new Blob([text],{type:'text/markdown;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=value.title.replace(/[^a-z0-9_-]+/gi,'-').slice(0,80)+'.md';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},30000);setStatus('Exported Markdown copy.');
}
function copy(){
 var value=ui.content.value;
 if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(value).then(function(){setStatus('Artifact content copied.');}).catch(function(e){setStatus('Clipboard access was denied: '+(e.message||'copy manually from the editor.'),true);});}
 else{ui.content.focus();ui.content.select();setStatus('Content selected. Use your device copy shortcut.');}
}
function captureMessage(content,conversationId){
 var text=String(content||'').trim();if(!text)return Promise.reject(new Error('There is no assistant response to save.'));
 var title=suggestedTitle(text),value={title:title,type:inferType(text),content:text,sourceConversationId:String(conversationId||'').slice(0,100),versionLabel:'Captured from chat'};
 return ensureLibrary().then(function(api){return api.saveArtifact(value);}).then(function(saved){if(g.CCNotifications)g.CCNotifications.add({title:'Response saved as an artifact',detail:'Saved “'+saved.title+'” with its source conversation link.',level:'success',source:'artifacts'});g.dispatchEvent(new CustomEvent('cc-artifact-open',{detail:{artifactId:saved.id}}));return saved;});
}
function build(){
 root.textContent='';ui={};
 var shell=node('div',undefined,'artifact-shell'),heading=node('div',undefined,'artifact-heading'),intro=node('div');
 intro.appendChild(node('h2','Artifacts'));intro.appendChild(node('p','Save important assistant outputs as editable, versioned documents. Everything stays in this browser profile until you export it.'));
 ui.dirty=node('span','Saved locally','artifact-dirty');heading.appendChild(intro);heading.appendChild(ui.dirty);shell.appendChild(heading);
 shell.appendChild(node('p','HTML and code previews are shown as inert text. Nothing saved here is executed or opened as an active page.','artifact-privacy'));
 var picker=node('section',undefined,'artifact-panel artifact-picker');picker.appendChild(node('h3','Saved artifacts'));
 ui.list=document.createElement('select');ui.list.className='workspace-input';ui.list.setAttribute('aria-label','Saved artifacts');picker.appendChild(ui.list);
 var fresh=btn('New','ghost'),del=btn('Delete','ghost');ui.delete=del;picker.appendChild(fresh);picker.appendChild(del);
 var editor=node('section',undefined,'artifact-panel'),grid=node('div',undefined,'artifact-grid');
 function labelled(label,control){var wrap=node('label',undefined,'artifact-field');wrap.appendChild(node('span',label));wrap.appendChild(control);return wrap;}
 ui.title=document.createElement('input');ui.title.className='workspace-input';ui.title.maxLength=120;ui.title.placeholder='Artifact title';
 ui.type=document.createElement('select');ui.type.className='workspace-input';
 [['text','Plain text'],['markdown','Markdown'],['code','Code'],['html','HTML source'],['data','Structured data'],['report','Report'],['plan','Plan']].forEach(function(pair){var o=node('option',pair[1]);o.value=pair[0];ui.type.appendChild(o);});
 grid.appendChild(labelled('Title',ui.title));grid.appendChild(labelled('Format',ui.type));editor.appendChild(grid);
 ui.source=node('p','Not linked to a conversation','artifact-source');editor.appendChild(ui.source);
 ui.content=document.createElement('textarea');ui.content.className='workspace-input artifact-editor';ui.content.maxLength=MAX_CONTENT;ui.content.rows=16;ui.content.setAttribute('aria-label','Artifact content');editor.appendChild(labelled('Editable content',ui.content));
 var actions=node('div',undefined,'artifact-actions');ui.save=btn('Save revision','primary');var copyButton=btn('Copy','ghost'),exportButton=btn('Export Markdown','ghost');actions.appendChild(ui.save);actions.appendChild(copyButton);actions.appendChild(exportButton);editor.appendChild(actions);
 var history=node('section',undefined,'artifact-panel'),versionHead=node('div',undefined,'artifact-version-head');versionHead.appendChild(node('h3','Version history'));ui.versions=document.createElement('select');ui.versions.className='workspace-input';ui.versions.setAttribute('aria-label','Saved versions');versionHead.appendChild(ui.versions);ui.restore=btn('Load version','ghost');versionHead.appendChild(ui.restore);history.appendChild(versionHead);
 ui.preview=node('pre','Nothing to preview yet.','artifact-preview');ui.preview.setAttribute('aria-label','Inert artifact preview');history.appendChild(node('h3','Safe preview'));history.appendChild(ui.preview);
 ui.status=node('p','','artifact-status');ui.status.setAttribute('role','status');ui.status.setAttribute('aria-live','polite');
 shell.appendChild(picker);shell.appendChild(editor);shell.appendChild(history);shell.appendChild(ui.status);root.appendChild(shell);
 ui.title.addEventListener('input',setDirty);ui.type.addEventListener('change',function(){setDirty();renderPreview();});ui.content.addEventListener('input',function(){setDirty();renderPreview();});
 ui.list.addEventListener('change',function(){if(ui.list.value)loadItem(ui.list.value);});fresh.addEventListener('click',function(){if(dirty&&!g.confirm('Discard unsaved artifact changes?'))return;clearForm();});
 del.addEventListener('click',remove);ui.save.addEventListener('click',save);copyButton.addEventListener('click',copy);exportButton.addEventListener('click',exportFile);ui.restore.addEventListener('click',restoreVersion);
}
function open(appInstance,id){app=appInstance||app;root=document.getElementById('artifactLabRoot');if(!root)return Promise.reject(new Error('Artifacts panel is missing.'));active=true;if(!ui)build();return refresh().then(function(){if(id){var item=artifacts.find(function(x){return x.id===id;});if(item)loadItem(id);}else if(selectedId&&artifacts.some(function(x){return x.id===selectedId;}))loadItem(selectedId);else if(!ui.title.value)clearForm();});}
function suspend(){active=false;}
g.CCArtifacts=Object.freeze({open:open,suspend:suspend,captureMessage:captureMessage,test:Object.freeze({maxContent:MAX_CONTENT,maxVersions:MAX_VERSIONS,inferType:inferType})});
})(window);
