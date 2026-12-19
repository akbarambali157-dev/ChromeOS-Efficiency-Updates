import assert from 'node:assert/strict';
import fs from 'node:fs';
const css=fs.readFileSync('new-tab-launcher/design-system.css','utf8');
const home=fs.readFileSync('new-tab-launcher/newtab.html','utf8');
const claude=fs.readFileSync('new-tab-launcher/claude-app.html','utf8');
const homeCss=fs.readFileSync('new-tab-launcher/competitive-home.css','utf8');
const apps=fs.readFileSync('new-tab-launcher/apps.html','utf8');
const frame=fs.readFileSync('new-tab-launcher/app-frame.html','utf8');
const frameCss=fs.readFileSync('new-tab-launcher/app-frame.css','utf8');
const allPages=['app-frame.html','app-workspace.html','apps.html','assistant.html','brewkeg.html','claude-app.html','diagnostics.html','drive.html','files.html','github.html','memory.html','newtab.html','popup.html','sessions.html'];
const required=['--ui-space-1:','--ui-space-8:','--ui-radius-sm:','--ui-radius-xl:','--ui-control-height:','--ui-page:','--ui-surface-raised:','--ui-border:','--ui-accent:','--ui-danger:','--ui-shadow:'];
for(const token of required)assert.ok(css.includes(token),'shared design token missing: '+token);
assert.match(css,/body\.cc\s*\{/,'Claude workspace token adapter missing');
for(const selector of [/\.ui-card\s*\{/,/\.ui-toolbar\s*\{/,/\.ui-field\s*\{/,/\.ui-button\s*\{/,/\.ui-status\s*\{/])assert.match(css,selector,'shared component primitive missing');
assert.match(css,/:root\[data-theme\^="day"\]/,'light theme control palette missing');
assert.match(css,/body\[data-app="apps"\]/,'mini-app semantic token adapter missing');
assert.match(css,/prefers-reduced-motion:reduce/,'shared reduced-motion rules missing');
for(const token of ['data-ui-radius="sharp"','data-ui-radius="soft"','data-ui-radius="round"','data-ui-surface="glass"','data-ui-depth="raised"','data-ui-font="mono"','data-density="spacious"'])
 assert.ok(css.includes(token),'global personalization token missing: '+token);
for(const page of allPages){
 const html=fs.readFileSync('new-tab-launcher/'+page,'utf8');
 assert.ok(html.includes('href="design-system.css"'),page+' must load the global design system');
 assert.ok(html.includes('src="soundscape.js"'),page+' must load the shared soundscape controller');
}
assert.ok(home.includes('href="design-system.css"'));
assert.ok(claude.includes('href="design-system.css"'));
assert.ok(apps.includes('href="design-system.css"'));
assert.ok(frame.includes('href="design-system.css"'),'sandboxed mini-app frame must load the shared design system');
assert.ok(frame.includes('src="soundscape.js"'),'sandboxed mini-app frame must load the soundscape controller');
assert.match(frame,/<body data-app="apps">/,'mini-app frame must opt in to the shared app theme adapter');
assert.match(frameCss,/body\[data-app="apps"\] \.app-root \.panel\{[^}]*var\(--ui-surface\)/,'mini-app interior panels must use shared semantic surface tokens');
assert.match(frameCss,/body\[data-app="apps"\] \.app-root button\{[^}]*var\(--ui-accent\)/,'mini-app controls must use shared accent tokens');
assert.match(frameCss,/body\[data-app="apps"\] \.app-root :focus-visible/,'mini-app controls must have a shared focus treatment');

assert.ok(home.indexOf('href="design-system.css"')<home.indexOf('href="competitive-home.css"'));
assert.ok(apps.indexOf('href="design-system.css"')<apps.indexOf('href="apps.css"'));
assert.match(homeCss,/var\(--ui-border\)/);
assert.match(homeCss,/@media\(hover:hover\) and \(pointer:fine\)/);
assert.ok(fs.readFileSync('new-tab-launcher/app-theme.js','utf8').includes('uiPreferences'),'Mini-app theme adapter must accept global UI preferences');
assert.ok(fs.readFileSync('new-tab-launcher/app-workspace.js','utf8').includes('launcherSoundscape'),'Workspace must pass soundscape preferences into the sandbox');
console.log('Global design-system, personalization and soundscape page integration contracts passed.');