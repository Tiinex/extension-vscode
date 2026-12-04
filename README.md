# Tiinex for Visual Studio Code

**Keep your work, not just your chat.**

Tiinex is a free, open-source extension for preserving project context, reviewing incoming work and continuing across human and AI-assisted development sessions. It gives you a native VS Code interface for packaging the files, decisions and work context that another session needs — without making your project depend on a particular AI chat history.

Use Tiinex to move between sessions, hand work to a collaborator, or review changes before integrating them into your local project. You remain in control of what is shared and what is applied.

[Getting started](#quick-start) · [Features](#features) · [Requirements](#requirements) · [Known limitations](#known-limitations) · [Support](#support-and-contributing) · [Support development](#support-development)

## Why Tiinex?

When a conversation ends, the next assistant or teammate often has to reconstruct the same decisions, files and previous work. Tiinex helps you preserve that context as inspectable, portable files instead.

- **Continue work across sessions:** carry selected Workspaces and relevant records in a portable `.handoff-package.zip` file.
- **Review before applying:** inspect an Incoming package, compare it with local files, and decide how to integrate it.
- **Share a clear next step:** prepare a Handoff for a specific recipient, or start a new session with a guided Entry and the corresponding instructions.
- **Keep your own files and repositories:** use ordinary local folders and optional Git workflows; Tiinex does not require a hosted Tiinex account.

## Features

Open the **Tiinex** icon in the Activity Bar to access four views. Discovery, Incoming and Outgoing support native display options, including Logical vs Files and Leaves vs Full Lineage.

| View | What you can do |
| --- | --- |
| **Discovery** | Browse Handoff packages in a folder without applying their contents. |
| **Incoming** | Inspect Workspaces, artifacts and Handoffs; compare incoming and local files; review Merge or Replace. Exact local matches are identified before mutation. |
| **Outgoing** | Select the Workspaces to carry, review Handoffs and package the intended material. |
| **Transport** | Reveal an existing package and prepare the instructions for the next session or recipient. |

![Tiinex Activity Bar showing Discovery, Incoming, Outgoing and Transport in a development example](media/operator-workflow.png)

*Example of the four Tiinex views working together. Package names and Workspace contents depend on your project.*

Additional features include:

- **Markdown authoring and validation:** create Tiinex records through schema-aware forms, preview changes and inspect validation findings in VS Code.
- **Guided Entry and Guided Handoff:** select an available method for entering a new session, or follow an existing Handoff route. Optional environment and role selections are qualified by Tiinex Tooling.
- **Git integration:** stage and review changes, prepare commit messages, and commit or push through explicit safety checks and the configured Git policy.
- **AI-assisted discovery:** compatible VS Code chat agents can use the read-only `inspectTiinexCapabilities` tool to discover supported Tiinex operations. It does not grant authority to execute those operations.

## Requirements

- **Desktop Visual Studio Code 1.95.0 or newer.** Windows is the primary tested host. Use a current VS Code release for optional chat-agent features, which depend on the chat host's support for tools and skills.
- **Node.js 22.14 or newer**, installed and available on `PATH`. Restart VS Code after installing Node.js. The `tiinex.nodePath` setting is available for tooling paths that honor an explicit executable override.
- A **trusted local folder** or multi-root Workspace. Browser-only and virtual Workspaces are not supported.
- **Git** is needed for Git operations, not for ordinary local-folder continuity.
- The Marketplace release is qualified with first-party Native schema content for ordinary local-folder initialization; a separate Tiinex source checkout is not part of that workflow. Additional historical schemas or guided methods may need compatible content from an open content Workspace or carrier. Missing material is reported rather than guessed.

A separate AI subscription is not needed to browse packages or author local records. If you choose to use an external AI service, its own capabilities, limits and terms apply.

## Install

1. Open **Extensions** in VS Code (`Ctrl+Shift+X` on Windows/Linux or `Cmd+Shift+X` on macOS).
2. Search for **Tiinex**.
3. Install the extension published by **tiinex** (extension ID `tiinex.tiinex-vscode`).
4. Open a trusted local folder and select the Tiinex Activity Bar icon.

If you are evaluating a local release candidate rather than a Marketplace version, use **Extensions: Install from VSIX…** in the Command Palette and select the supplied, verified VSIX.

## Quick start

### Start with your own project

1. Open your project folder in VS Code. For a first experiment, use a small disposable folder with a Markdown file rather than an important repository.
2. In Explorer, right-click the folder and choose **Tiinex → Initialize Workspace**. Tiinex creates a Workspace record under `.topics/.workspaces/` when the required schema material qualifies. Existing qualified Workspaces do not need to be initialized again.
3. Keep working with your ordinary files. To preserve a decision, plan or other structured context, right-click the folder (or an existing `.trace.md` record) and choose **Tiinex → New Artifact**. Select the appropriate available schema and review the form before creating the record.
4. In the Tiinex Activity Bar, choose **New Outgoing** using the `+` control in Outgoing. For an independent first package, choose the blank/new-root option rather than an unrelated Incoming parent. Select the Workspace and review the material that will be carried.
5. Choose **Pack** on the Outgoing package and select an output folder if asked. A Workspace carrier can be made without creating a formal Handoff.
6. In **Transport**, choose the resulting package and **Guided Entry**. Select an available entry method appropriate for the next session, and optional target environment or roles only when relevant. Tiinex prepares the exact package instructions.

For an AI-assisted continuation, attach the actual ZIP in the chosen chat service and paste the prepared instructions. A recipient needs access to a compatible file/tool execution environment to follow a portable bootstrap. Keep the original ZIP until you have verified the next result.

If initialization reports missing content or an unqualified schema, see [Troubleshooting](#troubleshooting); do not manually fabricate the Workspace record to bypass the finding.

### Receive work from another session

1. Save the received `.handoff-package.zip` locally. In **Discovery**, select its containing folder, or run **Tiinex: Open Handoff Package as Incoming** in the Command Palette.
2. Set the package as Incoming if you opened it through Discovery. Expand it to inspect Workspaces, files, lineage and available Handoffs. Opening it does not apply its contents.
3. Compare it with the intended local Workspace. If you only need to read the work, stop here.
4. To integrate changes, choose **Merge / Replace Incoming** on the relevant Incoming item, review the plan and select the intended operation. Merge and Replace are different operations; use a disposable copy if you are unfamiliar with the consequences.
5. To continue the same carrier lineage, create a New Outgoing package with the intended Incoming parent, choose the relevant Workspaces and Pack. Use **Guided Handoff** for an existing formal route, or **Guided Entry** for an independent session entry.

A typical receive-and-return workflow is:

```text
Discovery → Incoming → Outgoing → Pack → Transport
```

### A few Tiinex terms

| Term | Meaning |
| --- | --- |
| **Workspace** | An explicitly identified working source, such as a local folder or repository. |
| **Artifact** | A structured Markdown record such as a Topic, Task, Evidence or Handoff. |
| **Carrier** | A package of selected Workspace material and the instructions or references required to interpret it. |
| **Handoff** | An explicit transfer of bounded work or context. Not every carrier has a Handoff. |
| **Entry / Target** | How a session should begin, and optionally the environment in which it operates. |

Qualification checks whether the declared material and supported operation satisfy Tiinex's technical contracts. It does not mean every decision is correct or that an AI assistant has understood the project.

## Review, privacy and safety

- Browsing is read-only. Merge and Replace require explicit selection and a qualified plan. Exact matches need no landing; unresolved conflicting paths are surfaced rather than silently treated as accepted changes.
- Pack does not silently overwrite a different package at the same canonical destination. Check the actual selected Workspaces and files before sharing a carrier; a ZIP is not a guarantee of complete recovery.
- Git staging after landing is configurable. The default post-stage policy is **Ask**; automatic commit/push modes are available only when selected and subject to the existing Git safety checks.
- Tiinex works with local files and the selected Core runtime. Source resolution and configured Git operations may access external systems, including GitHub. Transport prepares files and text; it does not upload to or control consumer chat websites for you.
- Inspect packages for secrets, private files and personal data before sharing. Only open trusted material, and review the privacy terms of any external recipient or AI service.

## Useful settings

Search for **Tiinex** in VS Code Settings.

| Setting | Default | Purpose |
| --- | --- | --- |
| `tiinex.discovery.folder` | Empty | Folder containing carriers to browse. |
| `tiinex.discovery.autoRefresh` | `false` | Refresh the discovery list when files change. |
| `tiinex.outgoing.folder` | Empty | Destination for newly packed carriers. |
| `tiinex.nodePath` | Empty | Optional Node executable override. |
| `tiinex.landing.stage` | `yes` | Stage safe changes after successful explicit landing. |
| `tiinex.git.postStagePolicy` | `ask` | Choose whether staged Tiinex changes should prompt, remain staged, commit or commit and push. |

For a cautious first evaluation, set `tiinex.landing.stage` to `no` and `tiinex.git.postStagePolicy` to `do-nothing`.

## Known limitations

Tiinex is an early MVP. The extension supports explicit operator workflows, but reliable autonomous AI grounding and seamless continuity across every chat provider are still being developed and tested.

- A valid package does not prove that the receiving model understood the context, acted correctly or delivered the expected files. Confirm the result and retain your previous checkpoint.
- Some advanced authoring, historical schema and cross-Workspace Move/Rebase cases are intentionally limited to qualified scenarios. Review blockers; do not force unsupported operations on valuable files.
- Guided methods and agent capabilities depend on the actual available content and runtime. Optional agent discovery is read-only, not an autonomous execution engine.
- Windows is the primary qualification lane. Other desktop environments and newer VS Code chat features need their own compatibility verification.

## Troubleshooting

| Problem | What to try |
| --- | --- |
| No Tiinex view or commands | Open a local trusted folder, confirm the extension is enabled, and reload the window. |
| Node or Tooling not found | Run `node --version` in the VS Code terminal; install a supported version, restart VS Code and check Node on `PATH`. |
| Initialization or authoring is blocked | Read the exact finding; confirm the selected Workspace and required qualified Tiinex content are available. See the operator reference before attempting a repair. |
| A package is missing from Discovery | Select its containing folder, confirm its `.handoff-package.zip` filename and refresh Discovery. |
| Incoming comparison or Pack is blocked | Review the displayed finding, verify source selection and check that the source has not changed since review. Never replace a different carrier just to bypass a collision. |
| The next chat cannot use the ZIP | Confirm the exact downloaded file and prepared instructions, and check that the recipient supports the required tools. Preserve the previous package. |

## Documentation

- [Operator reference](docs/OPERATOR-REFERENCE.md) — detailed workflows, authoring, validation, Git and safety boundaries.
- [Tiinex documentation](https://github.com/Tiinex/docs) — shared artifact and continuity concepts.
- [Core tooling](https://github.com/Tiinex/core) — the host-neutral implementation used by the extension.
- [Release process](docs/MARKETPLACE-RELEASE.md) and [demo capture guide](docs/GIF-CAPTURE.md) — maintainer documentation.
- [Changelog](CHANGELOG.md) — changes between extension versions.

## Support and contributing

Report issues or request improvements at the [Tiinex VS Code issue tracker](https://github.com/Tiinex/extension-vscode/issues). Include your VS Code version, OS, extension version, steps to reproduce and the visible finding. See [SUPPORT.md](SUPPORT.md) before sharing any package or private material.

Tiinex is open source and welcomes feedback and contributions. See the [extension repository](https://github.com/Tiinex/extension-vscode) and [Tiinex organization](https://github.com/Tiinex) for the source and related projects.

### Support development

Tiinex is free and open source. If it helps you preserve context and keep work moving between sessions, you can support its continued development and maintenance with a voluntary contribution on Ko-fi. Contributions are appreciated, but never required to use the extension.

**[Support Tiinex on Ko-fi](https://ko-fi.com/tiinusen)**

For maintainers, build and qualify from the required clean dependency composition (`npm ci`, then `npm run release:check`); the release process linked above distinguishes development smoke artifacts from Marketplace candidates.

Licensed under the [Apache License 2.0](LICENSE). See [NOTICE](NOTICE).
