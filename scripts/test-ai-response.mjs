import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../new-tab-launcher/claude-app-response.js',import.meta.url),'utf8');
const box={window:{}};vm.runInNewContext(source,box);const api=box.window.CCResponse;
assert.equal(api.extract({status:200,text:JSON.stringify({choices:[{finish_reason:'stop',message:{content:'Readable answer'}}]})},'test','model'),'Readable answer');
assert.equal(api.extract({status:200,text:JSON.stringify({output_text:'Responses answer',status:'completed'})},'test','model'),'Responses answer');
assert.equal(api.extract({status:200,text:JSON.stringify({content:[{type:'text',text:'Anthropic answer'}],stop_reason:'end_turn'})},'test','model'),'Anthropic answer');
assert.equal(api.extract({status:200,text:JSON.stringify({candidates:[{finishReason:'STOP',content:{parts:[{text:'Gemini answer'}]}}]})},'test','model'),'Gemini answer');
assert.throws(()=>api.extract({status:200,text:JSON.stringify({candidates:[{finishReason:'MAX_TOKENS',content:{parts:[]}}]})},'test','model'),e=>e.finishReason==='length');
assert.throws(()=>api.extract({status:200,text:JSON.stringify({choices:[{finish_reason:'length',message:{content:''}}]})},'reviewer','model'),e=>e.finishReason==='length'&&/no readable text/.test(e.message)&&!!e.diagnostic);
assert.throws(()=>api.extract({status:200,text:JSON.stringify({choices:[{finish_reason:'length',message:{content:'partial'}}]})},'reviewer','model'),e=>e.partialText==='partial'&&e.finishReason==='length');
assert.throws(()=>api.extract({status:200,text:'not json'},'test','model'),e=>/invalid response JSON/.test(e.message));
assert.throws(()=>api.extract({status:429,text:'rate limited'},'test','model'),e=>e.status===429&&e.retryable);
assert.deepEqual(JSON.parse(JSON.stringify(api.parseObject('prefix\\n```json\\n{"title":"brace } safe","scenes":[]}\\n```','test'))),{title:'brace } safe',scenes:[]});
assert.throws(()=>api.parseObject('{"title":"unfinished"','Video Studio'),e=>/complete JSON/.test(e.message));
let calls=0,budgets=[];
const retryBox={window:{CCProviders:{request:(provider,model,messages,tokens)=>{calls++;budgets.push(tokens);return Promise.resolve({status:200,text:JSON.stringify(calls===1?{choices:[{finish_reason:'length',message:{content:''}}]}:{choices:[{finish_reason:'stop',message:{content:'Recovered complete answer'}}]})});}}}};
vm.runInNewContext(source,retryBox);
const recovered=await retryBox.window.CCResponse.request('brewkeg','test-model',[{role:'system',content:'system'},{role:'user',content:'task'}],4096,{},'test');
assert.equal(recovered,'Recovered complete answer');
assert.equal(calls,2);
assert.ok(budgets[1]>4096,'automatic retry should increase the output budget');

// Automatic continuation: preserve partial output, send compact context, and append once.
let continuationCalls=0,continuationMessages=[],progressEvents=[];
const continuationBox={window:{CCProviders:{request:(provider,model,messages,tokens)=>{continuationCalls++;continuationMessages.push(messages);return Promise.resolve({status:200,text:JSON.stringify(continuationCalls===1?{choices:[{finish_reason:'length',message:{content:'First part of the answer.'}}]}:{choices:[{finish_reason:'stop',message:{content:' Second part completes it.'}}]})});}}}};
vm.runInNewContext(source,continuationBox);
const continuation=await continuationBox.window.CCResponse.request('brewkeg','test-model',[{role:'system',content:'Be precise.'},{role:'user',content:'Explain the task.'}],2048,{},'test',e=>progressEvents.push(e));
assert.equal(continuation,'First part of the answer. Second part completes it.');
assert.equal(continuationCalls,2);
assert.equal(continuationMessages[1].some(m=>m.role==='assistant'&&m.content==='First part of the answer.'),true);
assert.equal(continuationMessages[1].some(m=>m.role==='user'&&/previous response was cut off by the output limit/.test(m.content)),true);
assert.equal(progressEvents.length,1);
assert.equal(progressEvents[0].stage,'continuing');
// Repeated truncation is bounded and returns the accumulated partial response.
let repeated=0;
const boundedBox={window:{CCProviders:{request:()=>{repeated++;return Promise.resolve({status:200,text:JSON.stringify({choices:[{finish_reason:'length',message:{content:'part '+repeated}}]})});}}}};
vm.runInNewContext(source,boundedBox);
await assert.rejects(()=>boundedBox.window.CCResponse.request('brewkeg','test-model',[{role:'user',content:'Long task'}],1024,{},'test'),e=>String(e.partialText||'').replace(/\s+/g,'')==='part1part2part3part4'&&/repeatedly/i.test(e.message));
assert.equal(repeated,4);


