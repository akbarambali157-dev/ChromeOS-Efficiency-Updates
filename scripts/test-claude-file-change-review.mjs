import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const main=fs.readFileSync('new-tab-launcher/claude-app.js','utf8');
const html=fs.readFileSync('new-tab-launcher/claude-app.html','utf8');
const css=fs.readFileSync('new-tab-launcher/claude-app.css','utf8');

assert.match(main,/function acceptFileEdits\(indices\)/,'review apply must accept a selection');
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
assert.match(main,/Apply this file/,'each proposal must have an apply action');
assert.match(main,/Reject this file/,'each proposal must have a reject action');
assert.match(main,/file-state/,'file states must render in explorer');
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
assert.match(html,/Apply remaining/,'dialog must label bulk application as remaining proposals');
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


console.log('Batch 4 file-change review/import safety contracts passed.');
