# Changelog

All notable user-visible changes to Tiinex for VS Code are documented here.

## Unreleased

## 0.1.22

### Maintenance

- Prepare a new Marketplace build from reviewed source 0ec398525076; dependency pins unchanged.

## 0.1.21

### User-facing changes since 0.1.19

- Browse standalone Workspace directories and ZIPs in a separate Discovery view, including expandable Feed, Files and Lineage; receive them without first creating a package.
- Use separate Discovery folders, Close/Clear and shared startup Auto Clear, latest-branch filters and compact suffix display. Download copies are grouped into one canonical package row in Discovery and Incoming.
- Open qualified packages automatically according to the Latest To Incoming policy, with optional same-prefix closure and Operator Party Handoff reveal.
- Review matching standalone Workspaces, use the optional Explorer/Tiinex swap during Replace and prepare a Conversation-based Outgoing context while retaining the selected leaf as Parent.
- Resume relevant Conversation continuity through Guided Entry even without a formal Handoff.
- Refresh the Marketplace overview, operator reference and screenshots to reflect the five-view interface.
- Add Marketplace, license and voluntary Ko-fi support badges, plus the native VS Code sponsor link.

## 0.1.20

### Fixed

- Recover interrupted Marketplace preparation locks on retry without allowing simultaneous release tasks.


### Maintenance

- Update @tiinex/core to 0.70.0 (previously 0.68.0).
- Update @tiinex/native to 0.9.0 (previously 0.7.0).

## 0.1.19

### Maintenance

- Update @tiinex/core to 0.68.0 (previously 0.66.0).
- Update @tiinex/interop-openai to 0.29.0 (previously 0.26.0).
- Update @tiinex/native to 0.7.0 (previously 0.5.0).

## 0.1.18

### Maintenance

- Prepare a new Marketplace build from reviewed source 8cb09908d8b0; dependency pins unchanged.

## 0.1.17

### Fixed

- Preserve strict TypeScript narrowing for the qualified archive path when staging carried Incoming workspaces for Outgoing authoring.

## 0.1.16

### Maintenance

- Prepare a new Marketplace build from reviewed source e55161cd56b2; dependency pins unchanged.

## 0.1.15

### Improved

- Prepare Marketplace releases in one task: synchronize patch version, dependency pins and release notes; commit only generated metadata and push after all verification gates, with retry of a pending local release.


### Maintenance

- Update @tiinex/core to 0.66.0 (previously 0.65.0).
- Update @tiinex/interop-openai to 0.26.0 (previously 0.25.0).
- Update @tiinex/native to 0.5.0 (previously 0.4.0).

## 0.1.14

### Fixed

- Keep ordinary host operations, including post-stage Git automation, independent of temporary Core release-lock version drift while preserving exact Marketplace qualification and operation-level failure boundaries.

### Improved

- Show Incoming review and Replace progress before runtime preparation, reuse the selected runtime for independent Workspace mapping, and avoid inapplicable Merge analysis during Replace. Record phase timings without relaxing carrier, Git or ignored-path checks.
- Defer the optional Preserve + Merge proof until requested during a dirty Replace; use indexed path overlap checks, bounded file analysis and deduplicated Git commit candidates while retaining mutation-time protection.

- Batch read-only Discovery/Incoming delta comparisons, retain all changed paths rather than compact previews, accelerate archive CRC checks where supported, and share exact carrier bytes within Incoming snapshot materialization. Keep fresh mutation checks and independent rollback directories.

## 0.1.12

### Fixed

- Keep explicit Local and recorded Latest development runtime selections independent of the Marketplace dependency lock, while retaining exact installed-version and published-release checks.
- Bind Outgoing manufacture to the actual selected Core Workspace package identity, including qualified local fallback and carried sources, without requiring the installed extension to use the same release.

### Improved

- Prepare the selected release's Changelog section from reviewed Unreleased notes when needed, stopping for review rather than requiring empty placeholder entries.

## 0.1.11

### Fixed

- 

### Improved

- 

## 0.1.10

### Fixed

- Distribute the Core correction that preserves an existing declared Parent during ordinary author overwrite, or blocks when continuity cannot be qualified.

### Improved

- Add a repeatable VS Code task to qualify published dependencies and build and verify the official Marketplace VSIX for manual upload.

## 0.1.9

### Fixed

- Ship Core 0.60.0 to preserve existing artifacts during authoring preflight and rejected overwrite operations.
- Use Core's recoverable authoring transaction and block packaging while an interrupted local transaction requires recovery.

## 0.1.8

- Ship the published Interop OpenAI content package so ChatGPT Web is available in Guided Entry and Guided Handoff outside the Tiinex development checkout.
- Require the installed and carrier-recovered ChatGPT Web Target to qualify through Core during the Marketplace first-use gate.

## 0.1.7 release preparation

### Fixed

- Kept Outgoing and Incoming Handoff pointer presentation aligned without creating a VS Code-side semantic resolver.
- Made Leaves / Full Lineage control artifact membership only; pointer/reference detail expansion no longer depends on lineage mode.
- Corrected the Exclude Handoff Route and Detach Handoff action icons for the VS Code 1.95 codicon set.
- Removed a duplicate Cancel action from the Workspace-source confirmation dialog.
- Made Reveal Package open the containing folder for external carrier ZIPs on Windows instead of navigating into the ZIP shell folder.

### Improved

- Added Marketplace-oriented manifest metadata, publication hygiene, and release auditing.
- Added an explicit official-VSIX content comparison and isolated first-use release probe; retain the lockfile required by the installed Core binding and resolve the Native schema content dependency from the npm registry before release.
- Reworked the Marketplace README around the user benefit, local-folder and incoming-package quick starts, an actual operator screenshot, troubleshooting, and honest MVP limitations.
- Pinned the existing locked Core release version; official prepublish and release checks now invoke strict release qualification. Excluded generated VSIX files from official package contents.

## 0.1.7

- Qualified native Handoff authoring with separate Title and optional Slug semantics.
- Added native 0..n additional participant Role selection backed by Core qualification.
- Fixed Transport route qualification to use Core-owned route identity.
- Added exact Outgoing carrier preview and physical pointer target expansion.
