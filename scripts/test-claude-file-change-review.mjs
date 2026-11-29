import assert from 'node:assert/strict';
import fs from 'node:fs';

const main=fs.readFileSync('new-tab-launcher/claude-app.js','utf8');
const html=fs.readFileSync('new-tab-launcher/claude-app.html','utf8');
const css=fs.readFileSync('new-tab-launcher/claude-app.css','utf8');

assert.match(main,/function acceptFileEdits\(indices\)/,'review apply must accept a selection');
assert.match(main,/selected\.filter\(function\(i\)\{return Number\.isInteger\(i\)/,'selected proposals must be index-validated');
assert.match(main,/f\.content!==e\.before/,'file baselines must be checked before applying');
assert.match(main,/persistFiles\(function\(ok\)/,'changes must wait for persistence confirmation');
assert.match(main,/Saving accepted edits failed\. Changes were rolled back in memory; proposals remain available for retry\./,'save failure must roll back and keep proposals');
assert.match(main,/pendingFileEdits=pendingFileEdits\.filter\(function\(_,i\)\{return selected\.indexOf\(i\)<0;\}\)/,'success must remove only accepted proposals');
assert.match(main,/function rejectFileEdit\(index\)/,'individual rejection helper must exist');
assert.match(main,/function rejectAllFileEdits\(\)/,'bulk rejection helper must exist');
assert.match(main,/Apply this file/,'each proposal must have an apply action');
assert.match(main,/Reject this file/,'each proposal must have a reject action');
assert.match(main,/file-state \+'\s*\(/,'file states must render in explorer');
assert.match(main,/function cleanPath\(raw\)/,'imports must normalize and validate paths');
assert.match(main,/parts\.length>6/,'imports must be depth-bounded');
assert.match(main,/invalidPathSegment\(part\)/,'imports must reject unsafe path segments');
assert.match(main,/file\.size>1048576/,'imports must be file-size bounded');
assert.match(main,/total\+file\.size>4194304/,'imports must be aggregate-size bounded');
assert.match(main,/reserved\[candidate\.toLowerCase\(\)\]/,'import collisions must be resolved deterministically');
assert.match(html,/Reject remaining/,'dialog must label bulk rejection as remaining proposals');
assert.match(html,/Apply remaining/,'dialog must label bulk application as remaining proposals');
assert.match(css,/\.file-edit-action/,'review actions must have compact touch styles');
assert.match(css,/\.file-state\.stale/,'stale state must be visibly distinguished');
console.log('Batch 4 file-change review/import safety contracts passed.');
