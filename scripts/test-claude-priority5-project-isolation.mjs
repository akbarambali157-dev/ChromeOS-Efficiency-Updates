import assert from 'node:assert/strict';
import fs from 'node:fs';

const app=fs.readFileSync('new-tab-launcher/claude-app.js','utf8');
const workspaces=fs.readFileSync('new-tab-launcher/claude-app-workspaces.js','utf8');
const html=fs.readFileSync('new-tab-launcher/claude-app.html','utf8');

assert.ok(app.includes('function flushDraftForContext()'),'Draft lifecycle flush helper must exist');
assert.ok(app.includes("saveDraftNow(draftKey||currentDraftKey(),$('chatIn').value)"),'Flush must save using the previous context key');
assert.ok(app.includes("var key=currentDraftKey(),value=$('chatIn').value;"),'Debounced draft must capture its key and content before switching');
assert.ok(app.includes('saveDraftNow(key,value);'),'Timer callback must save captured values, not current project state');
assert.ok(app.includes("if(typeof flushDraftForContext==='function')flushDraftForContext();"),'Project load must flush the prior draft before changing project context');
assert.ok(app.includes("function newLog() {\n    flushDraftForContext();"),'New conversation must flush old draft first');
assert.ok(app.includes("$('logSel').addEventListener('change', function () {\n    flushDraftForContext();"),'Conversation switch must flush previous draft before changing active log');
assert.ok(app.includes("id:p.id||activeProjectId,name:p.name||'General',projectCount:projects.length"),'Context inspector data must expose active project identity and total projects');
assert.ok(app.includes("[[d.name,'Active project'],[d.id||'—','Project ID'],[(d.projectCount||1)+' projects available','Workspace projects']"),'Inspector should show project identity/count');
assert.ok(workspaces.includes("app.updateProjectMeta({notes:$('projectNotes').value"),'Project notes continue to persist through project-specific metadata API');
assert.ok(html.includes('Project Context Inspector'),'Inspector interface exists');
console.log('Priority 5 project/draft isolation contract checks passed.');
