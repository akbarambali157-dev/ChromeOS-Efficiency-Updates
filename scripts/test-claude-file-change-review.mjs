import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const main=fs.readFileSync('new-tab-launcher/claude-app.js','utf8');
const html=fs.readFileSync('new-tab-launcher/claude-app.html','utf8');
const css=fs.readFileSync('new-tab-launcher/claude-app.css','utf8');

assert.match(main,/function acceptFileEdits\(indices,rememberAlways\)/,'review apply must accept a selection and explicit remembered-approval choice');
assert.match(main,/selected\.filter\(function\(i\)\{return Number\.isInteger\(i\)/,'selected proposals must be index-validated');
assert.match(main,/f\.content!==e\.before/,'file baselines must be checked before applying');
assert.match(main,/persistFiles\(function\(ok\)/,'changes must wait for persistence confirmation');
assert.match(main,/Undo could not be saved\. The applied changes were restored in memory\./,'undo must roll back after persistence failure');
assert.match(main,/targetProjectId=activeProjectId/,'file persistence must be bound to its originating project');
assert.match(main,/Import canceled because the active project changed while files were being read\./,'async imports must not cross project boundaries');
assert.match(main,/Saving accepted edits failed\. Changes were rolled back in memory; proposals remain available for retry\./,'save failure must roll back and keep proposals');
assert.match(main,/pendingFileEdits=pendingFileEdits\.filter\(function\(_,i\)\{return selected\.indexOf\(i\)<0;\}\)/,'success must remove only accepted proposals');
assert.match(main,/function rejectFileEdit\(index\)/,'individual rejection helper must exist');
assert.match(main,/e\.originTask=String\(text\|\|''\)\.slice\(0,4000\)/,'proposal must retain originating task context');
assert.match(main,/From task:/,'review must show originating task');
assert.match(main,/function rejectAllFileEdits\(\)/,'bulk rejection helper must exist');
assert.match(main,/Allow once/,'each proposal must have a one-time apply action');
assert.match(main,/Always allow this file/,'each proposal must have a scoped remembered-approval action');
assert.match(main,/Reject/,'each proposal must have a reject action');
assert.match(main,/file-state/,'file states must render in explorer');
assert.match(main,/enableFileApprovalKeyboardNavigation/,'approval options must be keyboard navigable');
assert.match(main,/ArrowDown.*ArrowRight.*ArrowUp.*ArrowLeft/,'arrow keys must move between approval choices');
assert.match(main,/saveWorkspaceAlwaysAllowPaths/,'remembered approval must be persisted with a scoped project API');
assert.match(main,/function cleanPath\(raw\)/,'imports must normalize and validate paths');
assert.match(main,/function safeWorkspacePath\(raw\)/,'new files and imported files need safe relative paths');
assert.match(main,/if\(!e\|\|typeof e\.fileId!==\'string\'\)return false/,'restore must ignore malformed proposals safely');
assert.match(main,/function renderRecentFiles\(\)/,'workspace must provide recent-file navigation');
assert.match(main,/function rememberRecentFile\(file\)/,'opening files must update recent history');
assert.match(main,/var recentData=projectData\[activeProjectId\]\|\|\{\}/,'new file creation must update recent-file metadata');
assert.match(main,/if\(activeProjectId!==targetProjectId\)return/,'async completion must not update another project UI');
assert.match(main,/e\.key\.toLowerCase\(\)==='p'/,'quick-open keyboard shortcut must be wired');
assert.match(main,/function uniqueWorkspaceName\(path\)/,'file names must avoid collisions');
assert.match(main,/files=previousFiles;activeFile=previousActive/,'failed imported-file persistence must roll back in-memory state');
assert.match(main,/parts\.length>6/,'imports must be depth-bounded');
assert.match(main,/invalidPathSegment\(part\)/,'imports must reject unsafe path segments');
assert.match(main,/file\.size>1048576/,'imports must be file-size bounded');
assert.match(main,/total\+file\.size>4194304/,'imports must be aggregate-size bounded');
assert.match(main,/reserved\[candidate\.toLowerCase\(\)\]/,'import collisions must be resolved deterministically');
assert.match(main,/total\+=file\.size;var safeName=uniqueName\(path\)/,'import collision names must be assigned before asynchronous reads');
assert.match(main,/name:safeName,content:content,attached:true/,'import results must retain their preassigned safe names');
assert.match(html,/Reject remaining/,'dialog must label bulk rejection as remaining proposals');
assert.match(html,/Allow once · remaining/,'dialog must label one-time bulk approval as remaining proposals');
assert.match(html,/Always allow · exact paths/,'dialog must label exact-path remembered approval');
assert.match(html,/Manage saved permissions/,'dialog must expose saved-permission management');
assert.match(css,/\.file-edit-action/,'review actions must have compact touch styles');
assert.match(css,/\.file-state\.stale/,'stale state must be visibly distinguished');
function extractFunction(name){
  const start=main.indexOf('function '+name+'(');assert.ok(start>=0,'missing function '+name);
  const brace=main.indexOf('{',start);let depth=0;
  for(let i=brace;i<main.length;i++){if(main[i]==='{')depth++;else if(main[i]==='}'&&--depth===0)return main.slice(start,i+1);}
  throw new Error('unclosed function '+name);
}
const helperContext={files:[{name:'src/main.js'},{name:'src/main (2).js'}]};
const helpers=vm.runInNewContext('var files='+JSON.stringify(helperContext.files)+';'+extractFunction('invalidPathSegment')+extractFunction('safeWorkspacePath')+extractFunction('uniqueWorkspaceName')+';({safeWorkspacePath,uniqueWorkspaceName,files,invalidPathSegment})');
assert.equal(helpers.safeWorkspacePath('src/main.js'),'src/main.js');
assert.equal(helpers.safeWorkspacePath('folder/nested/file.txt'),'folder/nested/file.txt');
assert.equal(helpers.safeWorkspacePath('/root/file.js'),null);
assert.equal(helpers.safeWorkspacePath('C:/root/file.js'),null);
assert.equal(helpers.safeWorkspacePath('src/../escape.js'),null);
assert.equal(helpers.safeWorkspacePath('src//empty.js'),null);
assert.equal(helpers.safeWorkspacePath(Array(7).fill('d').join('/')+'/x.js'),null);
assert.equal(helpers.safeWorkspacePath('x'.repeat(61)+'.js'),null);
assert.equal(helpers.uniqueWorkspaceName('src/main.js'),'src/main (3).js');
helpers.files.push({name:'src/main (3).js'});
assert.equal(helpers.uniqueWorkspaceName('src/main.js'),'src/main (4).js');
const importHelpers=vm.runInNewContext('var reserved={};'+extractFunction('cleanPath')+extractFunction('uniqueName')+';({cleanPath,uniqueName,reserved})',{invalidPathSegment:helpers.invalidPathSegment});
assert.equal(importHelpers.cleanPath('folder/sub/file.md'),'folder/sub/file.md');
assert.equal(importHelpers.cleanPath('../../escape.js'),null);
assert.equal(importHelpers.cleanPath('C:/escape.js'),null);
assert.equal(importHelpers.cleanPath('folder//file.md'),null);
assert.equal(importHelpers.uniqueName('folder/file.md'),'folder/file.md');
assert.equal(importHelpers.uniqueName('folder/file.md'),'folder/file (2).md');
function makeReviewContext({persistOk=true,projectId='project-a'}={}){
  const nodes={editor:{value:''},undoCodeApply:{disabled:true,title:''},insertCode:{disabled:false,textContent:''},dlgFileEdits:{closed:false,close(){this.closed=true;}}};
  const ctx={activeProjectId:projectId,files:[{id:'f1',name:'one.txt',content:'before-one'},{id:'f2',name:'two.txt',content:'before-two'}],activeFile:null,lastCodeApply:null,pendingFileEdits:[{fileId:'f1',file:'one.txt',before:'before-one',after:'after-one'},{fileId:'f2',file:'two.txt',before:'before-two',after:'after-two'}],nodes,notes:[],messages:[],renders:0,reviewRenders:0,ok:persistOk};
  ctx.$=id=>nodes[id];ctx.say=(where,msg,error)=>ctx.notes.push({where,msg,error});ctx.renderFiles=()=>ctx.renders++;ctx.renderFileEditReview=()=>ctx.reviewRenders++;ctx.pushMessage=(role,msg)=>ctx.messages.push({role,msg});ctx.persistFiles=cb=>cb(ctx.ok);
  const fn=extractFunction('acceptFileEdits');
  const vmContext=vm.createContext(ctx);ctx.accept=vm.runInContext(fn+';acceptFileEdits',vmContext);ctx.runFunction=function(name){return vm.runInContext(extractFunction(name)+';'+name,vmContext);};ctx.readState=function(){return vm.runInContext('({files,pendingFileEdits,lastCodeApply,activeProjectId})',vmContext);};
  return ctx;
}
const review=makeReviewContext();
review.accept([0]);
assert.equal(review.files[0].content,'after-one');
assert.equal(review.files[1].content,'before-two');
assert.equal(review.readState().pendingFileEdits.length,1);
assert.equal(review.readState().pendingFileEdits[0].fileId,'f2');
assert.equal(review.readState().lastCodeApply.changes.length,1);
assert.equal(review.nodes.undoCodeApply.disabled,false);
assert.equal(review.nodes.insertCode.textContent,'Review changes (1)');
assert.equal(review.reviewRenders,1);
const stale=makeReviewContext();stale.files[0].content='modified';
stale.accept([0]);
assert.equal(stale.files[0].content,'modified');
assert.equal(stale.readState().pendingFileEdits.length,2);
assert.equal(stale.readState().lastCodeApply,null);
assert.ok(stale.notes.some(n=>String(n.msg||'').includes('Stale proposal blocked')));
const failed=makeReviewContext({persistOk:false});
failed.accept([0]);
assert.equal(failed.files[0].content,'before-one');
assert.equal(failed.readState().pendingFileEdits.length,2);
assert.equal(failed.lastCodeApply,null);
assert.equal(failed.reviewRenders,1,'failed persistence must re-render the review for retry');
const rejected=makeReviewContext();rejected.reject=rejected.runFunction('rejectFileEdit');rejected.reject(0);
assert.equal(rejected.readState().pendingFileEdits.length,1);
assert.equal(rejected.readState().pendingFileEdits[0].fileId,'f2');
assert.equal(rejected.nodes.insertCode.textContent,'Review changes (1)');
assert.equal(rejected.files[0].content,'before-one');
const rejectFailure=makeReviewContext({persistOk:false});rejectFailure.reject=rejectFailure.runFunction('rejectFileEdit');rejectFailure.reject(0);
assert.equal(rejectFailure.readState().pendingFileEdits.length,2);
assert.equal(rejectFailure.nodes.insertCode.textContent,'Review changes (2)');
const undo=makeReviewContext();undo.files[0].content='after-one';undo.lastCodeApply={changes:[{fileId:'f1',before:'before-one',after:'after-one'}]};undo.nodes.undoCodeApply.disabled=false;undo.undo=undo.runFunction('undoReviewedCode');undo.undo();
assert.equal(undo.files[0].content,'before-one');assert.equal(undo.readState().lastCodeApply,null);assert.equal(undo.nodes.undoCodeApply.disabled,true);
const undoFailure=makeReviewContext({persistOk:false});undoFailure.files[0].content='after-one';undoFailure.lastCodeApply={changes:[{fileId:'f1',before:'before-one',after:'after-one'}]};undoFailure.nodes.undoCodeApply.disabled=false;undoFailure.undo=undoFailure.runFunction('undoReviewedCode');undoFailure.undo();
assert.equal(undoFailure.files[0].content,'after-one');assert.ok(undoFailure.readState().lastCodeApply);assert.equal(undoFailure.nodes.undoCodeApply.disabled,false);
const bulk=makeReviewContext();bulk.accept();assert.equal(bulk.files[0].content,'after-one');assert.equal(bulk.files[1].content,'after-two');assert.equal(bulk.readState().pendingFileEdits.length,0);assert.equal(bulk.nodes.dlgFileEdits.closed,true);
const bulkReject=makeReviewContext();bulk.rejectAll=bulk.runFunction('rejectAllFileEdits');bulk.rejectAll();assert.equal(bulk.readState().pendingFileEdits.length,0);assert.equal(bulk.nodes.insertCode.disabled,true);assert.equal(bulk.nodes.dlgFileEdits.closed,true);
const bulkRejectFail=makeReviewContext({persistOk:false});bulkRejectFail.rejectAll=bulkRejectFail.runFunction('rejectAllFileEdits');bulkRejectFail.rejectAll();assert.equal(bulkRejectFail.readState().pendingFileEdits.length,2);assert.equal(bulkRejectFail.reviewRenders,1);assert.equal(bulkRejectFail.nodes.dlgFileEdits.closed,false);assert.equal(bulkRejectFail.nodes.insertCode.disabled,false);
const staleUndo=makeReviewContext();staleUndo.files[0].content='changed';staleUndo.lastCodeApply={changes:[{fileId:'f1',before:'before-one',after:'after-one'}]};staleUndo.nodes.undoCodeApply.disabled=false;staleUndo.undo=staleUndo.runFunction('undoReviewedCode');staleUndo.undo();assert.equal(staleUndo.files[0].content,'changed');assert.equal(staleUndo.readState().lastCodeApply,null);assert.equal(staleUndo.nodes.undoCodeApply.disabled,true);





console.log('Batch 4 file-change review/import safety contracts passed.');
