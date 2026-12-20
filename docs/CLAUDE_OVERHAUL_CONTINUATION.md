> **Master plan:** [CLAUDE-OVERHAUL-MASTER-PLAN.md](CLAUDE-OVERHAUL-MASTER-PLAN.md) is the consolidated phase list and current execution source of truth (audit: 19 December 2026). This continuation file is retained for detailed implementation history and technical evidence.\n\n# ChromeOS Efficiency Updates — Claude App Overhaul Continuation

**Current authoritative execution plan (updated 19 December 2026):** read [`CLAUDE-OVERHAUL-MASTER-PLAN.md`](CLAUDE-OVERHAUL-MASTER-PLAN.md) first. This file remains the detailed technical/history checkpoint. Its older branch pointers, early instructions and progress entries are historical; always verify current `main` and open PRs before continuing. Batch 5 is completed; follow the master plan's phase order for the remaining roadmap.

## Release direction / scope
This is the ongoing Claude mini-app UI and workspace overhaul. Preserve Chromebook/mobile performance, keep dependencies/assets light, and do not silently drop approved scope. User expects autonomous progress in small batches, actual commits and test evidence, and a clear handoff note whenever context may fill.

### Batch 4 — Coding & File Workspace (IMPLEMENTATION COMPLETE; manual device QA pending)
Build a practical lightweight coding/file workspace. Keep the extension from executing terminal commands or user code. Implement and verify these 14 scope items:
1. File explorer hierarchy: folders, search, import, create, attachments.
2. Editor readability (textarea-based editor; avoid heavy syntax dependency).
3. Workspace layout/panels/presets/focus/resizing.
4. AI activity stream/stage status.
5. File-change indicators: pending/review/applied/stale.
6. Multi-file before/after review.
7. Per-file apply/reject and bulk remaining.
8. Markdown/CSV/JSON preview and sandboxed HTML preview.
9. External validation checks; no terminal/code execution inside extension.
10. Edit recovery persistence, proposals and stale-baseline handling.
11. Safe imports/path traversal/bounds/collision handling.
12. Task-aware editing with originating context.
13. Workspace navigation/tree/search/quick-open/recent.
14. Responsive Chromebook/mobile QA (user performs visual/device QA).

### Archived Batch 4 recovery checkpoint (sandbox; historical reference only)
Persistent Vercel sandbox: `sbx_bJlv5M6S0AYRqRwFcelV0WPBrhH2`; project `chromeos-efficiency-marketplace`; repo working copy `/vercel/ChromeOS-Efficiency-Updates`. This recovered implementation is preserved there but has **not** been committed to GitHub.
**Current source of truth is GitHub PR #46, branch `claude-overhaul-recovery`. The sandbox is not being used for further edits or transfers. The recovered details above are design reference only; the code is being implemented directly through GitHub.
Files changed (8):
- `.github/workflows/mini-app-validation.yml`
- `CLAUDE_OVERHAUL_CONTINUATION.md`
- `new-tab-launcher/claude-app-preview.js`
- `new-tab-launcher/claude-app.css`
- `new-tab-launcher/claude-app.html`
- `new-tab-launcher/claude-app.js`
- `scripts/test-claude-file-preview.mjs`
- `scripts/test-claude-file-change-review.mjs` (added)
Implementation details:
- Per-file apply/reject and bulk remaining review actions.
- Baseline/stale validation before apply.
- Persistence failure rollback in memory; proposals return to pending; undo preserved.
- Undo only after persistence succeeds and invalidated if files diverge.
- Tree badges for review/applied/stale.
- Safe folder imports with preserved relative paths; reject traversal/invalid segments/depth; deterministic collision handling; size/file limits and skipped-file report.
- Proposals are project-scoped, persisted with task context, and stale/non-applicable on mismatched restore.
- Sandboxed HTML preview restrictive CSP: blocks scripts, connections, forms, external image/font loads, frames, objects, base changes; allows inline style and data/blob images.
- Regression tests for change-review/import and preview CSP; workflow wires tests.
- No terminal/code execution inside the extension.
**Recorded validation from sandbox only (not independently re-run since recovery):** 27 scripts passed; JS syntax checks passed; `git diff --check` passed after whitespace fixes. No browser/provider/device QA. No GitHub CI run for Batch 4.

### Batch 4 publication/recovery status (important)

**Current status update (2026-11-29):** Direct GitHub implementation is active; latest branch head at this checkpoint is `4b4008ac00e715b58760dc2abc118ad75677bca0`. PR #46 title updated to Batch 1–4, draft/open. Batch 4 code changes are committed on the PR branch; multiple CI runs have passed, with the latest validation still pending.
- GitHub branch `claude-overhaul-recovery` is confirmed to be at Batch 3 checkpoint commit `e33a0c2ea2eb285ebbf5a1de2c5786292b708512` (verify current head before writing).
- PR #46: https://github.com/akbarambali157-dev/ChromeOS-Efficiency-Updates/pull/46
- Vercel-to-GitHub chunk transport is cumbersome and was abandoned in favor of direct GitHub file editing. A pilot Git blob was created for `scripts/test-claude-file-change-review.mjs` (SHA `556ac2218ec8255268ad5dcdf9a1f442c0db05dd`); it is unreferenced and **not a commit**, so it does not alter the branch.
- Direct GitHub editing is preferred. Re-implement the recovered Batch 4 changes directly in the repo using GitHub file APIs, making incremental, coherent commits/checkpoints. Inspect current branch files first. Do not falsely claim recovered sandbox source was directly transferred.
- If direct file edits require a narrower staged slice, preserve the full 14-item direction and explicitly track remaining work; do not drop features or commit partial/broken work.
- Publish only coherent checkpoints. After each checkpoint, update this tracker with completed/in-progress items, commit SHA, exact tests, and next step.
- After publication, compare/review the GitHub diff, run CI, fix failures and report CI evidence. Separate static tests from browser/device QA. User will do visual checks later.

