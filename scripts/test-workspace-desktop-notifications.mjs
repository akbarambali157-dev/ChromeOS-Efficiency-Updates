import assert from 'node:assert/strict';
import fs from 'node:fs';

const manifest=JSON.parse(fs.readFileSync('new-tab-launcher/manifest.json','utf8'));
const background=fs.readFileSync('new-tab-launcher/background.js','utf8');
assert.ok(manifest.permissions.includes('notifications'),'desktop notification permission must be explicit');
assert.match(background,/function showWorkspaceDesktopNotification/);
assert.match(background,/chrome\\.storage\\.onChanged\\.addListener/);
assert.match(background,/item\\.level !== 'warning' && item\\.level !== 'error'/);
assert.match(background,/known\\.has\\(item\\.id\\)/,'existing notification updates must not trigger duplicate desktop alerts');
assert.match(background,/chrome\\.notifications\\.create/);
assert.match(background,/icons\\/app-128\\.png/);
assert.match(background,/chrome\\.notifications\\.onClicked/);
assert.match(background,/claude-app\\.html\\?view=notifications/);
assert.match(background,/console\\.warn\\('Workspace desktop notification/);
console.log('Desktop notification permission, deduplication and click-through contracts passed.');
