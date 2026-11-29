import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync('new-tab-launcher/claude-app-project-tools.js','utf8');
let applied=[], proposed=[], searchArgs=null;
const folders={
 status:async id=>({connected:true,permission:'granted',name:'Test folder',projectId:id}),
 list:async id=>[{path:'src/app.js',name:'app.js',kind:'file'},{path:'README.md',name:'README.md',kind:'file'}],
 read:async (id,path)=>({path,content:'test content for '+path,size:15,lastModified:1}),
 search:async (id,q,o)=>{searchArgs={id,q,o};return [{path:'src/app.js',line:2,excerpt:'match'}];},
 proposeWrite:async (id,path,content)=>{const p={projectId:id,path,kind:'edit',before:'old',after:content};proposed.push(p);return p;},
 applyProposal:async p=>{applied.push(p);return {path:p.path,success:true};}
};
const sandbox={window:{CCProjectFolders:folders},Date,Promise,JSON,Error};
vm.runInNewContext(source,sandbox);
const tools=sandbox.window.CCProjectTools,app={getProjectInfo:()=>({id:'project-test'})};
assert.deepEqual(Array.from(tools.definitions,x=>x.name),['project_folder_status','project_list_files','project_read_file','project_grep','project_propose_file']);
assert.deepEqual(JSON.parse(await tools.execute(app,'project_folder_status',{})),{connected:true,permission:'granted',name:'Test folder',projectId:'project-test'});
assert.equal(JSON.parse(await tools.execute(app,'project_list_files',{})).length,2);
assert.equal(JSON.parse(await tools.execute(app,'project_read_file',{path:'src/app.js'})).content,'test content for src/app.js');
assert.equal(JSON.parse(await tools.execute(app,'project_grep',{query:'match',maxResults:2}))[0].line,2);
assert.equal(searchArgs.id,'project-test');assert.equal(searchArgs.q,'match');assert.equal(searchArgs.o.maxResults,2);
const proposalResult=JSON.parse(await tools.execute(app,'project_propose_file',{path:'src/app.js',content:'new version'}));
assert.equal(proposalResult.status,'proposal_ready');assert.equal(proposalResult.approvalRequired,true);
assert.equal(tools.getProposal(proposalResult.proposalId).after,'new version');
await tools.applyProposal(proposalResult.proposalId);assert.equal(applied.length,1);assert.equal(applied[0].after,'new version');assert.equal(tools.getProposal(proposalResult.proposalId),null);
const second=JSON.parse(await tools.execute(app,'project_propose_file',{path:'notes.md',content:'note'}));assert.equal(tools.rejectProposal(second.proposalId),true);assert.equal(tools.getProposal(second.proposalId),null);
await assert.rejects(tools.applyProposal(second.proposalId),/no longer available/i);
await assert.rejects(tools.execute({},'project_folder_status',{}),/Open a project/i);
const isolated={window:{},Date,Promise,JSON,Error};vm.runInNewContext(source,isolated);
await assert.rejects(isolated.window.CCProjectTools.execute(app,'project_folder_status',{}),/not loaded/i);
assert.throws(()=>tools.execute(app,'not_a_tool',{}),/Unknown project tool/i);
console.log('Project folder tool adapter runtime tests passed (status/list/read/search/propose/apply/reject/error cases).');
