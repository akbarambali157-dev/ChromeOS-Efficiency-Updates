import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync('new-tab-launcher/claude-app.js','utf8');
const start=source.indexOf('function parallelSearch(q) {');
const end=source.indexOf("/* Turn Parallel's results",start);
assert.ok(start>=0&&end>start,'Could extract bounded Parallel Search retry implementation');
const block=source.slice(start,end);
function harness(responses){
 const calls=[];
 const sandbox={
  window:{CCParallelSearch:{parseResponse:(status,raw,meta)=>{if(status>=400)throw new Error('Parallel Search HTTP '+status+' unauthorized');return{status,raw,meta};}}},
  chrome:{runtime:{lastError:null,sendMessage(message,callback){calls.push(message);const next=responses.shift();if(next&&next.error){sandbox.chrome.runtime.lastError={message:next.error};callback(null);sandbox.chrome.runtime.lastError=null;}else{sandbox.chrome.runtime.lastError=null;callback(next);}}}},
  pcKey:'test-key',queriesFor:q=>[q],setTimeout(fn){fn();}
 };
 vm.runInNewContext(block,sandbox);
 return{run:()=>sandbox.parallelSearch('find the application entry point'),calls};
}
{
 const h=harness([{status:503,text:'busy'},{status:200,text:'{"results":[1]}',contentType:'application/json'}]);
 const result=await h.run();assert.equal(result.status,200);assert.equal(h.calls.length,2);
}
{
 const h=harness([{status:400,text:'invalid request'},{status:200,text:'{"results":[2]}'}]);
 const result=await h.run();assert.equal(result.status,200);assert.equal(h.calls.length,2);
 assert.equal(h.calls[1].body.mode,'fast');assert.equal(h.calls[1].body.advanced_settings,undefined);
}
{
 const h=harness([{status:401,text:'unauthorized'}]);
 await assert.rejects(()=>h.run(),/401|unauthorized/i);assert.equal(h.calls.length,1);
}
{
 const h=harness([{error:'Temporary relay failure'},{status:200,text:'{}'}]);
 const result=await h.run();assert.equal(result.status,200);assert.equal(h.calls.length,2);
}
console.log('Parallel Search transient retry, request simplification and terminal-error contracts passed.');
