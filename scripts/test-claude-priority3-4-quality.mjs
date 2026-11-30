import assert from 'node:assert/strict';
import fs from 'node:fs';

const app=fs.readFileSync('new-tab-launcher/claude-app.js','utf8');
const response=fs.readFileSync('new-tab-launcher/claude-app-response.js','utf8');
const css=fs.readFileSync('new-tab-launcher/claude-app.css','utf8');

for(const phrase of [
  'Context coverage:',
  'Files partially included:',
  'Files not included because the budget was exhausted:',
  'Do not claim to have inspected these files',
  'Before finalizing, check that every requested part is addressed'
]) assert.ok(app.includes(phrase),'Missing response/context visibility contract: '+phrase);

assert.ok(app.includes('analyzeContextPacking(files,activeFile&&activeFile.id,FILE_BUDGET)') && app.includes("status='partial'") && app.includes("items[idx].status='omitted'"),'Shared context packer should track partial and omitted files for the inspector and prompt');
assert.ok(app.includes('if(body.length>room){') && app.includes('status=\'partial\';'),'Context packer should detect and label partial file inclusion');
assert.ok(app.includes('Do not claim to have inspected these files; ask for a focused follow-up'),'Omitted files must be clearly identified to the model');

for(const rule of [
  'body.cc .chatlog{line-height:1.55;overflow-wrap:anywhere}',
  'body.cc .chatlog pre,body.cc .chatlog code{max-width:100%;overflow-wrap:anywhere;white-space:pre-wrap}',
  'body.cc .chatlog table{display:block;max-width:100%;overflow-x:auto}',
  'body.cc .chatrow button,body.cc .workspace-actions button,body.cc .workspace-panel button,body.cc .actbtn{min-height:40px}',
  'body.cc :focus-visible{outline:2px solid #83dec0;outline-offset:2px}',
  '@media(max-width:600px)',
  '@media(prefers-reduced-motion:reduce)'
]) assert.ok(css.includes(rule),'Missing UI quality rule: '+rule);

// Existing continuation machinery remains bounded and format-aware.
assert.ok(response.includes('maxAttempts=3'),'Continuation retries must remain bounded');
assert.ok(response.includes('compactMessages'),'Continuation must compact context');
assert.ok(response.includes('exact final character'),'Continuation instructions preserve the output seam');
console.log('Priority 3/4 UI and response-quality checks passed.');
