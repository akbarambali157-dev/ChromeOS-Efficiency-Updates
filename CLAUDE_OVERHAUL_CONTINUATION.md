# Claude Mini-App Overhaul — Continuation Tracker

**Purpose:** This document is the persistent handoff/checkpoint for the overhaul. Read it before continuing after context loss. Update it after each batch and commit. Do not rely on chat history alone.

## Batch sequence
- **Batch 1 — Recovery & checkpoint foundation (COMPLETED):** tracker, runtime adapter test restored, corrected and verified by CI run 338. **Batch 3 — AI Teams reliability and cross-workspace interrupted-response recovery (CURRENT):** investigate shared response handling, preserve structure/context across cutoffs, improve bounded recovery, add AI Team transient retries, partial-output retention and cancellation cleanup. Validate via CI before closing batch.
- **Batch 2 — Main-chat project-folder tool loop:** validate proposal flow end-to-end with mocked provider and project-tool adapter; cover approval-only writes, rejection, unknown tools, loop cap, unavailable adapter, and safe handling of tool output.
- **Batch 3 — AI Teams reliability:** per-agent status lifecycle, partial-failure preservation, retry/continue, cancellation checkpoints, duplicate-run prevention, cleanup and tests.
- **Batch 4 — Video Studio capability/UX:** audit current implementation first; implement only controls that actually work (scene duration/timing, functional transitions, motion/camera options where feasible); make limitations explicit; strengthen project persistence/import/export and tests.
- **Batch 5 — Structural UI redesign (not just CSS):** reorganize responsive app shell/navigation, dashboard/home, chat/composer, workspace layouts, project context and mobile interaction patterns. Keep Chromebook/mobile resource use low.
- **Batch 6 — Workspace and productivity surfaces:** improve Task Center, work timeline, adaptive layouts, task plans, output/review panel, focus/preset workflows, file previews, search/command palette and continuity checkpoints.
- **Batch 7 — Accessibility & responsive/performance:** keyboard/screen-reader semantics, skip navigation, focus handling, reduced motion, low-memory/low-end mobile optimizations, and automated checks.
- **Batch 8 — Release regression & handoff:** run the full available validation suite, review diffs, check CI runs/logs, consolidate fixes, prepare a clean PR and merge only after all checks pass. Clearly separate automated validation from human device/browser QA.

## Approved 33-feature scope (do not silently drop items)
1. Foundation/design system
2. App shell/navigation
3. Chat
4. Composer
5. Ida activity experience
6. Coding/file workspace
7. Projects/context
8. AI Teams
9. Research
10. Creative Lab
11. Reference Lab
12. Artifacts
13. Settings
14. Error recovery
15. Notifications/activity
16. Micro-interactions
17. Accessibility
18. Performance/responsive
19. Home/landing
20. Unified search/command palette
21. Onboarding
22. Continuity/checkpoints
23. Adaptive workspace
24. Task Center
25. Observable work timeline
26. Smart workspace suggestions
27. Interactive task plans
28. Intelligent output layouts
29. Quality/review panel
30. Focus mode
31. Workspace presets
32. File previews
33. Regression/release QA

## Prior verified/recorded work (history checkpoint; re-verify before merge)
- Earlier groups 1–5 reportedly merged through PR #29.
- Feature PRs #32 Focus Mode, #33 Workspace Presets, #34 File Preview, #36 Research safeguards, #37 Creative Library sorting, #38 Reference Lab local context, #40 Project task priorities reportedly merged.
- Do not treat this historical tally as a current verified total; confirm merged PRs and main before reporting.
- Stale PRs: #30 conflicted project context; #31 accessibility draft (potentially salvage skip link/main landmark/hidden heading/CI); #44 closed unmerged duplicate; #45 open conflicted and stale. Do not merge blindly.

## Recovery branch
- Branch: `claude-overhaul-recovery`
- The branch was created from main and includes the following interrupted edits, which must be re-inspected:
  - `new-tab-launcher/claude-app.js`: main-chat project folder tool loop, proposal review card and explicit Apply/Reject actions, max four tool calls, adapter validation, untrusted tool-result handling, prompt protocol; effort-selector null guard.
  - `new-tab-launcher/claude-app-workspaces.js`: AI Team duplicate-run guard.
  - `new-tab-launcher/claude-app.css`: visual refresh CSS copied from old PR45 (cosmetic only; not the structural redesign).
  - `.github/workflows/mini-app-validation.yml`: partial test workflow wiring.
  - `scripts/test-claude-main-chat-tools.mjs` and `scripts/test-claude-ai-team-guard-and-design.mjs`: copied tests.
