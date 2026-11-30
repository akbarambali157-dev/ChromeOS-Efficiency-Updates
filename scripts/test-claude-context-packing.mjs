import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync('new-tab-launcher/claude-app.js','utf8');
const start=source.indexOf('function analyzeContextPacking(');
const end=source.indexOf('function b64(str)',start);
assert.ok(start>=0&&end>start,'Shared packing analyzer must be extractable for isolated tests');
const sandbox={FILE_BUDGET:48000};
vm.runInNewContext(source.slice(start,end)+';this.analyze=analyzeContextPacking;',sandbox);
const analyze=sandbox.analyze;

const input=[
 {id:'other',name:'other.js',content:'A'.repeat(90),attached:true},
 {id:'open',name:'open.js',content:'OPEN-FILE',attached:true},
 {id:'last',name:'last.md',content:'last',attached:true},
 {id:'off',name:'off.md',content:'excluded',attached:false},
 {id:'empty',name:'empty.txt',content:'',attached:true}
];
const report=analyze(input,'open',80);
assert.equal(report.items.find(x=>x.id==='open').status,'included','Open file is prioritized and fully included');
assert.equal(report.items.find(x=>x.id==='other').status,'partial','Next attached file should be truncated to remaining budget');
assert.ok(report.items.find(x=>x.id==='other').includedCharacters>0,'Partial file should retain some source content');
assert.equal(report.items.find(x=>x.id==='last').status,'omitted','Files beyond the budget should be marked omitted');
assert.equal(report.items.find(x=>x.id==='off').status,'excluded','User-excluded files should stay excluded');
assert.equal(report.items.find(x=>x.id==='empty').status,'empty','Attached empty files should be distinguished');
assert.equal(report.fullCount,1);
assert.equal(report.partialCount,1);
assert.equal(report.omittedCount,1);
assert.equal(report.excludedCount,1);
assert.equal(report.emptyCount,1);
assert.ok(report.usedCharacters<=report.budget,'Packing including truncation markers must stay within budget');
const toggled=analyze(input.map(x=>x.id==='open'?{...x,attached:false}:x),'other',80);
assert.equal(toggled.items.find(x=>x.id==='other').status,'partial','Selected active file should consume the budget before other files');
assert.ok(toggled.items.find(x=>x.id==='open').status==='excluded','Detached file should not be included');
const zero=analyze([{id:'a',name:'a.txt',content:'abc',attached:true}],'a',0);
assert.equal(zero.items[0].status,'omitted','Zero budget should safely omit content');
assert.equal(zero.usedCharacters,0);
console.log('Batch 5 shared context-packing analyzer runtime checks passed.');
