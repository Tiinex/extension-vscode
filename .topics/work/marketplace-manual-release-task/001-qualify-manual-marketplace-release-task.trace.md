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
  - Created At: 2026-12-05 21:40:00
  - Authors: Anchor (bounded session)
  - Why: Operator requested a reusable VS Code Task instead of memorizing release commands
  - Summary: Repeatable manual Marketplace build and corrective 0.1.10 metadata
  - Status: ready/local

---

# Qualify repeatable manual Marketplace release build

## Objective

Provide a repository-owned VS Code Task for recurring manual Marketplace releases, invoking the existing strict release path without automatic publication. Prepare the next corrective extension version to distribute the separate qualified Core Parent-retention change after its actual npm publication.

## Done Criteria

- Reconcile the carried extension with the exact current published Git source; preserve already updated Interop OpenAI and Native locks, retain Unreleased and prepare synchronized next extension version metadata. Do not invent the next Core version or integrity.
- Expose a reusable version-independent VS Code Task that selects exact published dependencies, runs strict release validation and transition roundtrip, builds the official VSIX and verifies its bytes. Do not expose an unverified official output at the expected upload path, overwrite an existing output, bump versions, commit, push or upload automatically.
- Require review and commit of version or dependency changes before final qualification; block on failed steps and source drift. Add focused regression tests and retain the actual local qualification evidence.
- Require the separately published Core Parent-retention correction, real registry installation, full local Windows release execution and installed-extension acceptance before manual Marketplace upload.

## Scope

Existing vscode Workspace release orchestration, version metadata, tests, documentation and this Task/Evidence only. Do not alter Core, native or provider implementations or add a new Workspace. Reconcile only the two exact published extension manifest files whose Interop OpenAI pin advanced since the parent carrier. Preserve all prior Core candidate and other Workspace snapshots; the task is a host convenience over established commands, not a second release or semantic authority. No remote mutation.

## Dependencies

Existing Tiinex Tooling Project and [prior Marketplace release Task](../marketplace-author-integrity-release/001-qualify-marketplace-author-integrity-release.trace.md). Core Parent-retention Task in the carried core Workspace at `.topics/work/author-overwrite-parent-retention/001-preserve-author-overwrite-parent.trace.md`; the current Core remote head cad9cc176dac00288f4bd71084c2d7f56b3923e5 published 0.60.0, which predates that candidate. Use the actual future publication receipt and existing exact source-bound release dependency selector; do not infer a future version from the candidate source version. Operator owns commits and final upload.

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-1-3-tiinex-tooling-project.trace.md](https://github.com/Tiinex/business/blob/b9721ff160c2eb31979ecf7bdff3fc4dd3711217/.topics/initiatives/001-1-3-tiinex-tooling-project.trace.md)
  - Value: YlMb1HXKR832_oAFuyIni3y_5gPLlNkz5kZKNhX02XA

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: DuM3rZ4TgV_o9BNj2gdPAlDJxqfOjbxnBISYitqIVLQ