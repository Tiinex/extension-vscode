# Continuity Context

- Envelope Schema: [tiinex.root.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/tiinex.root.v1.schema.md)
- Parent
  - Parent Schema: [tiinex.evidence.v1](https://github.com/Tiinex/docs/blob/9ef3c2caed38152b1948c93cb45c985786660d91/.topics/.schemas/core/evidence/tiinex.evidence.v1.schema.md)
  - Created At: 2026-12-17 00:24:07
  - Trace: [001-1-package-discovery-and-commit-qualification.trace.md](001-1-package-discovery-and-commit-qualification.trace.md)
  - Origin:
    - [relative](001-1-package-discovery-and-commit-qualification.trace.md)
- Current
  - Current Schema: [tiinex.handoff.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/coordination/handoff/tiinex.handoff.v1.schema.md)
  - Created At: 2026-12-17 00:24:52
  - Authors: Anchor
  - Summary: Test the local VS Code candidate before npm release
  - Status: ready/local

---

# Test the local VS Code candidate before npm release

## Handoff Parties
- Purpose: Confirm the updated Core and VS Code work in Sigma's real Windows environment before publishing either product.
- From: Anchor
- From Kind: role
- From Reference: [Anchor Role](business::.topics/roles/001-1-anchor-role.trace.md)
- To: Sigma
- To Kind: role
- To Reference: [Sigma Role](business::.topics/roles/001-4-sigma-role.trace.md)

## Transfers
- local-acceptance
  - Transfer Kind: work
  - Controlling Artifact: [Local VS Code candidate](001-prepare-next-local-vscode-candidate.trace.md)
  - Description: Apply only the reviewed Core and VS Code Workspace changes through your normal Incoming workflow. Preserve unrelated local changes. In the linked extension checkout run the existing VS Code task `Tiinex: Build linked extension (Local)` and reload VS Code. In Discovery: Packages, open Display Options and try Latest packages only and Hide package suffix; verify that older branches are hidden, parallel terminal branches remain and the displayed suffix can be restored. Receive a package and try Attach/Preview/Pack with the intended effective Workspace source (no need to send the result to anyone). Then stage the reviewed Core and VS Code changes in their own repositories and use `Tiinex: Commit Repository…` to reach the commit review for each. Choose Leave staged rather than Commit or Commit + Push. A valid published Business Parent should no longer block the review. Return PASS if the normal flow works, or the first failure/screenshot. Stop if the build or any test fails; no debugging is requested.
  - Boundary: No npm or Marketplace publication yet. Do not overwrite unrelated work, apply the context-only Business/Native/Interop snapshots over newer local material, or commit/push before the result is reviewed. If your local sources differ from the carried baseline, stop rather than force replacement. The build uses the existing linked Local setup; missing host dependencies are a valid test result.

## Required Context
- vscode-evidence
  - Material: VS Code source delta, local bridge tests and exact host-stage replay, with limitations.
  - Material Reference: [VS Code evidence](001-1-package-discovery-and-commit-qualification.trace.md)
  - Purpose: Explain what changed and what was already tested.
  - Availability: available
- core-correction
  - Material: Core's shared staged-validation correction and its provenance.
  - Material Reference: [Core staged validation evidence](core::.topics/work/material-fidelity/001-2-1-recover-published-parent-in-staged-validation.trace.md)
  - Purpose: Explain the earlier blocker and what the local test should now observe.
  - Availability: available

## Reference Context
- core-paths
  - Material: Core's material path fidelity and collision correction, including the 984-test validation.
  - Material Reference: [Core path evidence](core::.topics/work/material-fidelity/001-1-2-1-2-preserve-export-paths-and-avoid-collisions.trace.md)
  - Purpose: Review Core work; no separate browser or Collector test requested from Sigma.
  - Availability: available

## Retained Responsibilities
- implementation-and-release
  - Retained By: Anchor
  - Retained By Reference: [Anchor Role](business::.topics/roles/001-1-anchor-role.trace.md)
  - Responsibility: Diagnose any failure, correct code and artifacts, reconcile the accepted source, then provide the npm landing and registry-backed Marketplace release boundary. Chrome continues independently. Sigma need not repair provenance or debug this candidate.

## Exclusions And Dependencies
- release-gate
  - Kind: unresolved-dependency
  - Description: Full locked SDK-wide Windows build, live host reads and local UI acceptance are not yet observed. Native/Interop OpenAI are included as required local composition context, not changed source. Async material access, generic Collector placement and Chrome/Site final releases are outside this test.

## Completion Expectation
- Signal Kind: disposition
- Signal Meaning: Send PASS, or the first failing step and screenshot/error. Either result completes this bounded test. No repeated test, commit or publish requested in this Handoff.
- Return To: Anchor
- Return To Reference: [Anchor Role](business::.topics/roles/001-1-anchor-role.trace.md)

## Interpretation Limits
- Does Not Mean: Local test acceptance automatically authorizes npm or Marketplace publication, or proves installed official VSIX behavior.
- Must Not Be Used To Claim: General Collector release, mounted browser qualification, or permission to replace unrelated work.

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-1-package-discovery-and-commit-qualification.trace.md](001-1-package-discovery-and-commit-qualification.trace.md)
  - Value: m1SGruoByFXHE3yLOBx-5KsDCMuG4n5_s1QxsG7DfVU

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: ufQjYpG8xL9ZjmI71Nr1jRePzIj9lCHNeJlDLjJJPus