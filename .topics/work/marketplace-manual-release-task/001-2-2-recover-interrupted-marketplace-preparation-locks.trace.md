# Continuity Context

- Envelope Schema: [tiinex.root.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/tiinex.root.v1.schema.md)
- Parent
  - Parent Schema: [tiinex.task.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/core/task/tiinex.task.v1.schema.md)
  - Created At: 2026-12-08 01:35:25
  - Trace: [001-2-automate-task-owned-marketplace-release-metadata-and-delivery.trace.md](001-2-automate-task-owned-marketplace-release-metadata-and-delivery.trace.md)
  - Origin:
    - [relative](001-2-automate-task-owned-marketplace-release-metadata-and-delivery.trace.md)
- Current
  - Current Schema: [tiinex.task.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/core/task/tiinex.task.v1.schema.md)
  - Created At: 2026-12-17 21:39:46
  - Authors: Anchor
  - Summary: Recover interrupted Marketplace preparation locks
  - Status: ready/local

---

# Recover interrupted Marketplace preparation locks

## Objective
Prevent the observed stale legacy task mutex from blocking the normal Marketplace release workflow after an interruption. Preserve protection against genuinely concurrent release tasks.

## Done Criteria
An ownerless legacy lock is recovered on retry when no surviving release worker is found. A process-owned lock is acquired atomically, blocks competing owners while live, and is recoverable after confirmed owner termination and release-worker inspection. Unknown lock representations and unverifiable process state remain protected. Existing Git cleanliness, metadata ownership, commit retry, dependency, packaging, no-clobber and manual upload boundaries remain intact. Qualify through real temporary Git repositories and process termination tests.

## Scope
VS Code release-task script, regression, maintainer documentation and Unreleased note only. No Core or Native product changes, new dependency, version bump, production commit, force push or publication. The runtime lock stays under .git, outside committed material.

## Dependencies
Existing Marketplace manual release Task, previous reduction checkpoint, and Sigma's observed Windows already-running error after publishing Core and Native. Actual Windows process inspection and registry-backed release remain Sigma's qualification boundary.

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-2-automate-task-owned-marketplace-release-metadata-and-delivery.trace.md](001-2-automate-task-owned-marketplace-release-metadata-and-delivery.trace.md)
  - Value: ETVVusWH7Zkbkxd1uL54infDfE8VbNAjsbiw_KbIXgw

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: 1ymUHC5yj82zqp-OEfAmvrv18SD_VamfEjq9uskoyUE