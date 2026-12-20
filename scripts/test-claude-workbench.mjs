import assert from 'node:assert/strict';
import fs from 'node:fs';

const html=fs.readFileSync('new-tab-launcher/claude-app.html','utf8');
const js=fs.readFileSync('new-tab-launcher/claude-app-workbench.js','utf8');
const css=fs.readFileSync('new-tab-launcher/claude-app-workbench.css','utf8');
for(const asset of ['claude-app-workbench.js','claude-app-workbench.css'])assert.ok(html.includes(asset),'workbench asset missing: '+asset);
for(const id of ['workbench-titlebar','workbenchCommandOpen','workbenchCommandInput','workbenchCommandList','dlgCommand','editorLineNumbers','editorStage','workbenchStatusProject','workbenchStatusFile','workbenchStatusCursor','workbenchStatusLanguage','workbenchStatusFiles'])assert.ok(html.includes(id),'missing workbench element '+id);
assert.match(js,/e\.shiftKey&&e\.key\.toLowerCase\(\)==='p'/);\nassert.match(html,/kbd.*Ctrl/);assert.match(js,/ArrowDown/);assert.match(js,/Quick Open Files/);assert.match(js,/Open Creation Lab/);assert.match(js,/Open Phone Companion/);assert.match(js,/Open Connectors/);
assert.match(js,/updateGutter/);assert.match(js,/selectionStart/);assert.match(js,/CCApp\.getWorkspaceFiles/);
assert.match(css,/@media\(min-width:1180px\)/);assert.match(css,/grid-template-columns:48px 232px minmax\(360px,1fr\) var\(--chat-w,390px\)/);
assert.match(css,/prefers-reduced-motion/);assert.match(css,/@media\(max-width:820px\)/);
assert.match(css,/cursor:col-resize/);assert.match(css,/workbench-statusbar/);
const main=fs.readFileSync('new-tab-launcher/claude-app.js','utf8');
assert.match(main,/--chat-w/);assert.match(main,/ccChatW/);assert.match(main,/drag\.mode === 'width'/);
assert.doesNotMatch(main,/applyChatH\(\);/,'stale chat resize function must not be called');
console.log('VS Code-inspired workbench layout and command palette contracts passed.');
