# Continuity Context

- Envelope Schema: [tiinex.root.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/tiinex.root.v1.schema.md)
- Parent
  - Parent Schema: [tiinex.task.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/core/task/tiinex.task.v1.schema.md)
  - Created At: 2026-12-07 22:10:33
  - Trace: [001-2-separate-host-selection-from-release-qualification.trace.md](001-2-separate-host-selection-from-release-qualification.trace.md)
  - Origin:
    - [relative](001-2-separate-host-selection-from-release-qualification.trace.md)
- Current
  - Current Schema: [tiinex.evidence.v1](https://github.com/Tiinex/docs/blob/9ef3c2caed38152b1948c93cb45c985786660d91/.topics/.schemas/core/evidence/tiinex.evidence.v1.schema.md)
  - Created At: 2026-12-07 22:10:36
  - Authors: Anchor (ChatGPT)
  - Why: Preserve exact observed version drift and executed regression
  - Summary: Exact post-stage version drift reproduced and corrected
  - Status: ready/local

---

# Exact post-stage version drift reproduced and corrected

## Supported Claim Or Question
- Supported Claim Or Question: Does ordinary host runtime selection permit reviewed staged Git preparation with actual installed Core 0.63.0 while release declaration/lock remain 0.62.0, without qualifying a mismatched release or substituting another executable?
- Evidence Role: Reproduced defect and bounded red/green regression of real Core provenance, host bridge and local Git commit; not official release or Windows GUI acceptance.

## Provenance
- Known Source: Sigma screenshot reports `Tiinex post-stage automation stopped for core/native/business: tiinex.core-package.version-mismatch:0.63.0:0.62.0`. Source Workspace recovered from tiinex-001-1-1-1-1-1-1-1-1.handoff-package(1).zip SHA-256 479c83eb42be0ded2fb8ab87cf6a003a7d10a4937fd5ab9d231af55df01c3528; orient ready, zero findings. Exact changed-file Git blob identities checked read-only against Tiinex/extension-vscode master d66647c52761a9236bdf3b7c7b3459f8589141c1, including original binding blob 691682287922f4b0ddde75156bf51b0b637e2ba4 and bridge blob 7c3b6670b846050e4b47a90935e65c16699e8ae6. GitHub comparison 9a301dc7431fa9aa5497d88c298416f52d81837a to d66647c52761a9236bdf3b7c7b3459f8589141c1 changed only package.json, package-lock.json and CHANGELOG.md; these three baseline file bytes were reconstructed and independently matched current remote blob hashes. Recovered Core 0.63.0 from the supplied sim-block-tower-007-1-1-1-1-1-1-1-1-1-1-1-1-1.handoff-package.zip exact descriptor-verified bootstrap (bootstrap SHA-256 0bcb2d84100feebf6cd2cbf9d5a5921d346ff9d2e00f3a8e8bb703c8f82008eb; composition SHA-256 71904c20c25e64d2b33ea034357d3ccd4db61b39ce7d130c7dfe45ca655f10f6; orient ready/zero findings). No SimBlockTower Workspace material used in the fix or included in the delivery.
- Preservation Basis: Exact source changes and executable regressions accompany this Evidence. The original source and donor carriers remain unchanged. Preserve source/operation identity, concrete outcomes and limits without unrelated domain material or raw logs.
- Provenance Limits: Linux Node 22.16.0 and local Git. Actual carried Core package source bytes, not a registry tarball attestation. Complete latest 17-Workspace generated predecessor unavailable in the current runtime. Deliver only the recovered vscode Workspace with verified current release metadata and this delta; do not claim exact current complete remote tree or replace other Workspaces. The changed existing source/test/doc paths were matched against current remote blob hashes. No access to Sigma's current index, installed extension host or local unstaged bytes.

## Evidence Material
- original-defect
  - Material: [Core binding](../../../src/host/corePackageBinding.ts), [shared bridge](../../../src/tiinex/bootstrap.ts), [Git automation](../../../src/gitAutomation.ts). Automatic post-stage uses prepareBundledRuntime before preparing reviewed staged commits and deriving exact Git provenance. The original shared binder required declaration/lock/install equality in Published/legacy mode; an independently installed 0.63.0 with 0.62.0 lock threw before the operation. Executed the new real staged-commit regression against original transpiled binding/bridge; exit 1, exact error `tiinex.core-package.version-mismatch:0.63.0:0.62.0`.
  - Material Kind: Direct user report, static source inspection and red regression.
  - Description: The earlier Local/Latest-only correction could not solve this actual published/legacy selection path. No inference from mere version difference to ABI compatibility.
- corrected-host-boundary
  - Material: [Binding](../../../src/host/corePackageBinding.ts) now selects actual direct installed package for host-operation, or explicit Local, with realpath containment and file/name/version checks. Release metadata is descriptive; installed-runtime-drift is not installed-package qualification. No fallback to ancestor installation or open sibling on a version match. [Bridge](../../../src/tiinex/bootstrap.ts), lineage and native agent callers select the operational intent explicitly; package-vsix and isolated first-use select package-qualification explicitly. Actual Git provenance requires ready, expected schema, nonempty message and entry array. Existing staged review/commit/push safety and carrier integrity checks unchanged.
  - Material Kind: Local implementation and scope review.
  - Description: No catch-and-ignore, fake success, commit fallback, auto dependency mutation or relaxation of release qualification. Explicit Local still resolves the chosen source. Missing/invalid actual runtime and unqualified operations remain blockers.
- green-regression
  - Material: [Executable regression](../../../test/releaseIndependence.regression.mjs): six targeted tests pass, including original strict Local/Latest/Published checks, host drift for installed Marketplace-like layout with no .git, stale/missing/malformed lock and stale Latest metadata, invalid actual package and absent direct installation, actual Core provenance and exact reviewed commits in three disposable repositories named core/native/business. Actual donor 0.63.0; extension manifest and lock 0.62.0. Repeated original red test with candidate: pass. Actual Git write-tree matches reviewed and committed tree for each repository; no remote push; manifest/lock and installed version unchanged. Three exact focused linked/restart/runtime checks extracted from test/run.mjs pass. Marketplace task 16/16 and VSIX release boundary script pass, native agent discovery and Role sync regression scripts pass. Strict targeted TypeScript noEmit of binding, bootstrap and host/git passes; all 88 TypeScript source modules transpile. No whole SDK typecheck, complete host regression, registry-backed official VSIX or Windows GUI test was run.
  - Material Kind: Executed local red/green and boundary tests.
  - Description: This directly covers the reported release drift and real staged Git preparation/commit mechanics, not all prior Incoming or schema-source errors. Release policy rejects the drift binding and strict package path rejects the exact mismatch. Real unavailable/invalid operation receipts still block instead of producing fallback commit text.

## Preservation And Fidelity
- Preservation State: Bounded correction with previous Task/Evidence preserved. Original exact package.json and package-lock.json from current remote remain unchanged by the fix. Unreleased note is added separately; no version bump, local user state mutation or remote mutation.
- Fidelity Notes: Keep runtime selection, actual operation contract, carrier source integrity and release qualification separate. Runtime binding is not proof of arbitrary version compatibility. Do not equate reported Windows symptom with full end-to-end Windows acceptance. The donor runtime was used in a disposable host fixture, not modified or deployed.
- Known Losses: Full Windows extension activation/Marketplace official registry install and upload untested; no complete user local index or latest full implementation carrier in this runtime. No independent full audit of earlier schema-content ambiguity.

## Interpretation Limits
- Does Not Prove: Every arbitrary Core/host API combination, all cross-version carriers, all native content compositions, release acceptance, or resolution of the distinct duplicate-schema initialization failure.
- Must Not Be Treated As: Permission to publish mismatched dependency tuples, to disable actual integrity or operation checks, to force source selection, to replace unrelated Workspace snapshots or to mutate the operator's repository remotely.
- Not Yet Used As: final installed Windows acceptance; use the normal release workflow after applying this fix and retaining the operator's existing release metadata. No extra repeated operator batch requested.

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-2-separate-host-selection-from-release-qualification.trace.md](001-2-separate-host-selection-from-release-qualification.trace.md)
  - Value: tijKcq72m-9c-q60Ky5ISYdgzVYC8yPWvLfuXZdReTc

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: dPf7jSMriiHJ1aBcNh6LFV7DfwXqcGppPiagbYCdDOs