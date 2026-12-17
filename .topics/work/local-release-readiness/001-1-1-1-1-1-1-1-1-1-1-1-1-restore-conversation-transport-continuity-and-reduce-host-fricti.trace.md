# Continuity Context

- Envelope Schema: [tiinex.root.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/tiinex.root.v1.schema.md)
- Parent
  - Parent Schema: [tiinex.handoff.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/coordination/handoff/tiinex.handoff.v1.schema.md)
  - Created At: 2026-12-17 04:34:32
  - Trace: [001-1-1-1-1-1-1-1-1-1-1-1-test-the-complete-standalone-workspace-flow.trace.md](001-1-1-1-1-1-1-1-1-1-1-1-test-the-complete-standalone-workspace-flow.trace.md)
  - Origin:
    - [relative](001-1-1-1-1-1-1-1-1-1-1-1-test-the-complete-standalone-workspace-flow.trace.md)
- Current
  - Current Schema: [tiinex.task.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/core/task/tiinex.task.v1.schema.md)
  - Created At: 2026-12-17 15:38:43
  - Authors: Anchor
  - Why: Sigma observed waiting and missing context recovery and requested specific ergonomic improvements
  - Summary: Standalone matching, native toolbar, Incoming policy and Conversation continuation
  - Status: ready/local

---

# Restore Conversation transport continuity and reduce host friction

## Objective
Make the observed standalone Workspace flow usable with fewer manual selections and repeated reads, and preserve Conversation transport continuity without inventing a Handoff.

## Done Criteria
- Native, compact toolbar order; common folder icon and permanent directory, refresh and collapse actions. Workspace discovery refreshes automatically and reuses unchanged presentation qualification.
- Optional Incoming close-previous-prefix policy closes only qualified package rows; no file deletion or automatic landing. Keep explicitly selected Outgoing material recoverable.
- Qualified matching standalone source uses ordinary reviewed Replace; Import/Open do not duplicate an already mounted identity. Optional Swap Tab during Replace defaults on, Explorer immediately before writes and return to Tiinex after two seconds; off means no navigation by Replace.
- Convert from a selected Conversation leaf to Outgoing, with nearest declared preserved carrier as predecessor and its member scope, or explicit new prefix when none. Handoff authoring and manufacture remain separate. No Send to Transport on standalone Workspaces.
- Reduce expensive repeated selection work while retaining exact action-time qualification. Explain the known older-Core coordinate failure and retain source choice.

## Scope
VS Code host only. No new schema, Core source, versions, publication, or legacy Handoff migration. Response latency is a UX aim, not a qualification threshold.

## Dependencies
Prior Sigma acceptance observations, user feedback on two videos and subsequent toolbar/Incoming/Replace preferences, actual 111.zip replay and the later Chrome workflow video. Windows and registry acceptance still required.

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-1-1-1-1-1-1-1-1-1-1-1-test-the-complete-standalone-workspace-flow.trace.md](001-1-1-1-1-1-1-1-1-1-1-1-test-the-complete-standalone-workspace-flow.trace.md)
  - Value: mawgP2FjilooMNtjipj55VF45Jcy-3MslDPxgS9Nnys

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: SEzCSx0veQDA0lcdiQ3YqR6hyv9C8aJrrvEw91C-VMI