import assert from 'node:assert/strict';
import fs from 'node:fs';

const home=fs.readFileSync('new-tab-launcher/newtab.html','utf8');
const themes=fs.readFileSync('new-tab-launcher/theme-store.js','utf8');
const store=fs.readFileSync('new-tab-launcher/apps.html','utf8');
const storeCss=fs.readFileSync('new-tab-launcher/apps.css','utf8');
const themeEngine=fs.readFileSync('new-tab-launcher/theme.js','utf8');
const wallpaperCss=fs.readFileSync('new-tab-launcher/newtab.css','utf8');
const backups=fs.readFileSync('new-tab-launcher/home-settings.js','utf8');
const publicCss=fs.readFileSync('marketplace/assets.css','utf8');

for(const id of ['appsTab','themesTab','themeStoreView','themePackGrid','themePackCount','themeStoreStatus'])
  assert.ok(store.includes('id="'+id+'"'),'Theme Store element missing: '+id);
assert.ok(store.indexOf('id="themesTab"')<store.indexOf('id="themeStoreView"'),'Theme tab should precede its collection');
assert.ok(store.includes('src="theme-store.js"'),'Theme Store controller not loaded');
assert.ok(store.includes('src="soundscape.js"'),'Sound controller missing from Store');
for(const pack of ['Overworld','Terminal Afterdark','Deep Space','Arcade Pulse','Quiet Paper'])
  assert.ok(themes.includes("name:'"+pack+"'"),'Theme pack missing: '+pack);
for(const key of ['launcherThemePacks','activeThemePack','uiPreferences','launcherSoundscape'])
  assert.ok(themes.includes(key),'Theme application is missing '+key);
assert.match(themes,/installed\.push\(pack\.id\)/,'Install action must persist the selected theme pack');
assert.match(themes,/function applyPack/);
assert.match(themes,/function setView/);
assert.match(themes,/audio\.preview\('type',null,pack\.sound\)/,'Pack sound preview must not enable or persist global sound settings');
assert.doesNotMatch(themes,/audio\.configure\(Object\.assign\(\{\},old/,'Preview must not temporarily enable persistent soundscape');
assert.match(storeCss,/\.theme-pack-grid\s*\{/);
assert.match(storeCss,/\.theme-pack-preview\s*\{/);
assert.match(storeCss,/@media\(max-width:700px\)/);
assert.match(themeEngine,/id: 'blockworld', name: 'Overworld'/);
assert.match(themeEngine,/var BLOCKWORLD = svg/);
assert.match(themeEngine,/mode === 'blockworld'/);
assert.match(themeEngine,/wallpaperRotationLast/,'Wallpaper rotation should persist the last random selection');
assert.ok(themeEngine.includes('Math.random()'),'Wallpaper rotation should select randomly');
assert.match(themeEngine,/applyPhotoReference/,'Personal photo references should load from IndexedDB');
assert.match(home,/id="wallCollectionPhotos"/,'Users should be able to add personal photos to collections');
assert.match(wallpaperCss,/:root\[data-theme="blockworld"\]/);
assert.match(wallpaperCss,/#wall\.blockworld/);
assert.match(backups,/launcherThemePacks/);
assert.match(backups,/activeThemePack/);
assert.match(publicCss,/data-ui-radius/);
assert.match(home,/settings-style/);
assert.match(home,/settings-sound/);
console.log('Theme Store, local theme packs, Overworld scene and persistence contracts passed.');