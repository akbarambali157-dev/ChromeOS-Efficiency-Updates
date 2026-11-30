import assert from 'node:assert/strict';
import fs from 'node:fs';

const app=fs.readFileSync('new-tab-launcher/claude-app.js','utf8');
const html=fs.readFileSync('new-tab-launcher/claude-app.html','utf8');
const css=fs.readFileSync('new-tab-launcher/claude-app.css','utf8');

assert.ok(app.includes('getContextDetails: function ()'), 'Context inspector data API must exist');
assert.ok(app.includes('conversation:{messageCount:messages.length,characters:historyChars,estimatedTokens:Math.ceil(historyChars/4),maxMessages:HISTORY,maxCharacters:HISTORY_CHARS}'), 'Current conversation metrics should be metadata-only');
assert.ok(app.includes('estimatedTokens') && app.includes('Shared file context cap:') && app.includes('48,000 characters'), 'Inspector must show estimated token usage and attached file budget');
assert.ok(app.includes('Project metadata:') && app.includes('Current conversation:'), 'Inspector must separate metadata and history estimates');
assert.ok(app.includes('d.files.filter(function(f){return f.attached;})'), 'File inclusion toggles and counts must remain');
assert.ok(html.includes('id="dlgContext"') && html.includes('Project Context Inspector'), 'Context inspector dialog should be discoverable and labeled');
assert.ok(html.includes('Project instructions, notes, and task list are always included'), 'Always-included context sources must be explained');
assert.ok(css.includes('#dlgContext{width:min(760px') && css.includes('@media(max-width:500px){#dlgContext .context-summary'), 'Inspector should be responsive');
console.log('Batch 5 context-inspector contract checks passed.');
