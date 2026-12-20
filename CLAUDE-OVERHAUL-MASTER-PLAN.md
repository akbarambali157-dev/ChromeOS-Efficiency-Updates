# ChromeOS Efficiency Updates — Master Consolidated Execution Plan

**Audit date:** 19 December 2026  
**Repository:** `akbarambali157-dev/ChromeOS-Efficiency-Updates`  
**Default branch:** `main`  
**Verified main baseline at redesign branch creation:** `d688567c33792e5f8fc4e38533f1f48f68b2622a`  
**Manifest:** 5.8.1 · Manifest V3 · minimum Chrome 103  
**Plan status:** Consolidated backlog; implementation status is recorded per phase below. This document supersedes older overlapping task lists for execution order, but preserves them as reference material.

## 1. Audit summary

The repository is not starting from zero. The home dashboard refresh and interactive tutorial code are already on `main`; the Claude Mini App has a substantial coding workspace, project/context tools, AI Team, Research, Creative/Reference/Recreation tools, Video Studio, and structured Markdown chat; and the mini-app platform has 40 locally bundled apps. The outstanding work is a combination of finish-and-verify tasks, genuine missing surfaces, larger roadmap milestones, and cleanup of stale PRs/specifications.

### Current evidence snapshot

| Area | Verified state at this audit | What that evidence does not prove |
|---|---|---|
| Main source | HEAD `d688567c33792e5f8fc4e38533f1f48f68b2622a`, after the consolidated requirements and validation-path updates on 19 December 2026 | No screenshot-based Chromebook/mobile acceptance was performed in the redesign implementation turn |
| Main CI | Mini-app validation #577 passed on main `d688567c33792e5f8fc4e38533f1f48f68b2622a`, with 48 successful steps | Does not prove live provider calls, browser interactions, or device performance |
| Pages deployment | Deployment #253 was queued for main `d688567c33792e5f8fc4e38533f1f48f68b2622a` at the last known check | A successful deployment is not an extension install/device test |
| 33-feature Claude ledger | 19 with merged/implementation evidence; 12 partial/re-audit; 2 audit-required | None are acceptance-certified solely by this ledger |
| Smart workspace suggestions | PR #60 merged | Chromebook/mobile visual QA still needed |
| Structured chat output | PR #61 merged; safe Markdown rendering | Feature 28 remains partial: tables, task/data cards, artifact layouts still need work |
| Mini-app catalogue/runtime | 40 unique apps and 28 extended handlers pass the registry/runtime contract validator | The saved 40-app manual checklist has 56 unchecked boxes; full app-by-app QA is not evidenced in the file |
| AI Workspace 4.0 | The implementation/spec describe provider, editor, AI Team, research, GitHub, Supabase and Video Studio capabilities | The saved 4.0 QA checklist has 55 unchecked boxes; live provider and device verification remain incomplete |
| Home/tour | PR #63 improved the previous Home styling, tutorial recovery and initial shared tokens. This redesign batch replaces the old Home composition, reorganizes settings and extends shared-system use to both mini-app store surfaces. The tutorial's richer animated visual walkthrough is deliberately deferred. | Visual screenshot review, touch testing and actual Chromebook/mobile acceptance are still outstanding |
| Open PRs | Zero open PRs after reconciling and closing #13, #14, #28, #30, #31 and #45; Issue #12 remains open for planned Video Studio work | Old branches were retained for historical evidence, not force-deleted |\n| Current main failures | Latest Mini-app validation #576 passed and Pages deployment #250 passed | This is not proof that no user-facing runtime bugs exist |

**Status vocabulary:**  
- **Implemented:** code is present in the current main line or a clearly identified merged PR.  
- **Partial:** a real first slice exists, but the planned scope is broader.  
- **Verify:** implementation exists but meaningful interaction/device/provider evidence is missing.  
- **Gap:** the expected user-facing capability is not established in current main.  
- **Deferred:** deliberately not part of the near-term phases.

## 2. Execution order — phases

Phases are grouped by the product area that should be completed and reviewed together. Within each phase, tasks should be delivered in small commits/PRs with focused tests. The phase is not complete until its acceptance gate is met.

### Phase 0 — Master-plan governance, old PR reconciliation and release map

**Status:** COMPLETE (19 December 2026). All six PRs identified in the audit were individually reviewed, commented on and closed; unique scope is preserved below and/or in the phase backlog. The two useful documentation PRs are now on main. Do this maintenance at each future audit rather than reopening stale branches.

