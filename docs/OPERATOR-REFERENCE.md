# Tiinex for VS Code — Operator reference

This is the current user guide for the five-section Tiinex interface. Start with the [Marketplace README](../README.md) for installation and a first exercise. Tiinex uses ordinary local files and shared Core Tooling. VS Code provides native UI, host adapters and explicit operator decisions; it does not define schema or Handoff authority.

The repository also preserves historical development notes and test evidence. They are not additional setup steps, current UI instructions or prerequisites for using the extension. The [previous operator reference at its immutable revision](https://github.com/Tiinex/extension-vscode/blob/e3588be5ae0397e4d53ea9eae962c6a4b2c30f89/docs/OPERATOR-REFERENCE.md) is available for historical investigation.

## Discovery: Packages

Select a folder using the folder action in the view title. Browse qualified packages and expand the Workspaces and artifacts without receiving them. Use **Set as Incoming** to begin review, or **Send to Transport** to prepare instructions for an existing package without applying it.

Display Options include Files projection, Full lineage, Delta only, Latest packages only and Hide package suffix. Latest shows terminal carrier branches of the latest Major per filename prefix, not merely the newest timestamp across all projects. The highest Windows download suffix (`.handoff-package (2).zip`, `(3)`, and so on) wins within one canonical name. The physical path remains the source for inspection and qualification, while the duplicate suffix is not shown in Discovery or Incoming. A suffix is not evidence that the file is valid.

Close dismisses a Discovery row; Clear dismisses current entries. Neither deletes the source file or closes an existing Incoming context. Refresh and Auto Refresh discover new or changed material subject to dismissal and display rules. If the current filters hide all material, adjust Display Options; an empty projection does not prove that the selected folder is empty.

## Discovery: Workspaces

Select a separate folder containing qualified standalone Workspace directories or ZIPs. Expand a Workspace to inspect Feed, Files and Lineage. Inspection is read-only and does not apply or manufacture material. Some links in standalone previews may not have full navigation support.

**Latest Workspaces only** limits visible filename branches; **Hide ZIP suffix** changes archive labels. Close and Clear dismiss existing rows until the source changes, or a new source appears. Dismissal is session-local and change detection is metadata-based; ignored Git/runtime/dependency directories are not treated as ordinary material changes. If a filesystem watcher does not notify the host, use Refresh. The shared Auto Clear Discovery setting dismisses existing material in both views on startup.

Use **Receive Workspace** to open a standalone source in Incoming. This is separate from the **Pack Workspaces** action. A standalone Workspace is not an already prepared Handoff Package and does not have a Send to Transport action.

## Incoming

Open a package from Discovery or use the relevant Command Palette action. The Incoming title has **Open Directory / ZIP**, **Pick Operator Party**, Display Options and Refresh. Opening does not apply material. Multiple packages and standalone Workspaces can coexist. Close removes a row from the Incoming view, not its underlying file or directory.

The Operator Party is a navigation preference, not authority to act on a Handoff. When configured, Tiinex may reveal qualified Handoffs to the selected Party within its qualified scope. **Latest To Incoming** can open a newly discovered qualified package automatically, optionally only for a matching Operator Handoff. **Close Previous Packages With Same Prefix** closes older Incoming package rows when a qualifying newer package opens; it does not delete carriers.

### Review and apply

Exact qualified matches need no landing. Changed Workspace material is compared against the selected local source before Merge or Replace. Choose the target carefully, especially in a multi-root window. Package-level actions allow Workspace selection; a Workspace action scopes the operation to that Workspace. Review the exact plan and cancel if uncertain.

- **Merge** preserves local-only paths and adds incoming material. When a real Git common-base proof is available, Git-native merge is used. Otherwise supported differing same-path files become explicit two-sided Git conflicts. Binary conflict bytes remain available in the index/carrier; structural collisions may block. Resolve conflicts in Source Control before committing.
- **Replace** is a distinct, explicit operation. It replaces the applicable non-ignored local working material with the reviewed snapshot. Local-only non-ignored files may be removed. `.git`, protected ignored material and protected symlinks are retained; incompatible collisions block. Existing local changes and branch mismatches require a disposition; never assume that a dirty repository is disposable.
- **Standalone Workspace intake** supports Import into a new destination or opening a qualified directory. A matching mounted Workspace may offer reviewed Replace instead of duplicate import/open. The current reviewed Replace flow requires a matching Git target. A ZIP is a snapshot, not an editable project directory; import it before authoring.

Keep the original carrier and a recovery checkpoint. A changed source or target, missing qualification or conflicting protected material can block the plan. Do not bypass these findings. The optional Swap Tab during Replace setting switches to Explorer before replacement and returns to Tiinex after completion; disabled means no automatic view switch.

## Outgoing

Choose **New** (`+`). Start a blank carrier or select the intended Incoming parent. **Select Workspaces** changes the material selection, not the carrier parent. Choose one qualified source per Workspace, local or carried; Outgoing does not merge multiple representations. Verify the source labels before Pack. A newer local Core may be required instead of an older carried Core for a current runtime composition.

Use **Convert into Handoff Package** on a qualified Conversation Workspace to prepare an Outgoing context from its intended leaf. If a preceding carrier is linked in preserved material, that reference determines the candidate predecessor; if none is available, explicitly select a new prefix. Authoring a Handoff and manufacturing a package remain separate actions. A bound Conversation Parent must remain the exact current leaf when authoring; a different or unavailable source is not an invitation to fork another root.

A Handoff is optional. For an explicit transfer, create one in a writable Workspace or attach an existing qualified Handoff. Review the selected route(s). **Pack** qualifies the exact sources and carrier output; a different package at the intended canonical filename is not silently overwritten. Successful Pack prepares the exact package in Transport. Use the Outgoing folder action to choose a destination. Preserve prior carriers outside Git rather than committing generated archives.

## Transport and guided session entry

Transport is a queue of existing qualified packages. Open Folder reveals the actual file; Remove removes only the queue entry. Transport does not upload, deliver, rewrite, apply or establish recipient acceptance.

### Guided Entry — independent continuation

![Guided Entry purpose choices from the current VS Code interface](../media/guided-entry.png)

Choose **Guided Entry** on a package when the next session has its own intent, whether or not a formal Handoff is carried.

1. **What:** select Resume, Start, Getting Started, Explore, Cultivate Knowledge, Adopt Ongoing Conversation or Custom, as available. Resume reconstructs relevant continuity; it can use qualified Conversation leaves and declared Parents when present, without treating every captured message as mandatory context.
2. **Where (optional):** choose Generic / no target or an available qualified environment, such as ChatGPT Web or VS Code / Copilot. Target selection adapts instructions to the environment, not authority.
3. **Primary Role (optional):** choose an available role for the receiving session or None.
4. **Participants:** add relevant roles if needed. If offered, choose chat operator participation only for the actual role you are explicitly taking; context-only is valid.
5. Review the read-only **Send your Tiinex package** instructions. Attach the unchanged ZIP in the actual receiving platform, paste the exact generated text and send it yourself.

The choices depend on qualified carried or available content. A named role and a generated prompt do not by themselves establish authority or successful grounding. Do not automatically activate a carried Handoff when an independent Entry is intended.

### Guided Handoff — explicit transfer

Choose **Guided Handoff** on the exact route under a queued package. The Handoff supplies the selected work and recipients; choose an applicable receiving environment when prompted. This is not a new independent Entry or a way to rewrite the Handoff. Use the generated instructions and unchanged carrier. The receiver must qualify the exact route and relevant context before acting.

![Example transport instructions](../media/transport-instructions.png)

*Use the instructions generated for your own carrier, not the example text in this screenshot.*

## Authoring and navigation

Use Explorer's **Tiinex → Initialize Workspace** on a trusted local folder. **New Artifact**, **New Feedback** and **New Handoff** use the available Core schema and Parent choices. **New Handoff from Artifact** can start from an appropriate qualified artifact; check the displayed **Continue from** value before creating anything. Preview does not write the final artifact; review and confirm Create. Attach to Outgoing is an optional action when a suitable Outgoing context exists.

![Handoff authoring form with title, purpose preset, parties and Continue from](../media/handoff-authoring.png)

Artifacts are structured Markdown records. Feed provides recent qualified leaves, Files exposes material paths, and Lineage shows declared relationships. Prefer the actual Parent and source material to filename guesses. Local artifacts open from their Workspace; carried previews are read-only. Missing material references, unsupported historical schemas and advanced Move/Rebase cases may block rather than guess. Review Core findings in the editor and use only qualified Quick Fixes or explicitly reviewed actions.

## Settings

Search for Tiinex in VS Code Settings. The following defaults are from the extension manifest; existing user/workspace settings may differ.

| Setting | Default | Effect |
| --- | --- | --- |
| `tiinex.discovery.folder` | empty | Package Discovery folder |
| `tiinex.workspaceDiscovery.folder` | empty | Standalone Workspace Discovery folder |
| `tiinex.discovery.autoRefresh` | false | Watch Package Discovery |
| `tiinex.workspaceDiscovery.autoRefresh` | true | Watch Workspace Discovery |
| `tiinex.discovery.autoClearDiscovery` | no | Clear existing Discovery rows on startup |
| `tiinex.discovery.latestToIncoming` | never | Never / Always / Operator Handoff; open, never apply |
| `tiinex.incoming.closePreviousPackagesWithSamePrefix` | false | Close preceding same-prefix Incoming rows |
| `tiinex.operator.party` | empty | Operator Party navigation preference |
| `tiinex.incoming.autoShowPartyHandoff` | ask | no / ask / yes for matching Handoff reveal |
| `tiinex.incoming.swapTabDuringReplace` | true | Optional Explorer/Tiinex view switching |
| `tiinex.outgoing.folder` | empty | Package output folder |
| `tiinex.guidedEntry.showBuiltInEntries` | true | Show built-in available Entries |
| `tiinex.nodePath` | empty | Optional Node executable path |
| `tiinex.landing.stage` | yes | Stage safe landed changes when applicable |
| `tiinex.git.postStagePolicy` | ask | Do Nothing / Ask / Commit / Commit + Push |
| `tiinex.copilot.panelActions` | none | Optional delegated panel action scope; not general authoring authority |

Git post-stage policy is separate from landing. Automatic commit/push is scoped to the stable staged Tiinex selection and Git safety checks; it does not stage unrelated work. Review Source Control and the exact operation, especially when using automatic modes. For learning, disable landing staging and select Do Nothing. Ordinary manual Git actions remain available.

## Troubleshooting

| Problem | What to check |
| --- | --- |
| No panel or commands | Trusted local folder, extension enabled, reload VS Code. |
| Node or Tooling missing | `node --version`, supported Node on PATH, restart VS Code. |
| Empty Discovery | Correct folder for that view, Auto Clear, Close dismissals, Display Options and Refresh. |
| New download not opening | Confirm download completed and selected actual file qualifies; check Latest To Incoming policy and Operator Party. |
| Authoring blocked | Selected writable source, exact Parent, qualified schema and actual finding. |
| Incoming or Pack blocked | Source selection, target review, exact error; retain the original material. |
| Receiving chat cannot proceed | Verify attachment and exact text; confirm compatible file/tool execution. A generated prompt alone is not a successful transfer. |

Report a reproducible issue through [Support](../SUPPORT.md). For maintenance, see [Marketplace release contract](MARKETPLACE-RELEASE.md). Historical implementation notes and evidence are retained in Git and `.topics`; they are not current operator instructions.
