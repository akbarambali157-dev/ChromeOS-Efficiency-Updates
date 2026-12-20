import assert from 'node:assert/strict';
import fs from 'node:fs';

const source = fs.readFileSync('new-tab-launcher/files.js', 'utf8');
const html = fs.readFileSync('new-tab-launcher/files.html', 'utf8');
const help = fs.readFileSync('new-tab-launcher/README.txt', 'utf8');

assert.match(source, /hasMarker\(root, 'manifest\.json'\)/, 'must reject a selected extension root');
assert.match(source, /hasMarker\(root, '\.git'\)/, 'must reject a selected Git root');
assert.match(source, /hasMarker\(dir, 'manifest\.json'\)/, 'must skip nested extension directories');
assert.match(source, /if \(name === '_Review'\) continue;/, 'must skip review output on future scans');
assert.match(source, /async function streamsEqual\(/, 'must verify copied file bytes');
assert.match(source, /if \(out\.size !== src\.size \|\| !\(await streamsEqual\(src, out\)\)\)/, 'must reject mismatched review copies');
assert.match(html, /Copy selected to _Review/, 'UI must call the operation a copy');
assert.match(html, /originals stay in place|original files stay in place/i, 'UI must tell users original files remain');
assert.doesNotMatch(source, /f\.parent\.removeEntry\s*\(/, 'must never delete the source via its parent handle');
assert.doesNotMatch(source, /root\.removeEntry\s*\(/, 'must never delete user files or directories from the selected root');
assert.match(help, /Original files are never moved or deleted/i, 'in-extension help must match safe copy-only behaviour');

console.log('Files cleaner project protection, _Review exclusion, byte verification and source-preservation tests passed.');
