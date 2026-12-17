# Continuity Context

- Envelope Schema: [tiinex.root.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/tiinex.root.v1.schema.md)
- Parent
  - Parent Schema: [tiinex.task.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/core/task/tiinex.task.v1.schema.md)
  - Created At: 2026-12-17 21:39:46
  - Trace: [001-2-2-recover-interrupted-marketplace-preparation-locks.trace.md](001-2-2-recover-interrupted-marketplace-preparation-locks.trace.md)
  - Origin:
    - [relative](001-2-2-recover-interrupted-marketplace-preparation-locks.trace.md)
- Current
  - Current Schema: [tiinex.evidence.v1](https://github.com/Tiinex/docs/blob/9ef3c2caed38152b1948c93cb45c985786660d91/.topics/.schemas/core/evidence/tiinex.evidence.v1.schema.md)
  - Created At: 2026-12-17 21:40:37
  - Authors: Anchor
  - Summary: Qualify Marketplace lock recovery without concurrent release ownership
  - Status: ready/local

---

# Qualify Marketplace lock recovery without concurrent release ownership

## Supported Claim Or Question
- Supported Claim Or Question: Can the existing Marketplace task recover the stale legacy mutex reported by Sigma, and continue to recover interrupted process-owned locks without removing live or unknown ownership?
- Evidence Role: Real temporary Git repositories and subprocess lifecycle regression on the release orchestrator; not a registry-backed release or installed Windows acceptance.

## Provenance
- Known Source: Sigma reported `tiinex.marketplace.prepare.already-running` on Windows for `.git/tiinex-marketplace-prepare.lock` at extension version 0.1.19, after confirming the preceding reductions were pushed and Core and Native published. Qualified carrier `tiinex-core-003-1-anchor-to-sigma.handoff-package.zip` SHA-256 e838333ae8ba3969593d8b3c79bdaa0da90df492a3761e049e24fdf4f7892ab9. Read-only GitHub verification matched the received script, test, documentation, changelog, manifest and lock Git blobs before edits. The actual Windows lock contents were not supplied.
- Preservation Basis: Exact predecessor VS Code continuation, unchanged manifests and version, existing task lineage and preserved earlier evidence. No GitHub writes. All other owner snapshots remain predecessor context, not replacement instructions for newly published Core or Native.
- Provenance Limits: Linux Node 22.16.0, local qualified source composition and real temporary Git repositories with injected npm stages. No actual Windows PowerShell process enumeration or official VSIX build was executed here.

## Evidence Material
- lock-recovery
  - Material: [Release orchestrator](../../../scripts/prepare-marketplace-release.mjs), [regression](../../../test/marketplaceReleaseTask.regression.mjs), [release documentation](../../../docs/MARKETPLACE-RELEASE.md), [changelog](../../../CHANGELOG.md).
  - Material Kind: Source correction and executed regression.
  - Description: The lock directory is populated with a unique PID/UUID owner marker before atomic publication. Live owners block; dead-owner and legacy empty locks are reclaimed only after process inspection finds no other recognizable release worker. Unknown contents or unavailable inspection block with an explanation. No timeout-based stealing or recursive deletion of a live lock. Stale cleanup removes only the old marker and an empty directory; concurrent acquisition does not replace a populated owner. Normal finally cleanup removes its own marker. Windows uses PowerShell CIM, other hosts ps. An unrelated recognizable release worker or recycled PID can conservatively defer recovery; dirty metadata or other interrupted release states are still handled by the existing reviewed-work and pending-commit rules, not silently discarded.
- executed-tests
  - Material: `node --test test/marketplaceReleaseTask.regression.mjs`; `node --test test/releaseIndependence.regression.mjs` with local Core/Native/Interop OpenAI fixture packages; `node scripts/release-check.mjs`; `node test/vsixReleaseBoundary.regression.mjs`; `node --check scripts/prepare-marketplace-release.mjs`.
  - Material Kind: Actual local command results.
  - Description: Marketplace task 33/33; includes stale legacy success, live legacy process negative, real child-process owner killed and then recovered, concurrent fresh and stale acquisition, and unknown contents retained. Existing version/resume/commit/push/verification and no-clobber checks pass. Release independence 7/7 in local source composition (initial invocation lacked compiled/package fixtures; after restoring them it passed). Static release audit ready, zero errors and warnings; five VSIX boundary checks pass; syntax check passes. Tests do not substitute for actual registry, Windows or upload qualification.

## Preservation And Fidelity
- Preservation State: Four bounded source/test/documentation paths and owner-local Task, Evidence and Handoff. No prior trace removed, no binary evidence or new dependency, no manifest or lockfile change, no other Workspace changes. Runtime mutex markers exist only under .git when the task runs.
- Fidelity Notes: Keep the actual user-published Core and Native checkouts intact; only receive VS Code. No age-based lock stealing. A legacy ownerless lock cannot itself prove historical process identity; recognized worker inspection is conservative, not proof against arbitrary external writers. No automatic cleanup of operator edits, unknown lock content or incomplete release metadata.
- Known Losses: Actual Windows process enumeration and retry against the reported legacy lock, full published-composition release, and installed VSIX acceptance remain unobserved. PID reuse or an unrelated recognizable worker may conservatively block; no claim that every crash state is automatically repairable.

## Interpretation Limits
- Does Not Prove: Actual next registry-backed VSIX, Windows acceptance, Marketplace availability or publication.
- Must Not Be Treated As: Permission to bypass release checks, overwrite unknown locks, replace newer sibling source, or publish from this session.
- Not Yet Used As: Official Marketplace acceptance.

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-2-2-recover-interrupted-marketplace-preparation-locks.trace.md](001-2-2-recover-interrupted-marketplace-preparation-locks.trace.md)
  - Value: 1ymUHC5yj82zqp-OEfAmvrv18SD_VamfEjq9uskoyUE

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: LoxlzD1a_0SVj8Vas6nXANWXPXJnfObR74H6O0PHEwI