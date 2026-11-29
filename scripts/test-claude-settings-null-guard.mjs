import assert from 'node:assert/strict';
import fs from 'node:fs';
const html=fs.readFileSync('new-tab-launcher/claude-app.html','utf8');
const main=fs.readFileSync('new-tab-launcher/claude-app.js','utf8');
assert.ok(!html.includes('id="ccEffort"') && !html.includes('id="ccReasoningMode"'), 'legacy effort settings controls are absent from Settings dialog');
assert.match(main,/effortControl=\$\('ccEffort'\),reasoningControl=\$\('ccReasoningMode'\)/, 'save settings must tolerate optional legacy controls');
assert.match(main,/effortControl\?effortControl\.value:\(ccEffort\|\|'medium'\)/, 'effort value must use fallback when control is absent');
assert.match(main,/reasoningControl\?reasoningControl\.value:\(ccReasoningMode\|\|'standard'\)/, 'reasoning mode must use fallback when control is absent');
console.log('Settings form optional legacy controls regression test passed.');