## Batch 5 — Projects & Context Inspector (PLANNED; NOT STARTED)
Do not begin until Batch 4 is completed and the user explicitly asks to continue.
Project/context inspector should provide clarity about active project files/context, sources, scope and context usage without compromising mobile/Chromebook performance.

## Batch sequence / release scope
Approved 33-feature scope (retain all):
1 Foundation/design system; 2 app shell/navigation; 3 chat; 4 composer; 5 Ida activity experience; 6 coding/file workspace; 7 projects/context; 8 AI Teams; 9 research; 10 Creative Lab; 11 Reference Lab; 12 artifacts; 13 settings; 14 error recovery; 15 notifications/activity; 16 micro-interactions; 17 accessibility; 18 performance/responsive; 19 home/landing; 20 unified search/command palette; 21 onboarding; 22 continuity/checkpoints; 23 adaptive workspace; 24 Task Center; 25 observable work timeline; 26 smart workspace suggestions; 27 interactive task plans; 28 intelligent output layouts; 29 quality/review panel; 30 focus mode; 31 workspace presets; 32 file previews; 33 regression/release QA.

Historical work reported: earlier groups 1–5 reportedly merged through PR #29; feature PRs #32 Focus Mode, #33 Workspace Presets, #34 File Preview, #36 Research safeguards, #37 Creative Library sorting, #38 Reference Lab local context, #40 Project task priorities reportedly merged. Verify before using as current totals.

## Batch 3 — AI Teams reliability & interrupted-response recovery (COMPLETED; checkpoint)
Implemented shared response recovery: no forced newline at chunk seams; bounded overlap duplicate removal; conservative plain-text spacing; fenced code seam protection; restart replaces prior partial draft with restarted full answer; fallback preserves prior output on empty restart; context compaction budgets newest messages first and retains latest user request, chronological role/history and partial assistant output; bounded continuation attempts; AI Teams transient retry once, preserve successful stage outputs, surfaced partial failure/recovery, statuses distinguish failed/cancelled/completed, checkpoint soft cancellation and finally cleanup.
Recorded CI: run 367 `46299815973` passed on commit `32075659f4dcae1ec1a373cecccf8ac13b7c48bf`; run 366 also passed. This tests contracts/static behavior, not real providers or visual/device QA.
Batch 3 tracker commit recorded as `e33a0c2ea2eb285ebbf5a1de2c5786292b708512` (confirm branch head).

## Environment/workflow
- User prefers direct GitHub repo modification and commits over separate Vercel sandbox editing/transfers. Vercel was only used as a recovered workspace; it is not the publication workflow.
- Avoid local/Codespaces unless specifically needed. Preview access may be blocked by 403. Do not repeatedly burn tool calls on blocked browser access.
- CI/static tests are not browser/provider/device proof. Never invent pass results.
- Preserve functionality/routes/data; avoid heavy dependencies and assets; target low-end Chromebook and mobile.
- Check branch and main status before writing. Use direct GitHub file APIs, commit coherent changes and update this checkpoint after every commit.
- Before context handoff, state Current batch, completed, in progress, next concrete task, validation evidence and current commit SHA.


## Batch 4 execution checkpoint — direct GitHub workflow (2026-11-29)

**Resume from this section if chat context is lost.** Batch 4 is still the only authorized active batch. Implement directly on `claude-overhaul-recovery` through GitHub file APIs; avoid Vercel sandboxes unless a concrete, low-complexity transfer path is established in advance.


### Recovered scope, preserved in full
- File explorer hierarchy, folder search, import, create, attachments.
- Readable lightweight editor; no heavy syntax dependency.
- Workspace layout/panels/presets/focus/resizing.
- AI activity/stage status and task-aware origin context.
- File statuses: pending/review/applied/stale; multi-file before/after.
- Individual apply/reject and bulk remaining; no silent changes.
- Markdown, CSV, JSON preview; restrictive sandboxed HTML preview.
- External validation integrations only; extension must not execute terminal/code.
- Persistence/recovery of edits/proposals; baseline freshness validation and rollback.
- Safe import path validation, traversal rejection, file/depth/size bounds, collisions.
- Navigation, tree, quick-open, recent, search.
- Responsive Chromebook/mobile adaptation (device QA reserved for user).

### Checkpoint gates (commit each coherent gate; update this file after each)
1. **B4-C0 Scope and baseline:** inspect current files, establish baseline branch SHA, identify current workspace architecture and test commands. No feature changes before this checkpoint.
2. **B4-C1 Workspace/file model:** project-safe file state, hierarchy/search/import/create/attachments, limits, safe relative paths and collision reporting.
3. **B4-C2 Review safety:** proposal lifecycle, multi-file review, stale baselines, per-file and bulk apply/reject, persistence rollback, undo correctness.
4. **B4-C3 Editor and layout:** readable editor, responsive panels/focus/presets, activity/status display, task-aware source navigation.
5. **B4-C4 Preview/validation:** Markdown/CSV/JSON preview; HTML sandbox/CSP; external validation only and no extension-side execution.
6. **B4-C5 Recovery/navigation:** interrupted work persistence, project scoping, quick-open/recent/search/navigation and robust restore.
7. **B4-C6 Integration/regression:** wire tests into CI, full focused test suite, syntax checks, diff checks, review changed files, fix failures, checkpoint results.
8. **B4-C7 final audit:** review scope checklist item-by-item, update continuation note with final commit/CI evidence and user device-QA checklist. Batch 4 is not marked complete until all implementable scope is done and CI passes; user-only visual QA is clearly called out.

