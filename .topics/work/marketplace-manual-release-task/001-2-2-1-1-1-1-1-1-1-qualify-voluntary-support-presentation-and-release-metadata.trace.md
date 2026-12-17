# Continuity Context

- Envelope Schema: [tiinex.root.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/tiinex.root.v1.schema.md)
- Parent
  - Parent Schema: [tiinex.task.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/core/task/tiinex.task.v1.schema.md)
  - Created At: 2026-12-17 22:47:39
  - Trace: [001-2-2-1-1-1-1-1-1-present-voluntary-support-for-continued-tiinex-development.trace.md](001-2-2-1-1-1-1-1-1-present-voluntary-support-for-continued-tiinex-development.trace.md)
  - Origin:
    - [relative](001-2-2-1-1-1-1-1-1-present-voluntary-support-for-continued-tiinex-development.trace.md)
- Current
  - Current Schema: [tiinex.evidence.v1](https://github.com/Tiinex/docs/blob/9ef3c2caed38152b1948c93cb45c985786660d91/.topics/.schemas/core/evidence/tiinex.evidence.v1.schema.md)
  - Created At: 2026-12-17 22:48:30
  - Authors: Anchor
  - Summary: Qualify voluntary support presentation and release metadata
  - Status: ready/local

---

# Qualify the voluntary support presentation and release metadata

## Supported Claim Or Question
- Supported Claim Or Question: Does the public extension presentation provide a visible, honest and optional support route without altering runtime behavior or access terms?
- Evidence Role: Static Marketplace compatibility review, manifest/README comparison and local release regression.

## Provenance
- Known Source: Sigma's request for donation badges and voluntary support tied to reduced context-recovery cost; exact parent carrier tiinex-core-003-1-1-1-anchor-to-sigma.handoff-package.zip, SHA-256 867cbf211b05d51b6dbaf2994950be72fb364e818b75b2ff16bd722f73221960. Prior README and NOTICE use the same Ko-fi destination. Business's .topics/financing/tips/001-tiinusen-tip-jar.trace.md records voluntary personal appreciation, not an automatic project-fund allocation. Microsoft guidance at https://code.visualstudio.com/api/working-with-extensions/publishing-extension documents the native sponsor field; https://code.visualstudio.com/api/references/extension-manifest lists img.shields.io as an approved badge provider. Read-only GitHub HEAD check returned e3588be5ae0397e4d53ea9eae962c6a4b2c30f89, manifest version 0.1.20.
- Preservation Basis: Exact prior VS Code snapshot via qualified continuation; other carried Workspaces and published historical release sections remain unchanged. No personal financial circumstances are included in public copy.
- Provenance Limits: Business tip instrument is proposed and does not attest a verified payment endpoint. Existing Ko-fi URL is reused, not independently live-qualified (direct page retrieval unavailable). No claim that donations have been received, that this is a project fund, or that users will achieve quantified savings.

## Evidence Material
- marketplace-support
  - Material: [README](../../../README.md), [Extension manifest](../../../package.json), [Changelog](../../../CHANGELOG.md).
  - Material Kind: Public documentation and native Marketplace metadata.
  - Description: Three static HTTPS Shields.io badges for Marketplace, Apache 2.0 and Ko-fi, with ordinary accessible links and no bundled image payload. Native sponsor.url matches the existing Ko-fi destination. The free pricing label stays unchanged. Public text conditionally invites a voluntary tip if Tiinex saves time or lowers context-recovery cost, explains that support helps the independent maintainer devote more time, and states there is no purchase of access, priority or support commitment. No payment code or runtime telemetry added. Unreleased notes mention the change without rewriting previous version sections.
- local-verification
  - Material: [Release audit](../../../scripts/release-check.mjs), [Release task tests](../../../test/marketplaceReleaseTask.regression.mjs), [Release independence tests](../../../test/releaseIndependence.regression.mjs), [VSIX boundaries](../../../test/vsixReleaseBoundary.regression.mjs).
  - Material Kind: Executed targeted checks using local source fixtures.
  - Description: Static release audit ready, zero errors and warnings; 33/33 release task tests pass; 7/7 release independence tests pass after providing the actual local Core/Native/Interop source fixtures; five VSIX boundary checks pass. An initial direct independence run lacked generated dist modules and subsequently local package donors; these were supplied in disposable test setup, not added to source. 95 modules transpile. No full locked SDK or live registry-backed official candidate built. Manifest change limited to sponsor, with pricing, version and dependency pins unchanged; lockfile unchanged. Three public paths modified plus bounded Task/Evidence/Handoff. No new binaries.

## Preservation And Fidelity
- Preservation State: No prior artifact, product source or screenshot removed or changed. No other Workspace changed. All historical changelog sections and lock bytes preserved.
- Fidelity Notes: Support language is conditional and avoids a promised return. Sponsor metadata is public discoverability only, not a financial instrument or automatic allocation.
- Known Losses: Actual Marketplace header/badge rendering and Ko-fi account/payment endpoint must be confirmed by Sigma before upload.

## Interpretation Limits
- Does Not Prove: Receipt of money, funding allocation, guaranteed savings, official VSIX or Marketplace acceptance.
- Must Not Be Treated As: A paywall, promise of feature priority, project-fund designation, or approval to mutate remote repositories.
- Not Yet Used As: Human acceptance or publication.

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-2-2-1-1-1-1-1-1-present-voluntary-support-for-continued-tiinex-development.trace.md](001-2-2-1-1-1-1-1-1-present-voluntary-support-for-continued-tiinex-development.trace.md)
  - Value: sU_M9Cq00hcFAw6Tr4G28hl0MPBI6YB96JZACGp4lK8

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: XNROL8-1c0t9dJc5pnzxk-Im627XObQRAe4n-9oeMC8