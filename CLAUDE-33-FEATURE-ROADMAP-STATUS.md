# 33-feature Claude Mini App overhaul — evidence-backed status audit

**Audit date:** 2026-11-30
**Current main baseline:** 7f76a798072cf7524dd8524ee21a781f82aabc44
**Purpose:** Retain the full 33-feature scope and avoid stale counts. This is a conservative initial inventory; a status marked “partial/verify” is not a claim the feature is missing.

## Status legend
- **Merged evidence** — a clearly relevant merged PR exists; feature-level manual validation may still remain.
- **Partial / re-audit** — related work is merged, but full feature scope or quality has not been checked.
- **Audit required** — retrieved checkpoints do not establish implementation coverage.

## Feature inventory
| # | Feature | Initial status | Evidence / next action |
|---:|---|---|---|
| 1 | Foundation/design system | Partial / re-audit | PR #29 phases 1–5 and PR #27 Stage D; map design tokens/components to full scope. |
| 2 | App shell/navigation | Merged evidence | PR #26 Stage D.1 and #27; re-audit interactions and responsive navigation. |
| 3 | Chat | Merged evidence | PR #29; P3/P4 reliability/UI refinements in #50. |
| 4 | Composer | Merged evidence | PR #29 and #50; test states and mobile. |
| 5 | Ida activity experience | Partial / re-audit | PR #29 plus bounded activity timeline in #46; check animation/activity semantics. |
| 6 | Coding/file workspace | Merged evidence | PR #46 (Batches 1–4); manual QA still outstanding. |
| 7 | Projects/context | Merged evidence | PR #49, #56, #57; Batch 5 implementation complete; device/provider QA pending. |
| 8 | AI Teams | Partial / re-audit | PR #46 and #41; review reliability, continuation, cancellation and partial stage outputs. |
| 9 | Research | Merged evidence | PR #36 research safeguards; re-audit overall flow. |
| 10 | Creative Lab | Merged evidence | PR #37 Creative Library sorting; re-audit Creative Lab full feature scope. |
| 11 | Reference Lab | Merged evidence | PR #38 local context; re-audit complete flow. |
| 12 | Artifacts | Audit required | Historical checkpoint reported 12/33, but exact feature mapping is unclear; verify current artifacts UI and persistence. |
| 13 | Settings | Partial / re-audit | PR #42 settings null guard and provider/settings changes; test all save/load/connection paths. |
| 14 | Error recovery | Merged evidence | PR #43 empty truncated response recovery; PR #46 continuation/recovery; test provider cases. |
| 15 | Notifications/activity | Partial / re-audit | PR #46 bounded timeline; verify notification/activity feature requirements beyond timeline. |
| 16 | Micro-interactions | Audit required | PR #26/#29 contain UI work; inventory and test interaction states. |
| 17 | Accessibility | Partial / re-audit | PR #50 focus/touch/reduced-motion refinements; keyboard and assistive-tech QA not done. |
| 18 | Performance/responsive | Partial / re-audit | PR #26/#50 responsiveness; actual Chromebook measurements and slow-device checks still pending. |
| 19 | Home/landing | Merged evidence | PR #26 Stage D.1; re-audit current landing behavior and onboarding. |
| 20 | Unified search/command palette | Merged evidence | README documents command bar/search; PR #26 redesign; test keyboard/navigation paths. |
| 21 | Onboarding | Merged evidence | PR #26 quick tour/Guide; user QA needed. |
| 22 | Continuity/checkpoints | Merged evidence | PR #46 continuation recovery; Priority 8 release/handoff #54/#58; user QA pending. |
| 23 | Adaptive workspace | Partial / re-audit | PR #33 workspace presets, PR #32 focus mode; verify adaptivity/preset behavior end-to-end. |
| 24 | Task Center | Partial / re-audit | PR #40 task priorities; verify persistence, state transitions and integration. |
| 25 | Observable work timeline | Merged evidence | PR #46 bounded activity timeline; verify runtime display. |
| 26 | Smart workspace suggestions | Implemented and merged PR #60 | Source audit confirmed project dashboard had stats/tasks/notes but no contextual next-step suggestions. New deterministic suggestions use file count, conversation count, and task completion/priority; buttons route to existing controls. Runtime contract test is in CI. |
| 27 | Interactive task plans | Partial / re-audit | Plan mode and task-priority features exist; verify approval/step execution semantics and UX. |
| 28 | Intelligent output layouts | Partial / re-audit | PR #61 adds safe structured Markdown rendering for assistant chat (headings, paragraphs, lists, blockquotes, fenced code, inline emphasis/links) with a 24k display cap. Broader adaptive layouts (tables, task/artifact cards, structured data) remain to audit/implement. |
| 29 | Quality/review panel | Partial / re-audit | PR #46 file-change review, P2 quality contract and P7 preflight; assess remaining quality panel scope. |
| 30 | Focus mode | Merged evidence | PR #32; confirm responsive and state restore. |
| 31 | Workspace presets | Merged evidence | PR #33; confirm presets and persistence. |
| 32 | File previews | Merged evidence | PR #34 Safe File Preview; confirm format support and sandbox constraints. |
| 33 | Regression/release QA | Merged evidence | Priority 8 PR #54 and handoff checkpoints #55/#58; device/provider QA remains pending. |