### Evidence rules
- Only claim tests that actually ran and show output/results.
- Do not call user-only Chromebook/mobile visual QA complete.
- Keep commits incremental and coherent; no partial/broken commit.
- After every checkpoint commit, record SHA, completed scope, tests, and next checkpoint.
- Batch 5 (Projects & Context Inspector) remains planned and must not be started without user authorization.

### Current direct-GitHub transition
- Branch head at transition: `6278f38ea2eeadb15168191b37d242ba437e4c81` (confirm fresh before writes).
- PR #46 remains draft/open.
- No Batch 4 code changes have been published yet.


### Progress log — Batch 4 (direct GitHub, checkpoint update)
- **B4-C0:** Scope recovered and execution checkpoints written; no Vercel transfer route used. Checkpoint doc commit: `36783b5e6b03711a3b3bb491fad9768589490938`.
- **Partial B4-C1:** Imports now normalize folder-relative paths, reject absolute/drive-like paths and invalid segments, cap depth to 6, segment length to 60, per-file size to 1 MiB, aggregate import size to 4 MiB, file count to 40 and import selection to 8; collision names are deterministic. Reports skipped files. (Code commits: `53005bc916b99fd6e0e0436e9e40db6b2f03f1e1`, follow-up `47a67f34baf7166d02d27cdfe0899cb39b2a4ab4`.)
- **Partial B4-C2:** Review dialog has per-file Apply/Reject plus bulk remaining actions. Apply validates each file's baseline, persists before reporting success, rolls back in-memory changes on storage failure, and keeps proposals available after failure. Successful partial application removes only selected proposals; undo is retained for successfully persisted changes. Explorer shows Review/Stale/Applied badges. (Commits: `bebb9868f6d004b6118b44b9c22d0d56c8659460`, `65ee9a53df3374247aff825e1c69ce0d86fed1b9`, `378f4dfe82bbeb4acf6918a7f3371494bb2bc62`, `a2edb510d1bccabe5b38b90aa84679857fac2804`, `9ac65ae959fd429d096efb1c5991accb09e2a071`, `687fe5e9c848d490dd7f2a4c171b63c6d4477111`, `c2600d9420b8ea419b7a37b17f259502b0a7dfc8`.)
- Added review/import safety contract test `scripts/test-claude-file-change-review.mjs` (`bc261202d00aceb5782b7a086a31f2cc2ba74751`); its matcher correction commit is `063f34b2baa7161d809c7743ca0234dce67d5d78`. **Not yet wired into CI or executed.**
- **Not verified yet:** syntax checks, all Batch 4 tests, workflow run, failure-injection tests, browser/provider QA, Chromebook/mobile visuals. No Batch 4 completion claim until these are addressed.
- **Next:** wire the new test into `.github/workflows/mini-app-validation.yml`, then run and fix CI. Continue with recovery/persistence, task context/activity and workspace/navigation review. Batch 5 remains untouched.


### Progress log — Batch 4, checkpoint C1/C2 continuation
- File-change-review test is now wired into `.github/workflows/mini-app-validation.yml` (commit `e126a4f7e0b71de76c8585594cc2fbab0addb9fd`); CI execution pending.
- File creation and API import paths now share a safe relative-path validator; reject absolute/drive-like paths, invalid segments, depth >6, segments >60 chars; file names are collision-safe. API import requires string content ≤1 MiB and rolls back files/active-file state on persistence failure (commit `82c63a75f38886840a263b66febeff6899c28430`).
- Safety-contract test expanded for these guarantees (commit `31b4cdc0cd2ca4cd55c5da186e06fd01b9f15bb7`).
- **Checkpoint C1 is partially complete; C2 is partially complete.** Per-file review action UI, safe file create/import, and rollback-on-storage-failure are implemented. Runtime behavior still requires CI. More features remain in B4-C3 through C7.


### Progress log — Batch 4, recovery/navigation/preview work
- Proposed edits now persist per project with originating task, conversation, project id, and timestamp. Restored proposals are bounded to 5 and validated; mismatched project metadata is discarded. Stale proposals remain visible but cannot apply until regenerated. Commit `5e22aa48b77b41ec962d616e9f14cd474f4ec1bf`.
- Added recent-file list and Ctrl/⌘+P quick-open shortcut using the existing file filter; recent list capped to 5 and stored with project state. Commit `971dd33c5222b7b47aaae47eb71e9db63d138bf7`. Styling follow-up `2c867dcd15ce558e5e7fae770ac3ee239b7eb0e3`, `db66c0459811cbb055faa0bb5fcd1c00a3e8a3d3`.
- HTML preview implemented as a sandboxed iframe without script permission and restrictive CSP (no default sources, connections, frames, forms, base URL, external fonts/media; inline styles and data/blob images only). Added preview regression assertions (`a9fe033f512faa420f16b4a0ee622b69d97c4ffc`, CSP syntax correction `3f75adc9254d3b8753ea2b14671a7ab6e21c4845`, test commit `eb6619ac85198b270307c0835c91191426483ca9`).
- Import rollback added for storage failure (`c59116470c463073b58af2e98ab5632ec1c3b47a`). Review contract tests updated for recent files and task context (`4fa2a6ba2964d2dd5f562ea4fb6b87388094cbca`, matcher fix `947601000a58e2814d58b5c78c0cd792622becd6`).
- CI run `46306658135` failed on JS syntax in the HTML preview CSP string. That was corrected; run `46306967298` is currently running at commit `947601000a58e2814d58b5c78c0cd792622becd6`. Earlier failures also included the file-status test matcher, now corrected. Verify current Actions results before continuing.
- **Still pending:** full CI green, file-review behavior verification, remaining workspace recovery/task/activity tests, final audit. User-only device QA remains open.


