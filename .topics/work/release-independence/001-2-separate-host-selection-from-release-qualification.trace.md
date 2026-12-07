# Continuity Context

- Envelope Schema: [tiinex.root.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/tiinex.root.v1.schema.md)
- Parent
  - Parent Schema: [tiinex.task.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/core/task/tiinex.task.v1.schema.md)
  - Created At: 2026-12-06 05:01:59
  - Trace: [001-qualify-release-independent-runtime-binding.trace.md](001-qualify-release-independent-runtime-binding.trace.md)
  - Origin:
    - [relative](001-qualify-release-independent-runtime-binding.trace.md)
- Current
  - Current Schema: [tiinex.task.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/core/task/tiinex.task.v1.schema.md)
  - Created At: 2026-12-07 22:10:33
  - Authors: Anchor (ChatGPT)
  - Why: Sigma requested a verified correction before release
  - Summary: Separate host runtime selection from release qualification
  - Status: ready/local

---

# Separate host runtime selection from release qualification

## Objective
Correct Sigma's reproduced post-stage stop on `tiinex.core-package.version-mismatch:0.63.0:0.62.0`, including ordinary installed Marketplace and linked host use. The prior release-independence change handled explicit Local and recorded Latest selections but left ordinary installed host execution coupled to release metadata. Treat version identity as descriptive, not compatibility, without silently changing the selected runtime or weakening exact package and carrier qualification.

## Done Criteria
- Every ordinary host caller, including shared bundled/host runtime, lineage maintenance and native agent discovery/Role sync, uses the actual direct installed Core identity or an explicitly selected Local source. Missing, stale, malformed or differently versioned release lock metadata does not independently block host execution. A legacy linked layout no longer infers a different sibling executable merely from version equality. Actual direct package name, version, physical entrypoint containment, file presence and operation-specific result remain checked. No implicit npm install, lock rewrite, open Workspace source substitution or version bump.
- Keep the strict package-qualification path explicit at VSIX packaging and isolated official first use. Published exact declaration/lock/installation, registry integrity, existing ABI and carrier/bootstrap/source gates retain their previous meaning. Drift is not release-qualified; explicit development selection is not a published release.
- Exercise the actual staged Git provenance operation and reviewed commit preparation with Core 0.63.0 while declaring/locking 0.62.0. Preserve all exact staged snapshot, conflict, branch and push checks. A blocked or wrong-contract provenance receipt must not produce a commit message. Reproduce the original failure and test the corrected path with no new manual operator batch.
- Preserve the prior release-independence Task/Evidence as historical context, document the revised boundary, and retain a regression for ordinary installed, explicit Local, published and Latest selection, linked host restart, missing actual package and strict release rejection. Verify a bounded candidate with no modification to other Workspaces, no remote mutation or release.

## Scope
VS Code host binding, shared runtime callers, two package entrypoints, Git provenance receipt check, regression tests and release/operator documentation. Preserve current upstream 0.1.12 package and lock bytes; add a meaningful Unreleased note without selecting or bumping a release version. A separate narrow patch intentionally excludes changelog, manifest and lock so the operator's staged release metadata need not be overwritten. No Core semantic change or new transport/schema bypass. Earlier unrelated duplicate-schema runtime initialization error is not proven resolved by this correction.

## Dependencies
[Earlier release-independence Task](001-qualify-release-independent-runtime-binding.trace.md), [earlier regression Evidence](001-1-release-independent-runtime-binding-regression.trace.md), [binding](../../../src/host/corePackageBinding.ts), [portable bridge](../../../src/tiinex/bootstrap.ts), [regression](../../../test/releaseIndependence.regression.mjs), and [strict release gate](../../../scripts/vsix-release-policy.mjs). Sigma retains merge/commit/push/Marketplace publication authority. Actual installed Windows acceptance and registry-backed official build remain separate.

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-qualify-release-independent-runtime-binding.trace.md](001-qualify-release-independent-runtime-binding.trace.md)
  - Value: Vc64y01R99nRlKwaXVlc9PIuI0j2FvzHWcbkOIYcmfI

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: tijKcq72m-9c-q60Ky5ISYdgzVYC8yPWvLfuXZdReTc