1. Make this file the execution source of truth. Keep older specifications as references; do not maintain multiple competing “next task” lists.
2. Reconcile the six open PRs before using their branches:
   - [PR #45 — main-chat project-folder tools](https://github.com/akbarambali157-dev/ChromeOS-Efficiency-Updates/pull/45): branch is stale/dirty against current main. Main already contains project-tool integration tests and runtime adapters. Compare the unique code delta; do not merge the PR as-is.
   - [PR #31 — Claude workspace accessibility landmarks](https://github.com/akbarambali157-dev/ChromeOS-Efficiency-Updates/pull/31): contains a useful, apparently unique skip link, semantic focusable `main` landmark and visually hidden page heading. These changes are absent from current `claude-app.html`; port them onto a fresh branch, review IDs/landmarks and run accessibility contracts.
   - [PR #30 — Claude Mini App features 6–10](https://github.com/akbarambali157-dev/ChromeOS-Efficiency-Updates/pull/30): substantial changes overlap later merged work. Compare only unique functionality against main; do not merge the old branch wholesale.
   - [PR #28 — approved Claude UI overhaul plan](https://github.com/akbarambali157-dev/ChromeOS-Efficiency-Updates/pull/28): the detailed approved plan exists on the PR branch but not as a main-branch file. Its requirements have been distilled into these phases. Decide whether to close it as superseded or preserve/merge it after removing duplicate planning; no blind merge.
   - [PR #14 — HTTP 200/provider and AI Team implementation](https://github.com/akbarambali157-dev/ChromeOS-Efficiency-Updates/pull/14): many shared files differ from current main and the branch is dirty. Audit only unique response/provider fixes; retain current main's shared provider/response tests. Do not merge the stale branch as-is.
   - [PR #13 — architecture framework](https://github.com/akbarambali157-dev/ChromeOS-Efficiency-Updates/pull/13): framework document is branch-only and its roadmap version sequence conflicts with the older Creative Library roadmap. Review and adopt the contracts selectively; do not merge the old branch wholesale.
3. Reconcile [Issue #12 — Video Studio Evolution](https://github.com/akbarambali157-dev/ChromeOS-Efficiency-Updates/issues/12) with Phase 8 below. Its one-hour user testing/review gate is retained.
4. Agree one version map before any manifest bump. Proposed sequence for planning only: 5.8.x finish current home/UX and verification; 5.9 Shared Knowledge Foundation; 6.0 Agent Orchestrator + Unified AI Core; 6.1 Project Memory, Research Notebooks and Personal Wiki; 6.2 Learning System + approval-bound Developer Workspace; 7.0 Unified Productivity Environment. This intentionally resolves the newer architecture framework's order; the older roadmap calls 5.9 the Agent Orchestrator and 6.0 the Unified AI Core. Record the final decision before release numbering changes.
5. Review obsolete branches and remove them only after their unique commits have been accounted for. Do not delete branches first.

**Acceptance gate:** each open PR has a documented keep/port/close decision; unique changes are either salvaged or deliberately rejected; one version map and one backlog are authoritative.



#### PR reconciliation completed — 19 December 2026

All six audited open PRs were closed with an individual disposition comment. None was blindly merged.

| PR | Decision | Cross-check result / retained scope |
|---|---|---|
| #45 Main chat project-folder tools | Closed as superseded | Current main already has bounded main-chat tool calls, project-folder status/list/read/search, proposal cards, approval-gated writes, runtime adapters and stronger tests. Its stale snapshots were not merged. |
| #31 Claude accessibility landmarks | Closed; unique work retained for Phase 4 | Current main lacked a skip link, focusable semantic `main` landmark and visually hidden H1. Port these specific changes fresh against current HTML; keep its regression test concept. |
| #30 Claude features 6–10 | Closed as superseded | Project/context task and notes flow, AI Team progress, Research safeguards, Creative sorting, Reference selection, shared loader, nested file tree/search and conversation-scoped drafts were cross-checked against current main and its tests. |
| #28 Approved Claude UI overhaul plan | Closed after preservation | Full approved 31-item specification is now preserved on main in `CLAUDE-MINIAPP-UI-OVERHAUL-PLAN.md`; the consolidated execution plan remains authoritative. |
| #14 HTTP-200/provider and AI Team implementation | Closed as superseded | Current main contains HTTP-200/empty/error normalization, bounded continuation, model-specific effort, reviewed AI Team implementation and corresponding regression/contract checks. No stale shared-file merge. |
| #13 Architecture framework | Closed after preservation | The framework is now preserved as `ROADMAP-ARCHITECTURE-FRAMEWORK.md`, updated to the current baseline and reconciled delivery order. |

- PR status after this reconciliation: **0 of the six audited PRs remain open**.
- Old branches were retained as historical audit evidence; they were not force-deleted.
- The open Video Studio Issue #12 is not a PR and remains a valid Phase 8 work item. Its QA gates and scope remain in the master list.
- Unique Phase 4 accessibility work from PR #31 is explicitly retained as an implementation task; it is not incorrectly marked complete.

### Phase 1 — Home screen and global launcher

**Status:** Previous Home fixes merged in PR #63. The complete structural Home redesign and settings reorganization are merged in [PR #64](https://github.com/akbarambali157-dev/ChromeOS-Efficiency-Updates/pull/64), with shared mini-app frame styling completed in [PR #65](https://github.com/akbarambali157-dev/ChromeOS-Efficiency-Updates/pull/65). Screenshot/device acceptance remains open; Phase 1 is not certified complete.

1. Visually inspect the redesigned home dashboard at the target 1366×768 desktop/Chromebook size and a narrow phone viewport.
2. Verify the redesigned greeting/clock/search/workspace hierarchy, primary shortcuts, separate task/note areas, browser/session utilities and grouped settings navigation.
3. Verify user-hidden sections remain hidden; ensure the dashboard grid does not bring back hidden cards.
4. Check sidebar collapse/expand and mobile drawer, installed mini-app links, active states, focus rings and return navigation.
5. Test personalization controls, named theme swatches, theme timing, wallpaper/collections, motion, accent colours, density, contrast, text size and persisted layout settings.
6. Check no clipped menus, overlapping controls, horizontal overflow, too-small touch targets or accidental scroll traps.
7. Capture before/after screenshots and record device, viewport and theme. Decide whether the 5.8.2 candidate is justified only after visual acceptance.
8. **Global discovery:** verify search/command entry, keyboard shortcut, action names, recent searches, filters, preview/jump-to-source and no-result states. The intended long-term search scope includes conversations/messages, projects, files, Reference Lab items, Artifacts, research and AI Team outputs; do not claim an index or data source is searchable until it is actually connected and permission-filtered.
9. Validate installed mini-app discovery, category/filter/favourite/recent entry points and a consistent return path from every app/workspace. Keep secondary personalization controls discoverable without dominating the first screen.

**Implementation status:** PR #64 is merged to main at `41d692c7b62e88bf2972bdefa26790081be989dc`; all 108 pre-existing Home IDs were preserved and the source audit found no unresolved static selectors across the 14 checked Home scripts. **Acceptance gate still open:** confirm primary tasks, preferences, saved settings and hidden sections on desktop and narrow touch layouts; record screenshot/device findings; do not version-bump based only on CI.

### Phase 2 — First-run tutorial and interactive Guide

**Status:** Implementation improvements merged in PR #63; browser/device walkthrough and accessibility acceptance remain open. Phase 2 is not certified complete.

1. Test first-run auto-start and completion persistence; verify the Guide button reliably reopens the tour.
2. Walk every step: welcome, navigation rail, search/quick actions, shortcuts, workspaces, sessions, notes/tasks, settings and completion.
3. Test Next, Back, Skip, Finish, spotlight positioning and live-action progression.
4. For action-driven steps, verify users can perform the action or use the explicit Next escape hatch; the tour must not become stuck if a target is hidden or unavailable.
5. Check focus management, keyboard-only use, Escape behavior, screen-reader names, small-screen positioning and reduced-motion behavior.
6. Verify the tour does not accumulate duplicate hint/spotlight nodes after repeated open/close/replay.
7. Ensure illustrations and progress states describe real UI features and do not imply capabilities that are absent.
8. Add optional, contextual first-use tips for attachments, context selection, Research, project folders, reviewed file changes and exports. Tips must be dismissible, replayable from Help/Guide, and must not restart the mandatory first-run tour.
9. Keep onboarding concise: do not force provider setup or optional workspace configuration before basic launcher navigation works. Show provider setup only when the user enters an AI capability that needs it.

**Implementation status:** the tutorial recovery and keyboard changes merged in PR #63. **Acceptance gate still open:** verify first-run, replay, skip, back, live interactions and reduced-motion paths in a browser; confirm no stuck overlay/focus issue; record manual desktop and mobile results.

**Deferred visual enhancement:** the user asked for more memorable tutorial storytelling, animated UI previews and eye-catching feature spotlights, but explicitly chose to defer that work during this repository review. Do not add that animation pass to the current Home/store redesign. Keep it queued for a separate tutorial-focused phase after the current review.

### Phase 3 — Shared design system, navigation language and micro-interactions

**Status:** Initial tokens/primitives and Home/Claude adoption merged in PR #63. PR #64 applies the shared system to Home, the internal Mini-app Store, workspace shell and public catalogue token adapter. PR #65 loads the same system into the sandboxed app frame so all 40 bundled mini-app screens inherit the active semantic theme, surface, control, focus and reduced-motion tokens. Individual app information architecture has not been redesigned; visual/accessibility acceptance remains open.

1. Inventory and reconcile design tokens across launcher, Claude Mini App, workspace panels and 40 mini-apps. Avoid a blanket CSS rewrite.
2. Standardise typography, spacing, surface hierarchy, borders, semantic colours, radii, icon families and responsive breakpoints.
3. Define shared control states: default, hover, focus-visible, pressed, selected, disabled, loading, success, warning and error.
4. Standardise buttons, selectors, dialogs, toasts, tabs, cards, lists, toolbars, status labels and empty states.
5. Use restrained transitions; respect `prefers-reduced-motion`; avoid continuous/high-cost animation on the 2 GB target.
6. Review light and dark themes, high contrast, keyboard focus and touch target sizes.
7. Add visual regression/contract coverage for shared components and preserve existing DOM IDs and storage formats.
8. Cover dialog/drawer opening and exit, directional menus, tab indicators, copy/save/export feedback, drag/drop affordances, loading skeletons, safe optimistic states and stable chat scrolling. Optimistic UI is permitted only for reversible actions and must roll back on failure.
9. Define a consistent component contract for icons/icon buttons, dropdowns, menus, tooltips, badges, status indicators, file/message/context cards, toasts and empty/error/loading states. Keep labels and status meaning understandable without colour alone.
10. Apply layout reflow rather than shrinking desktop columns on tablet/mobile: navigation drawer, context sheet, fixed composer, touch-friendly action menus, file explorer drawer and safe-area spacing. Avoid nested scroll traps.
11. Use the existing theme catalogue as the palette source. Test all light themes as well as dark modes; avoid hard-coded borders/text that disappear or lose contrast when theme changes.

**Implementation status:** PR #63 established the initial shared tokens; PR #64 extended semantic roles and applied the system to Home and both catalogue surfaces; PR #65 added the shared stylesheet to `app-frame.html` and semantic component overrides to `app-frame.css`, applying those shared roles inside the 40 sandboxed mini-app screens. App-specific workflows and information architecture remain app-owned. **Acceptance gate still open:** verify light/dark themes, keyboard focus, contrast, reduced motion, responsive layouts and cross-surface consistency; preserve existing app/data contracts.
#### Global personalization, Theme Store and adaptive soundscape extension — PR #66 active

**Status:** Implementation is present on phase1-reference-led-homepage; full CI passed on the previous integration checkpoint. The latest cross-surface styling/test-contract refinement requires one final CI run. This extends Phase 1/3; it is not a new product roadmap phase.

- Load the shared design system and soundscape controller across all 14 extension HTML surfaces. The sandboxed app frame continues to receive visual theme and sound settings through the existing parent-to-frame message; it does not load the privileged theme engine directly.
- Hydrate global theme, custom accent palette, wallpaper, density, text size, contrast, motion, corner radius, surface treatment, shadow depth and font preferences from extension storage on all regular pages.
- Extend the shared component contract to common cards, panels, fields, buttons, navigation surfaces, focus states and reduced-motion behavior. Preserve each page’s information architecture and page-specific layout.
- Add a Themes view as a sibling tab inside the existing Mini-app Store. It provides five local theme packs: Overworld, Terminal Afterdark, Ocean Drift, Arcade Pulse and Quiet Paper. Packs are installable/removable local records; applying a pack sets global theme, wallpaper, interface style and its sound profile. Theme visuals are drawn with local CSS/SVG; no remote theme code or imagery is executed.
- Add the original Overworld block-built wallpaper and green/sky palette. The art is a new geometric voxel-inspired scene, not copied Minecraft artwork or textures.
- Add optional, independent sound controls for keyboard, browser interaction and adaptive ambience, with master/ambient/key volume sliders, profile selection, media-aware ambient pause and explicit key/ambience preview. Sounds are generated locally through Web Audio and are disabled until the user opts in.
- Automatic sound profiles recognise casual browsing and coding contexts, including the built-in Claude coding workspace, code playground/JSON tools, Codespaces and supported browser IDE domains. Key handling classifies event types only; typed content is not collected or transmitted. Site sound injection is registered only after opt-in, uses the existing scripting permission/host access, and is removed when the setting is disabled.
- Persist global UI/audio preferences and installed theme-pack IDs in the existing local backup/restore path. Keep the app-frame sandbox boundary and CSP unchanged; no new dependency, manifest permission, external audio file, network request or remote JavaScript is required.

**Regression coverage:** add dedicated Theme Store and soundscape tests, expand Home settings and all-page shared-theme tests, and run them through the existing Mini-app validation workflow. Automated CI does not prove actual generated sound quality, user-gesture behavior, ChromeOS device performance, or visual acceptance on a real Chromebook.

**Still required before release:** actual Chrome extension screenshot/interaction review at 1366×768 and a narrow touch viewport; light/dark theme and custom palette review across Home, assistant, coding workspace, app store and a representative mini-app; confirm sound starts only after opt-in/user gesture, stays muted in background, respects active site media, and automatically changes profile when switching between browsing and coding environments. Do not merge or version-bump solely on automated CI evidence.




### Phase 1–3 implementation checkpoint — merged 19 December 2026

- **PR #63** merged to main at `e579443cec27ce54cf1465d3ebf0961fe90782d4`.
- Source head: `4f51bdc5517e796e429fdff7dce3f608e5e43f00`.
- GitHub Actions Mini-app validation **#575 passed** on that exact PR head: 48-step workflow, including the existing Stage D.1 contract, new tutorial accessibility/recovery test, new shared design-system/theme test, Claude workspace tests and 40-app runtime/registry validation.
- Home screen: hard-coded white borders replaced with selected-theme panel borders; hover lift is restricted to hover-capable pointer devices; Settings summary focus and minimum touch area strengthened. Existing dashboard hierarchy/grid remains intact.
- Tutorial: Next remains available during interactive steps; hidden/missing targets show a fallback; Escape dismisses even when a spotlight target is focused; focus is restored; long/small screens have internal card scrolling; reduced-motion handling now covers pulsing/caret effects.
- Shared design system: added `new-tab-launcher/design-system.css`, shared spacing/radius/control/surface/text/border/focus/motion tokens and reusable card/toolbar/field/button/status primitives. Loaded on Home and Claude, and applied to high-use Home and Claude cards/controls. This is the initial shared-system adoption, not completion of the future 40-mini-app consistency pass.
- Files touched: `new-tab-launcher/design-system.css`, `new-tab-launcher/newtab.html`, `new-tab-launcher/claude-app.html`, `new-tab-launcher/competitive-home.css`, `new-tab-launcher/onboarding.js`, `new-tab-launcher/onboarding.css`, `scripts/test-onboarding-accessibility.mjs`, `scripts/test-design-system.mjs`, and `.github/workflows/mini-app-validation.yml`.
- **Still pending device/user acceptance:** screenshots and interaction pass at 1366×768 and narrow mobile widths; light and dark theme review; tutorial first-run/replay/skip/back/target-step walkthrough by keyboard and touch; actual Chromebook performance check. CI does not certify these.
- No manifest version bump or new runtime dependency/permission was added.

#### Home and Mini-app Store redesign checkpoint — 19 December 2026

- [PR #64 — Redesign Home and unify mini-app store surfaces](https://github.com/akbarambali157-dev/ChromeOS-Efficiency-Updates/pull/64) merged at `41d692c7b62e88bf2972bdefa26790081be989dc`; tested head `9809eed8ca47064dccdad8bfc0efb778df4de0cb`.
- GitHub Actions Mini-app validation **#582 passed** on the final PR #64 head with **49 successful steps and no failed steps**. Main-branch validation **#583 passed** on merge commit `41d692c...`.
- Home is restructured around greeting/clock, search, workspace context and a responsive dashboard; shortcuts, browser tools, tasks, sessions and notes have clearer separate roles. Settings now has seven anchored groups, and theme swatches include readable names.
- Source audit confirmed **all 108 pre-existing Home HTML IDs remain** and no static ID selectors across 14 Home scripts were left unresolved. The existing Home settings, backup, workspace, task, notes and shortcut bindings were not renamed.
- The internal Mini-app Store and restricted workspace shell load the shared design system. The public catalogue mirrors its semantic token values with a local adapter appropriate to its separate static deployment root. Catalogue and app-install logic were not changed. The public marketplace deployment on the PR #64 merge commit reached Vercel production `READY`.
- The richer tutorial animation/storytelling pass (animated previews, spotlight transitions and guided feature demonstrations) is **deferred by user request** and is not included in PR #64. Existing tutorial behavior remains unchanged.
- [PR #65 — Apply shared design system inside all mini-app screens](https://github.com/akbarambali157-dev/ChromeOS-Efficiency-Updates/pull/65) merged at `b359445da9d584fcca3f863bf01351680c53bea0`; tested head `473086f05bf70c3e99018bd320b37b6e8ea25465`. GitHub Actions Mini-app validation **#584 passed** with **49 successful steps and no failed steps**. The sandbox CSP, iframe restrictions, parent-to-frame theme message and app data bridge were preserved. Main validation **#585** and GitHub Pages workflow **#255** were queued at checkpoint time; the Vercel public marketplace production deployment for `b359445...` was `READY`.
- **Still pending:** visual review at 1366×768 and narrow mobile widths, light/dark theme checks, touch/keyboard review, actual Chromebook performance and user acceptance. PR #65 supplies a shared visual foundation to every sandboxed mini-app screen; individual app information architecture and workflows remain app-owned.

### Phase 4 — Claude Mini App: chat, composer, output and Artifacts

**Status:** Core chat/composer exists; structured Markdown is a partial implementation; a dedicated Artifacts workspace is not established in current main.

1. **App shell and conversations:** review top bar, project/conversation identity, provider/model/effort controls, conversation list, new/rename/delete, grouping, search, pinning and scroll/draft preservation.
2. **Chat messages:** preserve user text; add or verify safe rendering for headings, paragraphs, lists, tables, quotes, code, math, citations, images, tool output and structured results. Current PR #61 only provides the safe Markdown first slice (headings, paragraphs, lists, blockquotes, fenced code, inline formatting/HTTP(S) links, 24k display cap).
3. **Message actions:** verify copy, regenerate/retry, continue, revise, export and save-to-project where supported. Actions must be touch-friendly and never disappear behind hover-only affordances.
4. **Composer:** multiline behavior, Enter/Shift+Enter, draft restore per conversation/project, attachments, progress/error/remove states, paste/drag-and-drop where supported, context selection and send/stop lifecycle. Stopping must preserve draft and partial output.
5. **Output layouts:** add bounded table rendering, data/result cards and structured plan/task/report layouts; fall back to readable text when a type is unsupported. Avoid untrusted HTML insertion.
6. **Dedicated Artifacts workspace (Feature 12):** define artifact record schema and ownership; create/list/open/edit/preview/copy/download/save/version/restore. Type-specific views for document, Markdown, code, HTML, table/data, report, plan and image. Store origin conversation/project and provenance. Keep large artifacts out of an overlong chat scroll.
7. **Settings UX:** group General, Appearance, AI & models, Chat, Files/workspace, Research, Projects/context, Privacy/data and Advanced; include search, immediate feedback, reset confirmation and useful invalid/disconnected states.
8. **Accessibility (retained from closed PR #31):** port its unique skip link, focusable semantic `main` landmark and visually hidden H1 through a fresh branch and CI. Current main's Claude workspace HTML still uses a `section` for its main workspace and has no skip link/semantic main landmark.
9. **Conversation management:** group history into Today, Yesterday, Previous 7 Days and older buckets; provide title/content search, pin/bookmark, inline rename, confirmed delete, contextual actions and bulk selection where practical. Preserve scroll position and project context during navigation; include loading, empty and no-results states.
10. **Message-level continuity and actions:** expand/collapse long user prompts, expose attachment metadata, and offer only supported actions (copy, edit, retry/regenerate, continue, revise, export, save to project/files, report issue). Add timestamps only when the timestamp is real. Preserve the original prompt during edit/retry and retain important partial output.
11. **Composer modes:** Chat, Code, Research and Creative may be contextual input/tool presets, not separate engines or hidden model changes. User must be able to override them. Show context usage only when measured/available; distinguish selected files from successfully loaded/packed context.
12. **Draft and attachment lifecycle:** preserve cursor/selection and drafts per project/conversation; attachments need selected/reading/ready/error/uploading/removable states. Enter/Shift+Enter behaviour must be clear/configurable. Stop must not erase drafts or partial response. Paste/drag-and-drop are included only where the browser and file path support them.
13. **Artifact data contract:** artifact IDs, schema version, title/type, origin conversation/project, created/updated timestamps, version lineage, verification state and bounded content/reference pointer. The artifact list should link to a preview/editor appropriate to document, code, HTML, Markdown, table/data, report, plan or image. Do not duplicate large binary assets or mark generated outputs verified without actual review.
14. **Editor extensions (conditional):** syntax highlighting, line numbers, find/replace, bracket matching, tabs, dirty markers, read-only protected mode, word wrap, fullscreen and language detection are candidate improvements only after a measured memory/bundle audit. Do not add a heavy editor simply to tick this list.

**Acceptance gate:** common chat/composer paths, safe output rendering and Artifact lifecycle are tested; long output remains usable; settings save/load correctly; keyboard/touch navigation is complete; no claims of unsupported media/artifact features.

### Phase 5 — Projects, Context Inspector, Task Center and Coding/File Workspace

**Status:** Project/context inspector, project tasks, files and review safeguards are implemented; full lifecycle/device acceptance is still open.

1. Verify project create/open/rename/delete/switch/reopen, per-project conversations, notes, instructions, recent files and persistence.
2. Recheck Context Inspector's shared packing calculation: active-file priority, full/partial/omitted/excluded/empty files, character budget, metadata inclusion and conversation history/title/ID. Ensure selected sources are not described as used unless actually packed into the request.
3. Extend Task Center deliberately: stable task ID, title, completion/status, priority, due date, ordering, edit/delete, overdue/today filters, persistence and dashboard integration. Current project task data supports title/done/priority/createdAt; due-date lifecycle is not demonstrated.
4. Verify project-folder connect/list/read/search, safe relative paths, size/count/depth bounds, copy-only import, collisions, project isolation and consent.
5. Verify file create/edit/import, editor dirty-state, preview, multi-file proposal review, per-file apply/reject, stale-baseline protection, persistence rollback and undo.
6. Preserve explicit approval before file writes; never execute user files/terminal code inside the extension.
7. Verify Markdown/CSV/JSON preview and restrictive sandboxed HTML preview; test oversized/unsupported content and cleanup.
8. Recover interrupted edits and proposals accurately after reload, project switch and storage failures.
9. Complete keyboard/touch/reduced-motion and small-screen treatment for file tree, editor, diff and context drawers.
10. Project workspace should expose name/description/instructions, files, conversations, references, Artifacts, tasks, activity and settings, with shortcuts to the most-used resources. Project-scoped data must not leak across projects.
11. Context Inspector statuses should distinguish ready, partial, unavailable, unsupported, approaching-limit, truncated and too-large; show source/type/availability and preview/open/remove-from-this-request without deleting the original. State clearly whether a source was selected or actually packed into the model request.
12. File tree acceptance includes create folder, rename, delete confirmation, copy path, refresh/reveal, extension-aware icons, modified/active state, search/type filters, collapsible directories, resizable panels and touch-safe contextual actions.
13. Preserve encoding/line endings where possible. Detect stale files since the assistant read them; invalidate review/approval when repository, branch, path or file baseline changes. Record per-file success/failure and offer recovery after partial writes.
14. Text/code/Markdown/image/PDF preview support is format- and size-bounded. HTML must remain sandboxed; unsupported/large content must produce a clear fallback without attempting unbounded parsing.

**Acceptance gate:** project isolation and context packing are tested end-to-end; tasks/files/reviews survive reload; unsafe paths and stale proposals are rejected; Chromebook/mobile flow is documented.

### Phase 6 — AI Teams, Ida activity, task plans and notifications

**Status:** Team workflows and Ida activity are implemented; the execution label mismatch and richer task/activity surfaces need resolution.

1. Preserve truthful Ida activity: observable current stage, bounded history, elapsed time, hidden-tab timer suspension, completed/failed/cancelled states and reduced-motion fallback. Do not invent reasoning or progress.
2. Test Lead → Reviewer → Integrator/Worker workflows, AI Team progress display, partial outputs, retry limits, cancellation and recoverability.
3. Resolve the confirmed **Parallel mode expectation mismatch**: current code explicitly runs the roles sequentially due to a single-agent concurrency limit, while the 4.0 spec says Parallel mode runs independent analyses concurrently. Either rename/describe the mode as sequential independent analysis or design bounded true concurrency after device/resource review. Never label sequential calls as parallel execution.
4. Clarify cancellation: current design can stop later workflow stages but cannot abort an already in-flight provider request. UI wording must remain accurate.
5. Complete Feature 27 interactive task plans: editable steps, dependencies, approval boundaries, resumable state, stage result/error and clear distinction between planned vs executed actions.
6. Distinguish the existing bounded work timeline from a notification centre. Add actionable persistent notices for interrupted writes, unsaved work, provider disconnection and recoverable failures; avoid stacking/dismissing critical notices.
7. Provide run history and saved summaries without exposing private chain-of-thought.
8. Team dashboard requirements include team purpose, member/agent role, model/provider, task assignment, selected shared context, configuration and run history. Stage cards must reflect actual request and stage state, not inferred internal reasoning.
9. Support comparison of team contributions: agreement, disagreement, missing information, unique findings, reviewer concerns and final synthesis. Allow pause/resume/cancel/retry failed member/re-run stage/edit assignments/export only where supported by the runtime.
10. Task Center is distinct from the execution timeline: list active, paused, completed, failed and needs-attention work, with links to owning project/conversation and an available recovery action. Show a persistent notice only when attention is genuinely required.
11. Ida should present actual task description, current observable operation, elapsed time, completed observable stages and supported controls. Map idle/generating/researching/writing/finalizing/completed/failed/cancelled only to real states. No invented percentages, hidden reasoning, or false progress.
12. Toasts are for short-lived events (save, copy, export, setting change); persistent notices are for unsaved work, interrupted writes, failed operations, provider disconnects and recoverable background tasks. Avoid notification stacking and do not auto-dismiss critical errors.

**Acceptance gate:** mode labels match actual execution; retries/cancel/partial completion are honest; task plans are editable and approval-gated; notifications distinguish persistent attention from transient toast.

### Phase 7 — Research, evidence and Reference Lab

**Status:** Search/retrieval and Reference Lab exist; end-to-end research synthesis remains a genuine product gap.

1. Implement research plan → questions → search → source collection → evidence extraction → synthesis → review → save/export.
2. Track URL, title, retrieved date, publication date when available, source type/access and extracted evidence snippets. Do not invent relevance scores or dates.
3. Link every material report claim to its evidence/source. Show contradictions, uncertainty, unanswered questions and missing evidence.
4. Handle empty results, invalid pages, timeouts, rate limits, malformed results and bounded retries.
5. Treat retrieved pages as untrusted data, separate instructions from source text and render safely.
6. Save a notebook/report into a project with source lineage; reopen and revise without losing provenance.
7. Complete Reference Lab collections, search, select, attach/clear context, metadata boundaries and source reuse. Remove from current context must not delete the original library item.
8. Keep source content opt-in and bounded before provider transfer.
9. Source cards should show title, domain, URL, source type, publication date (when available), retrieved date, access status and only computed relevance values. Provide open, preview, copy URL, save to Reference Lab and remove actions.
10. Report mode should include executive summary, findings, detailed evidence, contradictions, limitations, unanswered questions, conclusion and source links. Switching Chat View/Report View must not discard conversation or sources.
11. Optional visualizations (timelines, comparisons, evidence matrices, topic maps) should appear only when the underlying data supports them. Never render decorative charts as verified evidence.
12. Reference Lab should support collections, saved links/documents/notes/research, tags, recently used/favourites, search and attach-to-project/chat. “Remove from this context” must not delete the library record. Save reviewed answers/artifacts as references with origin and provenance.

**Acceptance gate:** a research task can be completed, source-checked, saved, reopened and exported with citations intact; retrieval-only output is not presented as a completed research report.

### Phase 8 — Creative suite and Video Studio Evolution

**Status:** Creative Library, Recreation Lab and Video Studio exist; interoperability and 5.8 evolution remain.

1. Preserve existing storyboard, scene management, Writers’ Room, project save/load, preview and WebM export.
2. Connect Creative Library references to storyboards/scenes by stable IDs and metadata; do not duplicate binary assets.
3. Define script-to-scene, shot presets, scene descriptions, transitions and production briefs as reviewable proposals.
4. Verify local project compatibility, save/reload, scene editing/reordering, storyboard export, preview and WebM export.
5. Keep preview/export bounded by duration, frame rate, dimensions and memory. Never decode a whole source video into memory.
6. Make the product boundary obvious: WebM export is a silent Canvas animatic; it does not create real gameplay footage, generated images, voice/audio or unrestricted video editing.
7. Preserve user consent and local-only asset handling; test object URL/media cleanup and unsupported codecs.
8. Follow [Issue #12](https://github.com/akbarambali157-dev/ChromeOS-Efficiency-Updates/issues/12) task gates, including user review windows.
9. Make Creative Lab a complete writing workspace rather than a set of isolated prompts: start-writing/brainstorm/story/worldbuilding/characters/outline entry points; project overview, notes, chapters and timeline; spacious editor; selection-based improve/expand/simplify/explain/rewrite/continue actions; draft history, compare revisions, save/export and distraction-free mode.
10. Keep Creative Library assets local by default and connected by stable IDs/metadata. Do not upload binary references just to fill context; require explicit provider/recipient/purpose consent for any future asset transfer. Every advertised output must distinguish a text plan/storyboard/animatic from actual generated media.

**Acceptance gate:** old projects remain compatible; assets remain local unless a clearly disclosed action says otherwise; preview/export is memory bounded and verified on supported browser.

### Phase 9 — Mini-app marketplace and 40-app product QA

**Status:** 40 local apps are registered/implemented and pass registry/runtime contracts; the saved manual QA evidence is incomplete. This redesign batch also updates the internal store and public catalogue to the shared component language without altering app installation or execution semantics.

1. Execute the 40-app checklist by category: Productivity; Research/Learning; Documents/Files; Developer/Data; System/Utilities; Creative Studio; Personal Organisation; Media/Accessibility.
2. For each app verify launch, minimise/restore/maximise/close, local persistence, app-data isolation, empty/error states, limits, import/export and offline disclosure.
3. Test install/reinstall/uninstall retain/delete data, backup/restore, registry/catalogue alignment, offline catalogue caching and sandboxed bridge validation.
4. Test media playback/cleanup, PDF size limits, timer pause-on-hidden, QR network disclosure, voice availability, and the heuristic nature of Accessibility Checker.
5. Standardise the internal store's headings, filters, resource profile, catalogue cards, detail panel, actions and workspace shell around shared components. Keep individual app interiors in later, measured batches; do not load all apps at once.
6. Keep estimate labels honest: displayed RAM figures are engineering estimates, not live per-app process telemetry.
7. Update the 3.8.0 manual QA checklist with actual item-level evidence and failures. Do not mark a whole category done because the registry validates.

**Acceptance gate:** all 40 apps receive recorded launch/interaction/persistence/sandbox tests; failures are fixed or explicitly accepted; offline and resource limits are accurately disclosed.

### Phase 10 — Bugs, failures, regressions and missed expectations

**Status:** Highest cross-cutting risk bucket. No active main CI failure was confirmed in the latest audit, but several expectations and verification gaps remain.

#### Current CI/error state
- Main Mini-app validation #568 passed (46 steps) for `5096dcd...`.
- Pages deployment #237 passed for the same main commit.
- December 3 tutorial branch failures #559, #561 and #565 were in `Test Stage D.1 UI contracts`: the old tests expected the legacy transition token and a literal target-focus call. Compatibility markers/focus behavior were restored; later runs #566 and #567 passed, and main #568 passed. These are resolved CI-contract failures, not confirmed current runtime bugs.
- A non-blocking Node `punycode` deprecation warning appeared in CI. Identify the transitive source and remove/update it when safe; do not treat it as a failing check.
- No failing current main CI run was found. There is no complete browser-driven/real-provider test suite, so this does not mean no runtime errors exist.

#### Confirmed expectation mismatches or missing product surfaces
- AI Team Parallel mode is sequential in current code; the 4.0 spec promises concurrency.
- No dedicated Artifacts workspace is established in current Claude HTML/workspaces; Feature 12 remains a gap.
- No notification centre is established; the current bounded activity timeline is not a full notifications feature.
- Interactive task plans are not fully represented by a standalone plan/task UI; the existing `/plan` toggle is not the whole approved scope.
- Current project task schema does not demonstrate due dates/richer Task Center lifecycle.
- Research is stronger at retrieval than evidence extraction, synthesis, claim-level citations and export.
- Feature 28 is partial: safe Markdown landed, not the approved full range of tables, math, citations, visual/data/artifact cards and type-specific views.
- Current Claude main workspace lacks a semantic `main` landmark/skip link; PR #31 contains a candidate fix to port.
- Live provider, GitHub, Supabase, Video Studio and all 40 app interactions are not verified by static CI alone.

#### Re-audit of older source-audit risks (do not assume each is still a live defect)
- Broad `<all_urls>` host permission: document the reason for each feature and assess optional host permissions without breaking Chrome 103 functionality.
- Provider/GitHub/Supabase tokens are stored in extension-local storage by design; this is not evidence of a leak. Audit least-privilege scopes, disconnect cleanup and exclusions from prompts/logs/diagnostic exports/backups.
- QR Studio sends its payload to an external QR rendering service. Strengthen the confirmation/privacy notice or assess a local implementation.
- Text-to-Speech voice list/selector needs re-audit for asynchronous voice availability and unsupported engines.
- Local media privacy wording, size caps, retention and object URL cleanup need consistent QA.
- Activity timers, service worker lifecycle, cancellation/backoff, large-folder scanning and memory-sampling scalability need repeat-open/close/hidden-tab/large-data tests.
- Classic-script globals and load-order coupling need automated dependency/order checks.
- Accessibility Checker must remain explicitly heuristic; it must not claim WCAG certification.
- Historical diagnostics coverage gaps should be re-audited against the Stage B diagnostics page and current Claude workspace diagnostics before building a duplicate diagnostics centre.

#### Missed expectations and evidence debt
- Home/tour changes are on main, but screenshot review and actual ChromeOS/mobile visual sign-off are not attached.
- Stage B manual QA file records user-reported completion and rough readings (~70k/~40k, units/process attribution unclear; startup estimated 2.4–2.6 seconds) but lacks item-by-item proof, repeatable samples and verified Task Manager process scope.
- `PERFORMANCE-BASELINE.md` still lacks a complete repeatable baseline for current releases.
- `MINI-APP-3.8.0-QA-CHECKLIST.md` currently has 56 unchecked boxes; `AI-WORKSPACE-4.0-QA.md` has 55 unchecked boxes. This means the saved checklists lack documented pass marks, not that the user has never tested any item.
- Older `CLAUDE-MINIAPP-UI-OVERHAUL-IMPLEMENTATION-STATUS.md` includes stale/conflicting 12/33 and 21-not-started claims. Use the reconciled ledger and this master plan instead.
- The 5.8–7.0 version sequence conflicts across older roadmap documents; settle in Phase 0 before assigning release numbers.
- Browser/device automation and screenshot review are absent from the current validation workflow; static CI must not be used as a substitute.

**Acceptance gate:** every reported issue has a current reproduction or is labelled historical/re-audit; real failures have a regression test; expectation mismatches are decided with the product owner; known limitations are user-visible and documented; no P0/P1 remains untriaged.

### Phase 11 — Full Chromebook/mobile, accessibility, performance and release certification

**Status:** Not complete. This is the final gate for the phases above, not something CI can certify.

1. Run the current extension on the target ChromeOS 103 Chromebook and a narrow mobile viewport.
2. Test cold/warm home launch, workspace open/switch, project switching, file import/preview/review, chat send/stop/resume, AI Team modes, Research, Video Studio preview/export, and mini-app launch/close.
3. Record screenshots and device/browser version. Test keyboard-only, touch, focus order, dialogs, Escape, screen-reader labels, high contrast and reduced motion.
4. Collect three repeatable cold and warm timings, idle/active CPU and Task Manager memory samples with row labels/units; test long-session growth and cleanup.
5. Verify backup/restore and project/file persistence after reload; test storage-full/quota/error handling where safe.
6. Run live provider checks using user-authorised test credentials; record provider/model and exact result without exposing secrets.
7. Inspect real GitHub Actions for the exact PR head and ensure no required checks are skipped.
8. Update README, changelog, QA evidence and manifest version only after agreed release gates pass.

**Acceptance gate:** actual target-device and mobile evidence, accessibility review, performance samples, provider checks and full CI are recorded; known limitations are accepted; user release approval is explicit.

## 3. Future roadmap after the near-term phases

These are strategic milestones, not tasks to start before Phases 0–11 are prioritised and their dependencies are satisfied:

1. **5.9 — Shared Knowledge Foundation:** versioned local knowledge records, provenance, tags/relations, retrieval and explicit context packets shared by Creative Library, Research, Projects and AI Team.
2. **6.0 — Agent Orchestrator + Unified AI Core:** bounded stage graph, provider capability/routing, context builder, retries, cancellation, checkpoints, diagnostics and visible tool execution.
3. **6.1 — Project Memory, Research Notebooks and Personal Wiki:** editable project decisions, source-backed notebook answers, backlinks and typed knowledge relations.
4. **6.2 — Learning System + Autonomous Developer Workspace:** source-linked flashcards/review scheduling and reviewed repository inspection → plan → patch → tests → explicit approval → commit/PR.
5. **7.0 — Unified Productivity Environment:** a modular, lazy-loaded dashboard connecting projects, tasks, notes, research, creative work and reminders without a monolithic rewrite.

**Deferred:** remote/mobile approvals (Project Atlas Stage J) and cross-platform evolution (Stage K) stay deferred until core reliability/project workflows are accepted and a separate design/threat-model approval is recorded.

## 4. Execution rules

- Work one phase at a time; within each phase, use small scoped batches with explicit acceptance criteria.
- Start each batch from fresh `main`; do not base work on stale PR branches.
- Create a focused branch, inspect changed files, add/update tests, run the relevant local/static checks available, and inspect the exact GitHub Actions run.
- A successful CI run is not provider, browser, device, performance or accessibility proof.
- For every user checkpoint, report changed files, commit/PR, CI run, manual checks completed and outstanding limitations.
- Do not mark a phase complete just because its code exists or CI is green.
- Preserve Manifest V3, Chrome 103 compatibility, low-memory performance, local-first storage, bounded processing, explicit external transfer consent and human approval for risky writes.
- For Issue #12 task gates, provide the requested one-hour user testing window summary and wait for the user checkpoint before automatically moving to the next gated task.
- Do not bump a release version, merge a risky stale PR, or remove old branches without the required review/approval.

## 5. Source documents retained as references

- [Project Atlas roadmap](PROJECT-ATLAS-ROADMAP.md) — cross-project stages A–K, maintenance, release gates and device acceptance.
- [Competitive redesign and 33-feature reconciliation](COMPETITIVE-REDESIGN-TRACKER.md) — latest 33-feature counts and launcher redesign checkpoint.
- [33-feature Claude status ledger](CLAUDE-33-FEATURE-ROADMAP-STATUS.md) — feature-by-feature implementation evidence.
- [Claude continuation checkpoint](CLAUDE_OVERHAUL_CONTINUATION.md) — detailed technical history, PRs, tests and handoffs.
- [Claude UI overhaul implementation status](CLAUDE-MINIAPP-UI-OVERHAUL-IMPLEMENTATION-STATUS.md) — historical feature work; contains stale counts and is not the source of current totals.
- [40-app manual QA](MINI-APP-3.8.0-QA-CHECKLIST.md) and [AI Workspace 4.0 QA](AI-WORKSPACE-4.0-QA.md) — item-by-item manual acceptance checklists.
- [AI Workspace 4.0 spec](AI-WORKSPACE-4.0-SPEC.md) — capability and limitation statements.
- [Detailed approved Claude Mini App overhaul specification](CLAUDE-MINIAPP-UI-OVERHAUL-PLAN.md) — retained complete 31-item UX acceptance specification (originally PR #28).
- [Roadmap architecture framework](ROADMAP-ARCHITECTURE-FRAMEWORK.md) — retained cross-workspace contracts, privacy rules, provenance, service boundaries and future migration guidance (originally PR #13).
- [Creative roadmap](CREATIVE-LIBRARY-5.6-ROADMAP.md) and [Issue #12](https://github.com/akbarambali157-dev/ChromeOS-Efficiency-Updates/issues/12) — Video Studio and later knowledge/agent/productivity milestones.
- [Performance baseline guide](PERFORMANCE-BASELINE.md), [Stage B manual QA](PROJECT-ATLAS-STAGE-B-MANUAL-QA.md), [Stage C reliability checkpoint](STAGE-C-RELIABILITY-CHECKPOINT.md) and [UI redesign spec](UI-REDESIGN-SPEC.md).

**Source-of-truth rule:** this master plan is the consolidated execution list as of 19 December 2026. The detailed approved UX plan and architecture framework are retained as supporting specifications; they do not override this execution order. Older plans/checkpoints remain historical evidence and detailed specifications; when they disagree on status or order, refresh them against current `main` and follow this document until a newer master plan is committed.


## 6. Phase 3 extension — global customization, wallpaper randomizer, Jukebox and media UI

**Status:** Implemented on draft PR #66; CI run #641 passed 52/52 steps on tested commit `3ad1535a0ef74e2abc21457f4d936e688dc37afb`; final documentation head `cc7a1d0b4ced934be1f9fdc55caa30107a04790a` passed run #642, also 52/52. This is not yet release-accepted: the latest extension install still needs real Chromebook visual/audio testing.

### Implemented scope
- Global theme/design preferences: theme and custom palette, density, type size, contrast, motion, radius, surface, depth and font; bridged to the sandboxed mini-app frame without changing its trust boundary.
- Theme Store remains a tab within Mini-app Store. Current packs: Overworld, Terminal Afterdark, Deep Space, Arcade Pulse and Quiet Paper. Ocean Drift was replaced because the theme set had too much overlap.
- Wallpaper collections combine built-in scenes and locally uploaded images. Images are downscaled and stored in IndexedDB. Rotation is optional, random and avoids repeating the previous pick. JSON settings backup excludes the binary images and strips their references.
- Original local soundscape uses Web Audio. Sound is opt-in; profiles cover browsing, coding, calm and arcade. Coding context includes GitHub, Codespaces, github.dev, GitLab, VS Code web and supported browser IDEs.
- Keyboard sound modes: shared sound, subtle semitone variation (±1/±2) or manually assigned sounds per mapped key; presets are soft, wood, click, bell and muted. Search focus/click has a short sound. No typed value is captured or stored.
- Jukebox extension page is reachable through toolbar popup and Home settings. Local audio is kept in IndexedDB. Player includes play/pause, next/previous, shuffle/repeat, seek/volume, inline title/artist edit, and per-theme soundtrack assignment. Theme soundtrack playback requires a user action; the Jukebox tab must remain open during playback.
- Bottom-left, theme-aware rolling-disc now-playing/finished toast uses local player metadata or website Media Session/audio/video metadata where exposed. Track metadata is best-effort on third-party sites.
- Site dark mode no longer inverts the whole page; it targets light surfaces/text and preserves image, SVG, video and canvas artwork. Dynamic content is observed. Complex sites still need manual review.
- Theme animation timing is less repetitive and reduced-motion is respected.

### Validation
- Added `scripts/test-jukebox-experience.mjs`; expanded Theme Store, soundscape and Home regression tests; wired the new suite into the mini-app validation workflow.
- Run #641: 52/52 successful workflow steps on the tested PR head.
- No browser screenshot, ChromeOS sound-quality, or third-party site compatibility test has been completed in this environment. Keep PR #66 draft/unmerged until user review and manual device acceptance.

### Manual acceptance checklist
1. Install the branch build and review Home/settings/Theme Store/Jukebox at desktop and narrow touch widths.
2. Upload personal photos; create a collection with built-in and personal entries; test random rotation across new tabs and confirm it does not repeat consecutively.
3. Test all keyboard modes, presets, search feedback, coding ambience on GitHub/Codespaces and mute/focus/media-pause behavior.
4. Import local audio, edit metadata, test queue navigation/shuffle/repeat/seek, theme assignment, bottom-left toast and end notification.
5. Review dark mode on representative light sites, native dark sites, image-heavy pages and dynamically loaded content; confirm per-site exclusions still work.
6. Verify backups intentionally exclude image/audio binaries and safely restore built-in settings without broken personal-media references.

**Release rule:** do not merge, bump manifest version or mark Phase 3 device-accepted until the user has reviewed the actual extension and the manual checklist is signed off.


## 7. Phase 3 extension — Vercel mini-app catalogue updates and user notification

**Status:** Implemented on draft PR #66. CI run #653 passed all 53/53 steps on code head `f0c4e1958de3ebc451963ebac1b398d2f0757607`, including the planned-to-live transition regression. The PR remains open, draft and unmerged.

### Production resource source audited
- Vercel project: `chromeos-efficiency-marketplace`.
- Production alias: `https://chromeos-efficiency-marketplace.vercel.app`.
- Latest production deployment audited in this task: READY, main branch commit `fb643694a29aaae486c9a9352038163f69cd6ea0`.
- Published catalogue URL: `https://chromeos-efficiency-marketplace.vercel.app/catalogue/index.json`.
- Catalogue at the audited main source: version `1.3.0`, 40 app entries; catalogue app versions are metadata, not remote executable packages.

### Implemented behaviour
- The extension service worker performs a catalogue check on install/startup and via a bounded six-hour alarm; Home/Store and the extension popup can request a manual check.
- Last accepted catalogue, catalogue version, checked time, pending notice and dismissal key are stored in `chrome.storage.local`. The last validated catalogue is retained when Vercel/network is unavailable.
- Catalogue validation checks the fixed HTTPS Vercel URL, final redirect origin/path, 64 KB response bound, schema version, expected repository publisher, semantic versions, app metadata fields and unique IDs. Older catalogue versions are rejected rather than rolled back.
- The diff detects newly listed live apps, planned apps transitioning to live, per-app semantic version increases and catalogue version changes.
- A theme-aware, accessible, dismissible notification appears on Home and Mini-app Store. The toolbar action icon gets a count badge; the extension popup and Mini-app Store also expose manual update controls and a review summary.
- Store details distinguish Vercel metadata version from code actually bundled in the installed extension. When a newer code version is already included in this extension, users can update the installed record while preserving app-scoped IndexedDB data. When Vercel advertises a newer package not bundled locally, users are told to update the Launcher extension to receive the code.
- Remote catalogue data is never evaluated or injected as JavaScript. Vercel remains a metadata/resource catalogue; executable mini-app code continues to come only from the extension bundle. No new manifest permission or external runtime dependency was added.

### Validation and manual acceptance
- Added `scripts/test-marketplace-updates.mjs`, wired into Mini-app validation. It covers the Vercel source, scheduler/message/badge, notification lifecycle/accessibility, catalogue validation/rollback policy and bundled-code-only installation model.
- The full workflow run #653 passed 53/53 steps on the final feature and test head. The marketplace update, Home, Theme Store, soundscape, Jukebox and existing project/workspace suites all passed; no failed steps.
- Manual ChromeOS UI review, notification timing, real-network offline recovery and any release deployment were not performed in this environment. This branch is not live in Vercel production; the extension feature reaches users only after the PR is accepted and a new extension build is released.
- No production Vercel deployment was attempted or modified in this task.

**Release rule:** keep PR #66 draft/unmerged until the exact-head CI passes and the user reviews the notification and update flow in an installed extension.


## 8. Major extension — Claude Workbench, project-wide agent, Creation Lab, phone companion and connectors

**Status:** Implemented in source on draft PR #66 / branch phase1-reference-led-homepage. Expanded CI suites have been added and must pass on the exact final head before this phase can be called automated-test accepted. No production deployment, manifest version bump or merge has been performed.

### 8.1 VS Code-inspired Claude Workbench

- Reorganises Claude Mini App into a desktop workbench with an activity bar, project/file explorer, editor, resizable AI sidebar, top command search and bottom status bar. The editor shows synchronized line numbers, file/language, cursor position and project file count.
- Adds a command palette (Ctrl+Shift+P) with commands for project files, preflight/preview, labs, phone companion, connectors, AI Team, research, GitHub and notifications; Ctrl+P focuses the project file finder.
- Desktop layout is a responsive CSS workbench. Narrow layouts retain a stacked editor/chat interface and reduced-motion handling.
- This is a deliberate VS Code-inspired interface, not a 1:1 implementation of the VS Code product/engine. The editor remains browser-based; there is no local shell, language-server runtime, IntelliSense extension host or unrestricted local filesystem API. Real development terminals remain available through a user-opened Codespace or external IDE.

### 8.2 Project-wide Claude agent and reliable file operations

- Separates project-wide workspace access from the subset of files packed into the AI prompt. New internal tools list project files, find paths, grep text across unopened/unattached files, read complete supported text files, and create project folders.
- Claude's system instructions explicitly require listing, searching and reading relevant project files before implementation. The tool-call loop supports up to eight bounded calls in one turn.
- Adds coordinated 1–12 file create/edit proposals. Every proposed change shows its current and proposed contents; nothing writes until explicit user approval.
- Before applying, the controller verifies reviewed file baselines, rejects duplicate/unsafe paths, enforces 1 MiB per file and 4 MiB per batch, and serializes writes. If browser storage fails, the in-memory changes are rolled back and a visible error is returned; a stale baseline requires a fresh proposal.
- Secret-like files such as .env, credential/secret files, private keys and PEM files are excluded from AI reading/search and writing. No terminal or unrestricted filesystem permissions have been added.
- Internal workspace APIs are exposed by the active CCApp controller rather than relying on the external-folder adapter. External folders remain a separate, user-connected capability.

### 8.3 Creation Lab and Recreation Lab handoff

- Creation Lab provides a local-first document/story/article/research brief/site plan/code/lesson/outline/creative brief drafting studio. It supports manual editing, export, saved drafts, version history/restore, deletion and optional bounded project context (off by default).
- Local drafts and versions use IndexedDB; generation rejects empty provider responses and never claims a draft was saved until local persistence succeeds.
- Sending a Creation Lab result into a project stages a visible proposal through the same review/approval path as Claude's project-file tools.
- Recreation Lab adds a “Continue in Creation Lab” handoff that carries its experiment plan, brief, reference metadata, notes and comparison decisions into an editable draft. Experiments remain distinct from final output authoring.

### 8.4 Persistent notifications

- Adds a notification client and service-worker handler. Notifications are persisted in extension local storage (bounded history), and native Chrome notifications are requested separately; a saved history entry is not falsely reported as displayed.
- Adds a Notification Centre with unread/error/workspace/device/marketplace filters, mark read/unread, dismiss, mark-all-read and clear-history actions. The launcher navigation shows an unread badge.
- Workspace completion, failure, file-transfer and hidden-tab response events can create in-app/native notifications. Optional WhatsApp routing is separate and requires both local opt-in and server configuration.

### 8.5 Phone companion and file sharing

- Adds an installable companion PWA under /companion/ and a desktop Device Companion panel in Claude Workbench. A one-hour pairing session uses separate hashed desktop and phone bearer credentials; the phone link carries only its phone-side secret. Session creation is rate-limited.
- A server-assisted signalling endpoint relays bounded WebRTC offer/answer/ICE messages only. Chat and files travel over the peer-to-peer WebRTC data channel; they are not uploaded to or persisted by the signalling relay.
- Phone messages are submitted through the open laptop Claude workspace and use its selected provider and existing tool-approval path. Assistant responses are returned to the phone.
- File transfers are chunked with backpressure, limited to 25 MiB per file, and surfaced as explicit download/save actions. Received files are not silently written into a project.
- Live chat and sharing require the companion page and laptop workspace to remain open. Initial ICE configuration uses STUN only; some carrier/corporate networks may require a separately configured TURN service. Background service workers do not keep live WebRTC chat alive.

**Deployment prerequisites (not configured by this code change):**
- Vercel project for the Marketplace API must have Upstash Redis REST UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN. COMPANION_PUBLIC_BASE_URL may override the companion link base URL.
- Deploy the companion/API changes to the Vercel project whose root is marketplace. This PR has not deployed them.

### 8.6 Official OAuth connectors and WhatsApp Business alerts

- Connector Hub starts user-initiated OAuth flows using PKCE/state validation. First read-only connectors are Google Drive metadata search, YouTube video search and X public-profile lookup; GitHub reuses the existing GitHub workspace connection. OAuth access tokens remain extension-local and are excluded from settings backups and AI context; Google/X connectors expose local token removal.
- Instagram/Meta is not yet a working OAuth connector. The UI links to official Meta setup guidance; account type, permissions, app review and API onboarding remain separate work.
- WhatsApp is an official WhatsApp Business Cloud API template sender only. It is not personal WhatsApp Web automation and cannot use an arbitrary personal number as its sending integration. The endpoint has a fixed server-configured recipient, explicit server-side opt-in, a private trigger secret, an approved template requirement and a rate limit. The browser cannot choose the recipient or supply a free-form destination.
- WhatsApp Business deployment settings required: WHATSAPP_TRIGGER_SECRET, WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_RECIPIENT, WHATSAPP_TEMPLATE_NAME, WHATSAPP_GRAPH_API_VERSION, and WHATSAPP_RECIPIENT_OPTED_IN=true; optional WHATSAPP_TEMPLATE_LANGUAGE. The server-side recipient must have opted in, and the template must be approved. Do not store Meta access tokens in extension settings.
- The extension UI's local toggle and opt-in acknowledgment do not replace the required server configuration or WhatsApp policy requirements.

### 8.7 Web research recovery and CI coverage

- Parallel Search now retries transient relay/network and selected 429/502/503/504 responses within a bounded three-attempt budget, applies a bounded wait, simplifies a request once after a 400 schema rejection, and reports terminal/auth failures rather than silently returning empty results.
- New regression suites cover internal project list/search/read/write approval, tool-loop bounds, workbench layout and commands, Creation Lab/versioning/handoff, notification persistence and controls, device pairing and role separation, file limits, connector scopes, WhatsApp opt-in/recipient policy and transient web-search retry.
- Mini-app validation now syntax-checks JavaScript under both new-tab-launcher/ and marketplace/ and invokes the new test suites. The exact-head run is still the acceptance evidence to record after completion.

### Manual acceptance checklist

1. Install the draft extension in ChromeOS/Chrome and inspect the workbench at desktop and narrow widths; verify keyboard shortcuts, activity navigation, focus order, resizing, line gutter, status bar and existing file preview/preflight.
2. Create a project with several files. Ask Claude to find an unopened file, grep an identifier across the project, read a file that is not attached to chat context, create a folder and stage a multi-file patch. Confirm no write occurs before approval, stale proposals are rejected and rejected/failed writes leave the project unchanged.
3. Use Creation Lab to create, edit, save, restore, delete and export a draft; close/reopen the page and verify IndexedDB persistence. Run a Recreation Lab experiment and continue its notes into Creation Lab.
4. Generate notifications while the page is visible and hidden; inspect native alerts, persistent history, unread badge, filtering, dismiss and clear.
5. Configure the Vercel Upstash environment and deploy the API to a preview. Pair the iPhone XS Max using the private link; test the one-hour expiration, disconnect/reconnect, chat round-trip, small/large files, interrupted transfers, Wi-Fi/mobile data and a restrictive network. Record that STUN-only networking may need TURN.
6. Register Google and X OAuth applications using the redirect URI displayed by Connector Hub. Test PKCE/state handling, read-only scopes, token expiration, disconnect and settings backup exclusion. Meta/Instagram remains out of scope until its official developer setup is completed.
7. Configure a WhatsApp Business sender, approved template, server recipient and confirmed opt-in in Vercel; test an explicit alert, rate limit, disabled toggle, missing credentials and provider rejection. Confirm no personal WhatsApp Web automation exists.
8. Review all new and existing CI results on the exact final PR head. No production deploy or merge until the user has reviewed the installed extension and completed the required device checks.

**Acceptance rule:** CI can prove source contracts, syntax and simulated behaviours, but cannot certify an actual ChromeOS/iPhone session, OAuth app registration, WhatsApp Business delivery, network traversal or visual polish. Keep PR #66 draft/unmerged and the production alias untouched until those manual checks and explicit release approval are complete.
