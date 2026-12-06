# Continuity Context

- Envelope Schema: [tiinex.root.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/tiinex.root.v1.schema.md)
- Parent
  - Parent Schema: [tiinex.project.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/coordination/project/tiinex.project.v1.schema.md)
  - Created At: 2026-10-03 22:13:35
  - Trace: [001-1-3-tiinex-tooling-project.trace.md](https://github.com/Tiinex/business/blob/b9721ff160c2eb31979ecf7bdff3fc4dd3711217/.topics/initiatives/001-1-3-tiinex-tooling-project.trace.md)
  - Origin:
    - [browse + git](https://github.com/Tiinex/business/blob/b9721ff160c2eb31979ecf7bdff3fc4dd3711217/.topics/initiatives/001-1-3-tiinex-tooling-project.trace.md)
- Current
  - Current Schema: [tiinex.task.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/core/task/tiinex.task.v1.schema.md)
  - Created At: 2026-12-06 05:01:59
  - Authors: Anchor
  - Why: Sigma reported forced release after Core merge; preserve strict integrity while removing reproduced unnecessary release coupling
  - Summary: Decouple development and carrier source selection from Marketplace release
  - Status: ready/local

---

# Qualify release-independent runtime binding

## Objective

Keep ordinary VS Code development, carrier consumption and selected Workspace manufacture independent of Marketplace publication while retaining exact source, package integrity and release qualification. Sigma reported that after merging Core most extension features, including Incoming, complained about a version difference; an emergency Marketplace release restored operation. The original error text is unavailable. Correct the reproduced binding and source-selection defects without asserting that either is the unique cause of the historical incident.

## Done Criteria

- Explicit Local and recorded Latest development selections continue to qualify after a release declaration/lock change, and reject incorrect source identity or unexpected installed versions. Published and legacy installed release binding retain strict declaration/lock/install checks; release qualification must not accept development bindings.
- Qualify and select the actual Core source represented by the requested Workspace (local or exact qualified incoming archive), independent of Workspace naming and installed host Core version. Retain Core's exact runtime/source representation guard, reject ambiguity, and never silently substitute ambient source.
- Verify that differently versioned existing carriers can be oriented in both directions without weakening carrier/bootstrap integrity. Do not equate version identity with compatibility or promise compatibility across arbitrary format changes.
- Retain the manual release gate and prepare meaningful changelog notes for a deliberately chosen next version from Unreleased, requiring review and commit before manufacture. Do not bump versions or rewrite historical releases automatically.
- Preserve focused red/green regression and existing bridge/package/release tests. Distinguish local fixture qualification from actual registry-backed official VSIX and Windows host acceptance. No extra operator batch absent a specific unresolved decision.

## Scope

Existing vscode Workspace implementation, tests, release documentation and Task/Evidence only. Exact remote baseline ad75a9e026615ed1b5eea8a9d6ade1c3cf43546c; extension 0.1.11, published dependency pins Core 0.62.0, Native 0.2.0 and Interop OpenAI 0.25.0 remain unchanged. Core's semantic/manufacture guards and all other Workspace snapshots remain unchanged. No remote mutation or release. Candidate for Sigma's next planned release; operator owns review and acceptance.

## Dependencies

Tiinex Tooling Project and [manual Marketplace release Task](../marketplace-manual-release-task/001-qualify-manual-marketplace-release-task.trace.md). Existing portable runtime/package-source qualification and host dependency mode receipts. [Release independence regression](../../../test/releaseIndependence.regression.mjs) and [release orchestration regression](../../../test/marketplaceReleaseTask.regression.mjs). Original user incident remains reported rather than exactly reproduced; assess a new exact receipt if the historical symptom recurs. Official publication and installed Windows acceptance remain separate.

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-1-3-tiinex-tooling-project.trace.md](https://github.com/Tiinex/business/blob/b9721ff160c2eb31979ecf7bdff3fc4dd3711217/.topics/initiatives/001-1-3-tiinex-tooling-project.trace.md)
  - Value: YlMb1HXKR832_oAFuyIni3y_5gPLlNkz5kZKNhX02XA

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: Vc64y01R99nRlKwaXVlc9PIuI0j2FvzHWcbkOIYcmfI