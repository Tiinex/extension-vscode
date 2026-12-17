# Continuity Context

- Envelope Schema: [tiinex.root.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/tiinex.root.v1.schema.md)
- Parent
  - Parent Schema: [tiinex.task.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/core/task/tiinex.task.v1.schema.md)
  - Created At: 2026-12-17 00:22:12
  - Trace: [001-prepare-next-local-vscode-candidate.trace.md](001-prepare-next-local-vscode-candidate.trace.md)
  - Origin:
    - [relative](001-prepare-next-local-vscode-candidate.trace.md)
- Current
  - Current Schema: [tiinex.evidence.v1](https://github.com/Tiinex/docs/blob/9ef3c2caed38152b1948c93cb45c985786660d91/.topics/.schemas/core/evidence/tiinex.evidence.v1.schema.md)
  - Created At: 2026-12-17 00:24:07
  - Authors: Anchor
  - Summary: Local package discovery and commit candidate — test evidence
  - Status: ready/local

---

# Local package discovery and commit candidate — test evidence

## Supported Claim Or Question
- Supported Claim Or Question: Are the earlier Cultivation package-discovery improvements and the new published-Parent recovery bridge coherent enough for one bounded local Windows acceptance test?
- Evidence Role: Development source qualification and actual Core CLI/host bridge replay; not installed Windows or Marketplace release acceptance.

## Provenance
- Known Source: Exact 226-file VS Code baseline carried in tiinex-core-001, matching GitHub tree 7357c99e0d6d6e12fd8b482548512b2e95ce0aee; recovered six-file VS Code delta from tiinex-cultivation-evolution-003-2-anchor-to-sigma.handoff-package.zip. Core baseline Git tree 7a1e45d6056c8803a25233801c967c039508534f and its owner-local material-fidelity candidate. GitHub read-only tree check confirmed the same 226 and 665 source baseline members during this work.
- Preservation Basis: Maintained host source and tests, [development suite](results/development-bridge.txt), [actual host stage replay](results/host-stage-replay.txt), [typecheck scope](results/typecheck-scope.txt). Prior carrier bytes remain unchanged. Core's exact full validation and evidence are in its own work area.
- Provenance Limits: Linux Node 22.16.0; local Core/Native/Interop tarball test composition, available global TypeScript 5.8.3 and Node typings rather than the locked SDK toolchain. Initial suite reached the final typecheck probe and failed due to missing local Node types; supplying available types in disposable ignored node_modules allowed the suite to finish. No registry install, exact locked SDK-wide build, Windows extension host, live GitHub HTTP call or official VSIX verified.

## Evidence Material
- incoming-and-discovery
  - Material: [Carrier filename display](../../../src/core/carrierFilename.ts), [Incoming retries](../../../src/core/incomingAutoRetry.ts), [operator trees](../../../src/operatorTrees.ts), [host contract test](../../../test/major-attach-host-contract.test.cjs).
  - Material Kind: Recovered and requalified source delta and regressions.
  - Description: Preserve the earlier candidate: bounded retry for moving incoming files, optional latest package branches and suffix hiding, Discovery: Packages label, and one effective source projection for Attach/Preview/Pack. Both presentation options default off. No actual file renames, destructive changes, or Workspace discovery added.
- staged-parent-recovery
  - Material: [Shared host bridge](../../../src/tiinex/bootstrap.ts), [host regressions](../../../test/run.mjs), [actual stage replay](results/host-stage-replay.txt).
  - Material Kind: Source correction, test and actual portable CLI interaction with injected exact read receipt.
  - Description: First ask Core for staged validation; if blocked, read only its distinct commit-pinned targets through the existing editor read helper with bounded concurrency, then re-run the same Core gate once. A returned read is not a validation verdict. Actual candidate delta replay requested one known published Business Parent for each Workspace; Core and VS Code both returned ready/clean with zero findings for the exact bytes, and blocked with one finding when missing or wrong hash. No unrelated repository crawling or change to commit authority. Existing Git material-selection semantics unchanged.
- local-regression
  - Material: [Raw development suite](results/development-bridge.txt), [typecheck scope](results/typecheck-scope.txt).
  - Material Kind: Executed source-only host and local installed Core fixture tests.
  - Description: 200/200 bridge cases, all four supplemental checks including large carrier and strict Outgoing method typecheck. Targeted strict bootstrap typecheck and all-source syntax transpile completed. No exact locked SDK-wide build or real Windows host yet. Core 984/984, including 340-file Capture fixture, portable smoke and bootstrap in Core's own evidence.

## Preservation And Fidelity
- Preservation State: Both Workspaces contain their own work explanations and evidence; no version or dependency pin changed. Previous six-file candidate and added host read bridge preserved together.
- Fidelity Notes: Keep the previous published-mode release tuple untouched; use existing linked Local task for the test. Stage read replay is an actual CLI roundtrip with injected previously verified bytes, not a live network test. No registry availability or installed-host behavior inferred.
- Known Losses: No exact locked dependency install, full Windows UI/build, published npm revision or release VSIX.

## Interpretation Limits
- Does Not Prove: Full installed VS Code acceptance or Marketplace readiness, actual npm availability, or that human review occurred.
- Must Not Be Treated As: Release authorization, a reason to bypass validation, or a request for Sigma to repair code.
- Not Yet Used As: Human acceptance, commit/push or publication.

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-prepare-next-local-vscode-candidate.trace.md](001-prepare-next-local-vscode-candidate.trace.md)
  - Value: nY5NRWzGUyoq-wGpiPZDAufoWiEebwY-jc4JNmOQPPw

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: m1SGruoByFXHE3yLOBx-5KsDCMuG4n5_s1QxsG7DfVU