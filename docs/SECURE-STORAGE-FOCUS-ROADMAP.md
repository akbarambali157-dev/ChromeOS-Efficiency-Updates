# Secure storage, Files cleaner, backups and Focus Mode roadmap

**Status:** planning only, with the Files cleaner safety wording/guard improvements included in the current documentation-and-release branch. This document does not claim the vault, scheduled backup or whole-dashboard Focus Mode already exists.

## 1. Current verified baseline

- The Files page scans only a directory the user explicitly selects with the File System Access API. It caps the scan at 4,000 files and limits recursion depth.
- A selected root containing manifest.json or .git is rejected. Nested Git/source-code/extension directories are skipped, including extension folders containing manifest.json.
- Duplicate candidates use a complete SHA-256 digest for files up to 16 MiB. Larger files are not classified as exact duplicates.
- The current cleaner copies selected candidates into _Review, checks the output against the original byte-for-byte, and keeps originals unchanged. It does not automatically remove originals. A previous in-app text file incorrectly described source deletion; that wording is being corrected.
- Provider/API keys and tokens are currently kept in chrome.storage.local. Ordinary backup exports exclude them, but local extension storage is not a cryptographic vault.
- The existing backup export includes a bounded subset of settings and app data. It is not an encrypted Google Drive backup.
- Claude Workbench already has a chat-focused layout toggle. A cross-dashboard Focus Mode is not implemented.

## 2. Files cleaner: make it impossible to confuse the extension with cleanup candidates

### UX and safety rules

1. Keep the user-selected directory as the only scan root; never infer Downloads or the extension install path.
2. Allow a user to choose Downloads where Chrome permits it. If the picker refuses that directory, explain that an ordinary subfolder can be chosen instead. Never tell users to select the extension's own source folder.
3. Refuse a selected root containing manifest.json, .git, or a known extension/project marker. Skip nested folders containing those markers, including Git metadata, package/project roots and extension manifests.
4. Keep the output directory out of subsequent scans, including when the output folder is the selected root. Do not recurse into _Review.
5. Label the primary action **Copy to Review**. Never use "move" in the interface when the operation is a copy.
6. Keep every original unchanged by default. Do not add a bulk-delete button as part of the first cleaner release.
7. For every copied file: ensure the source metadata is unchanged since scan, write to a collision-safe destination, compare size and full bytes, and remove only a failed partial destination. Show a per-file result and never silently report a partial batch as complete.
8. Maintain explicit limits for file count, directory depth, duplicate hashing size and total copy bytes to protect 2 GB devices.

### Later cleaner expansion

- Add a storage overview that separates user-folder estimates, Chrome extension storage, IndexedDB databases, cache and browser-managed storage. Clearly label browser estimates as estimates.
- Add a dry-run report with categories, excluded directories and scan-limit notices before any action.
- Add an optional "review folder" picker so the destination can be a different user-approved folder. Validate source/destination equality and descendants to prevent recursive copies.
- Consider an explicit per-item "Delete original" action only after an independent confirmation, a second check that the source still matches the reviewed fingerprint, and a visible undo/quarantine path. Never bulk-delete automatically.
- Never use the File System Access handle to write outside the chosen scope, and never scan chrome://, profile databases, browser executable folders or extension-managed files.

### Acceptance tests

- Selecting the extension directory itself is blocked.
- Selecting Downloads with an extracted My Launcher/ extension subdirectory skips that subtree.
- Selecting a Git repository skips that subtree.
- Existing _Review contents are not re-scanned or copied into nested _Review/_Review.
- Copy succeeds only after size and byte verification; failed copies remove only their partial destination.
- Source file bytes and metadata remain unchanged after the full workflow.
- Permission revocation, reconnect, cancelled picker, unreadable files, quota exhaustion and the 4,000-file cap show truthful, recoverable statuses.

## 3. Encrypted provider-key vault

### Security architecture

- Use a versioned vault envelope stored in chrome.storage.local; only ciphertext, salt, IV, KDF parameters and non-secret metadata persist there.
- Encrypt each provider credential with Web Crypto AES-256-GCM. Derive a wrapping key from a user-created master passphrase using PBKDF2-HMAC-SHA-256 with a unique random salt and a device-benchmarked work factor. Use a fresh cryptographically random 96-bit IV for every encryption. Store the format version and algorithm parameters with the envelope so migrations are possible.
- Do not persist the passphrase or a plaintext master key. Do not claim that a password-protected envelope protects against malicious code already running in the extension context.
- Keep the unlocked key only for the active browser session (using an access-controlled chrome.storage.session broker or short-lived worker memory), then auto-lock after inactivity and on browser restart. A convenience "remember me" mode must not silently store the master key in plaintext or wrap it with a key stored beside it.
- Provider pages request one named credential through a validated extension message. The vault broker verifies the sender and returns only the credential required for that provider action. No secret may be written to the DOM, logs, analytics, crash reports or AI context.
- Show a per-provider status, last-verified time and explicit revoke/remove action. Test credentials with a low-risk request and redact errors.

### Safe migration from the existing plaintext store

