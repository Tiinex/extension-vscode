# Continuity Context

- Envelope Schema: [tiinex.root.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/tiinex.root.v1.schema.md)
- Parent
  - Parent Schema: [tiinex.handoff.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/coordination/handoff/tiinex.handoff.v1.schema.md)
  - Created At: 2026-12-17 03:47:16
  - Trace: [001-1-1-1-1-1-1-1-1-test-direct-incoming-and-operator-directed-intake.trace.md](001-1-1-1-1-1-1-1-1-test-direct-incoming-and-operator-directed-intake.trace.md)
  - Origin:
    - [relative](001-1-1-1-1-1-1-1-1-test-direct-incoming-and-operator-directed-intake.trace.md)
- Current
  - Current Schema: [tiinex.task.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/core/task/tiinex.task.v1.schema.md)
  - Created At: 2026-12-17 04:33:15
  - Authors: Anchor
  - Why: Address observed Sigma feedback on the standalone Workspace flow
  - Summary: Connect standalone Incoming, import and Outgoing leaf authoring
  - Status: ready/local

---

# Continue a standalone Workspace through Outgoing and Handoff

## Objective
Complete the observed Chrome-to-VS Code flow: receive an independent Conversation Workspace, optionally import and mount it, select it alongside repositories in Outgoing, and continue an explicit current leaf with a real Handoff.

## Done Criteria
- Standalone Incoming directory or ZIP appears as an explicit Outgoing source without requiring a mount; alternative representations remain exclusive per Workspace identity.
- Import allows a new child or an additive merge of matching qualified Workspace material. Existing bytes, Git metadata and unrelated material are preserved; conflicts are visible before writes. Mounting is optional.
- Writable directory leaf actions use existing qualified authoring and explicit Parent; ZIP remains read-only. The ordinary Handoff attachment and manufacture path consumes the exact selected source.
- Keep previous successful ergonomics, retain Party discovery findings and distinguish an unresolved UI carrier-name observation from verified Core allocation. Provide one bounded host acceptance.

## Scope
VS Code host integration. No change to Core, schema authority, dependency versions or remote repositories. No general destructive replacement or new Collector contract.

## Dependencies
Prior [Sigma Handoff](001-1-1-1-1-1-1-1-1-test-direct-incoming-and-operator-directed-intake.trace.md), user video 20261217-0354-34.7513775.mp4, original 111.zip. Actual mounted Windows and final release gates remain open.

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-1-1-1-1-1-1-1-1-test-direct-incoming-and-operator-directed-intake.trace.md](001-1-1-1-1-1-1-1-1-test-direct-incoming-and-operator-directed-intake.trace.md)
  - Value: zkBqjJV-s_48X7TC35P-p-fucNOLyRhbX7mI-F_vSyw

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: e_ldo3agiUHcOmcn11Dc8vun7hxxE6JoV7zH0WMD690