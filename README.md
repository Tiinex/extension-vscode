# Tiinex for Visual Studio Code

[![VS Code Marketplace](https://img.shields.io/badge/VS%20Code-Marketplace-007ACC)](https://marketplace.visualstudio.com/items?itemName=tiinex.tiinex-vscode) [![License: Apache 2.0](https://img.shields.io/badge/license-Apache%202.0-blue)](LICENSE) [![Support on Ko-fi](https://img.shields.io/badge/Support-Ko--fi-FF5E5B?logo=ko-fi&logoColor=white)](https://ko-fi.com/tiinusen)

**Keep your work, not just your chat.**

Tiinex is a free, open-source extension for preserving project context, reviewing incoming work and continuing across human and AI-assisted sessions. Work with ordinary local files and repositories; carry selected files, decisions and work records in a portable package instead of relying on a particular chat history.

You choose what to carry, what to share and what to apply. Tiinex prepares the material and instructions; the receiving person or compatible AI environment does the work.

[Quick start](#quick-start) · [Receive work](#receive-work) · [Continue an AI session](#continue-an-ai-session) · [Requirements](#requirements) · [Documentation](#documentation)

![Current Tiinex panel with five sections and the Guided Entry purpose picker](media/operator-workflow.png)

*Example from Tiinex development. Names, roles and available entries depend on the selected material.*

## Features

Open Tiinex from the Activity Bar. The five sections separate finding material, reviewing it, preparing a package and sending it onward.

| View | What it does |
| --- | --- |
| **Discovery: Packages** | Find and inspect Handoff packages in a selected folder. |
| **Discovery: Workspaces** | Find and inspect standalone Workspace directories or ZIPs. Expand Feed, Files and Lineage without receiving the Workspace. |
| **Incoming** | Open a package or Workspace for review. Identify matching local material and explicitly import, Merge or Replace where available. |
| **Outgoing** | Choose the Workspace sources and any Handoffs to carry. Pack a new or continuing carrier. |
| **Transport** | Prepare Guided Entry or Guided Handoff instructions for an existing package. |

Package and artifact views support native display options, including Logical vs Files and Leaves vs Full Lineage where applicable. Discovery can show the latest carrier branches, hide filename suffixes and dismiss old entries. Download copies such as `.handoff-package (2).zip` are grouped under the canonical package name; the highest numbered copy is selected without renaming the file on disk.

- **Portable continuity:** keep selected Workspace material together, with or without a formal Handoff.
- **Review before applying:** Exact local matches are identified without replacing them. Changed material is reviewed separately.
- **Schema-aware Markdown authoring:** create and preview structured records such as Tasks, Evidence and Handoffs, with Core-qualified Parents and validation.
- **Git workflows:** stage and review landed changes, then commit or push through the configured policy.
- **Optional AI integration:** compatible VS Code chat agents can discover read-only Tiinex capabilities. This does not grant execution authority.

## Requirements

- Desktop Visual Studio Code **1.95.0 or newer**. Windows is the primary tested host. Optional chat-agent features require a compatible chat host.
- Node.js **22.14 or newer**, installed and available on `PATH`. Restart VS Code after installing Node.js.
- A trusted local folder or multi-root Workspace. Browser-only and virtual Workspaces are not supported.
- Git for Git-based Merge, Replace and commit workflows. Ordinary local-folder initialization and packaging do not require a Git repository.

There is no hosted Tiinex account or AI subscription required to browse or author local material. External AI services have their own capabilities, limits and terms. Additional historical schemas or guided methods may need compatible content from an open Workspace or carrier; missing material is reported rather than guessed.

## Install

1. Open **Extensions** in VS Code (`Ctrl+Shift+X` on Windows/Linux or `Cmd+Shift+X` on macOS).
2. Search for **Tiinex**.
3. Install the extension published by **tiinex** (ID `tiinex.tiinex-vscode`).
4. Open a trusted local folder and select the Tiinex Activity Bar icon.

## Quick start

### Start with your own project

1. Open a small local project or a disposable test folder.
2. In Explorer, right-click the folder and choose **Tiinex → Initialize Workspace**. A qualified Workspace record is created under `.topics/.workspaces/`. Existing qualified Workspaces do not need to be initialized again.
3. Keep working with ordinary files. Use **Tiinex → New Artifact**, **New Feedback** or **New Handoff** from the relevant Explorer item to preserve structured context. Review the proposed record before writing it.
4. In Outgoing, choose **New** (`+`), start a new carrier or explicitly choose its Incoming parent, and select the Workspace sources to carry.
5. Choose **Pack** and an output folder if asked. A carrier can be made without a formal Handoff.
6. In Transport, choose **Guided Entry** for the next independent session, or **Guided Handoff** on an existing route for an explicit transfer.

### Receive work

1. Save a received package in your selected **Discovery: Packages** folder, or open it as Incoming using the Command Palette.
2. Set it as Incoming to review its Workspaces, Feed, Files, Lineage and available Handoffs. Opening it does not apply its contents.
3. Review the match with your intended local Workspace. If you only need to read the work, stop here.
4. Choose **Merge / Replace Incoming** where available and review the plan. Merge preserves local-only files and surfaces conflicts. Replace makes the selected Incoming snapshot the replacement source for non-ignored local material; local-only files may be removed. Use a disposable copy when learning the workflow.
5. Continue from the intended carrier in Outgoing, select sources, Pack and prepare transport instructions.

```text
Discovery → Incoming → Outgoing → Pack → Transport
```

### Work with a standalone Workspace

Select a separate folder in **Discovery: Workspaces** to browse Workspace directories and ZIPs (for example, a captured conversation Workspace). Expand a row to inspect it, or use **Receive Workspace** to open it in Incoming. The Incoming **Open Directory / ZIP** action also supports direct intake.

Use the applicable **Import**, **Open Workspace Folder** or reviewed **Replace** action; a standalone Workspace is not itself a Handoff Package. For a Conversation Workspace, **Convert into Handoff Package** prepares Outgoing from a qualified Conversation leaf and its available preceding carrier, or an explicit new prefix. Author a Handoff if needed, then Pack separately. It does not manufacture or send a package by itself.

## Continue an AI session

**Guided Entry** starts an independent session from selected carrier material, including when you did not author a formal Handoff. Choose the purpose (What), optional execution target (Where), and roles or participants only when relevant.

| Entry | When to use it |
| --- | --- |
| Resume | Recover relevant continuity and continue work; consider available Conversation leaves and their declared Parents. |
| Start | Establish an initial working context. |
| Getting Started | Learn to use Tiinex in the receiving session. |
| Explore | Inspect and establish available Workspace context. |
| Cultivate Knowledge | Turn authorized source material into structured, reusable knowledge. |
| Adopt Ongoing Conversation | Bring meaningful work already in the receiving conversation into Tiinex. |
| Custom | Supply your own session intent. |

Available Entries and targets depend on qualified material. **Guided Handoff** is different: it follows a specific existing Handoff route rather than choosing an independent purpose or assigning new authority.

![Transport preview with exact text to paste alongside the selected package](media/transport-instructions.png)

*Illustration only. Use the instructions generated for your actual package.*

In the receiving environment, attach the unchanged ZIP, paste the exact generated text and send it yourself. A compatible AI environment needs access to the received file and appropriate tooling to execute the portable bootstrap. Keep the previous checkpoint and review the result before continuing. Tiinex does not upload to chat websites on your behalf.

## Review, privacy and safety

- Discovery, previews and opening Incoming are read-only with respect to the source material. Explicit Import, Merge, Replace, authoring and Git operations have separate boundaries.
- Review the chosen source and target before landing. Merge is not Replace; unresolved conflicts and protected paths must be reviewed. Pack does not silently overwrite a different package at a canonical destination.
- Review selected files before sharing. Packages may contain source, decisions, attachments and personal data. Source resolution and configured Git operations may access external systems, including GitHub.
- Qualification checks supported technical contracts; it does not establish that a recipient understood the material or that its decisions are correct.

## Useful settings

Search for **Tiinex** in VS Code Settings. The [operator reference](docs/OPERATOR-REFERENCE.md) lists the separate Discovery folders, filters, automatic Incoming and Git settings. For a cautious first evaluation, set `tiinex.landing.stage` to `no` and `tiinex.git.postStagePolicy` to `do-nothing`.

## Known limitations

Tiinex is an early MVP. Reliable autonomous AI grounding and seamless continuity across every chat provider are still being developed and tested. A package does not guarantee complete recovery of an external conversation or attachments. Some historical schema, authoring, cross-Workspace and material-reference navigation cases are limited. Review blockers rather than forcing an unsupported operation. Windows is the primary qualification lane; other desktop hosts and optional chat-agent features need their own compatibility verification.

## Documentation

- [Operator reference](docs/OPERATOR-REFERENCE.md) — workflows, settings, authoring and safety boundaries.
- [Tiinex documentation](https://github.com/Tiinex/docs) — shared artifact and continuity concepts.
- [Core tooling](https://github.com/Tiinex/core) — host-neutral implementation.
- [Changelog](CHANGELOG.md) and [Support](SUPPORT.md).
- Maintainers: [Marketplace release process](docs/MARKETPLACE-RELEASE.md), [capture runbook](docs/GIF-CAPTURE.md). Build and qualify using `npm run release:check` and the official release task; development smoke artifacts are not Marketplace candidates.

## Support and contributing

Report issues at the [Tiinex VS Code issue tracker](https://github.com/Tiinex/extension-vscode/issues). Include extension and VS Code versions, OS, steps and the visible finding. Do not share private packages or credentials in a public issue. See [SUPPORT.md](SUPPORT.md).

Tiinex is open source and welcomes feedback and contributions. See the [extension repository](https://github.com/Tiinex/extension-vscode) and [Tiinex organization](https://github.com/Tiinex).

### Support continued development

If Tiinex saves you time or lowers the cost of rebuilding context, consider leaving a voluntary [tip on Ko-fi](https://ko-fi.com/tiinusen). Your support helps the independent maintainer dedicate more time to developing and improving Tiinex.

Tiinex is free and open source. Contributions are entirely optional and do not purchase access, feature priority or support commitments.

Licensed under [Apache License 2.0](LICENSE). See [NOTICE](NOTICE).
