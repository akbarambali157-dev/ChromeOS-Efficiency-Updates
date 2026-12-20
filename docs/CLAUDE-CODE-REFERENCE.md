# Claude Code feature reference and Mini App implementation map

**Purpose:** Use official Claude Code documentation as a design reference for the browser-based Claude Mini App. This is a reference and gap analysis, not a claim that the Mini App is Claude Code or has unrestricted local shell access.

**Reviewed:** 20 December 2026

## 1. Claude Code architecture

Claude Code describes its agentic loop as three recurring stages:

1. **Gather context:** inspect the repository, search files, read relevant code, load project instructions and understand the current state.
2. **Take action:** edit files, run commands, use web tools or connect external services.
3. **Verify:** inspect results, run tests and use new output to decide the next step.

The phases repeat until the task is complete. The user can interrupt or steer the agent during this loop. Anthropic describes the surrounding orchestration layer as an agentic harness: the model reasons, while tools perform actions and return results to the next model turn.

Official source: https://code.claude.com/docs/en/how-claude-code-works

### Tool categories worth modelling

- File operations: read, edit, create, rename and reorganize.
- Search: path/glob discovery and content search, including regular expressions.
- Execution: shell commands, test runners, local servers and Git.
- Web: search and fetch technical documentation or error references.
- Code intelligence: diagnostics, definitions and references through language-server integrations.
- Orchestration: asking the user questions, spawning subagents, returning results and managing sessions.

**Mini App mapping:** Project-wide workspace listing, path search, grep, reading, staged writes and existing Parallel Search cover a useful subset. The browser extension does not provide unrestricted local file access, a local terminal, LSP or a general-purpose background worker runtime.

## 2. Permission UX

Claude Code exposes explicit permission rules and modes. Its documented examples distinguish:
- A one-time approval for the current action.
- A "don't ask again" rule for a specific operation, where supported.
- A mode change, when that choice is offered.
- Rejection.

Its permission system distinguishes read-only file/search actions from file modification, shell execution and network access. Permission rules use deny/ask/allow outcomes; deny takes precedence over ask, and ask takes precedence over allow. File modification approvals have a different remembered-permission lifetime from shell commands or web domains. A model prompt cannot override the permission system.

Official sources:
- https://code.claude.com/docs/en/permissions
- https://code.claude.com/docs/en/hooks

### Mini App mapping

- File changes are presented as reviewable diffs.
- "Allow once" applies only the selected proposal.
- "Always allow this file" and batch "Always allow these exact paths" are restricted to the current project and explicit paths.
- The Workbench exposes a permission manager to revoke remembered paths.
- A project change invalidates a pending proposal; a stale baseline or failed storage write must reject the apply.
- Sensitive paths (environment secrets, credentials and private keys) remain excluded from AI reads, search and writes.

**Design refinement:** Keep "Allow once" the safe default, keep persistent approvals narrow and reversible, and ask before high-impact actions such as deleting many files, deployment, database changes, external messages or publishing. Do not add a blanket "always allow everything" option.

## 3. User decisions and deferred tool calls

Claude Code supports explicit user questions and permission prompts. Its hook architecture can allow, deny or—in supported non-interactive integrations—defer a tool call so a host application can collect input and resume the pending call. The documented deferred flow preserves the pending tool call and resumes after the host has an answer.

Official source: https://code.claude.com/docs/en/hooks

### Mini App mapping

- workspace_ask_user creates a decision card with 2–5 concrete options and a marked recommendation.
- Arrow keys and Enter can select a decision.
- WhatsApp replies pause for a separate exact-recipient/exact-message confirmation.
- The file approval dialog should support keyboard navigation for Allow once, remembered exact-path approval and Reject.
- Do not ask users routine questions when a clear, safe default exists.

## 4. Queueing and interrupting a running task

Claude Code documents two separate controls:
- Esc stops the current action/turn and lets the user steer the agent.
- Sending a correction while a tool is running queues it; Claude can read the queued instruction after the tool call finishes, within the same turn, before proceeding.

Official source: https://code.claude.com/docs/en/how-claude-code-works

### Mini App mapping

The current implementation has a bounded queue of up to 12 messages from the workspace or paired phone. It acknowledges phone messages as queued, displays them in a tray and processes them sequentially when the active request finishes. Each phone-originated task gets its response sent back to the phone.

**Known gap:** Current queue processing waits for the entire active model turn to finish, rather than injecting the queued instruction at the next safe tool boundary within the same multi-tool turn. The queue is in memory only and is lost if the tab is closed/reloaded. Next refinement: add safe tool-boundary handoff, an interrupt control and persistent queue records tied to a resumable task/session.

## 5. Sessions, checkpoints and project memory

Claude Code stores session transcripts locally, supports resuming and forking conversations, and separates session history from project instructions and automatically saved memory. It can load CLAUDE.md project guidance and user/project-scoped instructions. It also snapshots edited files so users can rewind local file changes, subject to documented limits.

Official sources:
- https://code.claude.com/docs/en/sessions
- https://code.claude.com/docs/en/memory
- https://code.claude.com/docs/en/how-claude-code-works

### Mini App mapping

The app already persists project files and conversation state through extension storage, and has an undo action for a subset of code-block file edits. Creation Lab keeps its own local draft/version history in IndexedDB.

**Known gaps:**
- No unified session picker/resume/fork model spanning Claude chats and phone instructions.
- No consistent checkpoint/rewind timeline covering all approved single-file and batch file changes.
- No project instruction and automatic-memory manager equivalent to CLAUDE.md/auto memory.
- No visible context-budget/compaction panel explaining what was included in the model request.

