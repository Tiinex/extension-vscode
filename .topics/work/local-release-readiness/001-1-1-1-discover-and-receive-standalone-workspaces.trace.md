# Continuity Context

- Envelope Schema: [tiinex.root.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/tiinex.root.v1.schema.md)
- Parent
  - Parent Schema: [tiinex.handoff.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/coordination/handoff/tiinex.handoff.v1.schema.md)
  - Created At: 2026-12-17 00:24:52
  - Trace: [001-1-1-test-local-vscode-before-npm-release.trace.md](001-1-1-test-local-vscode-before-npm-release.trace.md)
  - Origin:
    - [relative](001-1-1-test-local-vscode-before-npm-release.trace.md)
- Current
  - Current Schema: [tiinex.task.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/core/task/tiinex.task.v1.schema.md)
  - Created At: 2026-12-17 01:43:37
  - Authors: Anchor
  - Why: Sigma requested separate Discovery folder selection and standalone Workspace operations after the local test
  - Summary: Discover and receive standalone Workspaces
  - Status: ready/local

---

# Discover and receive standalone Workspaces

## Objective
Act on Sigma's partial local test and subsequent explicit request for separate Discovery folder selectors, direct multi-Workspace Pack, and standalone directory or ZIP Incoming. Resolve the Guided Entry selection issue without weakening Role qualification.

## Done Criteria
- Discovery: Packages and Discovery: Workspaces each expose their own folder selector; Outgoing is independent. Cancel preserves the selection.
- Discover direct qualified-candidate Workspace directories and ZIPs, allow one or multiple selections for the established pointerless Pack operation, and allow standalone Incoming from either a directory or ZIP. Original input remains unchanged; do not silently discard archived files.
- Use Core's qualified Workspace identities, not filenames, and project existing Role assignment modes in Guided Entry. Preserve context-only participant selections and final Core authorization.
- Preserve the previous candidate's package display, source-selection, staged-validation and commit review behavior. Ask Sigma for one bounded local acceptance test, then stop before publication.

## Scope
VS Code host, source and tests; private operation-local standalone snapshot and existing Incoming flow. Discovery is shallow (selected root and immediate children), not a recursive disk scanner. Separate Core owner work covers numeric identities and Role projection. No new schema, release version, automatic landing or remote mutation.

## Dependencies
Prior [local qualification Handoff](001-1-1-test-local-vscode-before-npm-release.trace.md), user video feedback and subsequent folder-selector request, real standalone `111.zip` fixture, current Core/Native/Interop local composition. Installed Windows and registry-backed acceptance remain separate.

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-1-1-test-local-vscode-before-npm-release.trace.md](001-1-1-test-local-vscode-before-npm-release.trace.md)
  - Value: ufQjYpG8xL9ZjmI71Nr1jRePzIj9lCHNeJlDLjJJPus

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: WJucgecKQtXMUSCkpcI-bVlcAIsRsklZf_qJiwRLQRQ