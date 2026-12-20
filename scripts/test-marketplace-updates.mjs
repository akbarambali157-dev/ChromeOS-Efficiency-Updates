import assert from 'node:assert/strict';
import fs from 'node:fs';

const read=(path)=>fs.readFileSync(path,'utf8');
const manifest=JSON.parse(read('new-tab-launcher/manifest.json'));
const background=read('new-tab-launcher/background.js');
const storeJs=read('new-tab-launcher/apps.js');
const storeHtml=read('new-tab-launcher/apps.html');
const storeCss=read('new-tab-launcher/apps.css');
const homeHtml=read('new-tab-launcher/newtab.html');
const popupHtml=read('new-tab-launcher/popup.html');
const popupJs=read('new-tab-launcher/popup.js');
const popupCss=read('new-tab-launcher/popup.css');
const noticeJs=read('new-tab-launcher/update-notice.js');
const noticeCss=read('new-tab-launcher/update-notice.css');
const catalogue=JSON.parse(read('marketplace/catalogue/index.json'));

assert.ok(manifest.permissions.includes('alarms'),'Update polling must use the existing alarms permission');
assert.ok(manifest.permissions.includes('storage'),'Update state must use extension storage');
assert.ok(manifest.host_permissions.includes('<all_urls>'),'The existing host permission should cover the fixed Vercel catalogue endpoint');
assert.ok(manifest.permissions.includes('notifications'),'The workspace failure centre requires the explicit desktop notification permission; marketplace update notices remain in-page');
assert.ok(background.includes("https://chromeos-efficiency-marketplace.vercel.app/catalogue/index.json"),'The service worker must read the production Vercel catalogue');
assert.ok(background.includes('MARKETPLACE_CHECK_INTERVAL_MINUTES = 360'),'Automatic checks should be bounded to every six hours');
assert.ok(background.includes('chrome.alarms.create(MARKETPLACE_UPDATE_ALARM'),'The update alarm must be registered');
assert.ok(background.includes('chrome.alarms.onAlarm.addListener'),'Scheduled checks must run from the service worker alarm');
assert.ok(background.includes('launcherMarketplaceCatalogueVersion'),'The last accepted catalogue version must persist');
assert.ok(background.includes('launcherMarketplaceDismissedNotice'),'Dismissed notices must be remembered');
for(const message of ['marketplaceUpdatesCheck','marketplaceUpdatesDismiss','marketplaceUpdatesGet'])
  assert.ok(background.includes(message),'Missing update messaging action: '+message);
assert.ok(background.includes('chrome.action.setBadgeText'),'The extension toolbar must show an update badge');
assert.ok(background.includes('response.redirected')===false,'Redirect verification should validate the final URL explicitly, not reject every same-origin redirect');
assert.ok(background.includes("finalUrl.origin !== expectedUrl.origin"),'Catalogue redirects must stay on the configured Vercel origin');
assert.ok(background.includes('raw.length > 65536'),'Remote catalogue payload must be size bounded');
assert.ok(background.includes('appsSeen[app.id]'),'Duplicate app identifiers must be discarded');
assert.ok(background.includes("old.status === 'planned' && app.status !== 'planned'"),'A planned listing becoming live must trigger an update notice');
assert.ok(background.includes('A catalogue older than the saved version was rejected'),'A stale catalogue rollback must not replace the current catalogue');
const updateService=background.slice(background.indexOf('/* ---------- Vercel-hosted mini-app catalogue updates ----------'));
assert.ok(!updateService.includes('chrome.scripting.executeScript'),'Catalogue metadata must not be injected as executable code');
assert.ok(!updateService.includes('eval('),'Remote catalogue data must never be evaluated');

assert.ok(storeJs.includes("var CATALOG_URL='https://chromeos-efficiency-marketplace.vercel.app/catalogue/index.json'"),'Mini-app Store should use the Vercel catalogue');
assert.ok(storeJs.includes('function canUpdateInstalled'),'Installed records should be compared against locally bundled app versions');
assert.ok(storeJs.includes("action(row,'Update app'"),'An installed app with a newer local bundle should expose an Update action');
assert.ok(storeJs.includes('function updateAllInstalled'),'The Store should support updating all eligible installed app records');
assert.ok(storeJs.includes('remote executable code is never loaded'),'A newer remote app version must require a new extension bundle');
assert.ok(storeJs.includes("chrome.runtime.sendMessage({type:'marketplaceUpdatesCheck'"),'Manual Store checks must use the background catalogue service');
for(const id of ['checkMarketplaceUpdates','storeUpdatesPanel','storeUpdatesSummary','storeUpdatesList','updateBundledApps','closeStoreUpdates'])
  assert.ok(storeHtml.includes('id="'+id+'"'),'Missing Store update control: '+id);
assert.ok(storeCss.includes('.store-updates-panel'),'The update summary should follow the shared Store appearance');
assert.ok(homeHtml.includes('href="update-notice.css"')&&homeHtml.includes('src="update-notice.js"'),'Home must load the theme-aware notification');
assert.ok(storeHtml.includes('href="update-notice.css"')&&storeHtml.includes('src="update-notice.js"'),'Mini-app Store must load the theme-aware notification');
assert.ok(popupHtml.includes('id="pUpdates"'),'The extension toolbar popup must provide a manual update button');
assert.ok(popupJs.includes("type:'marketplaceUpdatesCheck'"),'Toolbar update button must perform a live catalogue check');
assert.ok(popupCss.includes('#pUpdates.has-updates'),'Toolbar button should indicate a pending update');

assert.ok(noticeJs.includes("setAttribute('aria-live','polite')"),'The notification must be accessible to assistive technology');
assert.ok(noticeJs.includes('Review updates'),'The notification should offer a Store link');
assert.ok(noticeJs.includes("textContent='Later'"),'The notification should be dismissible');
assert.ok(noticeJs.includes("type:'marketplaceUpdatesDismiss'"),'Dismiss must persist the current notice key');
assert.ok(noticeJs.includes("chrome.tabs.create({url:chrome.runtime.getURL('apps.html?updates=1')})"),'Review must open the Store to the update details');
assert.ok(!noticeJs.includes('innerHTML'),'Remote catalogue values must be rendered as text, not HTML');
assert.ok(noticeCss.includes('.launcher-update-toast.visible'),'The notification should animate into view');
assert.ok(noticeCss.includes('prefers-reduced-motion'),'Notification motion should respect accessibility settings');

assert.equal(catalogue.schemaVersion,1,'Published catalogue schema should remain compatible');
assert.match(catalogue.catalogueVersion,/^\d+\.\d+\.\d+$/,'Published catalogue version should be semantic');
assert.ok(Array.isArray(catalogue.apps)&&catalogue.apps.length>=40,'Published catalogue should retain its app inventory');
const appIds=catalogue.apps.map((app)=>app.id);
assert.equal(new Set(appIds).size,appIds.length,'Catalogue app IDs must be unique');
for(const app of catalogue.apps){
  assert.match(app.version,/^\d+\.\d+\.\d+$/,'Every catalogue app needs a semantic version');
  assert.ok(app.url.includes('/apps/v'+app.version+'/app.html?id='+app.id),'App URLs must be pinned to their metadata version and ID');
}
console.log('Vercel catalogue update, notification lifecycle, bundled-only app update safety and UI contracts passed.');
