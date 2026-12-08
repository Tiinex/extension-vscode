# Continuity Context

- Envelope Schema: [tiinex.root.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/tiinex.root.v1.schema.md)
- Parent
  - Parent Schema: [tiinex.task.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/core/task/tiinex.task.v1.schema.md)
  - Created At: 2026-12-05 21:40:00
  - Trace: [001-qualify-manual-marketplace-release-task.trace.md](001-qualify-manual-marketplace-release-task.trace.md)
  - Origin:
    - [relative](001-qualify-manual-marketplace-release-task.trace.md)
- Current
  - Current Schema: [tiinex.task.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/core/task/tiinex.task.v1.schema.md)
  - Created At: 2026-12-08 01:35:25
  - Authors: Anchor (ChatGPT)
  - Summary: Automate task-owned Marketplace release metadata and delivery
  - Status: ready/local

---

# Automate task-owned Marketplace release metadata and delivery

## Objective

Remove routine manual version bumps, Changelog promotion, dependency-file commits and repeated task invocations from the existing maintainer-operated Marketplace preparation workflow. Preserve reviewed source ownership, exact published dependency qualification, full release validation and manual Marketplace upload. This Task supersedes the earlier manual metadata-only review/commit boundary in its Parent Task, pursuant to the operator's repeated explicit request on 8 December 2026; it does not supersede the strict release qualification or manual upload boundary.

## Done Criteria

- Starting with reviewed committed and pushed extension source on master, one invocation of the existing VS Code task selects exact published dependencies, increments the stable patch version, synchronizes package.json and both package-lock version fields, promotes existing Unreleased notes and records factual maintenance notes, preserving earlier release sections and prior versioned VSIX files.
- Create exactly one local task-owned commit of CHANGELOG.md, package.json and package-lock.json; use a scoped partial Git commit rather than a separate externally visible staging interval; verify intended and committed paths and exact Git blob identities. Run existing release and transition tests, official vsce packaging and exact Marketplace verification. Push only the exact qualified release commit through normal fast-forward origin/master and confirm the remote ref before promoting the verified local VSIX. Never push unrelated reviewed-but-unpublished commits, force push, create tags or upload to Marketplace.
- On ordinary failure after the local metadata commit, retain the identifiable pending commit and resume its same version only if its single parent remains remote HEAD and selected dependency bytes agree; reject dirty operator work, wrong branch, remote drift, unexpected changes, Git hook failures and occupied output. No automatic rewriting of unrelated work or bypass of release checks.
- Test real Git mutation and push against isolated local bare repositories, including version/lock consistency, no clobber, scoped commit, failure/retry, remote drift and separate human upload. Retain the qualification boundary: no remote production changes or real registry-backed VSIX acceptance claimed from simulated npm stages.

## Scope

Existing vscode Workspace only: release task orchestration, focused regression tests, maintainer release documentation, task detail, Unreleased notes and this qualified Task/Evidence. Preserve existing extension version 0.1.14 and dependency pins from the newly received carrier; the actual task chooses the next version at execution, not during carrier production. All other Workspace snapshots remain unchanged. No production Git push, package publication or Marketplace upload from this session.

## Dependencies

The Parent manual Marketplace release Task and existing strict `release:dependencies`, `release:check`, `test:transition-roundtrip`, `vscode:prepublish`, `marketplace:verify` paths. Operator owns reviewed source commits and the actual final Marketplace upload. The explicitly invoked maintainer release task owns only its generated release metadata and its exact verified fast-forward push.

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-qualify-manual-marketplace-release-task.trace.md](001-qualify-manual-marketplace-release-task.trace.md)
  - Value: DuM3rZ4TgV_o9BNj2gdPAlDJxqfOjbxnBISYitqIVLQ

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: ETVVusWH7Zkbkxd1uL54infDfE8VbNAjsbiw_KbIXgw