import assert from 'node:assert/strict';
import fs from 'node:fs';

const manifest=JSON.parse(fs.readFileSync('new-tab-launcher/manifest.json','utf8'));
const background=fs.readFileSync('new-tab-launcher/background.js','utf8');
assert.ok(manifest.permissions.includes('notifications'),'desktop notification permission must be explicit');
assert.match(background,/function showWorkspaceDesktopNotification/);
assert.ok(background.includes('chrome.storage.onChanged.addListener'));
assert.ok(background.includes("item.level !== 'warning' && item.level !== 'error'"));
assert.ok(background.includes('!known.has(item.id)'),'existing notification updates must not trigger duplicate desktop alerts');
assert.ok(background.includes('chrome.notifications.create'));
assert.ok(background.includes("icons/app-128.png"));
assert.ok(background.includes('chrome.notifications.onClicked'));
assert.ok(background.includes('claude-app.html?view=notifications'));
assert.ok(background.includes("console.warn('Workspace desktop notification"));
console.log('Desktop notification permission, deduplication and click-through contracts passed.');
