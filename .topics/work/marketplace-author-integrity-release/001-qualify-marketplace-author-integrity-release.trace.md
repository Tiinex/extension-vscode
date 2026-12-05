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
  - Created At: 2026-12-05 00:08:29
  - Authors: Anchor (bounded session)
  - Why: Distribute the qualified Core author integrity correction and resolve Marketplace validation regression
  - Summary: VS Code 0.1.9 corrective release metadata and qualification
  - Status: ready/local

---

# Qualify Marketplace author integrity corrective release

## Objective

Prepare VS Code extension 0.1.9 to distribute the published Core author-overwrite integrity correction and restore the required Unreleased changelog heading, without bypassing the existing release qualification.

## Done Criteria

- Preserve existing changelog history, restore the required Unreleased heading and document the correction under 0.1.9; align manifest and lock versions.
- Pin the actual published Core correction with exact source and publication-integrity evidence; preserve the Native and Interop OpenAI distribution pins.
- Reproduce the reported Marketplace assertion and pass its unchanged test after correction; run static release audit and release boundary regressions. Require the operator's actual registry install, complete release validation and official VSIX verification before publication.

## Scope

Only the existing VS Code repository's release metadata and this Task/Evidence. No Core implementation, schema, runtime target, release gate weakening or remote mutation. This candidate does not itself publish a Marketplace release.

## Dependencies

Existing Tiinex Tooling Project and published Core correction [Task](https://github.com/Tiinex/core/blob/cad9cc176dac00288f4bd71084c2d7f56b3923e5/.topics/work/author-overwrite-integrity/001-preserve-qualified-author-overwrite.trace.md), [transaction regression Evidence](https://github.com/Tiinex/core/blob/cad9cc176dac00288f4bd71084c2d7f56b3923e5/.topics/work/author-overwrite-integrity/001-2-author-overwrite-transaction-regression.trace.md). Operator supplies local Windows build and acceptance; Core 0.60.0 publication receipt is recorded in child Evidence.

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-1-3-tiinex-tooling-project.trace.md](https://github.com/Tiinex/business/blob/b9721ff160c2eb31979ecf7bdff3fc4dd3711217/.topics/initiatives/001-1-3-tiinex-tooling-project.trace.md)
  - Value: YlMb1HXKR832_oAFuyIni3y_5gPLlNkz5kZKNhX02XA

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: hBwlRMhmsJJbxwYPTs_RBxOawREnalUWRMpgbW_2Nho