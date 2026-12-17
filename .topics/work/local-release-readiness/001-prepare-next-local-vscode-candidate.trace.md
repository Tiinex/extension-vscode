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
  - Created At: 2026-12-17 00:22:12
  - Authors: Anchor
  - Why: Sigma requested predictable Incoming discovery and a commit-ready local release
  - Summary: Prepare the next local VS Code candidate
  - Status: ready/local

---

# Prepare the next local VS Code candidate

## Objective
Make Incoming and package discovery less cumbersome for Sigma, keep Attach/Preview/Pack bound to the same effective Workspace source, and let the existing commit review recover a qualified published Parent rather than block valid cross-repository work. Prepare one local human acceptance boundary before Core npm and Marketplace release.

## Done Criteria
- Retry a recently moving download within the existing bounded Incoming mechanism. Keep all existing source qualification, byte binding and failure reporting.
- Offer optional Latest packages only and Hide package suffix controls (off by default); retain terminal parallel branches per prefix. Rename Discovery to Discovery: Packages without implementing future Workspace discovery.
- Attach, Preview and Pack use the same effective source when an Incoming Workspace has been staged; a display choice does not create write authority.
- Staged validation uses Core's required-Parent requests and the editor's existing commit-pinned read mechanism. A missing or invalid read still blocks; no unrelated repository traversal or commit/push performed by this retry.
- Review existing source and regression results in the owning Workspace, qualify the actual local candidate with Sigma, and keep npm publication and the official Marketplace VSIX gate separate.

## Scope
VS Code host source and tests, with shared Core material/export and staged validation changes maintained separately in Core. This Task records the current rework/release boundary and the earlier six-file Cultivation candidate, not an assertion that the earlier implementation was preceded by this Task. No version bump, dependency-pin substitution, new schema, release workflow redesign or remote mutation.

## Dependencies
Published Tiinex Tooling Project; prior [Incoming performance work](../incoming-performance/001-improve-incoming-qualification-and-replace-responsiveness.trace.md); Sigma's feedback on moving downloads, source selection and Discovery; Core material-fidelity work and its external-Parent staged validation correction; exact reviewed local Core, Native and Interop OpenAI source composition. Windows linked-extension and later registry-backed qualification remain required.

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-1-3-tiinex-tooling-project.trace.md](https://github.com/Tiinex/business/blob/b9721ff160c2eb31979ecf7bdff3fc4dd3711217/.topics/initiatives/001-1-3-tiinex-tooling-project.trace.md)
  - Value: YlMb1HXKR832_oAFuyIni3y_5gPLlNkz5kZKNhX02XA

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: nY5NRWzGUyoq-wGpiPZDAufoWiEebwY-jc4JNmOQPPw