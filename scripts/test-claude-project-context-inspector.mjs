import assert from 'node:assert/strict';
import fs from 'node:fs';

const app=fs.readFileSync('new-tab-launcher/claude-app.js','utf8');
const html=fs.readFileSync('new-tab-launcher/claude-app.html','utf8');
const css=fs.readFileSync('new-tab-launcher/claude-app.css','utf8');

assert.ok(app.includes('getContextDetails: function ()'), 'Context inspector data API must exist');
assert.ok(app.includes('conversation:{id:activeLog&&activeLog.id||\\'\\',title:activeLog&&activeLog.title||\\'No conversation selected\\''), 'Conversation identity and current-history metrics should be exposed');
assert.ok(app.includes('File packing:') && app.includes('d.packing.budget.toLocaleString()'), 'Inspector should display real file packing usage and budget');
assert.ok(app.includes('metadataIncluded:{instructionCharacters:instructions.length,notesCharacters:notes.length,taskCount:tasks.length,taskTitleCharacters:taskChars') && app.includes('Current history:'), 'Inspector should report included metadata and history');
assert.ok(app.includes('d.files.forEach(function(f){var statusText=') && app.includes('CCApp.setFileAttached(f.id,this.checked)'), 'File inclusion toggles and per-file packing states must remain');
assert.ok(html.includes('id="dlgContext"') && html.includes('Project Context Inspector'), 'Context inspector dialog should be discoverable and labeled');
assert.ok(html.includes('project instructions, notes, and task list are always included'), 'Always-included context sources must be explained');
assert.ok(css.includes('#dlgContext{width:min(760px') && css.includes('@media(max-width:500px){#dlgContext .context-summary'), 'Inspector should be responsive');
console.log('Batch 5 context-inspector contract checks passed.');

assert.ok(app.includes('analyzeContextPacking(files,activeFile&&activeFile.id,FILE_BUDGET)'), 'Inspector should use the same file packing calculation as the prompt');
assert.ok(app.includes('conversation:{id:activeLog&&activeLog.id||\'\',title:activeLog&&activeLog.title||\'No conversation selected\''), 'Inspector exposes conversation identity');
assert.ok(app.includes('metadataIncluded:{instructionCharacters:instructions.length,notesCharacters:notes.length,taskCount:tasks.length,taskTitleCharacters:taskChars'), 'Metadata inclusion counts are reported accurately');
assert.ok(app.includes('windowMessages:windowMessages.length,windowCharacters:windowChars'), 'Inspector exposes bounded history window details');
assert.ok(app.includes('Fully included') && app.includes('Omitted — budget exhausted') && app.includes('Partially included'), 'File packing states are readable');
