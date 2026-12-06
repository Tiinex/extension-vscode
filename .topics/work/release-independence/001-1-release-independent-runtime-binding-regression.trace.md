# Continuity Context

- Envelope Schema: [tiinex.root.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/tiinex.root.v1.schema.md)
- Parent
  - Parent Schema: [tiinex.task.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/core/task/tiinex.task.v1.schema.md)
  - Created At: 2026-12-06 05:01:59
  - Trace: [001-qualify-release-independent-runtime-binding.trace.md](001-qualify-release-independent-runtime-binding.trace.md)
  - Origin:
    - [relative](001-qualify-release-independent-runtime-binding.trace.md)
- Current
  - Current Schema: [tiinex.evidence.v1](https://github.com/Tiinex/docs/blob/9ef3c2caed38152b1948c93cb45c985786660d91/.topics/.schemas/core/evidence/tiinex.evidence.v1.schema.md)
  - Created At: 2026-12-06 05:02:48
  - Authors: Anchor
  - Summary: Executed binding and manufacture regression with preserved release gates
  - Status: ready/local

---

# Release-independent runtime binding regression

## Supported Claim Or Question

- Supported Claim Or Question: Can explicit development bindings and the exact selected Core Workspace manufacture independently of the Marketplace release lock, without accepting an incorrect published installation, mixed Core source bytes, or unqualified incoming source?
- Evidence Role: Reproduced defects, executed local regression and cross-version carrier orientation; not a replay of the exact historical Windows incident or official release acceptance.

## Provenance

- Known Source: Sigma reported widespread mismatch errors after a Core merge (including Incoming), resolved by Marketplace release; original diagnostic unavailable. Read-only [extension baseline](https://github.com/Tiinex/extension-vscode/tree/ad75a9e026615ed1b5eea8a9d6ade1c3cf43546c), exact Git tree 61c604d229ef6fe803beefbd312ce3e35b978906, 212 files. Reconciled only manifest, lock and changelog from remote before edits and verified complete tree identity. Predecessor tiinex-001-1-1-1-1-1-1.handoff-package.zip, recovered embedded Core development version 0.1.1, composition SHA-256 9b5b16439098629cad87a0bcc0df2a9a6ad6cc474bbf124e1882256cedbc0e85; older tiinex-bootstrap-replacement-001.handoff-package.zip recovered Core 0.60.0.
- Preservation Basis: Exact source and executable regressions accompany this Evidence in the existing Workspace; original carriers remain external source material. No raw log sidecars or fabricated release metadata.
- Provenance Limits: Linux Node 22.16.0. Installed test fixture from carried Core/Native/Interop source with version metadata normalized to the published lock for integration tests, not actual npm registry package bytes. TypeScript emission used noCheck because full VS Code types unavailable; strict targeted binding/types/operator-error check passed. Windows VS Code host and registry-backed official build not exercised.

## Evidence Material

- development-binding-and-source-selection
  - Material: [Core binding](../../../src/host/corePackageBinding.ts), [package builder](../../../src/packageBuilder.ts), [orientation types](../../../src/tiinex/types.ts), [operator diagnostics](../../../src/core/operatorError.ts), [executable focused regression](../../../test/releaseIndependence.regression.mjs).
  - Material Kind: Exact implementation and red/green regression.
  - Description: Baseline compiled binding/package builder failed three of four new scenarios: explicit Local and recorded Latest rejected mismatching declaration/lock, and a renamed selected Core Workspace failed runtime/source equality (runtime 0.60.0 versus fixture source 0.0.0-source-fixture). Published strict binding passed. Candidate 4/4 passed against actual recovered 0.60.0 fixture; selected local and incoming runtime-lab Workspace with distinct source bytes manufactured successfully, wrong incoming binding rejected, and intentional mixed source manufacture remained blocked. Repeat against current carried Core source fixture passed. Explicit Latest remains bound to its recorded installed version; published mode retains strict lock/install checks. No change to Core guard or Incoming bootstrap integrity rules.
- cross-version-orientation
  - Material: Existing predecessor and older replacement carriers identified above; [focused regression](../../../test/releaseIndependence.regression.mjs).
  - Material Kind: Executed orientation of existing distinct runtime versions and integration of selected source manufacture.
  - Description: Recovered 0.60.0 runtime oriented later predecessor as ready with valid bootstrap inspection; recovered later development runtime oriented 0.60.0 replacement as ready with valid bootstrap inspection. This establishes these specific version pairs, not arbitrary future carrier compatibility. It does not establish the exact historical Incoming error.
- release-and-integration-regression
  - Material: [Release orchestration](../../../scripts/prepare-marketplace-release.mjs), [release regression](../../../test/marketplaceReleaseTask.regression.mjs), [release notes](../../../CHANGELOG.md), [release guide](../../../docs/MARKETPLACE-RELEASE.md), [bridge tests](../../../test/run.mjs), [package integration](../../../test/package-integration.mjs), [release boundary](../../../test/vsixReleaseBoundary.regression.mjs).
  - Material Kind: Executed local tests and qualified release preparation behavior.
  - Description: node --test test/releaseIndependence.regression.mjs test/marketplaceReleaseTask.regression.mjs: 20/20 pass (4 binding/manufacture, 16 orchestration). test/run.mjs: 194 passing checks including two trailing cases. test/package-integration.mjs: 8/8 scenarios pass with fixture-installed dependencies. test/vsixReleaseBoundary.regression.mjs: 5/5 pass. scripts/release-check.mjs: ready, 0 errors/warnings. Changelog preparation moves meaningful Unreleased notes to the explicitly selected new version and stops for review before build; empty notes and dirty state block. Historical 0.1.11 placeholders not rewritten. Version 0.1.11 and exact existing 0.62.0/0.25.0/0.2.0 dependency pins unchanged.

## Preservation And Fidelity

- Preservation State: Local candidate, Task and Evidence in existing vscode Workspace; original source baseline identified by exact immutable commit/tree, and all new tests committed to the candidate source snapshot for repeatable use. No new Workspace or remote mutation.
- Fidelity Notes: Keep release and transport qualification distinct; no unsupported assertion that Core versions must match across independent runtimes. Core's exact representation guard remains intact. No automatic release, version bump, Git commit or upload.
- Known Losses: Historical error string and full Windows host context unavailable. Test receipts are condensed here rather than separate raw logs. No actual registry install, official Marketplace VSIX or full TypeScript check performed.

## Interpretation Limits

- Does Not Prove: historical root cause, arbitrary cross-version compatibility, full Windows installed extension behavior or release acceptance.
- Must Not Be Treated As: a requirement for immediate Marketplace publication, authority to bypass integrity/ABI or publication gates, or proof of a new published Core/extension version.
- Not Yet Used As: final operator release acceptance. Merge only the vscode candidate when desired, review and choose the next release version through the existing manual release procedure. No repeated broad manual batch needed for this candidate unless new concrete evidence warrants it.

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-qualify-release-independent-runtime-binding.trace.md](001-qualify-release-independent-runtime-binding.trace.md)
  - Value: Vc64y01R99nRlKwaXVlc9PIuI0j2FvzHWcbkOIYcmfI

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: sHHVgU9RILBh_UBC1UHm8GDCO2-G9c2vErAlK6FD-VQ