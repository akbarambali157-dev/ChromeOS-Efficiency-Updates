import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const adapterSource=fs.readFileSync('new-tab-launcher/claude-app-project-tools.js','utf8');
const calls=[],files=[{id:'a',name:'instructions.md',content:'Follow the instructions.',active:false,attached:true},{id:'b',name:'src/open.js',content:'first line\r\nneedle is on line two\r\nlast line',active:true,attached:false}];
const proposals={path:'notes.md',kind:'edit',before:'old',after:'new'};
const folderApi={
 status:async id=>(calls.push(['status',id]),{connected:true,permission:'granted'}),
 list:async id=>(calls.push(['list',id]),[{path:'notes.md'}]),
 read:async (id,path)=>(calls.push(['read',id,path]),'note content'),
 search:async (id,q,opts)=>(calls.push(['search',id,q,opts]),[{path:'notes.md',line:1}]),
 proposeWrite:async (id,path,content)=>(calls.push(['propose',id,path,content]),proposals),
 applyProposal:async p=>(calls.push(['apply',p]),{applied:true,path:p.path})
};
const app={getProjectInfo:()=>({id:'project-abc',name:'Demo',fileCount:files.length}),getWorkspaceFiles:()=>files.map(f=>({id:f.id,name:f.name,active:f.active,attached:f.attached,characters:f.content.length})),readWorkspaceFile:path=>files.find(f=>f.name===path)||null,getWorkspaceFolders:()=>['docs'],writeWorkspaceFile:(path,content)=>{const f=files.find(f=>f.name===path);if(!f)return false;f.content=content;return true;},createWorkspaceFolder:path=>Promise.resolve(!!path&&!path.includes('..')),importFile:(path,content)=>{files.push({id:'c',name:path,content,active:false,attached:true});return true;}};
const sandbox={window:{CCProjectFolders:folderApi},Date,Promise,Error,JSON,String,Math,TextEncoder};
vm.runInNewContext(adapterSource,sandbox);
const tools=sandbox.window.CCProjectTools;
assert.ok(tools,'adapter should install API');
assert.ok(tools.definitions.some(d=>d.name==='workspace_read_file'),'internal workspace read tool exists');assert.ok(tools.definitions.some(d=>d.name==='workspace_search_files'),'internal workspace grep tool exists');assert.ok(tools.definitions.some(d=>d.name==='workspace_read_files'),'internal multi-file read tool exists');assert.ok(tools.definitions.some(d=>d.name==='project_read_files'),'external multi-file read tool exists');assert.ok(tools.definitions.some(d=>d.name==='workspace_create_folder'),'internal folder creation tool exists');
assert.ok(tools.definitions.some(d=>d.name==='project_read_file'),'external folder read tool remains');
assert.equal(JSON.parse(await tools.execute(app,'workspace_status',{})).externalFolderRequired,false);assert.deepEqual(JSON.parse(await tools.execute(app,'workspace_create_folder',{path:'new/nested'})),{created:true,path:'new/nested'});assert.throws(()=>tools.execute(app,'workspace_create_folder',{path:'../bad'}),/Invalid relative folder path/);
assert.deepEqual(JSON.parse(await tools.execute(app,'workspace_list_files',{})).map(f=>f.name),['instructions.md','src/open.js']);
assert.equal(JSON.parse(await tools.execute(app,'workspace_read_file',{path:'src/open.js'})).content,'first line\r\nneedle is on line two\r\nlast line');
assert.equal(JSON.parse(await tools.execute(app,'workspace_read_file',{path:'instructions.md'})).content,'Follow the instructions.');
const internalHits=JSON.parse(await tools.execute(app,'workspace_search_files',{query:'content',maxResults:30}));assert.ok(internalHits.matches.some(x=>x.path==='src/open.js'&&x.line===2),'grep must preserve correct line numbers for CRLF files');assert.equal(internalHits.filesScanned,2);
const internalMany=JSON.parse(await tools.execute(app,'workspace_read_files',{paths:['instructions.md','src/open.js']}));assert.equal(internalMany.files.length,2);assert.equal(internalMany.files[1].content,'first line\r\nneedle is on line two\r\nlast line');
assert.throws(()=>tools.execute(app,'workspace_read_file',{path:'../outside.js'}),/not found|invalid/i);
const proposal=JSON.parse(await tools.execute(app,'workspace_propose_file',{path:'src/new.js',content:'new file content'}));
assert.equal(proposal.status,'proposal_ready');assert.equal(proposal.approvalRequired,true);
assert.equal(files.some(f=>f.name==='src/new.js'),false,'proposed file must not be written before approval');
assert.ok(tools.getProposal(proposal.proposalId));
assert.equal(await tools.rejectProposal(proposal.proposalId),true);assert.equal(tools.getProposal(proposal.proposalId),null);
const proposal2=JSON.parse(await tools.execute(app,'workspace_propose_file',{path:'src/new.js',content:'new file content'}));
assert.equal((await tools.applyProposal(proposal2.proposalId)).applied,true);
assert.equal(files.find(f=>f.name==='src/new.js').content,'new file content');const edit=JSON.parse(await tools.execute(app,'workspace_propose_file',{path:'instructions.md',content:'Updated instructions'}));assert.equal(edit.kind,'edit');assert.equal(edit.beforePreview,'Follow the instructions.');assert.equal((await tools.applyProposal(edit.proposalId)).applied,true);assert.equal(files.find(f=>f.name==='instructions.md').content,'Updated instructions');
assert.equal(tools.getProposal(proposal2.proposalId),null);
assert.throws(()=>tools.execute(app,'workspace_propose_file',{path:'../escape.js',content:'x'}),/Invalid relative file path/);
const overwrite=JSON.parse(await tools.execute(app,'workspace_propose_file',{path:'src/open.js',content:'overwrite'}));assert.equal(overwrite.kind,'edit','existing files must be proposed as edits, not rejected');
assert.throws(()=>tools.execute(app,'workspace_propose_file',{path:'x.js',content:'x'.repeat(1048577)}),/1 MiB/);
assert.deepEqual(JSON.parse(await tools.execute(app,'project_folder_status',{})),{connected:true,permission:'granted'});
assert.deepEqual(JSON.parse(await tools.execute(app,'project_list_files',{})),[{path:'notes.md'}]);
assert.equal(await tools.execute(app,'project_read_file',{path:'notes.md'}),'note content');
const externalMany=JSON.parse(await tools.execute(app,'project_read_files',{paths:['notes.md','other.md']}));assert.equal(externalMany.files.length,2);assert.equal(externalMany.files[0].content,'note content');
assert.deepEqual(JSON.parse(await tools.execute(app,'project_grep',{query:'needle',maxResults:100})),[{path:'notes.md',line:1}]);
assert.equal(calls.find(x=>x[0]==='search')[3].maxResults,40,'search cap must clamp to 40');
const ext=JSON.parse(await tools.execute(app,'project_propose_file',{path:'notes.md',content:'new'}));assert.equal(ext.approvalRequired,true);
assert.ok(tools.getProposal(ext.proposalId));await tools.rejectProposal(ext.proposalId);
assert.throws(()=>tools.execute(app,'unknown_tool',{}),/Unknown project tool/);
assert.throws(()=>tools.execute({getProjectInfo:()=>null},'project_folder_status',{}),/Open a project/);
const noFolderSandbox={window:{},Date,Promise,Error,JSON,String,Math};vm.runInNewContext(adapterSource,noFolderSandbox);
assert.throws(()=>noFolderSandbox.window.CCProjectTools.execute(app,'project_folder_status',{}),/Project folder tools are not loaded/);
console.log('Internal workspace and external project tool adapter runtime tests passed.');
