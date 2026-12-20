import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync('new-tab-launcher/claude-app.js','utf8');
const start=source.indexOf('function requestAssistantWithTools(messages,toolCount)');
const end=source.indexOf('function requestAssistantWithResearch(messages,searchCount)',start);
assert.ok(start>=0&&end>start,'Could extract bounded main-chat tool loop');
const loopSource=source.slice(start,end);
function createHarness(outputs,toolResult='ok',toolError=null){
 const calls=[],rendered=[],messages=[{role:'user',content:'Original request: inspect my files'}];
 const sandbox={requestAssistantWithResearch:async()=>outputs.shift(),renderChatFolderProposal:id=>rendered.push(id),cstat:()=>{},CCActivity:{phase:()=>{}}};
 sandbox.window={CCProjectTools:{
  definitions:[{name:'workspace_grep'},{name:'workspace_read_file'},{name:'workspace_propose_changes'}],
  execute:async(app,name,args)=>{calls.push({name,args});if(toolError)throw toolError;return toolResult;},
  applyProposal:async()=>({applied:true})
 },CCActivity:{phase:()=>{}},CCApp:{}};
 vm.runInNewContext(loopSource,sandbox);
 return{run:()=>sandbox.requestAssistantWithTools(messages,0),calls,rendered};
}
const marker='[[PROJECT_TOOL_CALL]]',call=(name,args={})=>marker+JSON.stringify({name,arguments:args});
{
 const h=createHarness([call('workspace_grep',{query:'entry point'}),'Summary after searching.'],'{"matches":[]}');
 assert.equal(await h.run(),'Summary after searching.');assert.equal(h.calls.length,1);assert.equal(h.calls[0].name,'workspace_grep');
}
{
 const h=createHarness([call('workspace_propose_changes',{changes:[{path:'a.js',content:'a'}]}),'Awaiting approval.'],'{"proposalId":"prop-1","status":"proposal_ready"}');
 assert.equal(await h.run(),'Awaiting approval.');assert.deepEqual(h.rendered,['prop-1']);
}
{
 const h=createHarness([call('delete_everything',{})]);assert.match(await h.run(),/Unknown project tool requested/);assert.equal(h.calls.length,0);
}
{
 const h=createHarness([marker+'{broken']);assert.match(await h.run(),/invalid project tool call/);assert.equal(h.calls.length,0);
}
{
 const outputs=Array.from({length:9},()=>call('workspace_grep',{query:'a'}));
 const h=createHarness(outputs,'result');assert.match(await h.run(),/limit reached \(8 calls\)/);assert.equal(h.calls.length,8);
}
{
 const h=createHarness([call('workspace_read_file',{path:'a.js'})],'',new Error('adapter offline'));
 assert.match(await h.run(),/failed: adapter offline/);assert.equal(h.calls.length,1);
}
console.log('Main-chat 8-call project tool loop behavior tests passed.');
