import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const adapterSource=fs.readFileSync('new-tab-launcher/claude-app-project-tools.js','utf8');
const calls=[];
const proposals={path:'notes.md',kind:'edit',before:'old',after:'new'};
const folderApi={
 status:async id=>(calls.push(['status',id]),{connected:true,access:'granted'}),
 list:async id=>(calls.push(['list',id]),[{path:'notes.md'}]),
 read:async (id,path)=>(calls.push(['read',id,path]),'note content'),
 search:async (id,q,opts)=>(calls.push(['search',id,q,opts]),[{path:'notes.md',line:1}]),
 proposeWrite:async (id,path,content)=>(calls.push(['propose',id,path,content]),proposals),
 applyProposal:async p=>(calls.push(['apply',p]),{applied:true,path:p.path})
};
const sandbox={window:{CCProjectFolders:folderApi},Date,Promise,Error,JSON,String,Math};
vm.runInNewContext(adapterSource,sandbox);
const tools=sandbox.window.CCProjectTools;
assert.ok(tools,'adapter should install API');
assert.deepEqual(Array.from(tools.definitions,x=>x.name),[
 'project_folder_status','project_list_files','project_read_file','project_grep','project_propose_file'
]);
const app={getProjectInfo:()=>({id:'project-abc'})};
assert.deepEqual(JSON.parse(await tools.execute(app,'project_folder_status',{})),{connected:true,access:'granted'});
assert.deepEqual(JSON.parse(await tools.execute(app,'project_list_files',{})),[{path:'notes.md'}]);
assert.equal(await tools.execute(app,'project_read_file',{path:'notes.md'}),'note content');
assert.deepEqual(JSON.parse(await tools.execute(app,'project_grep',{query:'needle',maxResults:100})),[{path:'notes.md',line:1}]);
assert.equal(calls.find(x=>x[0]==='search')[3].maxResults,40,'search cap must clamp to 40');
const raw=await tools.execute(app,'project_propose_file',{path:'notes.md',content:'new'});
const proposal=JSON.parse(raw);
assert.equal(proposal.status,'proposal_ready');
assert.equal(proposal.approvalRequired,true);
assert.ok(proposal.proposalId);
assert.ok(tools.getProposal(proposal.proposalId),'proposal remains available until approval or rejection');
assert.equal(await tools.rejectProposal(proposal.proposalId),true);
assert.equal(tools.getProposal(proposal.proposalId),null);
const raw2=await tools.execute(app,'project_propose_file',{path:'notes.md',content:'new'});
const proposal2=JSON.parse(raw2);
assert.equal((await tools.applyProposal(proposal2.proposalId)).applied,true);
assert.equal(tools.getProposal(proposal2.proposalId),null,'successful apply consumes proposal');
await assert.rejects(tools.applyProposal('missing-id'),/no longer available/);
assert.throws(()=>tools.execute(app,'unknown_tool',{}),/Unknown project tool/);
assert.throws(()=>tools.execute({getProjectInfo:()=>null},'project_folder_status',{}),/Open a project/);
const noFolderSandbox={window:{},Date,Promise,Error,JSON,String,Math};
vm.runInNewContext(adapterSource,noFolderSandbox);
await assert.rejects(noFolderSandbox.window.CCProjectTools.execute(app,'project_folder_status',{}),/Project folder tools are not loaded/);
console.log('Project-folder tool adapter runtime tests passed.');
