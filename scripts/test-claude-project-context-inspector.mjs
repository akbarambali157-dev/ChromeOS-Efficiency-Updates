import assert from 'node:assert/strict';
import fs from 'node:fs';

const app=fs.readFileSync('new-tab-launcher/claude-app.js','utf8');
const html=fs.readFileSync('new-tab-launcher/claude-app.html','utf8');
const css=fs.readFileSync('new-tab-launcher/claude-app.css','utf8');

assert.ok(app.includes('getContextDetails: function ()'), 'Context inspector data API must exist');
assert.ok(app.includes('analyzeContextPacking(files,activeFile&&activeFile.id,FILE_BUDGET)'), 'Inspector uses the same packing helper as the prompt');
assert.ok(app.includes('conversation:{id:activeLog&&activeLog.id'), 'Conversation identity is exposed');
assert.ok(app.includes('metadataIncluded:{instructionCharacters:instructions.length') && app.includes('taskTitleCharacters:taskChars'), 'Metadata inclusion limits are reported');
assert.ok(app.includes('windowMessages:windowMessages.length') && app.includes('perMessageCharacterCap:HISTORY_CHARS'), 'History window and individual message cap are reported');
assert.ok(app.includes('File packing:') && app.includes('d.packing.budget.toLocaleString()'), 'Inspector displays packing usage and budget');
assert.ok(app.includes('d.files.forEach(function(f){var statusText=') && app.includes('CCApp.setFileAttached(f.id,this.checked)'), 'Per-file inclusion controls remain active and show packing status');
assert.ok(app.includes('Fully included') && app.includes('Omitted — budget exhausted') && app.includes('Partially included'), 'Packing statuses are readable');
assert.ok(html.includes('id="dlgContext"') && html.includes('Project Context Inspector'), 'Inspector dialog exists and is labeled');
assert.ok(html.includes('project instructions, notes, and task list are always included'), 'Always-included context sources are explained');
assert.ok(css.includes('#dlgContext{width:min(760px') && css.includes('@media(max-width:500px){#dlgContext .context-summary'), 'Inspector remains responsive');
console.log('Batch 5 context-inspector contract checks passed.');
