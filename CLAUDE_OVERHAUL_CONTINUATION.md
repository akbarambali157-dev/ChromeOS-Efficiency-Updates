# ChromeOS Efficiency Updates — Claude App Overhaul Continuation

**Read this checkpoint before continuing after context loss.** Keep work on `claude-overhaul-recovery` and PR #46. Do not start Batch 5 until Batch 4 is implemented, checkpointed, verified, and the user authorizes moving on.

## Release direction / scope
This is the ongoing Claude mini-app UI and workspace overhaul. Preserve Chromebook/mobile performance, keep dependencies/assets light, and do not silently drop approved scope. User expects autonomous progress in small batches, actual commits and test evidence, and a clear handoff note whenever context may fill.

### Batch 4 — Coding & File Workspace (CURRENT; implementation recovered but NOT published)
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

### Recovered Batch 4 implementation (sandbox checkpoint)
Persistent Vercel sandbox: `sbx_bJlv5M6S0AYRqRwFcelV0WPBrhH2`; project `chromeos-efficiency-marketplace`; repo working copy `/vercel/ChromeOS-Efficiency-Updates`. This recovered implementation is preserved there but has **not** been committed to GitHub.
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
