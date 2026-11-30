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
