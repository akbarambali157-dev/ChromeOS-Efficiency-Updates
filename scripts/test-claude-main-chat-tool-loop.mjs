import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync('new-tab-launcher/claude-app.js','utf8');
const start=source.indexOf('function requestAssistantWithTools(messages,toolCount)');
const end=source.indexOf('function requestAssistantWithResearch(messages,searchCount)',start);
assert.ok(start>=0&&end>start,'Could extract bounded main-chat tool loop');
const loopSource=source.slice(start,end);

function createHarness(outputs,toolResult='ok',toolError=null,autoApplyResult=false){
 const calls=[],rendered=[],messages=[{role:'user',content:'Original request: inspect my files'}],applyCount=0;
 const sandbox={
  requestAssistantWithResearch:async()=>outputs.shift(),
  renderChatFolderProposal:id=>rendered.push(id),
  autoApplyProposalIfEnabled:async()=>autoApplyResult,
  cstat:()=>{},
  CCActivity:{phase:()=>{} },
 };
 sandbox.window={CCProjectTools:{definitions:[{name:'project_read_file'},{name:'project_propose_file'}],execute:async(app,name,args)=>{calls.push({name,args});if(toolError)throw toolError;return toolResult;},applyProposal:async()=>{applyCount++;return {applied:true};}},
 CCActivity:{phase:()=>{}},CCApp:{}};
 vm.runInNewContext(loopSource,sandbox);
 return {run:()=>sandbox.requestAssistantWithTools(messages,0),calls,rendered,messages,get applyCount(){return applyCount;}};
}
const marker='[[PROJECT_TOOL_CALL]]';
const call=(name,args={})=>marker+JSON.stringify({name,arguments:args});
{
 const h=createHarness([call('project_read_file',{path:'notes.md'}),'Summary after reading.'],'note body');
 assert.equal(await h.run(),'Summary after reading.');
 assert.equal(h.calls.length,1);
 assert.equal(h.calls[0].name,'project_read_file');
}
{
 const proposal={proposalId:'prop-1',status:'proposal_ready'};
 const h=createHarness([call('project_propose_file',{path:'notes.md',content:'updated'}),'Awaiting user approval.'],JSON.stringify(proposal));
 assert.equal(await h.run(),'Awaiting user approval.');
 assert.deepEqual(h.rendered,['prop-1']);
 assert.equal(h.calls.length,1);
}
{
 const proposal={proposalId:'prop-auto',status:'proposal_ready'};
 const h=createHarness([call('project_propose_file',{path:'notes.md',content:'updated'}),'Applied successfully.'],JSON.stringify(proposal),null,{applied:true,path:'notes.md'});
 assert.equal(await h.run(),'Applied successfully.');
 assert.equal(h.rendered.length,0,'auto-applied proposals should not show a redundant review card');
 assert.ok(h.messages.some(m=>String(m.content||'').includes('status":"applied')));
}
{
 const h=createHarness([call('delete_everything',{})]);
 assert.match(await h.run(),/Unknown project tool requested/);
 assert.equal(h.calls.length,0);
}
{
 const h=createHarness([marker+'{broken']);
 assert.match(await h.run(),/invalid project tool call/);
 assert.equal(h.calls.length,0);
}
{
 const outputs=Array.from({length:9},()=>call('project_read_file',{path:'a'}));
 const h=createHarness(outputs,'result');
 assert.match(await h.run(),/limit reached \(8 calls\)/);
 assert.equal(h.calls.length,8);
}
{
 const h=createHarness([call('project_read_file',{path:'notes.md'})],'',new Error('adapter offline'));
 assert.match(await h.run(),/failed: adapter offline/);
 assert.equal(h.calls.length,1);
}
console.log('Main-chat project-tool loop behavior tests passed.');