1. Inventory every credential key and every read/write caller before changing storage ownership.
2. Offer a migration screen that lists provider names, not secret values.
3. Make an encrypted backup/export before migration, with an explicit reminder that the recovery passphrase must be retained separately.
4. Encrypt a copy, decrypt it in memory and compare it to the existing value before marking the provider migrated.
5. Update provider callers to request credentials from one vault broker.
6. Delete the old plaintext key only after all callers are migrated and the ciphertext round-trip has passed. If anything fails, keep the prior key and show an actionable error.
7. Keep rollback available for one release, but never restore plaintext silently.

### Unlock experience

- The user creates one master passphrase once. On later pages during the same browser session, the vault remains unlocked for the configured idle window, so the user does not re-enter each provider key for every mini-app.
- On a new browser session or after lock, ask for the vault passphrase once—not each individual provider key.
- Explain clearly that losing the master passphrase without a separate recovery copy makes the encrypted credentials unrecoverable.
- Provide a "lock now" action and an auto-lock setting. Default auto-lock should be conservative and tested on the low-memory Chromebook.

### Acceptance tests

- Plaintext secrets are absent from chrome.storage.local after successful migration.
- No secret appears in backup JSON, console output, telemetry or error text.
- Tampered ciphertext, wrong passphrase, invalid IV, unsupported format version and storage quota failures fail closed.
- Worker suspension, page navigation and opening a second mini-app do not cause unnecessary re-entry while the session remains unlocked.
- Browser restart and explicit lock require one vault unlock.
- Import/restore never overwrites existing credentials without a per-provider preview and explicit user approval.

## 4. Automatic encrypted backups and uninstall/reinstall recovery

- Add an explicit opt-in. The user chooses the Drive account and destination; the extension must not upload anything by default.
- Back up supported settings and the encrypted vault envelope, never plaintext credentials, passphrases or decrypted key material.
- Use the narrowest practical Google Drive OAuth scope. Prefer an app-owned backup folder or app data location over broad Drive access; confirm the selected storage model before implementation.
- Encrypt locally before upload. Include a versioned manifest, timestamp, app version, integrity hash and ciphertext. Verify the uploaded object by reading its metadata and checking its checksum/size.
- Schedule a bounded snapshot (for example, daily) with chrome.alarms only after opt-in. Keep a small rolling set (for example, the latest seven verified snapshots) and never delete the only known-good backup.
- Show last successful backup, next scheduled attempt, account/destination, quota errors and restore test result. Do not display a green success state until the uploaded backup has been verified.
- Offer a manual export and restore test even when Drive is unavailable.

### Reinstall detection limits

An extension cannot execute after it has been uninstalled and cannot reliably notify the user at the moment of deletion. On a later installation, it can check for a prior backup only after the user reconnects the same Drive account. If a verified backup is found, show **"We found an encrypted My Launcher backup"** and offer restore. If none is found, say **"No connected backup was found"**—do not claim that an earlier installation existed or that data is recoverable.

### Acceptance tests

- Opt-out means no Drive network request and no scheduled alarm.
- Uploads contain only ciphertext and non-secret metadata.
- Interrupted upload is not counted as a successful backup.
- Older snapshots remain available until a newer snapshot is verified.
- Reinstall with matching Drive account/passphrase discovers and restores; no backup or wrong account yields a truthful empty state.
- Restore previews schema/version and affected settings before applying.

## 5. Whole-dashboard Focus Mode

- Add one global toggle on Home and a keyboard shortcut. Escape exits focus mode.
- Collapse the sidebar and hide configurable dashboard distractions (weather, mini-app suggestions, recent tabs, assistant orb and non-essential widgets) while keeping the current task, notes and chosen work panel.
- Offer a simple focus timer (25/50/custom minutes) and a pause/resume control. Timer state is local and should survive a tab refresh without relying on a continuously running timer.
- Pause wallpaper animation and defer non-essential polling while focus mode is active. Do not block websites, restrict device controls, or collect productivity telemetry.
- Respect reduced-motion preferences, visible focus outlines, screen readers and touch-sized controls.
- Keep the existing Claude Workbench chat focus toggle separate; the dashboard toggle must not change or reset the Workbench state.

### Acceptance tests

- Enter/exit by mouse, keyboard and touch; Escape always exits.
- The active work panel remains usable at 1366×768 and narrow mobile widths.
- State survives refresh and restores the prior dashboard layout on exit.
- Timer handles tab suspension/reopen without double counting.
- No browser history, website activity or keystrokes are collected.

## Suggested delivery order

1. **Cleaner correctness & docs:** clarify Copy to Review semantics, protect extension/project directories, add safety regression coverage.
2. **Vault foundation:** inventory credentials, define message contract, implement encrypted envelope and unlock tests.
3. **Vault migration:** migrate provider-by-provider with compatibility/rollback and remove plaintext only after verification.
4. **Encrypted backup:** opt-in Drive connection, version retention, backup verification and reinstall detection.
5. **Dashboard Focus Mode:** ship independently of the security-sensitive vault work, with keyboard/accessibility tests.
6. **Chrome Web Store readiness:** complete permission review, privacy disclosures and listing assets before public submission.
