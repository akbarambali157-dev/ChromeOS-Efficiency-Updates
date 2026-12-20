import assert from 'node:assert/strict';
import fs from 'node:fs';

const source=fs.readFileSync('new-tab-launcher/claude-app.js','utf8');
const contractStart=source.indexOf('CODING QUALITY CONTRACT:');
const contractEnd=source.indexOf('IMPLEMENTATION RESPONSE FORMAT:',contractStart);
assert.ok(contractStart>=0&&contractEnd>contractStart,'Coding contract and implementation-response format must be present');
const contract=source.slice(contractStart,contractEnd);
const response=source.slice(contractEnd,contractEnd+1400);

// Requirement-completion checks prevent the instruction from drifting back to
// generic "review your code" language without measurable acceptance criteria.
for(const phrase of [
 'identify the actual entry points, dependencies, and affected state/data flows',
 'completion pass',
 'map each requirement to a concrete change',
 'do not silently omit requirements',
 'loading/empty/error/success states',
 'keyboard and touch operation',
 'responsive layouts',
 'readable contrast',
 'labels/semantics',
 'persistence where expected',
 'syntax, imports/exports, names, data shape',
 'asynchronous/error paths',
 'targeted tests',
 'manual test checklist',
 'clearly distinguish static review from runtime verification'
]) assert.ok(contract.includes(phrase), 'Missing coding quality requirement: '+phrase);

for(const phrase of [
 'Implemented (mapped to the requested scope)',
 'Quality review',
 'Verification',
 'Remaining gaps/manual checks',
 'do not mark an item complete merely because code was proposed'
]) assert.ok(response.includes(phrase), 'Missing implementation reporting requirement: '+phrase);

// Safety/accuracy contract: extension must not claim to execute project code.
assert.match(source,/You do not have arbitrary filesystem or terminal access/);\nassert.match(source,/project-wide internal workspace tools/);\nassert.match(source,/Stage all changes for review/);
assert.match(source,/Do not claim to have run tests, changed remote files or saved edits unless the interface explicitly confirms that action/);
console.log('Priority 2 coding-quality contract tests passed.');