### Progress log — Batch 4, project isolation and navigation
- Project restore now resets undo state and refreshes the review button according to that project's pending proposals; restored proposals must reference an existing matching file name in that project. (commit `c0a9f6a0eb6468c9b893c21441c8858feac9fdaf`; follow-up `dacf418e4801ee1ce9a8caadfb9dfeb94a5c5c52` was syntax-invalid, corrected in `ac295b94d7082d9a1fa3435f748be03c033e01df`).
- Imports are canceled if project changes during async reads; the final file count is rechecked before adding. (commit `f75cfbc4129fb90f1ff94b2df21f37bc303cfa8b`).
- File proposal apply, reject, undo, and import callbacks are guarded against project switches so async completion cannot overwrite the newly active project's UI/state (commits `ad0a3c95f5c9b029c0fb6df91543d24fc6f3b194`, `a832ecf72697a2483180ec3b947c500c07f1e967`). Undo is now persistence-transactional (commit `4d575efb63ab19b88b3972690c807285eb50249c`).
- CI run `46307189667` passed all 35 steps at `5a0016e162c7ecae16917fc15d17809c62ba860a`; `46307264430` passed after proposal-restore corrections at `ac295b94d7082d9a1fa3435f748be03c033e01df`; `46307303746` passed after import project-switch guarding at `a832ecf72697a2483180ec3b947c500c07f1e967`. Syntax failure at `75276d95086779612b010d259f175066338a54b9` was fixed in `d6fb352f2b8f1d9cb304a719f91b25d7b30715c7`; current CI `46307373637` is running on that fix.
- Batch 4 remaining: final review of recent-file persistence and race behavior, external validation/test UX and workspace/activity status audit, comprehensive regression test and final CI pass on latest head, final checklist/checkpoint, plus user visual/device QA.


### Progress log — Batch 4, bounded activity stream
- Added a bounded 6-stage activity timeline (task, phase, delegated reviewer/agent) to the existing status panel, with no unbounded log or dependency. Each phase retains a short task detail; timeline is cleared on completion. Commit `e13c6f965fb117d19f9a74c1aca391dd3debbf5b`.
- Added accessible timeline container in HTML `ffcf34541449598b3a2ba201f4fd7b285d9f96e5`, mobile styling `b639b6b30d32bab33579dfb8479089d2a695a6e0`, and runtime test `scripts/test-claude-activity-stream.mjs` (`f1df35efba934df8dfc73e89fea468a656726428`) wired to validation workflow `cd7ffbedad4acdedf2913c6b0d5db13a4d20b071`.
- CI passed at `b4efbdc9d33da3220bb031cd76f1105aa5a5d908` and the HTML activity stream commit `ffcf34541449598b3a2ba201f4fd7b285d9f96e5`; later timeline test/style runs are in progress. A previous test-script syntax error was fixed in `b4efbdc9d33da3220bb031cd76f1105aa5a5d908`.


### Progress log — Batch 4, safety tests and checkpoint
- Added functional VM tests that extract and exercise the actual path validation and collision helper functions from the app source (valid relative paths, folder paths, absolute/drive paths, traversal, empty segments, depth and segment bounds, deterministic name collision suffixes). Test commit `b8911af15d3125f94c015c152477408e81c32cde`; test harness VM initialization correction `2664dfa1383b4472a943e5d3a16c9202a8764701`. Current Actions run `46307850292` is validating these tests.
- Activity timeline runtime test passed in run `46307777593` at `861d8a342f2d4afd0502bd23b3833821d5f6306b`. The earlier activity test failure was a mock-DOM test issue (text replacement did not clear children), corrected in the test harness.
- **Still in progress:** latest CI on test commit, final audit of file import/proposal race handling, complete scope check, and final latest-head CI pass. Chromebook/mobile QA is user-only.


### Progress log — Batch 4 latest test checkpoint
- Added project-bound guards for review and import callbacks, reset review/undo state on project switching, and reject malformed stored proposals without throwing. Current commits: `ad0a3c95f5c9b029c0fb6df91543d24fc6f3b194`, `a832ecf72697a2483180ec3b947c500c07f1e967`, `ac295b94d7082d9a1fa3435f748be03c033e01df`, `bf20c9abedda8885012ab3650fdb4f8d857bd530`, `b4efbdc9d33da3220bb031cd76f1105aa5a5d908`.
- Test harness now exercises the actual imported-file path sanitizer and deterministic collision suffixes, not only source regexes. VM-state corrections: `17508308e982c097ac69c6c485039d04fcc73fae`. The run for that commit passed. Additional import-path behavior assertions are in `dda5a64c956b48e7047d0b241bfd0f6167f4036c`; its CI is running.
- The activity timeline test `scripts/test-claude-activity-stream.mjs` is wired and a corrected run passed. It checks begin/phase/agent transitions, accessible details, bounded 6-step history, and cleanup.
- PR #46 updated to title **Batch 1–4: recovery foundation and coding workspace**; remains draft/open, not merged. Direct GitHub edits only; no new Vercel sandbox work.


