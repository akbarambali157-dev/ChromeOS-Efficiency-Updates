/* Lazy, local-first Recreation Lab. It sends only explicitly approved text metadata. */
(function(g){
'use strict';
var root=null,app=null,active=false,generation=0,refs=[],profiles=[],experiments=[],selectedId='',selectedRefs=[],scoreState={};
function el(tag,value,cls){var n=document.createElement(tag);if(value!==undefined&&value!==null)n.textContent=value;if(cls)n.className=cls;return n;}
function button(value,cls){var n=el('button',value,cls||'ghost');n.type='button';return n;}
function field(labelText,tag,placeholder){var wrap=el('label',undefined,'rl-field'),label=el('span',labelText),input=document.createElement(tag||'input');if(placeholder)input.placeholder=placeholder;input.className='workspace-input';wrap.appendChild(label);wrap.appendChild(input);return{wrap:wrap,input:input};}
function setStatus(message,bad){if(ui&&ui.status){ui.status.textContent=message||'';ui.status.className='rl-status'+(bad?' err':'');}}
var ui=null;
function criteriaList(value){var seen={},out=[];String(value||'').split(/\n|,/).forEach(function(x){var v=x.trim().slice(0,120),k=v.toLowerCase();if(v&&!seen[k]&&out.length<8){seen[k]=true;out.push(v);}});return out;}
function cleanReference(a){return{id:String(a.id||''),name:String(a.name||'').slice(0,120),type:String(a.type||'file').slice(0,20),description:String(a.description||'').slice(0,700),tags:Array.isArray(a.tags)?a.tags.slice(0,8).map(function(x){return String(x).slice(0,32);}):[],analysis:String(a.analysis||'').slice(0,1000)};}
function build(){
 root.textContent='';ui={};
 var shell=el('div',undefined,'rl-shell'),head=el('div',undefined,'rl-head'),intro=el('div');
 intro.appendChild(el('h2','Recreation Lab'));intro.appendChild(el('p','Run structured, repeatable creative experiments using your local references and style profiles.'));
 head.appendChild(intro);shell.appendChild(head);
 shell.appendChild(el('p','Provider requests contain only your brief, selected style guidance, reference names/types/descriptions/tags and saved text analysis. Original files, images, videos and PDFs remain on this device. Each AI run requires confirmation.','rl-privacy'));
 var saved=el('section',undefined,'rl-panel'),savedHead=el('div',undefined,'rl-panel-head');savedHead.appendChild(el('h3','Saved experiments'));ui.saved=document.createElement('select');ui.saved.className='workspace-input';ui.saved.setAttribute('aria-label','Load saved experiment');savedHead.appendChild(ui.saved);ui.delete=button('Delete','mini');savedHead.appendChild(ui.delete);saved.appendChild(savedHead);shell.appendChild(saved);
 var form=el('section',undefined,'rl-panel');form.appendChild(el('h3','Design an experiment'));
 var title=field('Experiment name','input','e.g. Editorial poster recreation'),brief=field('Creative brief','textarea','What are you trying to recreate, explore or improve?'),profile=field('Style profile','select'),criteria=field('Comparison criteria (one per line)','textarea','e.g. clarity\nvisual hierarchy\nvoice consistency\naccessibility');
 title.input.maxLength=100;brief.input.maxLength=3000;brief.input.rows=4;criteria.input.maxLength=1200;criteria.input.rows=4;ui.title=title.input;ui.brief=brief.input;ui.profile=profile.input;ui.criteria=criteria.input;
 form.appendChild(title.wrap);form.appendChild(brief.wrap);form.appendChild(profile.wrap);form.appendChild(criteria.wrap);ui.scorePanel=el('div',undefined,'rl-scorecard');form.appendChild(ui.scorePanel);
 var refPanel=el('div',undefined,'rl-ref-panel');refPanel.appendChild(el('h4','Choose up to five references'));ui.refs=el('div',undefined,'rl-ref-list');refPanel.appendChild(ui.refs);form.appendChild(refPanel);
 var actions=el('div',undefined,'rl-actions');ui.generate=button('Generate experiment plan','primary');ui.save=button('Save experiment','ghost');ui.continue=button('Continue in Creation Lab','ghost');actions.appendChild(ui.generate);actions.appendChild(ui.save);actions.appendChild(ui.continue);form.appendChild(actions);shell.appendChild(form);
 var results=el('section',undefined,'rl-panel');results.appendChild(el('h3','Experiment workspace'));
 var columns=el('div',undefined,'rl-columns'),plan=el('div',undefined,'rl-result-card'),notes=el('div',undefined,'rl-result-card');
 plan.appendChild(el('h4','AI experiment plan'));ui.output=el('pre','Your generated plan will appear here.','rl-output');plan.appendChild(ui.output);
 var resultNotes=field('Your result / observations','textarea','Record what you created or observed…'),comparison=field('Comparison and decision notes','textarea','Compare the result against your chosen criteria…');
 resultNotes.input.rows=5;comparison.input.rows=5;resultNotes.input.maxLength=4000;comparison.input.maxLength=4000;ui.resultNotes=resultNotes.input;ui.comparison=comparison.input;
 notes.appendChild(resultNotes.wrap);notes.appendChild(comparison.wrap);columns.appendChild(plan);columns.appendChild(notes);results.appendChild(columns);shell.appendChild(results);
 ui.status=el('div','','rl-status');ui.status.setAttribute('role','status');ui.status.setAttribute('aria-live','polite');shell.appendChild(ui.status);root.appendChild(shell);
 ui.saved.addEventListener('change',function(){loadExperiment(ui.saved.value);});ui.criteria.addEventListener('input',renderScorecard);renderScorecard();
 ui.delete.addEventListener('click',deleteExperiment);ui.generate.addEventListener('click',generate);ui.save.addEventListener('click',saveCurrent);
 ui.continue.disabled=true;ui.continue.addEventListener('click',continueInCreationLab);
}
function renderScorecard(){
 var names=criteriaList(ui.criteria.value),next={};ui.scorePanel.textContent='';
 if(!names.length){ui.scorePanel.appendChild(el('p','Add comparison criteria to create a simple 1–5 scorecard.','rl-empty'));scoreState={};return;}
 ui.scorePanel.appendChild(el('h4','Score the result against each criterion (1–5)'));
 names.forEach(function(name){
  var prior=scoreState[name]||{score:'',note:''},row=el('div',undefined,'rl-score-row'),label=el('strong',name),select=document.createElement('select'),blank=el('option','Not scored');blank.value='';select.appendChild(blank);
  [1,2,3,4,5].forEach(function(n){var option=el('option',String(n)+' / 5');option.value=String(n);select.appendChild(option);});
  select.value=String(prior.score||'');select.setAttribute('aria-label','Score for '+name);
  var note=document.createElement('input');note.className='workspace-input';note.maxLength=500;note.placeholder='Evidence or reason for this score';note.value=prior.note||'';note.setAttribute('aria-label','Notes for '+name);
  select.addEventListener('change',function(){scoreState[name]={score:select.value,note:note.value};});
  note.addEventListener('input',function(){scoreState[name]={score:select.value,note:note.value};});
  row.appendChild(label);row.appendChild(select);row.appendChild(note);ui.scorePanel.appendChild(row);next[name]={score:select.value,note:note.value};
 });
 scoreState=next;
}
function renderReferences(){
 ui.refs.textContent='';
 if(!refs.length){ui.refs.appendChild(el('p','No references yet. Import images, videos, text or PDFs in Creative Library first.','rl-empty'));return;}
 refs.forEach(function(ref){
  var label=el('label',undefined,'rl-ref'),check=document.createElement('input');check.type='checkbox';check.value=ref.id;check.checked=selectedRefs.indexOf(ref.id)>=0;check.disabled=!check.checked&&selectedRefs.length>=5;
  check.addEventListener('change',function(){if(check.checked){if(selectedRefs.length>=5){check.checked=false;return setStatus('Choose no more than five references.',true);}selectedRefs.push(ref.id);}else selectedRefs=selectedRefs.filter(function(id){return id!==ref.id;});renderReferences();});
  var body=el('span',undefined,'rl-ref-copy');body.appendChild(el('strong',ref.name));body.appendChild(el('small',ref.type.toUpperCase()+' · '+(ref.description||'No description yet')+(ref.tags.length?' · '+ref.tags.join(', '):'')));
  label.appendChild(check);label.appendChild(body);ui.refs.appendChild(label);
 });
}
function renderProfiles(selected){
 ui.profile.textContent='';var blank=el('option','No style profile');blank.value='';ui.profile.appendChild(blank);
 profiles.forEach(function(p){var o=el('option',p.name);o.value=p.id;ui.profile.appendChild(o);});ui.profile.value=selected||'';
}
function renderSaved(){
 var keep=ui.saved.value;ui.saved.textContent='';var blank=el('option','New experiment');blank.value='';ui.saved.appendChild(blank);
 experiments.slice().sort(function(a,b){return(b.updatedAt||0)-(a.updatedAt||0);}).forEach(function(x){var o=el('option',x.title||'Untitled experiment');o.value=x.id;ui.saved.appendChild(o);});
 ui.saved.value=experiments.some(function(x){return x.id===keep;})?keep:'';
 ui.delete.disabled=!ui.saved.value;
}
function refresh(){
 var run=++generation;
 return g.CCCreativeLibrary.openCatalog().then(function(catalog){
  if(!active||run!==generation)return;
  refs=(catalog.references||[]).map(cleanReference).slice(0,500);profiles=(catalog.profiles||[]).slice(0,100);experiments=(catalog.experiments||[]).slice(0,100);
  selectedRefs=selectedRefs.filter(function(id){return refs.some(function(r){return r.id===id;});});
  renderProfiles(ui.profile.value);renderReferences();renderSaved();
 });
}
function currentRecord(){
 var selected=refs.filter(function(r){return selectedRefs.indexOf(r.id)>=0;}).map(cleanReference);
 var profile=profiles.filter(function(p){return p.id===ui.profile.value;})[0]||null;
 var old=experiments.filter(function(x){return x.id===selectedId;})[0]||null;
 return{id:old?old.id:uid(),title:ui.title.value.trim().slice(0,100)||'Untitled experiment',brief:ui.brief.value.slice(0,3000),profileId:profile?profile.id:'',profileName:profile?String(profile.name||'').slice(0,60):'',profilePrompt:profile?String(profile.prompt||'').slice(0,1200):'',referenceIds:selected.map(function(r){return r.id;}),references:selected,criteria:criteriaList(ui.criteria.value),scores:criteriaList(ui.criteria.value).map(function(name){var x=scoreState[name]||{};return{criterion:name,score:Number(x.score)||0,note:String(x.note||'').slice(0,500)};}),generatedPlan:ui.output.textContent.slice(0,16000),resultNotes:ui.resultNotes.value.slice(0,4000),comparisonNotes:ui.comparison.value.slice(0,4000),createdAt:old?old.createdAt:Date.now(),updatedAt:Date.now()};
}
function saveCurrent(){
 if(!ui.title.value.trim()&&!ui.brief.value.trim())return setStatus('Give the experiment a name or brief before saving.',true);
 var record=currentRecord();setStatus('Saving experiment locally…');
 g.CCCreativeLibrary.saveExperiment(record).then(function(saved){selectedId=saved.id;return refresh();}).then(function(){ui.saved.value=selectedId;setStatus('Experiment saved on this device.');}).catch(function(e){setStatus('Could not save experiment: '+(e.message||e),true);});
}
function loadExperiment(id){
 var record=experiments.filter(function(x){return x.id===id;})[0];if(!record){selectedId='';scoreState={};renderScorecard();ui.delete.disabled=true;ui.output.textContent='Your generated plan will appear here.';ui.resultNotes.value='';ui.comparison.value='';return;}
 selectedId=record.id;ui.title.value=record.title||'';ui.brief.value=record.brief||'';ui.criteria.value=(record.criteria||[]).join('\n');scoreState={};(record.scores||[]).forEach(function(x){if(x&&x.criterion)scoreState[x.criterion]={score:String(x.score||''),note:String(x.note||'')};});renderScorecard();ui.output.textContent=record.generatedPlan||'No plan has been generated yet.';ui.resultNotes.value=record.resultNotes||'';ui.comparison.value=record.comparisonNotes||'';
 selectedRefs=(record.referenceIds||[]).filter(function(refId){return refs.some(function(r){return r.id===refId;});});renderProfiles(record.profileId||'');renderReferences();ui.delete.disabled=false;setStatus('Loaded saved experiment.');
}
function deleteExperiment(){
 var id=ui.saved.value;if(!id)return;var record=experiments.filter(function(x){return x.id===id;})[0];if(!record||!g.confirm('Delete saved experiment "'+record.title+'"?'))return;
 g.CCCreativeLibrary.deleteExperiment(id).then(function(){experiments=experiments.filter(function(x){return x.id!==id;});selectedId='';ui.saved.value='';renderSaved();setStatus('Experiment deleted from this device.');}).catch(function(e){setStatus('Could not delete experiment: '+e.message,true);});
}
function generate(){
 if(!app||!app.runCreativeExperiment)return setStatus('AI experiment generation is unavailable. Check the workspace provider setup.',true);
 var brief=ui.brief.value.trim();if(!brief)return setStatus('Enter a creative brief first.',true);
 var refsSelected=refs.filter(function(r){return selectedRefs.indexOf(r.id)>=0;}).map(cleanReference);
 if(!refsSelected.length)return setStatus('Choose at least one reference from your Creative Library.',true);
 var profile=profiles.filter(function(p){return p.id===ui.profile.value;})[0]||null,criteria=criteriaList(ui.criteria.value);
 var target=app.getCreativeAnalysisTarget?app.getCreativeAnalysisTarget():{},destination=String(target.provider||'selected provider')+(target.model?' · '+target.model:'');
 var disclosure='This request sends only your brief, '+(profile?'the selected style profile name, description and guidance, ':'')+'reference names, file types, descriptions, tags and saved text analysis, and comparison criteria to '+destination+'. No original image, video, PDF or other file contents are uploaded.';
 if(!g.confirm(disclosure+' Continue?'))return;
 var request={title:ui.title.value.trim().slice(0,100),brief:brief,profile:profile?{name:profile.name,prompt:profile.prompt,description:profile.description}:null,references:refsSelected,criteria:criteria};
 ui.generate.disabled=true;ui.save.disabled=true;setStatus('Preparing a structured experiment…');var run=++generation;
 app.runCreativeExperiment(request).then(function(answer){
  if(!active||run!==generation)return;
  var answerText=String(answer||'').trim();if(!answerText)throw new Error('The provider returned an empty response; no experiment was saved.');
  ui.output.textContent=answerText.slice(0,16000);
  ui.continue.disabled=false;
  var record=currentRecord();record.generatedPlan=ui.output.textContent;
  return g.CCCreativeLibrary.saveExperiment(record).then(function(saved){selectedId=saved.id;return refresh();}).then(function(){ui.saved.value=selectedId;ui.generate.disabled=false;ui.save.disabled=false;setStatus('Experiment plan generated and saved locally. Add your result and comparison notes, then save again.');});
 }).catch(function(e){if(active&&run===generation)setStatus('Experiment generation failed: '+(e.message||e),true);}).then(function(){if(active&&run===generation){ui.generate.disabled=false;ui.save.disabled=false;}});
}
function continueInCreationLab(){
 if(!ui||!ui.output.textContent||ui.output.textContent.indexOf('Your generated plan')===0)return setStatus('Generate an experiment plan before sending it to Creation Lab.',true);
 if(!g.CCWorkspaces||typeof g.CCWorkspaces.openCreationDraft!=='function')return setStatus('Creation Lab is unavailable. Reload the workspace and try again.',true);
 var title=(ui.title.value.trim()||'Creative experiment')+' — working draft';
 var brief='Continue this Recreation Lab experiment. Refine the generated plan into a production-ready creative brief or working document. Preserve decisions and mark unknowns rather than inventing facts.\\n\\nOriginal brief:\\n'+ui.brief.value.slice(0,3000)+'\\n\\nComparison criteria:\\n'+criteriaList(ui.criteria.value).join('; ')+'\\n\\nSelected reference metadata:\\n'+refs.filter(function(r){return selectedRefs.indexOf(r.id)>=0;}).map(function(r){return r.name+' ('+r.type+'): '+String(r.description||'').slice(0,500)+'; tags: '+(r.tags||[]).join(', ');}).join('\\n');
 var content='## Recreation Lab experiment plan\\n\\n'+ui.output.textContent.slice(0,16000)+'\\n\\n## Observations\\n\\n'+ui.resultNotes.value.slice(0,4000)+'\\n\\n## Comparison and decisions\\n\\n'+ui.comparison.value.slice(0,4000);
 g.CCWorkspaces.openCreationDraft({title:title,type:'creative brief',brief:brief,content:content}).then(function(){setStatus('Experiment passed to Creation Lab as an editable draft. Save or refine it there.');}).catch(function(e){setStatus('Could not open Creation Lab: '+(e.message||e),true);});
}
function open(appInstance){
 app=appInstance||app;root=document.getElementById('recreationLabRoot');if(!root)return Promise.reject(new Error('Recreation Lab panel is missing.'));
 active=true;if(!ui)build();ui.generate.disabled=false;ui.save.disabled=false;setStatus('Loading local references and experiments…');
 return refresh().then(function(){if(active)setStatus(refs.length+' references and '+experiments.length+' saved experiments ready.');});
}
function suspend(){active=false;generation++;}
g.CCRecreationLab=Object.freeze({open:open,suspend:suspend,test:Object.freeze({criteriaList:criteriaList,cleanReference:cleanReference,maxReferences:5,maxCriteria:8})});
})(window);
