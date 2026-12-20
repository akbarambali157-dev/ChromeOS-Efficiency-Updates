# Chrome Web Store readiness plan

**Status:** not submitted. The extension is currently distributed as source/unpacked files and a planned GitHub Release ZIP; the ZIP is not a Chrome Web Store package flow.

## 1. Product and listing identity

- Listing name: **My Launcher**.
- One-line promise: a lightweight, customizable new-tab workspace for older Chromebooks.
- Short description candidate: "A lightweight Chromebook new-tab workspace for shortcuts, mini-apps, notes, tasks, sessions and creative tools."
- Detailed listing should describe what the extension changes (the new-tab page), what data it accesses, which features require optional access, and what remains local.
- Avoid claims such as "boosts Chromebook RAM", "cleans your Chromebook automatically", "encrypted password manager" or "works on every ChromeOS version". These are not supported by the current implementation.

## 2. Technical and policy readiness blockers

- Review the current <all_urls> host permission and broad HTTP/HTTPS content-script match. Replace with optional host permissions or narrower host patterns where feasible; justify any permission retained in the listing and review notes.
- Audit every permission in manifest.json against an actual user-facing feature. Remove unused permissions and request optional permissions at the moment the user starts the relevant feature.
- Keep the extension's single purpose clear: an organized new-tab workspace. The mini-app store, AI workspace and optional connectors must remain clearly related to that purpose.
- Verify the current privacy policy and data-use disclosures. Document which data is stored locally, which provider requests leave the device, and which features require third-party accounts or API credentials.
- Check all remote code, iframe sandboxing, OAuth redirect, host permissions, content scripts and cross-origin requests against current Chrome Web Store policies.
- Check Chrome 103 minimum-version support against Chrome Web Store's current review expectations and the actual APIs shipped. Do not raise the minimum version until the runtime compatibility decision is deliberate and tested.
- Ensure the package contains only required runtime files. No source maps with secrets, local test data, credentials, development keys or unrelated folders.

## 3. Listing assets to prepare

- A truthful 128×128 store icon and any required promotional tiles.
- At least five clear screenshots of real extension pages at supported store dimensions. Capture the installed extension in Chrome, not a fabricated mockup.
- A short, captioned product GIF/video only if it demonstrates actual working flows and is lightweight.
- Screenshots should cover Home, the mini-app workspace, Files cleaner safety preview, Creative Library and AI workspace. Do not show real emails, API keys, personal files or account identifiers.
- Add captions that accurately distinguish current features from roadmap work.

## 4. Privacy and security review

- Credentials are currently stored in extension local storage and are not protected by a dedicated encrypted vault. Do not market this as a password manager or encrypted credential store.
- Normal backup exports exclude API credentials and GitHub tokens. Do not state that backups include all settings/data.
- The planned Drive backup must be encrypted locally before any network upload and remain opt-in.
- Provide a public privacy policy with data categories, purposes, destinations, retention, deletion and support contact. Do not publish until the privacy statements match the code.
- Confirm any account or developer-registration terms are met by the publisher account holder; a legally eligible adult should manage publishing and contractual steps when required.

## 5. Release and submission sequence

1. Finish permission and data-flow audits.
2. Implement/verify the security improvements and write the privacy policy.
3. Capture genuine screenshots from a supported ChromeOS device.
4. Build a clean ZIP and test installation, update, reload, uninstall and reinstall.
5. Complete the developer dashboard listing and declarations using the current official guidance.
6. Submit to review only after all required declarations match the actual implementation.
7. After approval, test the live listing/install/update path and keep a rollback-ready GitHub Release.

## Official references

- [Chrome Web Store developer documentation](https://developer.chrome.com/docs/webstore/)
- [Chrome Web Store program policies](https://developer.chrome.com/docs/webstore/program-policies/)
- [Extension permissions](https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions)
- [Chrome extension privacy](https://developer.chrome.com/docs/extensions/develop/concepts/privacy)