// Empty truncation recovery: retry from a compact restart prompt with a growing budget.
let emptyRetry=0,emptyBudgets=[],emptyProgress=[];
const emptyRetryBox={window:{CCProviders:{request:(provider,model,messages,tokens)=>{emptyRetry++;emptyBudgets.push(tokens);return Promise.resolve({status:200,text:JSON.stringify(emptyRetry<3?{choices:[{finish_reason:'length',message:{content:''}}]}:{choices:[{finish_reason:'stop',message:{content:'Recovered after empty cutoff'}}]})});}}}};
vm.runInNewContext(source,emptyRetryBox);
const emptyRecovered=await emptyRetryBox.window.CCResponse.request('brewkeg','test-model',[{role:'user',content:'Large task'}],4096,{},'test',e=>emptyProgress.push(e));
assert.equal(emptyRecovered,'Recovered after empty cutoff');
assert.equal(emptyRetry,3);
assert.ok(emptyBudgets[1]>emptyBudgets[0]&&emptyBudgets[2]>emptyBudgets[1]);
assert.ok(emptyProgress.every(e=>e.retryingEmpty));


assert.equal(api.appendText('Hello **world','** world again'),'Hello **world** world again');
assert.equal(api.appendText('A sentence ends.','Next sentence begins.'),'A sentence ends. Next sentence begins.');
assert.equal(api.appendText('```js\\nx=1;','y=2;'),'```js\\nx=1;y=2;');
assert.equal(api.appendText('A complete phrase repeated here.','A complete phrase repeated here. And more.'),'A complete phrase repeated here. And more.');
assert.equal(api.appendText('const x = {\n  a: 1,','\n  b: 2\n};'),'const x = {\n  a: 1,\n  b: 2\n};');
const preserved=api.compactMessages([{role:'system',content:'System rules'},{role:'user',content:'Earlier user task'},{role:'assistant',content:'Earlier assistant answer'},{role:'user',content:'Latest question'}],'partial tail',false);
assert.equal(preserved[0].role,'system');
assert.ok(preserved.some(m=>m.role==='user'&&m.content==='Earlier user task'),'Compaction must preserve earlier user context');
assert.ok(preserved.some(m=>m.role==='assistant'&&m.content==='Earlier assistant answer'),'Compaction must preserve assistant history');
assert.ok(preserved.some(m=>m.role==='assistant'&&m.content==='partial tail'),'Compaction must preserve captured partial response as assistant text');
assert.ok(preserved.at(-1).content.includes('exact final character'),'Continuation prompt should explicitly preserve the cut point');
assert.equal(api.appendText('{\"title\":\"demo\",','\"scenes\":[]}'),'{\"title\":\"demo\",\"scenes\":[]}','JSON chunk seams must reconstruct without injected formatting');
let restartSequence=0;
const restartSequenceBox={window:{CCProviders:{request:()=>{restartSequence++;return Promise.resolve({status:200,text:JSON.stringify(restartSequence===1?{choices:[{finish_reason:'length',message:{content:'Initial partial segment.'}}]}:restartSequence===2?{choices:[{finish_reason:'length',message:{content:''}}]}:{choices:[{finish_reason:'stop',message:{content:'Complete restart response.'}}]})});}}}};
vm.runInNewContext(source,restartSequenceBox);
const restarted=await restartSequenceBox.window.CCResponse.request('brewkeg','test-model',[{role:'user',content:'Long task'}],1024,{},'test');
assert.equal(restarted,'Complete restart response.','A fresh restart must replace old partial output instead of duplicating it');
assert.equal(restartSequence,3);
const budgeted=api.compactMessages([{role:'user',content:'Older task context'},{role:'assistant',content:'x'.repeat(24000)},{role:'user',content:'Newest user request must survive'}],'partial output',false);
assert.ok(budgeted.some(m=>m.role==='user'&&m.content==='Newest user request must survive'),'Compaction must reserve budget for the newest user request even after large earlier messages');
const restart=api.compactMessages([{role:'system',content:'Rules'},{role:'user',content:'Long task context'}],'',true);
assert.ok(restart.at(-1).content.includes('restart'),'Empty-cut recovery should use a restart prompt without fabricating partial content');

const diagBox={window:{CCProviders:{request:()=>Promise.reject(Object.assign(new Error('relay timeout'),{status:0,code:'TIMEOUT'}))}}};vm.runInNewContext(source,diagBox);await assert.rejects(diagBox.window.CCResponse.request('brewkeg','test-model',[{role:'user',content:'task'}],512,{},'test'),e=>{assert.equal(e.requestStage,'relay/network');assert.ok(typeof e.elapsedMs==='number'&&e.elapsedMs>=0);assert.match(e.diagnostic,/Request stage:/);return true;},'failed provider requests must include elapsed-stage diagnostics');
console.log('AI response normalization and continuation tests passed.');
