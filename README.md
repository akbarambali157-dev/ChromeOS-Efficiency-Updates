# My Launcher

<p align="center">
  <img src="docs/media/launcher-overview.svg" alt="Illustrative overview of My Launcher; this is product artwork, not a live screenshot" width="100%">
</p>

**Make an older Chromebook feel more useful with a lightweight, customizable new-tab workspace.**  
**Keep everyday tools, mini-apps, sessions, notes and creative work together without adding a heavy framework or build step.**

<p align="center">
  <a href="https://github.com/akbarambali157-dev/ChromeOS-Efficiency-Updates/releases/latest"><img alt="Download latest release" src="https://img.shields.io/github/v/release/akbarambali157-dev/ChromeOS-Efficiency-Updates?label=latest%20release"></a>
  <img alt="Manifest V3" src="https://img.shields.io/badge/Chrome%20Extension-Manifest%20V3-4285F4">
  <img alt="Minimum Chrome 103" src="https://img.shields.io/badge/minimum%20Chrome-103-informational">
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-green"></a>
</p>

> **Preview note:** the graphic above is an illustrative product overview, not a captured app screenshot. A real screenshot/GIF from the target Chromebook is still a device-QA item.

## What it is

My Launcher is a Manifest V3 Chrome extension that replaces the new-tab page with a practical home dashboard. It was developed around an Acer Chromebook 15 CB3-532 with an Intel Celeron N3060, 2 GB RAM and 16 GB eMMC, running ChromeOS 103. The project favours bounded work, lazy-loaded pages and restrained background activity. Chrome 103 is end-of-life, so this is a compatibility target—not a recommendation to use an unsupported browser for sensitive activity.

**Current source version:** 5.8.1 · **40 bundled mini-apps** · no runtime framework or build step.

## Highlights

- **New-tab dashboard:** clock, weather, shortcuts, workspaces, notes, tasks, saved sessions and customizable layout.
- **Mini-app workspace:** 40 bundled mini-apps with local install state and app-scoped storage.
- **AI workspace:** model/provider selection, project context, tools, AI Team workflows, parallel research, reviewable file changes and GitHub integration.
- **Creative Library and Recreation Lab:** local reference collections, metadata, style profiles and structured experiment plans. Original images and videos remain local unless a separately disclosed action says otherwise.
- **Files cleaner:** scans a user-selected folder for cleanup candidates. It copies selected items into _Review, verifies the copy, and leaves the originals untouched. Project and extension folders are protected.
- **Backup and restore:** validated exports of supported settings and bounded app data. Provider/API credentials and GitHub tokens are excluded.
- **Claude Workbench focus mode:** distraction-reduced chat layout for the AI workspace. A separate whole-dashboard Focus Mode is planned, not yet implemented.
- **Performance-conscious UI:** reduced motion options, deferred non-critical scripts, bounded scans and responsive layouts for low-memory devices.

## Download and install

1. Open the [latest GitHub Release](https://github.com/akbarambali157-dev/ChromeOS-Efficiency-Updates/releases/latest) and download the My-Launcher ZIP asset.
2. Extract the ZIP. It contains a My-Launcher folder with manifest.json at its root.
3. Open chrome://extensions, enable **Developer mode**, and choose **Load unpacked**.
4. Select the extracted **My-Launcher** folder (the folder containing manifest.json).
5. After installing a newer ZIP, select **Reload** on the existing extension card. Keep the extracted folder in a stable location; do not move or rename it after loading.

The release ZIP is packaged specifically for **Load unpacked**. This project has not yet been published to the Chrome Web Store.

### Install from source

Clone https://github.com/akbarambali157-dev/ChromeOS-Efficiency-Updates.git and load the repository's new-tab-launcher directory using the same Chrome steps above.

## Safety and data handling

### Files cleaner

The cleaner operates only within a folder you explicitly select using the browser's File System Access picker. It does not scan the whole Chromebook or the Chrome profile directory. It skips Git/source projects and folders containing manifest.json. A selected source folder that itself contains manifest.json is rejected. It writes verified copies to _Review; **it never deletes or moves source files**. Review the copies in ChromeOS Files and decide separately what to remove.

### Credentials

Provider keys and tokens are currently stored in Chrome extension local storage. They are excluded from normal backup exports, but this is **not an encrypted credential vault**. Keep the Chrome profile private and use narrow provider permissions. An encrypted key vault, session unlock, recovery checks and encrypted Drive backups are planned; do not treat them as available in this version.

### Backups

The existing backup/restore flow covers supported settings and bounded app data. It does not include provider credentials or GitHub tokens. Encrypted Drive backup and restore, scheduled snapshots and reinstall recovery checks are planned separately.

## Development and validation

No build step is required for the extension itself. GitHub Actions validates JavaScript syntax, mini-app contracts and focused behaviour tests.

Run local checks with Node.js 20 or newer:
- node scripts/test-file-cleaner-safety.mjs
- node scripts/validate-miniapps.mjs

The full validation workflow is defined in [mini-app-validation.yml](.github/workflows/mini-app-validation.yml). Automated checks do not replace manual browser/device validation. Real Chromebook screenshots, storage-pressure testing, provider credential setup and full user-journey testing must be recorded separately.

## Documentation

- [Documentation index](docs/README.md)
- [Architecture and module boundaries](ARCHITECTURE.md)
- [Secure storage, cleaner, backup and Focus Mode roadmap](docs/SECURE-STORAGE-FOCUS-ROADMAP.md)
- [Chrome Web Store readiness plan](docs/CHROME-WEB-STORE-PLAN.md)
- [Project and release plans, audits, QA checklists and changelogs](docs/)

## Contributing

Read [CLAUDE.md](CLAUDE.md) and [ARCHITECTURE.md](ARCHITECTURE.md) before changing source files. Preserve the Chrome 103 compatibility baseline unless a documented release decision changes it. Changes affecting storage, permissions, data migration or file operations need regression tests and a migration/rollback plan.

## License

MIT. See [LICENSE](LICENSE).
