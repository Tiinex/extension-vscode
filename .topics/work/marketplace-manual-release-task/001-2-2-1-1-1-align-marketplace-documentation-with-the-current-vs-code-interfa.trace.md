# Continuity Context

- Envelope Schema: [tiinex.root.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/tiinex.root.v1.schema.md)
- Parent
  - Parent Schema: [tiinex.handoff.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/coordination/handoff/tiinex.handoff.v1.schema.md)
  - Created At: 2026-12-17 21:40:39
  - Trace: [001-2-2-1-1-receive-the-marketplace-lock-recovery-and-resume-release.trace.md](001-2-2-1-1-receive-the-marketplace-lock-recovery-and-resume-release.trace.md)
  - Origin:
    - [relative](001-2-2-1-1-receive-the-marketplace-lock-recovery-and-resume-release.trace.md)
- Current
  - Current Schema: [tiinex.task.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/core/task/tiinex.task.v1.schema.md)
  - Created At: 2026-12-17 22:10:28
  - Authors: Anchor
  - Summary: Align Marketplace documentation with the current VS Code interface
  - Status: ready/local

---

# Align Marketplace documentation with the current VS Code interface

## Objective
Make the Marketplace presentation and current operator guide accurate, approachable and internally consistent before Sigma publishes the extension.

## Done Criteria
Describe the five real panel sections, standalone Workspace intake, independent Guided Entry versus formal Guided Handoff, optional Roles/Participants, explicit receive/landing, Outgoing and Transport, current settings and realistic limitations. Use a small readable set of current operator-supplied screenshots rather than obsolete or redundant imagery. Preserve historical documentation and lineage through Git instead of presenting it as current guidance. Include user-facing changes since 0.1.19 in Unreleased notes for the next prepared patch; preserve the already pushed 0.1.20 manifest, lock and recorded changelog section. Verify local links, defaults, screenshot payload and existing bridge/release boundaries. Keep historical incident docs out of the shipped VSIX.

## Scope
VS Code documentation, media and packaging exclusion for two historical incident notes only. No feature or runtime code, dependency changes relative to the published source, version increase, extra schema, removal of earlier trace records or remote mutation. No full-size video or carrier committed.

## Dependencies
Sigma's current UI screenshots and explicit pre-publication documentation review request; published release commit e3588be5ae0397e4d53ea9eae962c6a4b2c30f89; existing Marketplace lock-recovery Handoff and prior validated release source. Registry-backed official VSIX and manual acceptance remain Sigma's responsibility.

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-2-2-1-1-receive-the-marketplace-lock-recovery-and-resume-release.trace.md](001-2-2-1-1-receive-the-marketplace-lock-recovery-and-resume-release.trace.md)
  - Value: M_aLlCetL_w0SI3l1xbOLXFyArZlguZSgYpWzmXyX-w

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: rUYVIL3DMr8XEMUb3wc4iawZoQrAjnNIDhOjqVHrKhM