Next refinement: introduce a session/task ledger, durable transcript snapshots, a project-scoped instruction file, bounded auto-memory and checkpoint/restore across every approved file mutation. Never store credentials in project memory or exportable settings backups.

## 6. Subagents and background work

Claude Code supports foreground and background subagents with separate tool permissions and context. Background agents can continue while the main conversation remains available; their permission requests are surfaced to the user, and completion results are delivered back to the parent task.

Official source: https://code.claude.com/docs/en/sub-agents

### Mini App mapping

The app has an AI Team workspace and task orchestration, but that is not yet equivalent to persistent independently scheduled subagents with isolated context, explicit tool scopes, resumability, per-worker status and permission forwarding.

Next refinement: a Task Manager with named workers (for example, Explorer, Implementer, Reviewer and Tester), isolated bounded context, safe shared-file coordination, stop/retry controls, permission prompts, output provenance and completion notifications. Background tasks must have an explicit runtime; a browser tab or notification service worker cannot be described as a durable laptop agent after the browser or laptop has stopped.

## 7. Remote control and mobile

Claude Code Remote Control is a distinct feature for connecting to a local Claude Code session from a browser/phone while execution and files remain on the computer running Claude Code. Its documented security model and availability requirements should be reviewed before adopting it as an integration model.

Official source: https://code.claude.com/docs/en/remote-control

### Mini App mapping

The Mini App's phone companion is a separate custom PWA:
- WebRTC data channel for chat and peer-to-peer file transfers.
- Web Push completion notices, with explicit permission and iPhone Home Screen installation.
- Online pairing via a short-lived server-assisted signalling flow.
- Offline LAN pairing via manual offer/answer, no server signalling; both devices must already be on the same Wi-Fi/hotspot.
- The laptop browser workspace must remain running to execute AI requests. Push can notify the phone but does not keep the laptop model process alive.

## 8. MCP, skills and hooks

Claude Code extends its tools through skills, MCP servers, hooks and subagents. MCP can expose external service tools with explicit tool configuration; hooks can inspect tool calls and enforce or modify decisions. These are separate extensibility layers, not simply prompt text.

Official sources:
- https://code.claude.com/docs/en/overview
- https://code.claude.com/docs/en/hooks
- https://docs.anthropic.com/en/docs/agents-and-tools/mcp-connector

### Mini App mapping

Current connector tools are hand-authored and read-only for Google Drive metadata, YouTube search and public X profiles, with a separate WhatsApp Business inbox/reply flow and the existing GitHub integration. The app does not yet discover arbitrary MCP servers, import skill packages or execute a general hook lifecycle.

Next refinement: create a controlled connector registry with OAuth scope review, token storage isolated from AI prompts/backups, tool health diagnostics, request/response schemas and per-tool policy. Add skill-like project workflows with explicit capability declarations. A hook engine should run policy checks before tools, record decisions and provide audit details without leaking secrets.

## 9. Practical implementation roadmap after this Claude Workbench acceptance gate

### Phase A — Resolve and validate Claude Workbench
- Complete exact-head CI, then install the draft extension and check desktop/narrow layout.
- Test unopened-file reads, grep, multi-file proposals, approval/revocation, stale project protection and failed-save rollback.
- Exercise Creation Lab, Recreation Lab handoff, notifications and all current connectors.
- Validate phone queue, task-completion push and online pairing on the real phone.
- Validate manual offline LAN pairing on a same-network Chromebook/phone pair. Do not claim Xender-level throughput until measured.

### Phase B — Nova assistant reliability and navigation
- Keep Nova visible in global navigation and Home shortcuts.
- Make provider/API settings reachable from Nova and Home, show saved provider state and validate key connectivity.
- Add a settings health panel and consistent error messages.
- Ensure conversations, instructions and provider preferences have clear scopes and persistence.
- Align Nova's permissions and notification preferences with the Claude Workbench without sharing secrets.

### Phase C — Session continuity and checkpoints
- Saved task/session list, resume/fork, explicit stop/continue.
- Snapshot and restore for every approved file write, with diff and provenance.
- Persistent queued messages with clear expiry/retry behavior.
- Project instructions, bounded memory and a context inspector.

### Phase D — Tool execution and code intelligence
- Add an explicitly scoped remote execution environment (such as a connected Codespace or remote task runner) for terminal/test/build commands. Do not pretend the browser extension can run arbitrary ChromeOS shell commands.
- Integrate diagnostics/definition/reference capabilities through a real language service or remote IDE runtime.
- Provide bounded command permissions, output truncation, timeouts and cancellation.

### Phase E — Background agent team
- Separate worker contexts, task board, live status, progress, cancel/retry and output provenance.
- Tool-level permission forwarding into the same user approval panel.
- Completion notification to phone; the runtime must be genuinely persistent and observable.

### Phase F — Connector and automation expansion
- More official OAuth providers and supported MCP servers with reviewable scopes.
- Hook-like pre-action policy, audit log and user-controlled automation rules.
- WhatsApp Business delivery/inbox tests with verified opt-in and allowlist.

## 10. Non-negotiable accuracy and safety constraints

- Never describe the current Mini App as a full clone of Claude Code or VS Code.
- Never claim local terminal/OS access unless a real execution runtime has been connected and tested.
- Never let model text override the approval layer.
- Keep external messaging, publishing, deployment and destructive actions explicitly confirmable.
- Keep pairing secrets, OAuth tokens, provider keys and Meta tokens out of prompts, exports and project files.
- Mark browser-tab tasks as interrupted when the laptop/browser stops; do not imply background execution when only a push subscription exists.