- Known missing/incomplete item at interruption: `scripts/test-claude-project-tool-runtime.mjs` had not been copied to this branch; recover it from its old branch/commit or recreate it and fix cross-realm array comparison using `Array.from(...)`.
- Recorded commit SHAs from prior tool activity (confirm branch history): `39f9ea257ac619b71d39b9447cd33d77ce6840db`, `c0027534404fe621a6e85ed0057ed64331e8b1c4`, `000db0b18ee4ee1b0b0374cd2e52c5e4a745428b`, `e360ba9d0a56b292af82050f3c3bafad373495f8`. The branch may have advanced since these commits.

## Validation and environment constraints
- The project uses GitHub/Vercel integrations; avoid a local/Codespaces workflow unless necessary.
- Browser/Vercel preview access previously hit repeated 403 protection, and local container network/DNS was unreliable. Recheck only when needed; do not burn tool calls repeatedly.
- No browser/device visual QA has been performed for the current recovery branch. The user will check visuals on their Chromebook/mobile when a sufficiently coherent batch is ready.
- Static tests are not runtime/browser proof. Report exactly which tests ran and their outcomes. Never invent successful CI or deployment results.

## Working rules
1. Start with the current `main`, branch and recovery branch status; inspect diffs before writing.
2. Make work in **small numbered batches**, each with a checkpoint commit and updated this tracker.
3. Keep working autonomously through the planned batches; do not stop after every feature for approval.
4. Preserve existing functionality/routes/data. Prefer additive or narrowly scoped changes.
5. Avoid large dependencies and heavy assets; optimize for low-end Chromebook and mobile.
6. A feature counts complete only after implementation and meaningful verification. If blocked, mark it blocked/in-progress, not complete.
7. Before each context handoff, update **Current Batch**, **Completed**, **In progress**, **Next concrete steps**, and **Validation evidence** below.

## Current checkpoint (fill in on every handoff)
- **Current batch:** Batch 3 — AI Teams reliability and shared interrupted-response recovery.
- **Completed in Batch 3 so far:**
  - Audited the shared response module: truncated model outputs are collected and continued, but recovery previously added a forced newline at the seam, risking malformed Markdown/code/JSON formatting; context compaction flattened and discarded prior non-system turns instead of preserving message roles and history.
  - Updated `claude-app-response.js`: continuation assembly now preserves the exact seam by default, removes only a sufficiently long exact duplicate overlap (bounded scan), and compaction preserves recent user/assistant roles plus partial assistant output instead of reducing history to one user message.
  - Recovery prompts now explicitly preserve formatting, fences, indentation, JSON structure and unfinished blocks; empty-output retries restart with preserved context and a concise complete-answer instruction.
  - AI Team agents now retry explicitly transient provider/network/quota/server failures at most once (in addition to the shared response module's bounded truncation recovery); completed outputs remain visible, and failure details include a note when partial output is retained in the recovery card.
  - Cancellation behavior now records an already completed agent stage rather than discarding its output if cancellation arrives during the provider call. Cleanup uses a `finally` reset for the busy state/button controls even if activity cleanup fails.
  - Added regression assertions in `scripts/test-ai-response.mjs` for exact seam concatenation, duplicate overlap removal, code-block formatting, role/history preservation, partial text retention and empty-cut restart behavior.
  - Expanded AI Team recovery/cleanup contracts in `scripts/test-claude-ai-team-guard-and-design.mjs`.
- **In progress:** Run CI against the latest branch commits; inspect failures and fix any tests or syntax errors before considering Batch 3 complete. Confirm cancellation behavior with assertions, and review any remaining recovery edge cases in the shared response module.
- **Validation evidence:** GitHub connector committed the response module, workspace and test changes to `claude-overhaul-recovery`. CI has not yet been verified for these latest changes. No live browser/provider tests or Chromebook visual QA claimed.
- **Next concrete steps (Batch 3 only):** (1) Check latest PR #46 Actions runs and exact tested SHA. (2) Correct failures. (3) Add/fix further response recovery tests for duplicate seams, code/JSON preservation and context compaction as needed. (4) Review the changed response code for cross-provider finish-reason handling and cancellation/failure edge cases. (5) Commit a final Batch 3 checkpoint only after all available CI checks pass. Do not begin Batch 4.