### Progress log — Batch 4, import and recovery audit
- Folder import collision suffixes are now allocated in selected-file order before asynchronous FileReader callbacks, so name allocation is deterministic. Test asserts allocation occurs before async read. Commits `b1ecb8084d07cc63a3381d8f772a759a037f90e9`, `4b4008ac00e715b58760dc2abc118ad75677bca0`.
- Review/import safety test now functionally exercises actual app path helper functions in a VM, including invalid paths and deterministic name suffixes. CI run `46308048666` passed at `4b4008ac00e715b58760dc2abc118ad75677bca0`.
- The continuation tracker was corrected to distinguish archived sandbox recovery from current direct-GitHub source of truth. PR #46 remains draft/open. Branch latest before this checkpoint: `7da7969551c25b42c79a801163ef8bd7bfec3f29`.
- New metadata validation and activity stage elapsed labels are in commits `cab487ecb5b96bb90a22bbd0fb88875127156d99`, `0605832ade64524720caf6677a5963ced8034afa`, and test update `a40dfcbdbe7a2828a0306ace6d39237e7ee9ff39`. CI is running; final status must be checked after these commits.


### Progress log — Batch 4, transaction behavior tests
- The file-change-review suite now executes the actual extracted review helpers in a VM, verifying single-file apply, stale baseline rejection, persistence-failure rollback, individual reject, rejection rollback, transactional undo success/failure, stale-undo invalidation, bulk apply, and bulk reject/failure recovery. Commit `a40a523aa036d48dec8fa64c90ff70a7ec9af3b9`; VM shared-state correction `10cb260989530e2b499661d83b0869b67953587a` passed CI. Expanded bulk/stale-undo tests commit `8afb598d5bedd3f814d43fde6fc1679db82e4dbc` is pending CI.
- Full workflow run `46308448300` passed all 36 steps on `10cb260989530e2b499661d83b0869b67953587a`. Latest code/test head now includes expanded behavior tests and awaits another full run.


## Batch 4 final checkpoint — implementation complete (2026-11-29)
**Scope implementation:** Items 1–13 are implemented or retained from the existing workspace foundation and audited; item 14 responsive styling is in place. Visual/device QA remains user-only and is not claimed complete.

### Scope checklist
- [x] 1 Explorer hierarchy, search, imports, create, attachments.
- [x] 2 Lightweight readable textarea editor.
- [x] 3 Panels, layout presets, focus/resizing (existing foundation retained and regression-tested).
- [x] 4 AI stage/activity timeline, bounded to 6 entries, elapsed labels and detail toggle.
- [x] 5 Review/stale/applied indicators.
- [x] 6 Multi-file before/after review.
- [x] 7 Individual apply/reject and bulk remaining actions.
- [x] 8 Markdown, CSV, JSON and HTML previews; HTML is sandboxed, scripts blocked, restrictive CSP, meta/base/form/href navigation sanitization.
- [x] 9 External validation via GitHub PR/Actions checks; no terminal or user-code execution in the extension.
- [x] 10 Project-scoped proposal recovery, task origin, stale-baseline guard, persistence rollback and transactional undo.
- [x] 11 Import safety: relative paths, traversal/absolute/drive path rejection, 6-level/60-character segment bounds, 1 MiB per-file/4 MiB import limits, 8 files per batch, 40 project files, collision suffixes and skipped-file reporting.
- [x] 12 Task-aware editing: originating task/conversation/project metadata stored and shown in review.
- [x] 13 Tree/search/quick-open Ctrl/⌘+P/recent navigation.
- [x] 14 Responsive styling/breakpoint rules and automated responsive contract tests.
- [ ] User Chromebook/mobile visual/device QA (cannot be completed without device/browser access).

### Final validation evidence
- Latest full CI run **46308751959**: **36/36 steps passed** on commit `da010c4c990b2bf8fb72eb5ebd36af13fb620496` (syntax checks plus focused regressions, including preview safety, transactional file review/import, and activity timeline).
- Additional full runs passed: `46308481045` on `8afb598d5bedd3f814d43fde6fc1679db82e4dbc`, `46308503705` on `709231c3c100dafad04c03484bebdbb48f219422`, `46308722210` on `b63139bbc7fdf8137c059fa1ec9d05656d38140f`, and `46308751959` on the latest final head.
- Tests now functionally exercise extracted path/import helpers and review apply/reject/undo transaction branches in a VM, plus HTML sanitizer and activity timeline runtime tests. CI is still not equivalent to real browser/provider/device testing.
- Current branch: `claude-overhaul-recovery`. PR #46 remains **open, draft, unmerged**; mergeability checked true at the last API response. No change to `main`.
- Batch 5 (Projects & Context Inspector) remains **not started**.

### Handoff
No further implementation batch is authorized. If context is lost, do not start Batch 5. First verify branch head and PR status, read this final checkpoint, and wait for the user to complete visual/device QA or authorize next work.


### Final CI confirmation
- Final checkpoint documentation commit `6eccb9a4490e08a8f7d9a2a55533965f60c72a58` was also validated: run **46308870483**, `validate`, **36/36 steps succeeded**. Branch head at this final checkpoint is this SHA. PR #46 is still draft/open/unmerged and mergeable. This is the last Batch 4 implementation checkpoint; remaining work is user visual/device QA only.


## Authoritative override — Batch 5 started after user authorization (2026-11-30)

The older checkpoint above stating that Batch 5 is not authorized is superseded by the user's explicit instruction to continue and complete remaining priorities.

- Batch 5 initial Project Context Inspector slice was implemented directly on GitHub and merged via PR #49.
- Main merge SHA: `7c3c01a181a5dfca9aae735545c4cbd66e7e86d7`.
- PR #49 CI: run `46494473186`, `validate`, passed. The two earlier failures were test assertion copy mismatches, not app syntax/runtime failures; the corrected final CI run passed.
- Implemented: inspector labeling, project/attached-file/conversation summaries, approximate character-to-token estimates, current conversation bounds, always-included project context explanation, responsive layout, and CI contract.
- This is a first Batch 5 slice, not all of Batch 5 / Stage E complete. No real browser or Chromebook QA was done.
- Next priorities: audit and complete project/context lifecycle visibility and project isolation; add truthful workspace preview/validation improvements without executing arbitrary code or introducing dependencies; then continue the remaining approved 33-feature UI overhaul in discrete batches with CI and device checkpoints.
- User has authorized continued autonomous work. Continue the next coherent priority without pausing for authorization, but keep device QA claims explicit and do not merge failing CI.

