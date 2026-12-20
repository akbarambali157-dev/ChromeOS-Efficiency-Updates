import assert from 'node:assert/strict';
import fs from 'node:fs';

const main = fs.readFileSync('new-tab-launcher/claude-app.js', 'utf8');
const workspaces = fs.readFileSync('new-tab-launcher/claude-app-workspaces.js', 'utf8');
const initCall = main.indexOf('CCWorkspaces.setApp(window.CCApp);CCWorkspaces.init();CCWorkspaces.setWorkspace');
const appDeclaration = main.indexOf('window.CCApp = {');
assert.ok(appDeclaration >= 0, 'CCApp controller must be defined');
assert.ok(initCall > appDeclaration, 'workspace init must happen after CCApp controller is constructed');
assert.match(workspaces, /\['paneTeam','paneResearch','paneReference','paneGitHub','paneSupabase','paneVideo','paneCreative','paneRecreation','paneCreation','paneDevices','paneConnectors'\]/, 'workspace navigation list must include AI Team and Video Studio');
assert.ok(workspaces.includes("$('runTeam').addEventListener('click',runTeam);"), 'AI Team run button must be wired');
assert.match(workspaces, /CCVideoStudio&&g\.CCVideoStudio\.init/, 'Video Studio initialization must be included in workspace init');
assert.match(main, /CCWorkspaces\.init\(\)/, 'workspace initialization must be called');
console.log('AI workspace initialization order and navigation wiring contracts passed.');
