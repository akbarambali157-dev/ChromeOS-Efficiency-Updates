import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html=fs.readFileSync('new-tab-launcher/newtab.html','utf8');
const css=fs.readFileSync('new-tab-launcher/competitive-home.css','utf8');
const js=fs.readFileSync('new-tab-launcher/home-focus.js','utf8');
for(const id of ['homeFocusToggle','homeFocusPanel','homeFocusDuration','homeFocusCustom','homeFocusStart','homeFocusPause','homeFocusStop','homeFocusCountdown','homeFocusStatus'])assert.ok(html.includes('id="'+id+'"'),'Missing Home Focus control '+id);
assert.match(css,/body\.launcher-home-focus/,'global focus styles must be scoped to Home focus');
assert.match(js,/Escape/,'Escape must exit focus mode');
assert.match(js,/chrome\.storage\.local\.set\(\{launcherFocusMode/,'focus mode preference must persist');
assert.match(js,/endAt-Date\.now\(\)/,'timer must use a timestamp so tab suspension does not pause time incorrectly');
assert.match(js,/prefers-reduced-motion/,'focus stylesheet must respect reduced motion');
console.log('Home Focus Mode markup, persistence, Escape recovery and timestamp-based timer contracts passed.');