## Priority 3/4 implementation checkpoint (2026-11-30; branch: priority3-4-ui-response-quality)
- **Priority 3 — UI quality slice:** Chat output now wraps long text/code safely, tables scroll horizontally, controls use 40px minimum touch height, composer height is bounded/resizable, workspace inputs have minimum heights, focus-visible ring is clearer, mobile spacing/action wrapping improved, and reduced-motion preference is respected. This is interface polish; real visual QA still requires browser/device.
- **Priority 4 — response/context reliability slice:** attached-file context packing now reports coverage, names partially included files, names omitted files when the 48,000-character shared budget is exhausted, and explicitly tells the model not to claim inspection of omitted files. The coding assistant system instruction adds a final completeness/format check.
- Added regression contract test `scripts/test-claude-priority3-4-quality.mjs` and wired it into `.github/workflows/mini-app-validation.yml`.
- **Still pending verification:** CI and PR diff review; no provider/live-response or Chromebook/browser visual QA performed. Branch commits so far: `f141c85286cc0d14858c9e5a7b8323c7e4d6e58a` (context packing/prompt), `9704f7aa7b8864bfe7f17a343b9b0c991c7f3cd9` (UI polish), `b9457d6d41c0476b141266a60a1e4fccc3352d91` (CSS syntax fix), `8cb75e6925344ddce9777f4279d12bfb7f51ed65` (test), `27d7e4d3325606d0cae4cd3af95cd463881df327` (CI wiring).

### Priority 3/4 completion confirmation
- PR #50 merged after CI run **46495696280 (run #503) succeeded**. The initial CI run #502 failed only because the new test's declaration-string assertion did not match the actual combined variable declaration; corrected and rerun successfully.
- Squash merge SHA: `c24e9ce5016f2a66230ab1067257fffd31da10c4`.
- Priority 3/4 implementation and regression checks are merged to main. Provider/live answer tests and Chromebook/browser visual QA remain manual and unverified.

## Priority 5 — project/context lifecycle isolation (2026-11-30)
- Audit found a concrete cross-context draft risk: the delayed draft-save callback previously read the active project/conversation when it fired, rather than capturing the context and text when scheduled. A quick project or conversation switch could therefore store a draft under the destination context.
- Fixed draft saving to capture the exact project+conversation key and text when the timer is scheduled; flushes pending draft data before project loads, new conversations, and conversation selection changes.
- Context Inspector now shows the active project name, stable project ID, and workspace project count, improving visibility into which context is being inspected.
- Added `scripts/test-claude-priority5-project-isolation.mjs` and wired it into CI.
- Pending: CI, PR review, and browser/device QA. This is a targeted lifecycle-isolation fix, not an exhaustive proof of every workspace isolation path.

### Priority 5 completion
- PR #51 merged after CI run **46496598092 (run #505) passed**, with all 37 validation steps successful.
- Squash merge commit: `5da345b35b4d0a252b75695eb1a9f79d78104e43`.
- Implemented and tested draft-context capture/flush around project and conversation switches; context inspector now exposes active project ID and workspace project count.
- Browser/Chromebook visual QA remains pending. Priority 5 is a focused lifecycle-isolation fix, not proof of every isolation path.


## Priority 6 — diagnostics error privacy and troubleshooting (in progress)
- Hardened independent Claude workspace diagnostics: captured runtime errors are capped to the latest 20; error messages are capped at 600 characters; common bearer/API key/password/token patterns are redacted; error source URLs omit query and fragment; generated report is capped at 20,000 characters.
- Report now includes concise recovery guidance (reload once; if recurring, copy the redacted report) and clearly states diagnostics are structural, not browser/provider/Chromebook proof.
- Added runtime regression test `scripts/test-claude-priority6-diagnostics.mjs` and wired it into mini-app CI.
- Updated dialog privacy/troubleshooting explanation.
- Branch: `priority6-diagnostics-safe-report`; implementation CI pending. No browser/device QA.
- Next: review diff, run PR CI, correct failures, merge only if green, then update this checkpoint with exact merge and CI evidence.


