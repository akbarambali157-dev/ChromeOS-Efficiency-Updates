# Batch 5 — Projects & Context Inspector: audit and work plan

## Status
Batch 5 is in progress. The original PR #49 Context Inspector was a first slice, not completion.

## Current behavior confirmed from source
- Inspector shows active project name, stable project ID, project count, attached file count/character total, and active conversation message count.
- Project instructions, notes and task list are always included; file attachment state is toggleable.
- Attached files use a shared 48,000-character budget. Prompt packing prioritizes the active editor file, then other attached files. Files may be partially included or omitted and the model receives an explicit coverage warning.
- Inspector displays approximate tokens and conversation character/message totals, but does not expose the exact packer inclusion result or the active conversation ID/title/history limits in its summary.
- Current context packing report is separate from Inspector rendering. Avoid duplicating the algorithm; centralize it so UI and request prompt use the same source of truth.

## Gaps to close
1. **Actual file packing preview:** show full/partial/omitted/no-content status for each file according to the real active-file-first packing order and budget. Include the active-file priority and truncation marker in the estimate.
2. **Context metadata breakdown:** display instruction/notes/task counts and how much metadata is actually included under the prompt limits.
3. **Conversation identity/history bounds:** show active conversation title and stable ID when available; history count/character totals and the configured maximums.
4. **Project lifecycle clarity:** show project switch identity and update the Inspector safely after project/conversation switching; no cross-project leakage.
5. **Regression tests:** active-file priority, truncation and omission, empty-file handling, metadata limits, project/conversation switching, and existing inclusion toggles.
6. **Manual QA:** user checks mobile/Chromebook layout and provider live behavior; not claimed complete by automated checks.

## Checkpoints
- B5-C0 audit: completed, this file.
- B5-C1 shared packing preview/helper: pending.
- B5-C2 conversation and metadata details: pending.
- B5-C3 tests/CI: pending.
- B5-C4 final audit and merge: pending.

## Re-entry instructions
Read this document and CLAUDE_OVERHAUL_CONTINUATION.md before continuing. Current branch: batch5-context-inspector-completion. Preserve the 33-feature roadmap and P8 release checkpoint. Do not mark Batch 5 complete until all implementable scope is done, CI passes, and manual QA gaps are explicit.


## C1 implementation checkpoint (not merged)
- Shared helper `analyzeContextPacking` now computes file priority, actual packed-character use including truncation marker, and per-file status.
- Prompt assembly now uses that helper; Inspector shows full/partial/omitted/excluded/empty, budget use, project metadata inclusion counts, conversation title/ID and bounded history summary.
- Runtime and contract tests added/wired. CI is currently not green due stale brittle contracts being aligned with the new shared helper. Latest branch commit checkpoint: 3455eae418a4170f3b0404f39ac8b436b5ef6c93.
- Next: fresh Actions run after latest test fixes, fix any remaining assertions/runtime failures, then review the actual analyzer for edge cases, update docs and merge only after green.


## C1–C3 implementation completed (2026-11-30)
- Shared analyzer now supplies both the prompt packer and Inspector file statuses. Active editor is first; remaining attached files retain order. Truncation-marker text is counted against the budget so actual used characters do not exceed the shared budget. Files can be full, partial, omitted, excluded, or empty.
- Inspector reports the packing totals and status per file; project instruction/notes/task-title inclusion counts and limits; active conversation title/ID; total message counts plus selected history window and character/token estimates.
- Runtime regression coverage exercises active-file priority, truncation, omission, excluded and empty files, budget accounting and zero-budget behavior. Contract checks cover Inspector display and integration. Existing P3/P4 assertion was updated to recognize the shared helper.
- CI run 46505801579 passed on head 0965708fa56177d98030526a8ec521677d3caf20.
- PR #56 merged at 50067ccfec4cb0ce377a8f1f96ad4e8885af64e9.

## Batch 5 status
- [x] C0 audit
- [x] C1 shared file-packing preview
- [x] C2 project metadata and conversation identity/history visibility
- [x] C3 regression tests and CI
- [ ] C4 final audit/checkpoint (this update)
- [ ] Chromebook/mobile visual QA (user-only)
- [ ] Live provider QA (user-only)

## Next
Batch 5 implementation is effectively complete after C4 audit and merge. Return to the retained 33-feature roadmap, but do not use historical “12/33” as a remaining count. First create a current, evidence-backed feature-by-feature status matrix and plan the next batch; make checkpoints at each coherent feature group and before context saturation.


## C4 final audit — Batch 5 implementation complete (2026-11-30)
Batch 5 is complete for the implementable scope. PR #49 established the Inspector; PR #56 completed the shared packing preview and identity/metadata visibility. PR #57 checkpoint records the successful verification evidence.

- [x] C0 audit
- [x] C1 shared packing preview/helper
- [x] C2 metadata/conversation identity/history visibility
- [x] C3 regression tests and CI
- [x] C4 final audit and merge checkpoint
- [ ] Chromebook/mobile visual QA by user
- [ ] Live provider QA by user

PR #56 merge commit: 50067ccfec4cb0ce377a8f1f96ad4e8885af64e9.
CI run: 46505801579, success, on head 0965708fa56177d98030526a8ec521677d3caf20.
PR #57 checkpoint merge commit: efcff319fcc2a90a655ffb5c73fb6d614e59219e.
CI run: 46506111969, success, on PR #57 head fe196b179be26d72377267c79cdb506450da9077.

### Next stage — 33-feature roadmap audit
Before counting remaining features, re-audit all 33 items against current main and merged PRs. Prior historic count 12/33 is stale and features overlap with batches. Create a matrix with evidence/status for each, keep the entire approved scope, then choose the next coherent batch. Checkpoint every batch and write a re-entry note when context is nearing its limit.
