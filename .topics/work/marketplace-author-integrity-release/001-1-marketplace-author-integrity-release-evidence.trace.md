# Continuity Context

- Envelope Schema: [tiinex.root.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/tiinex.root.v1.schema.md)
- Parent
  - Parent Schema: [tiinex.task.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/core/task/tiinex.task.v1.schema.md)
  - Created At: 2026-12-05 00:08:29
  - Trace: [001-qualify-marketplace-author-integrity-release.trace.md](001-qualify-marketplace-author-integrity-release.trace.md)
  - Origin:
    - [relative](001-qualify-marketplace-author-integrity-release.trace.md)
- Current
  - Current Schema: [tiinex.evidence.v1](https://github.com/Tiinex/docs/blob/9ef3c2caed38152b1948c93cb45c985786660d91/.topics/.schemas/core/evidence/tiinex.evidence.v1.schema.md)
  - Created At: 2026-12-05 00:09:19
  - Authors: Anchor (bounded session)
  - Summary: Changelog regression, exact Core 0.60.0 publication and release metadata qualification
  - Status: ready/local

---

# Marketplace 0.1.9 release correction evidence

## Supported Claim Or Question

- Supported Claim Or Question: Does restoring the required Unreleased heading and aligning the extension version and published Core pin resolve the reported release metadata regression without bypassing the release gates?
- Evidence Role: Bounded local regression and publication-source qualification; not a full release build or human acceptance.

## Provenance

- Known Source: User-reported Windows assertion at test/run.mjs:4664 expecting /## Unreleased/; exact carried VS Code baseline matches published [41a5006de68678f2fa7d64333209841eab2986fd](https://github.com/Tiinex/extension-vscode/tree/41a5006de68678f2fa7d64333209841eab2986fd), tree bc9798a3b278b8d48e96f5d357f9f6e7748a60ad. Core [cad9cc176dac00288f4bd71084c2d7f56b3923e5](https://github.com/Tiinex/core/tree/cad9cc176dac00288f4bd71084c2d7f56b3923e5), CI run 47450072874 and [publish job 145449302570](https://github.com/Tiinex/core/actions/runs/47450072945/job/145449302570) succeeded; actual publish receipt confirms 0.60.0 and SHA512.
- Preservation Basis: Exact baseline from predecessor tiinex-001-1.handoff-package.zip; existing release and tests unchanged except manifest, lock and changelog; original test callback extracted verbatim into standalone harness to exercise the exact failing assertion without needing npm installation.
- Provenance Limits: Linux Node 22.16.0; publication receipt is read-only GitHub Actions evidence, not independent retrieval of the registry tarball. Direct npm registry DNS failed with EAI_AGAIN. Windows execution and complete installed-package release qualification remain open.

## Evidence Material

- release-metadata
  - Material: [Manifest](../../../package.json), [lock](../../../package-lock.json), [changelog](../../../CHANGELOG.md), [Core publication receipt fields](results/core-publication.json)
  - Material Kind: Maintained release metadata and selected fields of actual upstream job receipt
  - Description: Extension 0.1.9 and Core 0.60.0 exact pin; Native 0.2.0 and Interop OpenAI 0.23.0 unchanged; Unreleased restored and 0.1.9 changelog describes correction; prior release text retained. Registry tarball URL follows the existing registry-bound package convention; integrity taken from successful published archive receipt, not a local pack.
- regression
  - Material: [Original test](../../../test/run.mjs), [standalone extraction](results/marketplace-surface.mjs), [baseline failure](results/baseline.txt), [corrected result](results/surface-pass.txt), [release audit](results/audit.txt), [release boundary tests](results/boundaries.txt), [registry access blocker](results/npm-registry-unavailable.json)
  - Material Kind: Executed targeted test and static qualification receipts
  - Description: The unmodified Marketplace-surface callback fails on the original changelog and passes with corrected metadata. Static release audit reports ready, no errors or warnings; all five release boundary scenarios pass. This does not execute the full test/run.mjs suite or install registry bytes.

## Preservation And Fidelity

- Preservation State: Task, Evidence, source changes and local receipts in existing vscode Workspace. Predecessor Core correction and all other Workspace content remain unchanged.
- Fidelity Notes: Keep original release gates. On operator machine, run npm run release:dependencies, npm run release:check and npm run test:transition-roundtrip, then npx @vscode/vsce package --githubBranch master --out ../tiinex-marketplace-0.1.9.vsix and npm run marketplace:verify -- ../tiinex-marketplace-0.1.9.vsix. Release dependency selection must qualify the exact sibling Git source and actual registry lock before publication.
- Known Losses: No full npm ci, compiled extension, official VSIX or Windows runtime verification performed here. If operator dependency refresh selects different published source, requalify before release; do not silently bypass checks.

## Interpretation Limits

- Does Not Prove: actual registry tarball identity independently downloaded, complete release validation, Marketplace acceptance, host UI success or formal grounding qualification.
- Must Not Be Treated As: a remote publish action or permission to bypass test gates. Core fix is already published; extension candidate remains local.
- Not Yet Used As: final human release acceptance. Next human gate is applying this candidate, registry installation and complete release qualification on the actual Windows build path.

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-qualify-marketplace-author-integrity-release.trace.md](001-qualify-marketplace-author-integrity-release.trace.md)
  - Value: hBwlRMhmsJJbxwYPTs_RBxOawREnalUWRMpgbW_2Nho

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: C2_Lt7IsIns1CGwKMFWOcNmSxlLO1Ks8goouZxtvx04