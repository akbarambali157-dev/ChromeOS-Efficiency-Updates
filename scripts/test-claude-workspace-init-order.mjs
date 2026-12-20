import assert from 'node:assert/strict';
import fs from 'node:fs';

const main = fs.readFileSync('new-tab-launcher/claude-app.js', 'utf8');
const workspaces = fs.readFileSync('new-tab-launcher/claude-app-workspaces.js', 'utf8');
const initCall = main.indexOf('CCWorkspaces.setApp(window.CCApp);CCWorkspaces.init();var initialWorkspace');
const appDeclaration = main.indexOf('window.CCApp = {');
assert.ok(appDeclaration >= 0, 'CCApp controller must be defined');
assert.ok(initCall > appDeclaration, 'workspace init must happen after CCApp controller is constructed');
for (const id of ['paneTeam','paneResearch','paneReference','paneGitHub','paneSupabase','paneVideo','paneCreative','paneCreation','paneArtifacts','paneNotifications','paneConnectors']) assert.ok(workspaces.includes("'"+id+"'"), 'workspace navigation must include '+id);
assert.ok(workspaces.includes("$('runTeam').addEventListener('click',runTeam);"), 'AI Team run button must be wired');
assert.match(workspaces, /CCVideoStudio&&g\.CCVideoStudio\.init/, 'Video Studio initialization must be included in workspace init');
assert.match(main, /CCWorkspaces\.init\(\)/, 'workspace initialization must be called');
console.log('AI workspace initialization order and navigation wiring contracts passed.');