## Next execution order
1. Audit features marked partial/audit-required directly against current source and tests; correct the status table with line/file/PR evidence.
2. Implement the highest-value missing feature in a small batch, with explicit acceptance criteria and tests.
3. Merge only after CI passes; update this document and the continuation checkpoint after each batch.
4. Before context saturation, commit a handoff checkpoint listing branch, head SHA, completed work, test evidence, and next feature.
5. Keep user-only Chromebook/mobile visual QA, provider QA, and performance measurements separate from CI claims.

**Do not claim “X remaining” until the feature-by-feature re-audit is complete.** The 33 items overlap with PR batches and later priorities, so historical completion counts are unreliable.


## Feature 26 audit and implementation checkpoint (2026-11-30)
- Source audit: `new-tab-launcher/claude-app-workspaces.js` project dashboard refresh renders summary stats, task list, and notes; no suggestions existed.
- Implementation branch: `roadmap-smart-workspace-suggestions`; PR #60.
- Added `claude-app-suggestions.js`, a deterministic, bounded (3 cards), provider-free suggestion engine. It proposes file setup, first conversation, task focus, or next milestone based on project metadata.
- Suggestions use existing navigation/task controls, are text-rendered, responsive, and keyboard focus-visible; no project file contents are read for suggestions.
- Test: `scripts/test-claude-smart-workspace-suggestions.mjs`, wired to CI. Validation pending at checkpoint update.
- Manual Chromebook/mobile QA not performed.


## Feature 26 — completed
- PR #60 merged to main at `4539aa6acb73b7dac2521e7db31b0e937e7dfbf4`.
- CI run `46507533890` passed on source head `ffc2080ff44fd09044df38cd9f61178b422c6915`; follow-up docs/checkpoint CI `46507693801` passed on `31a6f67eff57c94693b08d12ee45823c501b8b91` (45 steps successful).
- Manual Chromebook/mobile visual QA is still pending.


## Feature 28 — structured chat rendering checkpoint
- PR #61 merged at `b491496824d9181939a81cf27d32619d1f0d5016`.
- CI run `46508616820` succeeded on head `020aff6d32723e65541d8930fc167490dff70b6e` (full workflow).
- Assistant messages now reuse the safe DOM-based Markdown parser from File Preview; rendering is bounded to 24,000 characters. User messages and fallback remain text-only. Links are limited by the existing parser to HTTP(S), created as DOM anchors, and no `innerHTML` is used for this path.
- This is a partial feature 28 implementation, not the full intelligent output-layout scope. Tables, data cards, artifacts and adaptive response layouts remain open.
- Manual Chromebook/mobile QA remains pending.


## Feature 28 — structured chat rendering checkpoint
- PR #61 merged at `b491496824d9181939a81cf27d32619d1f0d5016`.
- CI run `46508616820` succeeded on head `020aff6d32723e65541d8930fc167490dff70b6e` (full workflow).
- Assistant messages now reuse the safe DOM-based Markdown parser from File Preview; rendering is bounded to 24,000 characters. User messages and fallback remain text-only. The existing parser permits HTTP(S) links and creates DOM anchors; no `innerHTML` is used for this rendering path.
- This is a partial feature 28 implementation, not the full intelligent output-layout scope. Tables, data cards, artifacts and adaptive response layouts remain to audit/implement.
- Manual Chromebook/mobile QA remains pending.