### Priority 6 completion — merged
- PR #52 merged to main. Merge commit: `41a413d8f1b00baa0d570bf138d733747dee57fe`.
- CI run **46497841336 (#508)** passed on head `6237b2d40e7bc2a95289f3466af3291b0dc63799`; diagnostics test passed after a failure revealed bare `token=` was not covered by redaction. The pattern was corrected and the full validation workflow passed.
- Confirmed test coverage: bearer/key/token/password redaction, source URL query/fragment removal, bounded newest-20 error history, 20,000-character report limit, and troubleshooting/privacy content.
- Browser/provider/Chromebook QA remains pending.
- **Next priority (Priority 7):** complete a truthful coding-workspace validation feedback loop: review what the existing diagnostics and external GitHub validation actually cover, add project/file-level lightweight preflight checks that never execute user code, expose actionable warnings and fixes, and regression-test the behavior before merge.

## Priority 7 — static project/file preflight feedback (implementation checkpoint)
- Added a lightweight Preflight action for the active project, with project-level duplicate-path, attached-context budget and file-count checks plus file-level empty-file, JSON syntax, CSS brace, HTML duplicate-id/basic-markup and JS/TS delimiter heuristics.
- Findings show severity, affected file, and suggested next steps. All findings are rendered as text (not HTML) to avoid treating file content as markup.
- Checks are deliberately heuristic and labeled as such: they do not execute workspace files, do not substitute for full language parsers, real tests, provider checks, or browser/device QA.
- Added standalone analyzer and regression test, wired into mini-app CI.


### Priority 7 verification
- CI run **46499304128 (#513)** succeeded on head `c086d580ba47171d08ae661f883bab6c0f3a548d`; the Priority 7 test step passed. Full validation workflow concluded successful.
- Earlier runs failed during syntax validation while the analyzer was being corrected; these failures were fixed before the successful run.
- No browser, provider, or Chromebook/mobile QA was performed. Preflight is static and heuristic.


## Priority 8 — Regression, release & handoff (checkpoint)
- Priority 8 is the final regression/release/handoff pass from the accepted eight-batch plan. It is completed as a documentation and verification checkpoint; it does not claim end-to-end browser/device validation.
- Confirmed merged PR history: #46 (Batches 1–4), #49 (initial Batch 5 slice), #50 (P3/P4), #51 (P5), #52 (P6), #53 (P7).
- Main head at the start of P8: 4c0ede27391658634a590e6ba4760ed853d43fb6.
- CI source of truth is .github/workflows/mini-app-validation.yml; it covers JS syntax, Project Atlas diagnostics, AI response/model effort, project tools/search, Creative/Recreation Labs, Stage D UI, workspace foundation, focus/presets/previews/review, activity stream, research/reference/task priorities, initialization/main-chat tool integration, P2–P7 contracts, AI Team guard, project tool runtime, settings guard, inline mini-apps and 40-app contracts.
- P8 added a release/handoff checklist separating confirmed merged work, automated evidence, and manual QA. The 33-feature list is preserved; no feature is silently removed or marked done without evidence.
- Manual blockers remain: Chromebook/mobile visual and interaction QA, real-provider behavior, persistence/recovery smoke checks in-browser, performance measurements on target device, accessibility review with assistive technology, and user release acceptance.
- Next: return to Batch 5 Projects & Context Inspector. PR #49 is only an initial slice; complete lifecycle/context visibility and project isolation, with small CI checkpoints. After Batch 5, continue the remaining 33-feature roadmap in feature-sized batches, updating checkpoints whenever context may fill.

### Priority 8 completion — merged and verified
- Handoff/release audit PR #54 merged; merge SHA ca77073ea6e67204732db7670a8b598cfeba39c0.
- Fresh full mini-app validation workflow run 46503892883 on PR head 32c2ae976e236d33cc33d5044d75a88fd2f6be36 succeeded.
- Documentation path filters were added so future overhaul checkpoint/handoff docs trigger the mini-app regression workflow. The latest workflow run succeeded after this filter update.
- Priority 8 complete. Next authorized task is Batch 5, Projects & Context Inspector, starting with a fresh audit and finishing the remaining scope beyond PR #49's initial slice. Maintain incremental checkpoint commits and a handoff file whenever context nears its limit.


## Batch 5 — Project Context Inspector completion (active; audit checkpoint)
**Baseline main SHA:** 506dc1e1fd4bb9a7dade765a3e8ba101aeecaff5 (Priority 8 checkpoint merged).
**Branch:** batch5-context-inspector-completion

### Audit findings
- Existing Inspector already displays active project name/id/count, attached file counts/characters, conversation message count, project instructions/notes/tasks, per-file attached toggles, a 48,000-character file budget, and approximate token counts.
- Actual prompt packing prioritizes the active editor file, then other attached files; files can be partially included or omitted when the shared budget is exhausted. Prompt output states included/partial/omitted coverage, but Inspector does not currently preview that exact packing result.
- Conversation Inspector summary currently omits stable conversation ID/title and the user-facing budget caps; it displays message/character/token estimates only.
- Batch 5 goal: improve truthful context lifecycle visibility without loading extra file contents, duplicating packer rules, executing user code, or increasing Chromebook cost.
### Batch 5 checkpoint plan
1. **B5-C0 audit** (this note): baseline and gap list established.
2. **B5-C1 actual context packing report**: make the inspector show which attached files would be fully included, partially included, or omitted under the same active-file-first budget as the request packer; share the calculation to avoid drift.
3. **B5-C2 conversation/project identity and metadata**: expose stable conversation ID/title (where present), project instructions/notes/task counts and their inclusion semantics, and bounded history information.
4. **B5-C3 tests and CI**: runtime/contract tests for active-file prioritization, truncation, omitted files, context metadata and project switch isolation; full CI.
5. **B5-C4 audit and checkpoint**: review changes, document exact merge/CI evidence and remaining manual QA.
Device/provider/browser QA remains user-only and must be listed separately.


### Batch 5 — C0 audit checkpoint (2026-11-30)
- Batch 5 resumed after Priority 8 completion and PR #54/#55 checkpoint merge.
- Branch: batch5-context-inspector-completion.
- Audit: existing Inspector shows project identity, attached file count/characters, metadata and conversation message/character/token estimates. Actual packing prioritizes active editor file, partially truncates and omits files at the shared 48,000-character budget, but Inspector does not preview exact packing outcomes.
- Next implementation: centralize packing calculation so the prompt builder and Inspector share the same file status results; expose conversation title/id and history bounds; add regression coverage.
- Detailed re-entry instructions: CLAUDE-BATCH5-CONTEXT-INSPECTOR-AUDIT.md.


### Batch 5 checkpoint update — shared packing preview implemented (CI currently needs follow-up)
- Shared `analyzeContextPacking` helper added for active-file-first ordering, budgeted truncation-marker accounting, full/partial/omitted/excluded/empty status and per-file inclusion counts. Prompt packing now uses the helper so inspector and request construction share a source of truth.
- Context Inspector expanded to display packing totals and per-file status; project metadata limits/counts; conversation title/ID, message counts and current bounded-history character/token estimates.
- Added runtime test `scripts/test-claude-context-packing.mjs` and expanded `scripts/test-claude-project-context-inspector.mjs`; wired both to CI.
- CI failures during this branch exposed stale, brittle source-contract assertions in the existing Priority 3/4 test and some quoting issues in newly added contract assertions. These are being corrected incrementally; **Batch 5 is not merged or complete yet**. Most recent branch commits update the P3/4 contract to the shared helper, but no passing run has yet been confirmed on the latest commit.
- Re-entry: inspect latest branch head and Actions runs; continue fixing tests against actual behavior; verify helper/runtime tests; do not merge until CI green. After Batch 5 completion, return to the remaining 33-feature roadmap in the approved order, creating checkpoints after every coherent batch and before context saturation.


### Batch 5 — C1/C2/C3 implementation checkpoint (merged code; C4 audit pending)
- Shared context packing helper now drives prompt assembly and Inspector reporting, eliminating the prior duplicated packing rules.
- Inspector shows per-file status (fully included, partial, omitted, excluded, empty), active-file priority, budget usage including truncation marker, included project metadata counts/limits, conversation title and stable ID, and history-window counts/character/token estimates.
- Added runtime regression test for active-file priority, partial/omitted behavior, excluded/empty files, and budget bounds; expanded Inspector contracts; updated P3/P4 static contract to match helper.
- CI run **46505801579** succeeded on commit 0965708fa56177d98030526a8ec521677d3caf20.
- PR #56 merged at 50067ccfec4cb0ce377a8f1f96ad4e8885af64e9.
- Next: final Batch 5 audit/checkpoint, then proceed through remaining 33-feature list in tracked chunks. Device/provider QA remains pending.


### Batch 5 completion checkpoint (implementation complete; manual QA pending)
- Batch 5 implementation completed after PR #49 initial slice and PR #56 shared packing/identity slice.
- PR #56 merged at 50067ccfec4cb0ce377a8f1f96ad4e8885af64e9. CI run 46505801579 succeeded on its head 0965708fa56177d98030526a8ec521677d3caf20.
- Final C4 audit checkpoint documentation is being committed separately with CI. No Chromebook/mobile/provider QA was performed.
- Next stage: audit the 33-feature roadmap against current merged code and CI; create an evidence-based status matrix and prioritize the next feature batch. Preserve all 33 items and use incremental checkpoints before context saturation.


## 33-feature roadmap audit checkpoint (2026-11-30)
- Batch 5 implementation completed for the current scope. PR #56 and #57 merged; PR #58 final audit checkpoint merged.
- Started a conservative evidence-based inventory of all 33 features, avoiding the stale 12/33 completion count. Statuses distinguish merged evidence from partial/re-audit and audit-required.
- Roadmap audit document: CLAUDE-33-FEATURE-ROADMAP-STATUS.md.
- Next: source-level re-audit of partial/audit-required features; choose the next small implementation batch based on confirmed gaps. Preserve full 33 items and checkpoint after each batch.


## Feature 26 — Smart workspace suggestions (PR #60 checkpoint)
- Branch: `roadmap-smart-workspace-suggestions`; PR #60 opened against main.
- Source audit confirmed Projects dashboard already had project stats, tasks, and notes, but no contextual next-action suggestions.
- Implemented bounded, deterministic suggestions for empty file/conversation state, unfinished/high-priority tasks, and completed projects. Buttons route to existing files/chat/task controls. No provider calls, project-content reads, or dependencies.
- Added responsive card styles, accessible headings/button labels/focus styles, and a standalone suggestion contract test wired into mini-app CI.
- Current PR head: ffc2080ff44fd09044df38cd9f61178b422c6915 (check fresh before continuing).
- CI run 46507533890 was in progress at the initial check; no passing/failing conclusion recorded yet.
- Manual Chromebook/mobile QA remains pending.
- Next: finish PR #60 CI, fix if needed, merge only when green; then continue source-level audit of Features 12, 16, and 28, prioritizing actual gaps and retaining the full 33-feature scope.


## Feature 26 — Smart workspace suggestions (completed)
- PR #60 merged to main at `4539aa6acb73b7dac2521e7db31b0e937e7dfbf4`.
- CI run `46507533890` passed on code head `ffc2080ff44fd09044df38cd9f61178b422c6915`; checkpoint/documentation CI run `46507693801` passed on `31a6f67eff57c94693b08d12ee45823c501b8b91` with 45 successful steps.
- Smart suggestions are deterministic, capped at three, based on file/conversation/task metadata, and wired to existing project controls; no extra provider request or project-content reads.
- Next: audit Features 12 (Artifacts), 16 (Micro-interactions), and 28 (Intelligent output layouts) against source/tests before choosing the next implementation batch.
- Manual Chromebook/mobile QA pending.


## Feature 28 — structured chat output (partial, merged)
- PR #61 merged at `b491496824d9181939a81cf27d32619d1f0d5016`.
- CI run `46508616820` passed on head `020aff6d32723e65541d8930fc167490dff70b6e`.
- Assistant chat now uses safe DOM-based Markdown rendering bounded to 24,000 characters; headings, paragraphs, lists, blockquotes, fenced code, inline formatting and HTTP(S) links are supported. User messages/fallback remain text-only. No `innerHTML` in the chat rendering path.
- Scope is partial: adaptive tables/cards, artifact views, and other structured output modes remain open. Manual Chromebook/mobile QA pending.
- Next: audit Features 12 (Artifacts) and 16 (Micro-interactions), then continue feature 28 beyond Markdown with specific acceptance tests; keep feature 28 partial until broader coverage is demonstrated.
