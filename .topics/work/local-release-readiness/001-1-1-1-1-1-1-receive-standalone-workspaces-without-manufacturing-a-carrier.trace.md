# Continuity Context

- Envelope Schema: [tiinex.root.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/tiinex.root.v1.schema.md)
- Parent
  - Parent Schema: [tiinex.handoff.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/coordination/handoff/tiinex.handoff.v1.schema.md)
  - Created At: 2026-12-17 01:47:01
  - Trace: [001-1-1-1-1-1-test-workspace-discovery-and-complete-the-local-release-gate.trace.md](001-1-1-1-1-1-test-workspace-discovery-and-complete-the-local-release-gate.trace.md)
  - Origin:
    - [relative](001-1-1-1-1-1-test-workspace-discovery-and-complete-the-local-release-gate.trace.md)
- Current
  - Current Schema: [tiinex.task.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/core/task/tiinex.task.v1.schema.md)
  - Created At: 2026-12-17 03:46:21
  - Authors: Anchor
  - Why: Sigma observed unsafe destination semantics and implicit package manufacture in the local test and requested Incoming ergonomics
  - Summary: Correct direct Incoming, qualified Discovery and operator-directed intake
  - Status: ready/local

---

# Receive standalone Workspaces without manufacturing a carrier

## Objective
Correct the observed local host feedback: show qualified Workspaces only, receive a standalone Workspace without manufacturing a package, and import a new Workspace into its own child directory without replacing unrelated material. Move operator selection to Incoming and offer Never, Always and Operator Handoff for latest-to-Incoming.

## Done Criteria
- Separate direct Workspace intake from explicit Pack; preserve the actual source and offer safe new-child import or opening an existing directory.
- Qualify Discovery rows through Core. Only a qualified To endpoint matching the selected operator may trigger Operator Handoff; Never and Always retain their intended behavior, including legacy boolean settings.
- Reproduce the reported 18-Workspace failure against its actual older Core source and qualify the same composition with the corrected Core; preserve runtime/source binding.
- Preserve prior successful host behavior and provide one bounded local test before publication.

## Scope
VS Code host implementation and tests. Existing Core already contains the numeric identity correction; no new Core code, schema, version or remote change. Party discovery warnings and the Outgoing naming observation need exact further diagnostic evidence; no speculative suppression.

## Dependencies
Prior [Sigma test Handoff](001-1-1-1-1-1-test-workspace-discovery-and-complete-the-local-release-gate.trace.md), actual user video and follow-up ergonomics request, original 111.zip and Site carrier. Windows acceptance and published dependency qualification remain separate.

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-1-1-1-1-1-test-workspace-discovery-and-complete-the-local-release-gate.trace.md](001-1-1-1-1-1-test-workspace-discovery-and-complete-the-local-release-gate.trace.md)
  - Value: JN2G6nK0ejP-xEqYKAVKBJyYJnApLSqtuIT7HnoqJJY

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: EfKTW-ijpRaLor2miVA8t47-eJxVjc8-CpbqfM7GIM8