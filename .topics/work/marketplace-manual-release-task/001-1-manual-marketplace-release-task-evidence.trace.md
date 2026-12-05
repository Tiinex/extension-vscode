# Continuity Context

- Envelope Schema: [tiinex.root.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/tiinex.root.v1.schema.md)
- Parent
  - Parent Schema: [tiinex.task.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/core/task/tiinex.task.v1.schema.md)
  - Created At: 2026-12-05 21:40:00
  - Trace: [001-qualify-manual-marketplace-release-task.trace.md](001-qualify-manual-marketplace-release-task.trace.md)
  - Origin:
    - [relative](001-qualify-manual-marketplace-release-task.trace.md)
- Current
  - Current Schema: [tiinex.evidence.v1](https://github.com/Tiinex/docs/blob/9ef3c2caed38152b1948c93cb45c985786660d91/.topics/.schemas/core/evidence/tiinex.evidence.v1.schema.md)
  - Created At: 2026-12-05 21:41:00
  - Authors: Anchor (bounded session)
  - Summary: Exact current source reconciliation and reusable manual release Task qualification
  - Status: ready/local

---

# Manual Marketplace release Task qualification

## Supported Claim Or Question

- Supported Claim Or Question: Can the existing release gates be exposed through one reusable VS Code Task, with a verified versioned official output, safe failure behavior and explicit operator-controlled publication, while preparing the next release for the carried Core correction?
- Evidence Role: Exact source reconciliation, static audit and focused local orchestration regression; not full registry-backed release execution or an approval to upload.

## Provenance

- Known Source: Operator request to avoid memorizing manual Marketplace build commands, prior release Task, carried Core Parent-retention candidate, and read-only GitHub [extension source](https://github.com/Tiinex/extension-vscode/tree/8136b118008ef99525e0aafeba17ea0bc3d305a3) and [Core source](https://github.com/Tiinex/core/tree/cad9cc176dac00288f4bd71084c2d7f56b3923e5). Current Core published 0.60.0; the new correction was not yet on master when inspected.
- Preservation Basis: Qualified predecessor carrier tiinex-001-1-1-1.handoff-package.zip with 17 Workspaces. Reconstructed the exact current extension Git tree 8617b10a0d316781dcc22ffb54ba3b6f1c4367c6 by reconciling just the two changed manifest files (Interop OpenAI 0.25.0). All other Workspaces, including the local Core candidate, are carried forward without planned changes.
- Provenance Limits: Linux Node 22.16.0. Orchestration regression uses disposable synthetic files and injected npm/Git callbacks; it does not run npm registry install, official vsce, Windows Task execution or installed-extension acceptance. Source commit identity verified by matching complete Git tree before edits.

## Evidence Material

- source-and-implementation
  - Material: [Reconciliation receipt](results/source-reconciliation.txt), [VS Code Tasks](../../../.vscode/tasks.json), [release orchestrator](../../../scripts/prepare-marketplace-release.mjs), [manifest](../../../package.json), [lock](../../../package-lock.json), [changelog](../../../CHANGELOG.md), [release documentation](../../../docs/MARKETPLACE-RELEASE.md).
  - Material Kind: Exact source identity and local implementation files.
  - Description: Version 0.1.10 prepared, Unreleased retained, existing Core 0.60.0 pin intentionally not represented as a new correction. Existing published Interop OpenAI 0.25.0 and Native 0.2.0 retained. Task calls npm run marketplace:prepare, which delegates to release:dependencies, release:check, test:transition-roundtrip, official vsce package and marketplace:verify in order; it checks clean committed source before/after selection and verification, stages outside checkout and exposes a versioned verified output only through no-clobber same-filesystem promotion. No automatic version bump, Git mutation or Marketplace upload.
- local-regressions
  - Material: [Focused regression](../../../test/marketplaceReleaseTask.regression.mjs), [13-test receipt](results/task-tests.txt), [static release audit](results/audit.txt), [five release-boundary checks](results/boundaries.txt), [registry access attempt](results/registry-access.txt).
  - Material Kind: Actual local command receipts and test source.
  - Description: 13/13 orchestration tests pass including success, version mismatch, dirty state, changed pins, failed dependency/validation/transition/package/verification steps, source drift, existing output, concurrent output and Task binding. Existing release-boundary checks 5/5 pass; static audit ready, zero errors and warnings. Injected command results are tests of orchestration, not official archive or registry evidence.

## Preservation And Fidelity

- Preservation State: Task and Evidence stored beside source and tests in existing vscode Workspace. Earlier Core candidate retained as its own qualified source; original carrier remains immutable. No new Workspace.
- Fidelity Notes: Actual exact current extension dependency baseline is preserved before preparing version metadata. Existing release gates are not weakened. Artifact references use repository-relative paths and .txt receipts. The output path is derived from the reviewed manifest version, not hardcoded to 0.1.10. A dependency delta requires operator review and commit before the same Task can complete.
- Known Losses: No actual full npm-backed Marketplace build or installed Windows acceptance in this session. Hard-link no-clobber promotion requires a supporting local filesystem; errors block rather than fall back to unsafe overwrite. The prior interop-openai Workspace snapshot is not silently replaced by the newer registry pin; operator should retain their current reviewed sibling checkout.

## Interpretation Limits

- Does Not Prove: actual next Core publication, compatible real registry composition, Windows VS Code Task execution, final official VSIX or Marketplace approval.
- Must Not Be Treated As: a remote mutation, permission to publish 0.1.10 with the old Core 0.60.0 pin, or a substitute for the operator's release review and installed UI acceptance.
- Not Yet Used As: final release approval. First land the Core Parent-retention candidate and confirm its actual npm publication; apply/commit the extension candidate, run the Task, review and commit any dependency delta, rerun and accept the official output before manual upload.

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-qualify-manual-marketplace-release-task.trace.md](001-qualify-manual-marketplace-release-task.trace.md)
  - Value: DuM3rZ4TgV_o9BNj2gdPAlDJxqfOjbxnBISYitqIVLQ

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: j3l_RkuJrZTfJww4IZxqVMqxycFtHSNrLCZZx-kFE58