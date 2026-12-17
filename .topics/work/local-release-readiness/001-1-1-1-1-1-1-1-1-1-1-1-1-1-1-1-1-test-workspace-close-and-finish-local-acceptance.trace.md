# Continuity Context

- Envelope Schema: [tiinex.root.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/tiinex.root.v1.schema.md)
- Parent
  - Parent Schema: [tiinex.evidence.v1](https://github.com/Tiinex/docs/blob/9ef3c2caed38152b1948c93cb45c985786660d91/.topics/.schemas/core/evidence/tiinex.evidence.v1.schema.md)
  - Created At: 2026-12-17 16:07:23
  - Trace: [001-1-1-1-1-1-1-1-1-1-1-1-1-1-1-1-close-workspace-discovery-rows-until-modified.trace.md](001-1-1-1-1-1-1-1-1-1-1-1-1-1-1-1-close-workspace-discovery-rows-until-modified.trace.md)
  - Origin:
    - [relative](001-1-1-1-1-1-1-1-1-1-1-1-1-1-1-1-close-workspace-discovery-rows-until-modified.trace.md)
- Current
  - Current Schema: [tiinex.handoff.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/coordination/handoff/tiinex.handoff.v1.schema.md)
  - Created At: 2026-12-17 16:07:24
  - Authors: Anchor
  - Why: Return one bounded local acceptance after the requested Close correction
  - Summary: Sigma tests Workspace Close and finishes remaining local acceptance
  - Status: ready/local

---

# Test Workspace Close and finish local acceptance

## Handoff Parties
- Purpose: Confirm the last requested Discovery improvement and complete the existing local release gate.
- From: Anchor
- From Kind: role
- From Reference: [Anchor Role](business::.topics/roles/001-1-anchor-role.trace.md)
- To: Sigma
- To Kind: role
- To Reference: [Sigma Role](business::.topics/roles/001-4-sigma-role.trace.md)

## Transfers
- local-acceptance
  - Transfer Kind: work
  - Controlling Artifact: [Workspace ergonomics Task](001-1-1-1-1-1-1-1-1-1-1-1-1-restore-conversation-transport-continuity-and-reduce-host-fricti.trace.md)
  - Description: Receive only the VS Code changes; build linked extension (Local), reload. Close a Workspace directory and ZIP in Discovery. Refresh must keep both hidden; modify a file in a disposable copy of the directory, then replace the disposable ZIP with a changed valid ZIP. Only each changed source should reappear. Continue the previous local acceptance in natural use (Latest To Incoming, prefix close, Replace toggle, Convert if relevant) and complete outstanding Core and VS Code Commit Repository reviews with Leave staged. Do not repeat previous successful tests. Return PASS or first unexpected result; no debugging required.
  - Boundary: No publication or commit/push requested. Do not modify real projects or original Capture files merely to test Close.

## Required Context
- implementation
  - Material: Current VS Code changes and regression evidence.
  - Material Reference: [Close evidence](001-1-1-1-1-1-1-1-1-1-1-1-1-1-1-1-close-workspace-discovery-rows-until-modified.trace.md)
  - Purpose: Explain the small new delta and test limits.
  - Availability: available

## Reference Context
- previous-acceptance
  - Material: Previous local test.
  - Material Reference: [Previous Handoff](001-1-1-1-1-1-1-1-1-1-1-1-1-1-1-test-the-streamlined-workspace-flow-and-finish-local-acceptance.trace.md)
  - Purpose: Retain remaining acceptance without duplicating successful tests.
  - Availability: available

## Retained Responsibilities
- engineering
  - Retained By: Anchor
  - Retained By Reference: [Anchor Role](business::.topics/roles/001-1-anchor-role.trace.md)
  - Responsibility: Investigate failures and prepare qualified release after local acceptance.

## Exclusions And Dependencies
- host
  - Kind: unresolved-dependency
  - Description: Actual Windows watcher and installed SDK behavior, prior outstanding local acceptance and registry qualification remain open. Close is session-local and changes are detected by filesystem metadata; ignored Git/runtime/dependency directories do not reopen rows.

## Completion Expectation
- Signal Kind: disposition
- Signal Meaning: PASS or first unexpected result; either completes the requested test. No publication yet.
- Return To: Anchor
- Return To Reference: [Anchor Role](business::.topics/roles/001-1-anchor-role.trace.md)

## Interpretation Limits
- Does Not Mean: Local acceptance proves an installed official VSIX or authorizes publication.
- Must Not Be Used To Claim: General Collector acceptance or permission to replace unrelated material.

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-1-1-1-1-1-1-1-1-1-1-1-1-1-1-1-close-workspace-discovery-rows-until-modified.trace.md](001-1-1-1-1-1-1-1-1-1-1-1-1-1-1-1-close-workspace-discovery-rows-until-modified.trace.md)
  - Value: 19vhZmqd-_dCj3NtoeMOpYesXi2tu7qrbpudMHgYIZo

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: gKsr8UlAtBp5nhWj_g9yAcFJFwkTzblqAuHB3OP1f3g